-- PostgreSQL schema for the portfolio CMS.
-- Apply once to the Neon database before enabling the admin API.

CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  subtitle TEXT NOT NULL DEFAULT '' CHECK (char_length(subtitle) <= 240),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 12000),
  tags TEXT[] NOT NULL DEFAULT '{}',
  category TEXT NOT NULL CHECK (category IN ('frontend', 'live')),
  url TEXT NOT NULL DEFAULT '',
  visual_theme TEXT NOT NULL DEFAULT 'pb-1'
    CHECK (visual_theme IN ('pb-1', 'pb-2', 'pb-3', 'pb-4', 'pb-5', 'pb-6')),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS projects_public_order_idx
  ON projects (published, featured DESC, sort_order ASC, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_type TEXT NOT NULL,
  project_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS admin_audit_log_created_at_idx
  ON admin_audit_log (created_at DESC);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS admin_sessions_expiry_idx
  ON admin_sessions (expires_at)
  WHERE revoked_at IS NULL;

-- Preserve the six portfolio entries from the original site without overwriting later edits.
INSERT INTO projects
  (slug, name, subtitle, description, tags, category, url, visual_theme, published, sort_order)
VALUES
  ('e-commerce-platform', 'E-commerce Platform',
   'Интернет-магазин с каталогом, корзиной и оплатой',
   'Полноценный интернет-магазин на Next.js с серверным рендерингом, оптимизацией изображений и интеграцией платёжной системы. TypeScript, Stripe, Prisma.',
   ARRAY['Frontend', 'React', 'Next.js'], 'frontend', '', 'pb-1', TRUE, 10),
  ('arena-tour-setup', 'Arena Tour Setup',
   'Playback-система для стадионного тура',
   'Разработка и настройка многоканальной playback-системы для живых выступлений на аренах. MIDI-синхронизация, IEM-мониторинг, резервирование.',
   ARRAY['Live Production', 'Playback'], 'live', '', 'pb-5', TRUE, 20),
  ('dashboard-ui', 'Dashboard UI',
   'Аналитическая панель с графиками и фильтрами',
   'React-приложение с real-time графиками, фильтрацией данных и экспортом отчётов. TypeScript, recharts, React Query, Material UI.',
   ARRAY['Frontend', 'React'], 'frontend', '', 'pb-2', TRUE, 30),
  ('festival-stage', 'Festival Stage',
   'Многоканальный playback для фестивального выступления',
   'Компактный и надёжный сетап для выступления на открытом воздухе. Резервирование сигналов, мониторинг по IEM, настройка под специфику open-air.',
   ARRAY['Live Production', 'MIDI'], 'live', '', 'pb-4', TRUE, 40),
  ('landing-page', 'Landing Page',
   'Лендинг для музыкального лейбла',
   'Одностраничный сайт с CSS-анимациями, видео-хиро и формой бронирования. Сверстан по Figma-макету, полный адаптив, Core Web Vitals 95+.',
   ARRAY['Frontend', 'Вёрстка'], 'frontend', '', 'pb-3', TRUE, 50),
  ('club-setup', 'Club Setup',
   'Компактная playback-система для клубных выступлений',
   'Минималистичный сетап на базе MacBook + Focusrite. Быстрая развёртка за 20 минут, надёжность 100%, синхронизация по клику.',
   ARRAY['Live Production'], 'live', '', 'pb-6', TRUE, 60)
ON CONFLICT (slug) DO NOTHING;
