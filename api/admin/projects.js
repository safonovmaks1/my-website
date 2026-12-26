import { z } from "zod";
import { getDb } from "../_lib/db.js";
import { requireAdmin, requireSameOrigin } from "../_lib/admin-auth.js";
import { methodNotAllowed, readJson, sendJson } from "../_lib/http.js";

export const projectSchema = z.object({
  slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().max(240).default(""),
  description: z.string().max(12000).default(""),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  category: z.enum(["frontend", "live"]),
  url: z.string().trim().max(2048).default("").refine((value) => {
    if (!value) return true;
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, "URL must use HTTP or HTTPS"),
  visual_theme: z.enum(["pb-1", "pb-2", "pb-3", "pb-4", "pb-5", "pb-6"]).default("pb-1"),
  featured: z.boolean().default(false),
  published: z.boolean().default(false),
  sort_order: z.number().int().min(-10000).max(10000).default(0),
});

async function authorize(req, res) {
  if (!(await requireAdmin(req))) {
    sendJson(res, 401, { error: "Authentication required" });
    return false;
  }
  if (req.method !== "GET") requireSameOrigin(req);
  return true;
}

export default async function handler(req, res) {
  try {
    if (!(await authorize(req, res))) return;
    const sql = getDb();

    if (req.method === "GET") {
      const rows = await sql`
        SELECT id, slug, name, subtitle, description, tags, category, url,
               visual_theme, featured, published, sort_order, created_at, updated_at
        FROM projects
        ORDER BY sort_order ASC, created_at DESC
      `;
      return sendJson(res, 200, { projects: rows });
    }

    if (req.method === "POST") {
      const parsed = projectSchema.safeParse(await readJson(req));
      if (!parsed.success) {
        return sendJson(res, 400, { error: "Invalid project data", details: parsed.error.flatten() });
      }
      const p = parsed.data;
      const rows = await sql`
        WITH created AS (
          INSERT INTO projects
            (slug, name, subtitle, description, tags, category, url, visual_theme, featured, published, sort_order)
          VALUES
            (${p.slug}, ${p.name}, ${p.subtitle}, ${p.description}, ${p.tags}, ${p.category},
             ${p.url}, ${p.visual_theme}, ${p.featured}, ${p.published}, ${p.sort_order})
          RETURNING *
        ),
        logged AS (
          INSERT INTO admin_audit_log (event_type, project_id)
          SELECT 'project.created', id FROM created
        )
        SELECT * FROM created
      `;
      return sendJson(res, 201, { project: rows[0] });
    }

    if (req.method === "PUT") {
      const id = typeof req.query.id === "string" ? req.query.id : "";
      if (!/^[0-9a-f-]{36}$/i.test(id)) return sendJson(res, 400, { error: "Invalid project id" });
      const parsed = projectSchema.safeParse(await readJson(req));
      if (!parsed.success) {
        return sendJson(res, 400, { error: "Invalid project data", details: parsed.error.flatten() });
      }
      const p = parsed.data;
      const rows = await sql`
        WITH updated AS (
          UPDATE projects SET
            slug = ${p.slug}, name = ${p.name}, subtitle = ${p.subtitle},
            description = ${p.description}, tags = ${p.tags}, category = ${p.category},
            url = ${p.url}, visual_theme = ${p.visual_theme}, featured = ${p.featured},
            published = ${p.published}, sort_order = ${p.sort_order}, updated_at = NOW()
          WHERE id = ${id}
          RETURNING *
        ),
        logged AS (
          INSERT INTO admin_audit_log (event_type, project_id)
          SELECT 'project.updated', id FROM updated
        )
        SELECT * FROM updated
      `;
      if (!rows.length) return sendJson(res, 404, { error: "Project not found" });
      return sendJson(res, 200, { project: rows[0] });
    }

    if (req.method === "DELETE") {
      const id = typeof req.query.id === "string" ? req.query.id : "";
      if (!/^[0-9a-f-]{36}$/i.test(id)) return sendJson(res, 400, { error: "Invalid project id" });
      const rows = await sql`
        WITH deleted AS (
          DELETE FROM projects WHERE id = ${id} RETURNING id
        ),
        logged AS (
          INSERT INTO admin_audit_log (event_type, project_id)
          SELECT 'project.deleted', id FROM deleted
        )
        SELECT id FROM deleted
      `;
      if (!rows.length) return sendJson(res, 404, { error: "Project not found" });
      return sendJson(res, 200, { deleted: true });
    }

    return methodNotAllowed(res, ["GET", "POST", "PUT", "DELETE"]);
  } catch (error) {
    if (error.code === "23505") {
      return sendJson(res, 409, { error: "A project with this slug already exists" });
    }
    console.error("Admin projects API failed:", error.message);
    return sendJson(res, error.statusCode || 500, {
      error: error.statusCode ? error.message : "Unable to process project request",
    });
  }
}
