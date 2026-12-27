const grid = document.querySelector("#portfolioGrid");
const filterBar = document.querySelector("#filterBar");
const count = document.querySelector("#resultCount");
const errorMessage = document.querySelector("#loadError");
const themeButton = document.querySelector("#themeBtn");
const themeIcon = document.querySelector("#themeIcon");

const allowedThemes = new Set(["pb-1", "pb-2", "pb-3", "pb-4", "pb-5", "pb-6"]);
const state = { projects: [], filter: "all" };

function setTheme(theme) {
  const safeTheme = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = safeTheme;
  themeIcon.className = safeTheme === "dark" ? "ri-moon-line" : "ri-sun-line";
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function renderProjects() {
  const visible = state.projects.filter((project) =>
    state.filter === "all" || project.category === state.filter
  );
  grid.replaceChildren();
  grid.setAttribute("aria-busy", "false");
  count.textContent = `${visible.length} ${visible.length === 1 ? "проект" : "проектов"}`;

  if (!visible.length) {
    grid.append(createElement("p", "portfolio-status", "В этой категории пока нет опубликованных проектов."));
    return;
  }

  const allowLarge = state.filter === "all" && (visible.length + 2) % 3 === 0;
  visible.forEach((project, index) => {
    const link = createElement("a", "portfolio-item");
    link.href = `./project.html?slug=${encodeURIComponent(project.slug)}`;
    link.setAttribute("aria-label", `Открыть проект: ${project.name}`);
    if (allowLarge && (index === 0 || index === 3)) link.classList.add("large");

    const theme = allowedThemes.has(project.visual_theme) ? project.visual_theme : "pb-1";
    const background = createElement("div", `pf-bg ${theme}`);
    background.setAttribute("aria-hidden", "true");
    background.append(createElement("div", "pf-grid"));

    const info = createElement("div", "pf-info");
    info.append(
      createElement("div", "pf-cat", Array.isArray(project.tags) ? project.tags.join(" · ") : ""),
      createElement("h2", "pf-name", project.name),
      createElement("p", "pf-description", project.subtitle || "")
    );

    const hover = createElement("span", "pf-hover");
    hover.setAttribute("aria-hidden", "true");
    hover.append(createElement("span", "pf-hover-btn", "Смотреть"));

    link.append(background, info, hover);
    grid.append(link);
  });
}

async function loadProjects() {
  grid.setAttribute("aria-busy", "true");
  errorMessage.hidden = true;
  try {
    const response = await fetch("/api/projects", {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "same-origin",
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "Не удалось загрузить проекты.");
    if (!Array.isArray(payload.projects)) throw new Error("Сервер вернул некорректный список проектов.");
    state.projects = payload.projects.filter((project) =>
      project && typeof project.slug === "string" && typeof project.name === "string"
    );
    renderProjects();
  } catch (error) {
    grid.setAttribute("aria-busy", "false");
    grid.replaceChildren(createElement("p", "portfolio-status", "Не удалось загрузить портфолио."));
    errorMessage.hidden = false;
    errorMessage.textContent = error instanceof Error ? error.message : "Проверьте соединение и повторите попытку.";
    const retry = createElement("button", "btn btn-secondary", "Повторить");
    retry.type = "button";
    retry.addEventListener("click", loadProjects);
    errorMessage.append(" ", retry);
  }
}

filterBar.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-filter]");
  if (!button) return;
  state.filter = button.dataset.filter;
  filterBar.querySelectorAll("button[data-filter]").forEach((item) => {
    const active = item === button;
    item.classList.toggle("active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  renderProjects();
});

const storedTheme = (() => {
  try { return localStorage.getItem("ms_theme"); } catch { return null; }
})();
setTheme(storedTheme || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));
themeButton.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(next);
  try { localStorage.setItem("ms_theme", next); } catch {}
});

const nav = document.querySelector("#mainNav");
const updateNav = () => nav.classList.toggle("scrolled", window.scrollY > 40);
window.addEventListener("scroll", updateNav, { passive: true });
updateNav();
document.querySelector("#year").textContent = String(new Date().getFullYear());

loadProjects();
