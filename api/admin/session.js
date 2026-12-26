import { requireAdmin } from "../_lib/admin-auth.js";
import { methodNotAllowed, sendJson } from "../_lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return methodNotAllowed(res, ["GET"]);
  try {
    const authenticated = await requireAdmin(req);
    return sendJson(res, authenticated ? 200 : 401, { authenticated });
  } catch (error) {
    console.error("Admin session check failed:", error.message);
    return sendJson(res, 503, { error: "Authentication service unavailable" });
  }
}
