import { getDb } from "../_lib/db.js";
import { methodNotAllowed, sendJson } from "../_lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return methodNotAllowed(res, ["GET"]);

  const slug = typeof req.query.slug === "string" ? req.query.slug.trim() : "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return sendJson(res, 400, { error: "Invalid project slug" });
  }

  try {
    const sql = getDb();
    const rows = await sql`
      SELECT id, slug, name, subtitle, description, tags, category, url,
             visual_theme, featured, sort_order, created_at, updated_at
      FROM projects
      WHERE slug = ${slug} AND published = TRUE
      LIMIT 1
    `;
    if (!rows.length) return sendJson(res, 404, { error: "Project not found" });
    return sendJson(res, 200, { project: rows[0] });
  } catch (error) {
    console.error("Public project API failed:", error.message);
    return sendJson(res, 503, { error: "Project is temporarily unavailable" });
  }
}
