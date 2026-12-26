import { createSessionToken, requireSameOrigin, setSessionCookie, verifyLogin } from "../_lib/admin-auth.js";
import { methodNotAllowed, readJson, sendJson } from "../_lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res, ["POST"]);

  try {
    requireSameOrigin(req);
    const body = await readJson(req, 4_096);
    const username = typeof body.username === "string" ? body.username : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!username || !password || username.length > 120 || password.length > 256) {
      return sendJson(res, 400, { error: "Enter a valid username and password" });
    }

    const result = await verifyLogin(req, username, password);
    if (result.limited) {
      return sendJson(res, 429, { error: "Too many attempts. Try again later." }, {
        "Retry-After": String(Math.max(1, Math.ceil((result.reset - Date.now()) / 1000))),
      });
    }
    if (!result.ok) {
      return sendJson(res, 401, { error: "Invalid username or password" });
    }

    const token = await createSessionToken();
    setSessionCookie(res, token);
    return sendJson(res, 200, { authenticated: true });
  } catch (error) {
    console.error("Admin login failed:", error.message);
    return sendJson(res, error.statusCode || 503, {
      error: error.statusCode ? error.message : "Authentication service unavailable",
    });
  }
}
