import { getDb } from "./_lib/db.js";
import { methodNotAllowed, sendJson } from "./_lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return methodNotAllowed(res, ["GET"]);

  try {
    const sql = getDb();
    const rows = await sql`
      SELECT id, slug, name, subtitle, description, tags, category, url,
             visual_theme, featured, sort_order, created_at, updated_at
      FROM projects
      WHERE published = TRUE
      ORDER BY featured DESC, sort_order ASC, created_at DESC
    `;
    return sendJson(res, 200, { projects: rows });
  } catch (error) {
    console.error("Public projects API failed:", error.message);
    return sendJson(res, 503, { error: "Projects are temporarily unavailable" });
  }
}
