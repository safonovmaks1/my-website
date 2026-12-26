const $ = (selector) => document.querySelector(selector);
const api = async (path, options = {}) => {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Не удалось выполнить запрос");
  return data;
};

const loginPanel = $("#loginPanel");
const adminPanel = $("#adminPanel");
const loginForm = $("#loginForm");
const projectForm = $("#projectForm");
const projectList = $("#projectList");
const status = $("#statusMessage");
const errorLogin = $("#loginError");
const errorForm = $("#formError");
let projects = [];

function announce(message) { status.textContent = message; }
function slugify(value) {
  const map = { а:"a", б:"b", в:"v", г:"g", д:"d", е:"e", ё:"yo", ж:"zh", з:"z", и:"i", й:"y", к:"k", л:"l", м:"m", н:"n", о:"o", п:"p", р:"r", с:"s", т:"t", у:"u", ф:"f", х:"kh", ц:"ts", ч:"ch", ш:"sh", щ:"shch", ъ:"", ы:"y", ь:"", э:"e", ю:"yu", я:"ya" };
  return Array.from(String(value).toLowerCase(), (char) => map[char] ?? char)
    .join("").normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120);
}
function resetForm() {
  projectForm.reset();
  $("#projectId").value = "";
  $("#formTitle").textContent = "Новый проект";
  $("#saveBtn").textContent = "Сохранить";
  errorForm.textContent = "";
}

function renderProjects() {
  projectList.replaceChildren();
  if (!projects.length) {
    const empty = document.createElement("p");
    empty.textContent = "Проектов пока нет.";
    projectList.append(empty);
    return;
  }
  const list = document.createElement("ul");
  list.className = "admin-list";
  for (const project of projects) {
    const item = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = project.name;
    const details = document.createElement("p");
    details.textContent = project.subtitle || project.category;
    const edit = document.createElement("button");
    edit.type = "button"; edit.className = "btn btn-secondary"; edit.textContent = "Изменить";
    edit.addEventListener("click", () => {
      $("#projectId").value = project.id;
      $("#name").value = project.name || "";
      $("#subtitle").value = project.subtitle || "";
      $("#description").value = project.description || "";
      $("#tags").value = Array.isArray(project.tags) ? project.tags.join(", ") : "";
      $("#category").value = project.category || "frontend";
      $("#url").value = project.url || "";
      $("#visualTheme").value = project.visual_theme || "pb-1";
      $("#formTitle").textContent = "Редактирование проекта";
      $("#saveBtn").textContent = "Сохранить изменения";
      $("#name").focus();
    });
    const remove = document.createElement("button");
    remove.type = "button"; remove.className = "btn btn-secondary"; remove.textContent = "Удалить";
    remove.addEventListener("click", async () => {
      if (!window.confirm(`Удалить проект «${project.name}»?`)) return;
      try {
        await api("/api/admin/projects?id=" + encodeURIComponent(project.id), { method: "DELETE" });
        await loadProjects(); announce("Проект удалён.");
      } catch (error) { announce(error.message); }
    });
    const actions = document.createElement("div");
    actions.className = "hero-buttons";
    actions.append(edit, remove);
    item.append(title, details, actions);
    list.append(item);
  }
  projectList.append(list);
}

async function loadProjects() {
  const data = await api("/api/admin/projects");
  projects = Array.isArray(data.projects) ? data.projects : [];
  renderProjects();
}

async function showAdmin() {
  loginPanel.hidden = true;
  adminPanel.hidden = false;
  await loadProjects();
}

async function restoreSession() {
  try { await api("/api/admin/session"); await showAdmin(); }
  catch { loginPanel.hidden = false; adminPanel.hidden = true; }
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault(); errorLogin.textContent = "";
  const submit = loginForm.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    await api("/api/admin/login", { method: "POST", body: JSON.stringify({
      username: $("#username").value.trim(), password: $("#password").value,
    }) });
    loginForm.reset(); await showAdmin(); announce("Вход выполнен.");
  } catch (error) { errorLogin.textContent = error.message; }
  finally { submit.disabled = false; }
});

projectForm.addEventListener("submit", async (event) => {
  event.preventDefault(); errorForm.textContent = "";
  const id = $("#projectId").value;
  const payload = {
    name: $("#name").value.trim(), subtitle: $("#subtitle").value.trim(),
    description: $("#description").value.trim(),
    tags: $("#tags").value.split(",").map((tag) => tag.trim()).filter(Boolean),
    category: $("#category").value, url: $("#url").value.trim(),
    visual_theme: $("#visualTheme").value, featured: false,
    published: true, sort_order: id ? (projects.find((item) => item.id === id)?.sort_order ?? projects.length) : projects.length,
  };
  try {
    await api("/api/admin/projects" + (id ? "?id=" + encodeURIComponent(id) : ""), {
      method: id ? "PUT" : "POST", body: JSON.stringify(payload),
    });
    resetForm(); await loadProjects(); announce("Проект сохранён.");
  } catch (error) { errorForm.textContent = error.message; }
});

$("#resetBtn").addEventListener("click", resetForm);
$("#logoutBtn").addEventListener("click", async () => {
  try { await api("/api/admin/logout", { method: "POST" }); }
  finally { adminPanel.hidden = true; loginPanel.hidden = false; announce("Сессия завершена."); }
});

const themeButton = $("#themeBtn");
const themeIcon = $("#themeIcon");
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeIcon.className = theme === "dark" ? "ri-moon-line" : "ri-sun-line";
}
let theme = localStorage.getItem("ms_theme");
setTheme(theme === "light" || theme === "dark" ? theme : "dark");
themeButton.addEventListener("click", () => {
  theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(theme); localStorage.setItem("ms_theme", theme);
});
$("#year").textContent = String(new Date().getFullYear());
restoreSession().catch((error) => announce(error.message));
