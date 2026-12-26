import { createHash, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { assertSameOrigin, getClientAddress } from "./http.js";

const COOKIE_NAME = "__Host-ms_admin";
const SESSION_SECONDS = 8 * 60 * 60;
let limiter;

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function sessionKey() {
  const secret = requiredEnv("SESSION_SECRET");
  if (Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 bytes");
  }
  return new TextEncoder().encode(secret);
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
      return decodeURIComponent(part.slice(index + 1).trim());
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
  const address = getClientAddress(req);
  const key = createHash("sha256")
    .update(`${requiredEnv("SESSION_SECRET")}:${address}`)
    .digest("hex");

  const rate = await getLimiter().limit(key);
  if (!rate.success) {
    return { ok: false, limited: true, reset: rate.reset };
  }

  const expectedUsername = requiredEnv("ADMIN_USERNAME");
  const passwordHash = requiredEnv("ADMIN_PASSWORD_HASH");
  const usernameOk = safeEqual(username, expectedUsername);
  const passwordOk = await bcrypt.compare(password, passwordHash);

  return { ok: usernameOk && passwordOk, limited: false };
}

export async function createSessionToken() {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer("my-website")
    .setAudience("my-website-admin")
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(sessionKey());
}

export async function requireAdmin(req) {
  const token = readCookie(req, COOKIE_NAME);
  if (!token) return false;

  try {
    const { payload } = await jwtVerify(token, sessionKey(), {
      algorithms: ["HS256"],
      issuer: "my-website",
      audience: "my-website-admin",
    });
    return payload.role === "admin";
  } catch {
    return false;
  }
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
