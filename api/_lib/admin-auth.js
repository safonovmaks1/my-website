import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { getDb } from "./db.js";
import { assertSameOrigin, getClientAddress } from "./http.js";

const COOKIE_NAME = "__Host-ms_admin";
const SESSION_SECONDS = 8 * 60 * 60;
let limiter;

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function sessionSecret() {
  const secret = requiredEnv("SESSION_SECRET");
  if (Buffer.byteLength(secret, "utf8") < 32) throw new Error("SESSION_SECRET must contain at least 32 bytes");
  return secret;
}

function safeEqual(left, right) {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  return a.length === b.length && timingSafeEqual(a, b);
}

function readCookie(req, name) {
  const header = String(req.headers.cookie || "");
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) {
      try { return decodeURIComponent(part.slice(index + 1).trim()); }
      catch { return null; }
    }
  }
  return null;
}

function getLimiter() {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    throw new Error("Distributed login rate limiting is not configured");
  }
  limiter ??= new Ratelimit({
    redis: new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    }),
    limiter: Ratelimit.slidingWindow(5, "15 m"),
    prefix: "portfolio-admin-login",
  });
  return limiter;
}

export async function verifyLogin(req, username, password) {
  const key = createHmac("sha256", sessionSecret()).update(getClientAddress(req)).digest("hex");
  const rate = await getLimiter().limit(key);
  if (!rate.success) return { ok: false, limited: true, reset: rate.reset };

  const expectedUsername = requiredEnv("ADMIN_USERNAME");
  const passwordHash = requiredEnv("ADMIN_PASSWORD_HASH");
  const usernameOk = safeEqual(username, expectedUsername);
  // bcrypt выполняется и при неверном логине, чтобы не раскрывать его по времени ответа.
  const passwordOk = await bcrypt.compare(password, passwordHash);
  return { ok: usernameOk && passwordOk, limited: false };
}

export async function createAdminSession() {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await getDb()`
    INSERT INTO admin_sessions (token_hash, expires_at)
    VALUES (${tokenHash}, NOW() + INTERVAL '8 hours')
  `;
  return token;
}

export async function requireAdmin(req) {
  const token = readCookie(req, COOKIE_NAME);
  if (!token || token.length > 128) return false;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const rows = await getDb()`
    SELECT token_hash FROM admin_sessions
    WHERE token_hash = ${tokenHash}
      AND expires_at > NOW()
      AND revoked_at IS NULL
    LIMIT 1
  `;
  return rows.length === 1;
}

export async function revokeAdminSession(req) {
  const token = readCookie(req, COOKIE_NAME);
  if (!token || token.length > 128) return;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await getDb()`
    UPDATE admin_sessions SET revoked_at = NOW()
    WHERE token_hash = ${tokenHash} AND revoked_at IS NULL
  `;
}

export function setSessionCookie(res, token) {
  res.setHeader("Set-Cookie", [
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}`,
  ]);
}

export function clearSessionCookie(res) {
  res.setHeader("Set-Cookie", [
    `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`,
  ]);
}

export function requireSameOrigin(req) {
  assertSameOrigin(req);
}
