import { clearSessionCookie, requireAdmin, requireSameOrigin, revokeAdminSession } from "../_lib/admin-auth.js";
import { methodNotAllowed, sendJson } from "../_lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res, ["POST"]);

  try {
    requireSameOrigin(req);
    if (!(await requireAdmin(req))) {
      clearSessionCookie(res);
      return sendJson(res, 401, { authenticated: false });
    }
    await revokeAdminSession(req);
    clearSessionCookie(res);
    return sendJson(res, 200, { authenticated: false });
  } catch (error) {
    clearSessionCookie(res);
    return sendJson(res, error.statusCode || 500, { error: error.message });
  }
}
