export function initScrollNavigation(selector = "#mainNav") {
  const nav = document.querySelector(selector);
  if (!nav) return;

  const update = () => nav.classList.toggle("scrolled", window.scrollY > 40);
  window.addEventListener("scroll", update, { passive: true });
  update();
}

export function setCurrentYear(selector = "#year") {
  const target = document.querySelector(selector);
  if (target) target.textContent = String(new Date().getFullYear());
}
