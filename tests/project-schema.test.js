import { describe, expect, it } from "vitest";
import { projectSchema } from "../api/admin/projects.js";

const validProject = {
  slug: "portfolio-project",
  name: "Portfolio project",
  subtitle: "A short summary",
  description: "Project description",
  tags: ["HTML", "SCSS"],
  category: "frontend",
  url: "https://example.com",
  visual_theme: "pb-1",
  featured: false,
  published: true,
  sort_order: 10,
};

describe("projectSchema", () => {
  it("accepts a valid project", () => {
    expect(projectSchema.safeParse(validProject).success).toBe(true);
  });

  it("rejects unsafe URL schemes", () => {
    expect(projectSchema.safeParse({
      ...validProject,
      url: "javascript:alert(1)",
    }).success).toBe(false);
  });

  it("rejects invalid slugs", () => {
    expect(projectSchema.safeParse({
      ...validProject,
      slug: "../admin",
    }).success).toBe(false);
  });

  it("rejects unsupported categories and visual themes", () => {
    expect(projectSchema.safeParse({
      ...validProject,
      category: "other",
    }).success).toBe(false);

    expect(projectSchema.safeParse({
      ...validProject,
      visual_theme: "custom-class",
    }).success).toBe(false);
  });

  it("enforces bounded text fields", () => {
    expect(projectSchema.safeParse({
      ...validProject,
      name: "x".repeat(121),
    }).success).toBe(false);
  });
});
