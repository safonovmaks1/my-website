const root = document.querySelector("#projectRoot");
const errorPanel = document.querySelector("#projectError");
const themeButton = document.querySelector("#themeBtn");
const themeIcon = document.querySelector("#themeIcon");
const safeThemes = new Set(["pb-1", "pb-2", "pb-3", "pb-4", "pb-5", "pb-6"]);

function setTheme(theme) {
  const value = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = value;
  themeIcon.className = value === "dark" ? "ri-moon-line" : "ri-sun-line";
}
const savedTheme = (() => { try { return localStorage.getItem("ms_theme"); } catch { return null; } })();
setTheme(savedTheme || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));
themeButton.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(next);
  try { localStorage.setItem("ms_theme", next); } catch {}
});

const nav = document.querySelector("#mainNav");
window.addEventListener("scroll", () => nav.classList.toggle("scrolled", window.scrollY > 40), { passive: true });
document.querySelector("#year").textContent = String(new Date().getFullYear());

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderProject(project) {
  document.title = `${project.name} — Maks Safonov`;
  document.querySelector('meta[name="description"]').content =
    (project.subtitle || project.description || `Проект ${project.name} из портфолио Maks Safonov.`).slice(0, 300);
  document.querySelector('meta[property="og:title"]').content = document.title;
  document.querySelector('meta[property="og:description"]').content =
    (project.subtitle || project.description || "Проект из портфолио Maks Safonov.").slice(0, 300);

  const hero = element("section", "proj-head");
  const background = element("div", `proj-bg ${safeThemes.has(project.visual_theme) ? project.visual_theme : "pb-1"}`);
  background.setAttribute("aria-hidden", "true");
  background.append(element("div", "pf-grid"));
  const content = element("div", "container proj-cnt");
  const back = element("a", "proj-back", "← Все проекты");
  back.href = "./portfolio.html";
  const category = element("p", "pf-cat", `${Array.isArray(project.tags) ? project.tags.join(" · ") : ""} · ${project.category === "frontend" ? "Frontend" : "Live Production"}`);
  const title = element("h1", "proj-title", project.name);
  const subtitle = element("p", "proj-description", project.subtitle || "");
  content.append(back, category, title, subtitle);
  if (project.url) {
    const external = element("a", "btn btn-primary", "Открыть проект ↗");
    external.href = project.url;
    external.target = "_blank";
    external.rel = "noopener noreferrer";
    external.style.marginTop = "1.5rem";
    content.append(external);
  }
  background.append(content);
  hero.append(background);

  const details = element("section", "container project-details");
  const description = element("div", "project-description");
  const paragraphs = String(project.description || "").split(/\n{2,}/).filter(Boolean);
  (paragraphs.length ? paragraphs : [project.subtitle || "Подробное описание проекта пока не добавлено."])
    .forEach((paragraph) => description.append(element("p", "", paragraph)));
  details.append(description);

  root.replaceChildren(hero, details);
  root.setAttribute("aria-busy", "false");
}

async function init() {
  const slug = new URLSearchParams(window.location.search).get("slug") || "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    root.hidden = true; errorPanel.hidden = false; return;
  }
  try {
    const response = await fetch(`/api/projects/${encodeURIComponent(slug)}`, {
      headers: { Accept: "application/json" }, credentials: "same-origin",
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.project) throw new Error("Project unavailable");
    renderProject(payload.project);
  } catch {
    root.hidden = true;
    errorPanel.hidden = false;
  }
}
init();
