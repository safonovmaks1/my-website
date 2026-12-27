const STORAGE_KEY = "ms_theme";

function readStoredTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function preferredTheme() {
  return window.matchMedia?.("(prefers-color-scheme: light)")?.matches ? "light" : "dark";
}

export function initTheme() {
  const button = document.querySelector("#themeBtn");
  const icon = document.querySelector("#themeIcon");

  const apply = (theme) => {
    const value = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = value;
    if (icon) icon.className = value === "dark" ? "ri-moon-line" : "ri-sun-line";
  };

  apply(readStoredTheme() || preferredTheme());

  button?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    apply(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Тема продолжает работать в текущей вкладке, даже если хранилище недоступно.
    }
  });

  return apply;
}
