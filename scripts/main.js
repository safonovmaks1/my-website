
      const DEF = [
        {
          id: "1",
          name: "E-commerce Platform",
          sub: "Интернет-магазин с каталогом, корзиной и оплатой",
          desc: "Полноценный интернет-магазин на Next.js с серверным рендерингом, оптимизацией изображений и интеграцией платёжной системы. TypeScript, Stripe, Prisma.",
          tags: "Frontend · React · Next.js",
          cat: "frontend",
          url: "",
          color: "pb-1",
        },
        {
          id: "2",
          name: "Arena Tour Setup",
          sub: "Playback-система для стадионного тура",
          desc: "Разработка и настройка многоканальной playback-системы для живых выступлений на аренах. MIDI-синхронизация, IEM-мониторинг, резервирование.",
          tags: "Live Production · Playback",
          cat: "live",
          url: "",
          color: "pb-5",
        },
        {
          id: "3",
          name: "Dashboard UI",
          sub: "Аналитическая панель с графиками и фильтрами",
          desc: "React-приложение с real-time графиками, фильтрацией данных и экспортом отчётов. TypeScript, recharts, React Query, Material UI.",
          tags: "Frontend · React",
          cat: "frontend",
          url: "",
          color: "pb-2",
        },
        {
          id: "4",
          name: "Festival Stage",
          sub: "Многоканальный playback для фестивального выступления",
          desc: "Компактный и надёжный сетап для выступления на открытом воздухе. Резервирование сигналов, мониторинг по IEM, настройка под специфику open-air.",
          tags: "Live Production · MIDI",
          cat: "live",
          url: "",
          color: "pb-4",
        },
        {
          id: "5",
          name: "Landing Page",
          sub: "Лендинг для музыкального лейбла",
          desc: "Одностраничный сайт с CSS-анимациями, видео-хиро и формой бронирования. Сверстан по Figma-макету, полный адаптив, Core Web Vitals 95+.",
          tags: "Frontend · Вёрстка",
          cat: "frontend",
          url: "",
          color: "pb-3",
        },
        {
          id: "6",
          name: "Club Setup",
          sub: "Компактная playback-система для клубных выступлений",
          desc: "Минималистичный сетап на базе MacBook + Focusrite. Быстрая развёртка за 20 минут, надёжность 100%, синхронизация по клику.",
          tags: "Live Production",
          cat: "live",
          url: "",
          color: "pb-6",
        },
      ];
      let projectItems = [...DEF];
      const getItems = () => projectItems;

      function normalizeProject(item) {
        return {
          id: String(item.id),
          slug: item.slug || "",
          name: item.name || "",
          sub: item.subtitle || "",
          desc: item.description || "",
          tags: Array.isArray(item.tags) ? item.tags.join(" · ") : (item.tags || ""),
          cat: item.category || "frontend",
          url: item.url || "",
          color: item.visual_theme || "pb-1",
          featured: Boolean(item.featured),
          published: Boolean(item.published),
          sort_order: Number(item.sort_order || 0),
        };
      }

      async function apiRequest(path, options = {}) {
        const response = await fetch(path, {
          credentials: "same-origin",
          ...options,
          headers: {
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...(options.headers || {}),
          },
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "Не удалось выполнить запрос");
        return payload;
      }

      async function loadProjects(admin = false) {
        const payload = await apiRequest(admin ? "/api/admin/projects" : "/api/projects");
        projectItems = Array.isArray(payload.projects) ? payload.projects.map(normalizeProject) : [];
        return projectItems;
      }

      function slugify(value) {
        const transliteration = {
          а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo",
          ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m",
          н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u",
          ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch",
          ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
        };
        return Array.from(String(value).toLowerCase(), (char) => transliteration[char] ?? char)
          .join("")
          .normalize("NFKD")
          .replace(/[\\u0300-\\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
      }

      function toApiProject(item, previous = {}) {
        const slug = previous.slug || item.slug || slugify(item.name);
        return {
          slug,
          name: item.name,
          subtitle: item.sub || "",
          description: item.desc || "",
          tags: String(item.tags || "").split(/[·,]/).map((tag) => tag.trim()).filter(Boolean),
          category: item.cat || "frontend",
          url: item.url || "",
          visual_theme: item.color || "pb-1",
          featured: Boolean(previous.featured),
          published: previous.published ?? true,
          sort_order: Number(previous.sort_order ?? projectItems.length),
        };
      }

      const addItem = async (item) => {
        const payload = await apiRequest("/api/admin/projects", {
          method: "POST",
          body: JSON.stringify(toApiProject(item)),
        });
        projectItems = [...projectItems, normalizeProject(payload.project)];
        return projectItems;
      };

      const deleteItem = async (id) => {
        await apiRequest("/api/admin/projects?id=" + encodeURIComponent(id), { method: "DELETE" });
        projectItems = projectItems.filter((item) => item.id !== id);
        return projectItems;
      };

      const updateItem = async (id, item) => {
        const previous = projectItems.find((entry) => entry.id === id);
        if (!previous) throw new Error("Проект не найден");
        const payload = await apiRequest("/api/admin/projects?id=" + encodeURIComponent(id), {
          method: "PUT",
          body: JSON.stringify(toApiProject(item, previous)),
        });
        projectItems = projectItems.map((entry) => entry.id === id ? normalizeProject(payload.project) : entry);
        return projectItems;
      };

      let adminAuthenticated = false;
      const isAuth = () => adminAuthenticated;

      const doLogin = async (username, password) => {
        try {
          await apiRequest("/api/admin/login", {
            method: "POST",
            body: JSON.stringify({ username, password }),
          });
          adminAuthenticated = true;
          return true;
        } catch {
          adminAuthenticated = false;
          return false;
        }
      };

      const doLogout = async () => {
        try {
          await apiRequest("/api/admin/logout", { method: "POST" });
        } catch {
          // Серверная сессия может уже истечь; локальное состояние всё равно закрываем.
        } finally {
          adminAuthenticated = false;
        }
      };

      async function restoreAdminSession() {
        try {
          await apiRequest("/api/admin/session");
          adminAuthenticated = true;
        } catch {
          adminAuthenticated = false;
        }
        syncAdminLink();
      }

      const themeIcon = document.getElementById("themeIcon");
      function applyTheme(t) {
        document.documentElement.dataset.theme = t;
        themeIcon.className = t === "dark" ? "ri-moon-line" : "ri-sun-line";
      }
      (() => {
        let saved = null;
        try {
          saved = localStorage.getItem("ms_theme");
        } catch {}
        const pref = window.matchMedia("(prefers-color-scheme:light)").matches
          ? "light"
          : "dark";
        applyTheme(saved === "light" || saved === "dark" ? saved : pref);
      })();
      document.getElementById("themeBtn").addEventListener("click", () => {
        const t =
          document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        applyTheme(t);
        try {
          localStorage.setItem("ms_theme", t);
        } catch {}
      });

      // Кастомный курсор только для fine pointer
      const canUseCustomCursor =
        window.matchMedia("(pointer: fine) and (hover: hover)").matches &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (canUseCustomCursor) {
        document.body.classList.add("custom-cursor-active");
        const cursor = document.getElementById("cursor");
        const ring = document.getElementById("cursorRing");
        let mx = -100,
          my = -100,
          rx = -100,
          ry = -100,
          rafId = null;
        cursor.style.transform = ring.style.transform = "translate3d(-100px, -100px, 0)";
        let seen = false;
        document.addEventListener(
          "mousemove",
          (e) => {
            mx = e.clientX;
            my = e.clientY;
            if (!seen) {
              seen = true;
              rx = mx;
              ry = my;
              cursor.classList.add("is-visible");
              ring.classList.add("is-visible");
            }
            cursor.style.transform = `translate3d(${mx - 4}px, ${my - 4}px, 0)`;
            if (!rafId) rafId = requestAnimationFrame(stepRing);
          },
          { passive: true },
        );
        document.documentElement.addEventListener("mouseleave", () => {
          seen = false;
          cursor.classList.remove("is-visible");
          ring.classList.remove("is-visible");
        });
        document.addEventListener("mouseover", (e) =>
          ring.classList.toggle("is-hover", !!e.target.closest("a, button, .portfolio-item")),
        );
        function stepRing() {
          rx += (mx - rx) * 0.16;
          ry += (my - ry) * 0.16;
          ring.style.transform = `translate3d(${rx - 16}px, ${ry - 16}px, 0)`;
          if (Math.abs(mx - rx) > 0.2 || Math.abs(my - ry) > 0.2) {
            rafId = requestAnimationFrame(stepRing);
          } else {
            rafId = null;
          }
        }
      }

      const mainNav = document.getElementById("mainNav");
      // оверлей-страницы скроллятся сами (не window): блюр должен работать и там
      document.querySelectorAll(".page").forEach((pg) =>
        pg.addEventListener("scroll", () => mainNav.classList.toggle("scrolled", pg.scrollTop > 40), { passive: true }),
      );
      window.addEventListener(
        "scroll",
        () => mainNav.classList.toggle("scrolled", window.scrollY > 40),
        {
          passive: true,
        },
      );

      const burger = document.getElementById("burger");
      const mobileNav = document.getElementById("mobileNav");
      const burgerIcon = document.getElementById("burgerIcon");
      let menuOpen = false;
      function setMenu(open) {
        menuOpen = open;
        mobileNav.classList.toggle("open", open);
        document.body.style.overflow = open ? "hidden" : "";
        burgerIcon.className = open ? "ri-close-line" : "ri-menu-line";
        burger.setAttribute("aria-expanded", String(open));
        mainNav.classList.toggle("menu-open", open);
        if (open) {
          document.documentElement.style.setProperty("--nav-h", mainNav.offsetHeight + "px");
          mobileNav.querySelector(".link")?.focus();
        } else if (
          document.activeElement &&
          mobileNav.contains(document.activeElement)
        ) {
          burger.focus();
        }
      }
      const openMenu = () => setMenu(true);
      const closeMenu = () => setMenu(false);
      burger.addEventListener("click", () =>
        menuOpen ? closeMenu() : openMenu(),
      );
      mobileNav.addEventListener("click", (e) => {
        if (e.target === mobileNav) closeMenu();
      });
      document
        .querySelectorAll(".navigation .link, .navigation .link-minor")
        .forEach((a) => a.addEventListener("click", closeMenu));
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && menuOpen) closeMenu();
      });

      const landing = document.getElementById("landingContent");
      let curPage = "home";
      function markPageLink(id) {
        document.querySelectorAll(".menu a[data-nav]").forEach((a) =>
          a.classList.toggle("active", a.dataset.nav === id || (id === "project" && a.dataset.nav === "portfolio")),
        );
      }
      function showPage(id) {
        mainNav.classList.remove("scrolled");
        markPageLink(id);
        document
          .querySelectorAll(".page")
          .forEach((p) => p.classList.remove("active"));
        if (id === "home") {
          landing.style.display = "";
          curPage = "home";
          document.title = "Maks Safonov — Frontend & Live Production";
          window.scrollTo(0, 0);
          return;
        }
        if (id === "admin" && !isAuth()) {
          id = "login";
        }
        const page = document.getElementById("page-" + id);
        if (!page) {
          showPage("404");
          return;
        }
        landing.style.display = "none";
        page.classList.add("active");
        page.scrollTop = 0;
        curPage = id;
        window.scrollTo(0, 0);
        if (id === "portfolio") {
          const activeFilter =
            document.querySelector("#filterBar .btn-filter.active")?.dataset
              .filter || "all";
          renderPortfolio(activeFilter);
          document.title = "Портфолио — Maks Safonov";
        }
        if (id === "admin") {
          document.title = "Admin — Maks Safonov";
          syncAdminLink();
          loadProjects(true)
            .then(() => renderAdmin())
            .catch(() => toast("Не удалось загрузить проекты из Admin API"));
        }
        if (id === "login") {
          document.title = "Вход — Maks Safonov";
        }
        if (id === "404") {
          document.title = "404 — Maks Safonov";
        }
      }
      document.addEventListener("click", (e) => {
        const el = e.target.closest("[data-nav]");
        if (!el) return;
        e.preventDefault();
        closeMenu();
        showPage(el.dataset.nav);
      });
      document.querySelectorAll("[data-scroll]").forEach((a) => {
        a.addEventListener("click", (e) => {
          e.preventDefault();
          closeMenu();
          const targetId = a.dataset.scroll;
          if (curPage !== "home") {
            showPage("home");
            setTimeout(() => {
              const t = document.getElementById(targetId);
              t && t.scrollIntoView({ behavior: "smooth" });
            }, 80);
          } else {
            const t = document.getElementById(targetId);
            t && t.scrollIntoView({ behavior: "smooth" });
          }
        });
      });
      function syncAdminLink() {
        const el = document.getElementById("adminNavLink");
        if (!el) return;
        if (isAuth()) {
          el.dataset.nav = "admin";
          el.textContent = "Admin ✓";
        } else {
          el.dataset.nav = "login";
          el.textContent = "Admin";
        }
      }
      syncAdminLink();

      const btt = document.getElementById("backToTop");
      window.addEventListener(
        "scroll",
        () => btt.classList.toggle("visible", window.scrollY > 400),
        { passive: true },
      );
      document
        .querySelectorAll(".page")
        .forEach((p) =>
          p.addEventListener(
            "scroll",
            () => btt.classList.toggle("visible", p.scrollTop > 400),
            { passive: true },
          ),
        );
      btt.addEventListener("click", () => {
        if (curPage === "home") window.scrollTo({ top: 0, behavior: "smooth" });
        else {
          const p = document.getElementById("page-" + curPage);
          if (p) p.scrollTop = 0;
        }
      });

      const toastEl = document.getElementById("toast");
      let toastT;
      function toast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add("open");
        clearTimeout(toastT);
        toastT = setTimeout(() => toastEl.classList.remove("open"), 2500);
      }

      // Оптимизированный Hero Canvas (только при наведении на fine pointer)
      const heroSec = document.getElementById("hero");
      const cvs = document.getElementById("heroCanvas");
      const ctx = cvs.getContext("2d");
      const CELL = 60;
      let hx = -9999,
        hy = -9999,
        hue = 180,
        canvasRaf = null;
      function rCvs() {
        if (!window.matchMedia("(pointer: fine) and (hover: hover)").matches) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = heroSec.offsetWidth;
        const h = heroSec.offsetHeight;
        cvs.width = Math.floor(w * dpr);
        cvs.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      rCvs();
      new ResizeObserver(rCvs).observe(heroSec);
      if (window.matchMedia("(pointer: fine) and (hover: hover)").matches) {
        heroSec.addEventListener("mousemove", (e) => {
          const r = heroSec.getBoundingClientRect();
          hx = e.clientX - r.left;
          hy = e.clientY - r.top;
          if (!canvasRaf) canvasRaf = requestAnimationFrame(drawG);
        });
        heroSec.addEventListener("mouseleave", () => {
          hx = -9999;
          hy = -9999;
          ctx.clearRect(0, 0, heroSec.offsetWidth, heroSec.offsetHeight);
          if (canvasRaf) {
            cancelAnimationFrame(canvasRaf);
            canvasRaf = null;
          }
        });
      }
      function drawG() {
        const w = heroSec.offsetWidth;
        const h = heroSec.offsetHeight;
        ctx.clearRect(0, 0, w, h);
        hue = (hue + 0.5) % 360;
        const cols = Math.ceil(w / CELL) + 1;
        const rows = Math.ceil(h / CELL) + 1;
        let anyDrawn = false;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cx = c * CELL;
            const cy = r * CELL;
            const dist = Math.hypot(hx - (cx + CELL / 2), hy - (cy + CELL / 2));
            const s = Math.max(0, 1 - dist / 180);
            if (s > 0.01) {
              anyDrawn = true;
              const ch = 185 + (((hue + c * 8 + r * 5) % 60) - 30);
              ctx.fillStyle = `hsla(${ch},80%,75%,${s * 0.12})`;
              ctx.fillRect(cx, cy, CELL, CELL);
              ctx.strokeStyle = `hsla(${ch},90%,80%,${s * 0.35})`;
              ctx.lineWidth = s * 1.5;
              ctx.strokeRect(cx + 0.5, cy + 0.5, CELL - 1, CELL - 1);
            }
          }
        }
        if (anyDrawn && hx > -9000) {
          canvasRaf = requestAnimationFrame(drawG);
        } else {
          canvasRaf = null;
        }
      }

      const revObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e, i) => {
            if (e.isIntersecting) {
              setTimeout(() => e.target.classList.add("visible"), i * 70);
              revObs.unobserve(e.target);
            }
          });
        },
        { threshold: 0.1 },
      );
      document.querySelectorAll(".reveal").forEach((el) => revObs.observe(el));

      const esc = (s) =>
        String(s || "").replace(
          /[&<>"']/g,
          (c) =>
            ({
              "&": "&amp;",
              "<": "&lt;",
              ">": "&gt;",
              '"': "&quot;",
              "'": "&#39;",
            })[c],
        );

      function renderPortfolio(filter = "all", target = "portfolioGrid", limit = 0) {
        const grid = document.getElementById(target);
        let items = getItems();
        if (filter !== "all") items = items.filter((i) => i.cat === filter);
        if (limit) items = items.slice(0, limit);
        if (!items.length) {
          grid.innerHTML =
            "<div style=\"padding:3rem;text-align:center;font-family:'DM Mono',monospace;font-size:.75rem;color:var(--muted2);grid-column:1/-1\">Проектов пока нет</div>";
          return;
        }
        // Делаем широкие карточки только в режиме "Все", если общее число слотов кратно 3 (n + 2 широких слота => n + 2 % 3 === 0)
        const allowLarge = filter === "all" && (items.length + 2) % 3 === 0;
        grid.innerHTML = items
          .map((item, idx) => {
            const w = allowLarge && (idx === 0 || idx === 3) ? "large" : "";
            return `<div class="portfolio-item ${w}" data-cat="${esc(item.cat)}">
      <div class="pf-bg ${esc(item.color)}"><div class="pf-grid"></div></div>
      <div class="pf-info"><div class="pf-cat">${esc(item.tags)}</div><div class="pf-name">${esc(item.name)}</div><div class="pf-description">${esc(item.sub)}</div></div>
      <div class="pf-hover"><button type="button" class="pf-hover-btn" data-proj="${esc(item.id)}">Смотреть</button></div>
    </div>`;
          })
          .join("");
        grid.querySelectorAll(".portfolio-item").forEach((card) => {
          card.addEventListener("click", (e) => {
            if (e.target.closest("[data-proj]")) return;
            const id = card.querySelector("[data-proj]")?.dataset.proj;
            if (id) openProject(id);
          });
        });
        grid
          .querySelectorAll("[data-proj]")
          .forEach((b) =>
            b.addEventListener("click", () => openProject(b.dataset.proj)),
          );
      }
      document.getElementById("filterBar").addEventListener("click", (e) => {
        const b = e.target.closest(".btn-filter");
        if (!b) return;
        document.querySelectorAll("#filterBar .btn-filter").forEach((x) => {
          const active = x === b;
          x.classList.toggle("active", active);
          x.setAttribute("aria-selected", String(active));
        });
        renderPortfolio(b.dataset.filter);
      });

      function openProject(id) {
        const items = getItems();
        const idx = items.findIndex((i) => i.id === id);
        const item = items[idx];
        if (!item) {
          showPage("404");
          return;
        }
        const prev = items[idx - 1];
        const next = items[idx + 1];
        document.getElementById("projectContent").innerHTML = `
    <div class="proj-head">
      <div class="proj-bg ${esc(item.color)}"><div class="pf-grid"></div></div>
      <div class="container proj-cnt">
        <button type="button" class="proj-back" data-nav="portfolio"><i class="ri-arrow-left-line" aria-hidden="true"></i> Все проекты</button>
        <div class="pf-cat" style="margin:.4rem 0">${esc(item.tags)} · ${item.cat === "frontend" ? "Frontend" : "Live Production"}</div>
        <h1 class="proj-title">${esc(item.name)}</h1>
        <p class="proj-description">${esc(item.sub)}</p>
        ${item.url ? `<a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="margin-top:1.5rem">Открыть проект <i class="ri-arrow-right-up-line" aria-hidden="true"></i></a>` : ""}
      </div>
    </div>
    <div class="container">
      <div class="proj-body">
        <div>
          <div class="section-head" style="margin-bottom:1.5rem"><span class="section-num">01</span><h2 class="section-title" style="font-size:clamp(1.8rem,4vw,3rem)">О проекте</h2><div class="section-line"></div></div>
          <div class="proj-text">${(item.desc || item.sub)
            .split("\n")
            .map((p) => `<p>${esc(p)}</p>`)
            .join("")}</div>
        </div>
        <div class="proj-info">
          <div class="proj-info-item"><span class="proj-info-label">Категория</span><span class="proj-info-value">${item.cat === "frontend" ? "Frontend" : "Live Production"}</span></div>
          <div class="proj-info-item"><span class="proj-info-label">Технологии</span><span class="proj-info-value">${esc(item.tags)}</span></div>
          ${item.url ? `<div class="proj-info-item"><span class="proj-info-label">Ссылка</span><span class="proj-info-value"><a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.url)}</a></span></div>` : ""}
        </div>
      </div>
      <div class="proj-pager">
        ${prev ? `<button type="button" class="proj-pager-link prev" data-proj="${esc(prev.id)}"><span class="proj-pager-dir"><i class="ri-arrow-left-line" aria-hidden="true"></i> Предыдущий</span><span class="proj-pager-name">${esc(prev.name)}</span></button>` : "<div></div>"}
        ${next ? `<button type="button" class="proj-pager-link next" data-proj="${esc(next.id)}"><span class="proj-pager-dir">Следующий <i class="ri-arrow-right-line" aria-hidden="true"></i></span><span class="proj-pager-name">${esc(next.name)}</span></button>` : "<div></div>"}
      </div>
      <div style="height:3rem"></div>
    </div>`;
        document
          .querySelectorAll("[data-proj]")
          .forEach((b) =>
            b.addEventListener("click", () => openProject(b.dataset.proj)),
          );
        showPage("project");
        document.title = item.name + " — Maks Safonov";
        document.getElementById("page-project").scrollTop = 0;
      }

      document
        .getElementById("pwToggle")
        .addEventListener("click", function () {
          const inp = document.getElementById("fPass");
          inp.type = inp.type === "password" ? "text" : "password";
          this.innerHTML =
            inp.type === "text"
              ? '<i class="ri-eye-off-line" aria-hidden="true"></i>'
              : '<i class="ri-eye-line" aria-hidden="true"></i>';
          this.setAttribute(
            "aria-label",
            inp.type === "text" ? "Скрыть пароль" : "Показать пароль",
          );
        });
      document.getElementById("loginForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const l = document.getElementById("fLogin").value.trim();
        const p = document.getElementById("fPass").value;
        const err = document.getElementById("loginError");
        err.textContent = "";
        if (await doLogin(l, p)) {
          document.getElementById("fPass").value = "";
          try {
            await loadProjects(true);
            syncAdminLink();
            showPage("admin");
            toast("Добро пожаловать!");
          } catch {
            adminAuthenticated = false;
            syncAdminLink();
            err.textContent = "Сервис управления временно недоступен";
          }
        } else {
          err.textContent = "Неверный логин или пароль";
          document.getElementById("fPass").value = "";
        }
      });

      const COLORS = ["pb-1", "pb-2", "pb-3", "pb-4", "pb-5", "pb-6"];
      let selColor = "pb-1",
        editingId = null;
      const swWrap = document.getElementById("colorSwatches");
      COLORS.forEach((c, idx) => {
        const sw = document.createElement("button");
        sw.type = "button";
        sw.className = `color-swatch ${c}`;
        sw.dataset.c = c;
        sw.setAttribute("role", "radio");
        sw.setAttribute("aria-label", `Градиент ${idx + 1}`);
        const selected = c === selColor;
        if (selected) sw.classList.add("selected");
        sw.setAttribute("aria-checked", String(selected));
        sw.addEventListener("click", () => {
          selColor = c;
          swWrap.querySelectorAll(".color-swatch").forEach((s) => {
            const isSel = s.dataset.c === c;
            s.classList.toggle("selected", isSel);
            s.setAttribute("aria-checked", String(isSel));
          });
        });
        swWrap.appendChild(sw);
      });

      function syncSwatches() {
        swWrap.querySelectorAll(".color-swatch").forEach((s) => {
          const isSel = s.dataset.c === selColor;
          s.classList.toggle("selected", isSel);
          s.setAttribute("aria-checked", String(isSel));
        });
      }

      function renderAdmin() {
        const items = getItems();
        document.getElementById("adminCount").textContent = items.length;
        const listEl = document.getElementById("adminItems");
        if (!items.length) {
          listEl.innerHTML = '<div class="admin-empty">Проектов пока нет</div>';
          return;
        }
        listEl.innerHTML = items
          .map(
            (item) => `
    <div class="admin-item">
      <div class="admin-item-bar ${esc(item.color)}"></div>
      <div class="admin-item-info"><div class="admin-item-name">${esc(item.name)}</div><div class="admin-item-meta">${esc(item.tags)} · ${item.cat === "frontend" ? "Frontend" : "Live"}</div></div>
      <div class="admin-item-btns">
        <button type="button" class="btn-admin" data-edit="${esc(item.id)}">Изменить</button>
        <button type="button" class="btn-admin danger" data-del="${esc(item.id)}">Удалить</button>
      </div>
    </div>`,
          )
          .join("");
        listEl.querySelectorAll("[data-del]").forEach((b) =>
          b.addEventListener("click", async () => {
            if (!confirm("Удалить проект?")) return;
            try {
              if (editingId === b.dataset.del) resetAdminForm();
              await deleteItem(b.dataset.del);
              renderAdmin();
              toast("Проект удалён");
            } catch (error) {
              toast(error.message || "Не удалось удалить проект");
            }
          }),
        );
        listEl.querySelectorAll("[data-edit]").forEach((b) =>
          b.addEventListener("click", () => {
            const item = getItems().find((i) => i.id === b.dataset.edit);
            if (!item) return;
            editingId = item.id;
            document.getElementById("aName").value = item.name || "";
            document.getElementById("aSub").value = item.sub || "";
            document.getElementById("aDesc").value = item.desc || "";
            document.getElementById("aTags").value = item.tags || "";
            document.getElementById("aUrl").value = item.url || "";
            document.getElementById("aCat").value = item.cat || "frontend";
            selColor = item.color || "pb-1";
            syncSwatches();
            document.getElementById("submitBtn").textContent = "Сохранить";
            document.getElementById("formHeading").textContent =
              "Редактировать проект";
            document.getElementById("cancelBtn").style.display = "";
            document
              .getElementById("adminForm")
              .scrollIntoView({ behavior: "smooth", block: "start" });
          }),
        );
      }

      function resetAdminForm() {
        editingId = null;
        document.getElementById("adminForm").reset();
        selColor = "pb-1";
        syncSwatches();
        document.getElementById("submitBtn").textContent = "Добавить";
        document.getElementById("formHeading").textContent = "Новый проект";
        document.getElementById("cancelBtn").style.display = "none";
      }
      document
        .getElementById("cancelBtn")
        .addEventListener("click", resetAdminForm);
      document.getElementById("adminForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const data = {
          name: document.getElementById("aName").value.trim(),
          sub: document.getElementById("aSub").value.trim(),
          desc: document.getElementById("aDesc").value.trim(),
          tags: document.getElementById("aTags").value.trim(),
          url: document.getElementById("aUrl").value.trim(),
          cat: document.getElementById("aCat").value,
          color: selColor,
        };
        if (!data.name) return;
        try {
          if (editingId) {
            await updateItem(editingId, data);
            toast("Проект обновлён");
          } else {
            await addItem(data);
            toast("Проект добавлен");
          }
          resetAdminForm();
          renderAdmin();
        } catch (error) {
          toast(error.message || "Не удалось сохранить проект");
        }
      });
      document.getElementById("logoutBtn").addEventListener("click", async () => {
        await doLogout();
        syncAdminLink();
        showPage("home");
        toast("Вы вышли из Admin");
      });

      loadProjects(false)
        .catch(() => {
          // До подключения БД публичная страница использует локальные демо-данные.
        })
        .finally(() => renderPortfolio("all", "homeGrid", 3));

      restoreAdminSession();

      // ══ ACTIVE MENU ON SCROLL ══
      const navLinks = Array.from(
        document.querySelectorAll(".menu a[data-scroll]"),
      );
      const scrollSections = navLinks
        .map((link) => ({
          link,
          el: document.getElementById(link.dataset.scroll),
        }))
        .filter((item) => item.el);

      function setActiveNavLink(targetId) {
        navLinks.forEach((a) => {
          const isMatch = Boolean(targetId) && a.dataset.scroll === targetId;
          a.classList.toggle("active", isMatch);
          if (isMatch) {
            a.setAttribute("aria-current", "page");
          } else {
            a.removeAttribute("aria-current");
          }
        });
      }

      function updateActiveNavOnScroll() {
        if (typeof curPage !== "undefined" && curPage !== "home") {
          setActiveNavLink(null);
          return;
        }

        const offset = (mainNav ? mainNav.offsetHeight : 72) + 40;
        const nearBottom =
          window.scrollY + window.innerHeight >=
          document.documentElement.scrollHeight - 40;

        if (nearBottom && scrollSections.length) {
          setActiveNavLink(scrollSections[scrollSections.length - 1].el.id);
          return;
        }

        let currentId = null;
        for (const { el } of scrollSections) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= offset) {
            currentId = el.id;
          }
        }

        setActiveNavLink(currentId);
      }

      let scrollSpyTicking = false;
      function scheduleScrollSpy() {
        if (scrollSpyTicking) return;
        scrollSpyTicking = true;
        requestAnimationFrame(() => {
          updateActiveNavOnScroll();
          scrollSpyTicking = false;
        });
      }

      window.addEventListener("scroll", scheduleScrollSpy, { passive: true });
      window.addEventListener("resize", scheduleScrollSpy, { passive: true });
      updateActiveNavOnScroll();
    