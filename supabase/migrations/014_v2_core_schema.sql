-- ============================================================================
-- GTAViceNews V2 — core schema
--
-- Additive and non-destructive. Nothing production reads today is dropped
-- here; the forum teardown is a separate, later migration so the frontend can
-- stop referencing those tables first.
--
-- Design notes that are not obvious from the DDL:
--   * `stories` is the canonical unit of coverage — one real-world event.
--     Articles hang off a story, which is what makes "update the existing
--     piece" possible instead of publishing a near-duplicate every time a new
--     detail lands.
--   * `entities` is deliberately one polymorphic table rather than five
--     near-identical ones (characters/locations/vehicles/weapons/missions).
--     They share every field that matters and differ only in `data`.
--   * Locales are rows, never columns. The old schema had name_en/name_tr/
--     name_es/name_de on forum_categories, which made a fifth language a
--     migration. Here it is an INSERT.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ─── Runtime settings (launch mode, kill switches, tunables) ────────────────
CREATE TABLE IF NOT EXISTS site_settings (
  key         TEXT PRIMARY KEY,
  value       JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO site_settings (key, value) VALUES
  ('newsroom', jsonb_build_object(
      'enabled', true,
      'mode', 'normal',
      'max_publishes_per_hour', 4,
      'max_publishes_per_day', 24,
      'min_importance_to_publish', 45,
      'auto_publish', true,
      'auto_translate', true,
      'auto_social', true
   )),
  ('launch', jsonb_build_object(
      'active', false,
      'game_key', 'gta6',
      'activated_at', null,
      'auto_detect', true
   ))
ON CONFLICT (key) DO NOTHING;

-- ─── Locale registry — adding a language is an INSERT, not a deploy ─────────
CREATE TABLE IF NOT EXISTS locales (
  code          TEXT PRIMARY KEY,
  hreflang      TEXT NOT NULL,
  name          TEXT NOT NULL,
  english_name  TEXT NOT NULL,
  dir           TEXT NOT NULL DEFAULT 'ltr' CHECK (dir IN ('ltr','rtl')),
  is_active     BOOLEAN NOT NULL DEFAULT true,
  is_default    BOOLEAN NOT NULL DEFAULT false,
  sort_order    SMALLINT NOT NULL DEFAULT 100,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO locales (code, hreflang, name, english_name, is_default, sort_order) VALUES
  ('en', 'en-US', 'English', 'English', true,  1),
  ('tr', 'tr-TR', 'Turkce',  'Turkish', false, 2),
  ('de', 'de-DE', 'Deutsch', 'German',  false, 3),
  ('es', 'es-ES', 'Espanol', 'Spanish', false, 4)
ON CONFLICT (code) DO NOTHING;

UPDATE locales SET name = 'Türkçe'  WHERE code = 'tr';
UPDATE locales SET name = 'Español' WHERE code = 'es';

-- ─── Games ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS games (
  key           TEXT PRIMARY KEY,
  slug          TEXT UNIQUE NOT NULL,
  name          TEXT NOT NULL,
  short_name    TEXT NOT NULL,
  release_date  DATE,
  release_note  TEXT,
  platforms     TEXT[] NOT NULL DEFAULT '{}',
  developer     TEXT NOT NULL DEFAULT 'Rockstar Games',
  era           TEXT,
  priority      SMALLINT NOT NULL DEFAULT 50,
  hub_enabled   BOOLEAN NOT NULL DEFAULT true,
  cover_url     TEXT,
  sort_order    SMALLINT NOT NULL DEFAULT 100,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO games (key, slug, name, short_name, release_date, platforms, era, priority, sort_order) VALUES
  ('gta6',       'gta-6',                     'Grand Theft Auto VI',             'GTA VI',                 NULL,         ARRAY['PS5','Xbox Series X|S'],      'hd_universe', 100, 1),
  ('gta_online', 'gta-online',                'GTA Online',                      'GTA Online',             '2013-10-01', ARRAY['PS5','Xbox Series X|S','PC'], 'hd_universe',  80, 2),
  ('gta5',       'gta-5',                     'Grand Theft Auto V',              'GTA V',                  '2013-09-17', ARRAY['PS5','Xbox Series X|S','PC'], 'hd_universe',  70, 3),
  ('gta_sa',     'gta-san-andreas',           'Grand Theft Auto: San Andreas',   'San Andreas',            '2004-10-26', ARRAY['PC','PS2','Mobile'],          '3d_universe',  55, 4),
  ('gta_vc',     'gta-vice-city',             'Grand Theft Auto: Vice City',     'Vice City',              '2002-10-29', ARRAY['PC','PS2','Mobile'],          '3d_universe',  50, 5),
  ('gta4',       'gta-4',                     'Grand Theft Auto IV',             'GTA IV',                 '2008-04-29', ARRAY['PC','Xbox 360','PS3'],        'hd_universe',  45, 6),
  ('gta3',       'gta-3',                     'Grand Theft Auto III',            'GTA III',                '2001-10-22', ARRAY['PC','PS2','Mobile'],          '3d_universe',  40, 7),
  ('gta_lcs',    'gta-liberty-city-stories',  'GTA: Liberty City Stories',       'Liberty City Stories',   '2005-10-24', ARRAY['PSP','PS2','Mobile'],         '3d_universe',  25, 8),
  ('gta_vcs',    'gta-vice-city-stories',     'GTA: Vice City Stories',          'Vice City Stories',      '2006-10-31', ARRAY['PSP','PS2'],                  '3d_universe',  25, 9),
  ('gta_cw',     'gta-chinatown-wars',        'GTA: Chinatown Wars',             'Chinatown Wars',         '2009-03-17', ARRAY['DS','PSP','Mobile'],          'hd_universe',  20, 10),
  ('gta_eflc',   'gta-episodes-liberty-city', 'GTA: Episodes from Liberty City', 'Episodes from Liberty City', '2009-10-29', ARRAY['PC','Xbox 360','PS3'],    'hd_universe',  20, 11),
  ('gta_series', 'grand-theft-auto',          'Grand Theft Auto',                'GTA',                    NULL,         ARRAY[]::text[],                     NULL,           60, 12),
  ('rockstar',   'rockstar-games',            'Rockstar Games',                  'Rockstar',               NULL,         ARRAY[]::text[],                     NULL,           50, 13)
ON CONFLICT (key) DO NOTHING;

-- ─── Entities (knowledge graph nodes) ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS entities (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type   TEXT NOT NULL CHECK (entity_type IN
                  ('character','location','vehicle','weapon','mission','organization','feature','easter_egg','topic')),
  game_key      TEXT REFERENCES games(key) ON DELETE SET NULL,
  slug          TEXT NOT NULL,
  name          TEXT NOT NULL,
  aliases       TEXT[] NOT NULL DEFAULT '{}',
  importance    SMALLINT NOT NULL DEFAULT 50,
  cover_url     TEXT,
  cover_alt     TEXT,
  data          JSONB NOT NULL DEFAULT '{}'::jsonb,
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  published_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (entity_type, slug)
);

CREATE INDEX IF NOT EXISTS idx_entities_game      ON entities(game_key, entity_type) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_entities_name_trgm ON entities USING gin (name gin_trgm_ops);

CREATE TABLE IF NOT EXISTS entity_translations (
  entity_id        UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  locale           TEXT NOT NULL REFERENCES locales(code) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  summary          TEXT,
  body_html        TEXT,
  seo_title        TEXT,
  seo_description  TEXT,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (entity_id, locale)
);

-- ─── Sources (what the newsroom watches) ───────────────────────────────────
CREATE TABLE IF NOT EXISTS news_sources (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key            TEXT UNIQUE NOT NULL,
  name           TEXT NOT NULL,
  publisher      TEXT,
  homepage       TEXT,
  endpoint       TEXT NOT NULL,
  kind           TEXT NOT NULL CHECK (kind IN ('rss','atom','json','youtube_rss','reddit_json','steam_news','html')),
  tier           TEXT NOT NULL CHECK (tier IN ('official','trusted','community','aggregator')),
  -- 0-100. Below 60 a source can raise a signal but can never, on its own,
  -- justify publishing a claim as fact.
  reliability    SMALLINT NOT NULL DEFAULT 50,
  game_hints     TEXT[] NOT NULL DEFAULT '{}',
  locale         TEXT NOT NULL DEFAULT 'en',
  poll_seconds   INTEGER NOT NULL DEFAULT 900,
  is_active      BOOLEAN NOT NULL DEFAULT true,
  last_polled_at TIMESTAMPTZ,
  last_ok_at     TIMESTAMPTZ,
  last_error     TEXT,
  fail_streak    SMALLINT NOT NULL DEFAULT 0,
  etag           TEXT,
  last_modified  TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_news_sources_due ON news_sources(last_polled_at) WHERE is_active;

-- ─── Signals (individual items seen on a source) ───────────────────────────
CREATE TABLE IF NOT EXISTS signals (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id      UUID REFERENCES news_sources(id) ON DELETE SET NULL,
  source_key     TEXT NOT NULL,
  external_id    TEXT NOT NULL,
  url            TEXT NOT NULL,
  title          TEXT NOT NULL,
  summary        TEXT,
  author         TEXT,
  image_url      TEXT,
  published_at   TIMESTAMPTZ,
  retrieved_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  game_key       TEXT,
  relevance      SMALLINT NOT NULL DEFAULT 0,
  importance     SMALLINT,
  story_id       UUID,
  state          TEXT NOT NULL DEFAULT 'new'
                 CHECK (state IN ('new','irrelevant','clustered','used','ignored')),
  raw            JSONB NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (source_key, external_id)
);

CREATE INDEX IF NOT EXISTS idx_signals_state      ON signals(state, relevance DESC, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_signals_story      ON signals(story_id);
CREATE INDEX IF NOT EXISTS idx_signals_seen       ON signals(retrieved_at DESC);
CREATE INDEX IF NOT EXISTS idx_signals_title_trgm ON signals USING gin (title gin_trgm_ops);

-- ─── Stories (one real-world event; articles hang off this) ────────────────
CREATE TABLE IF NOT EXISTS stories (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dedup_key      TEXT UNIQUE,
  headline       TEXT NOT NULL,
  game_key       TEXT REFERENCES games(key) ON DELETE SET NULL,
  content_type   TEXT NOT NULL DEFAULT 'news',
  confirmation   TEXT NOT NULL DEFAULT 'unconfirmed'
                 CHECK (confirmation IN ('confirmed','reported','unconfirmed','speculation')),
  importance     SMALLINT NOT NULL DEFAULT 0,
  priority_score NUMERIC(6,2) NOT NULL DEFAULT 0,
  status         TEXT NOT NULL DEFAULT 'open'
                 CHECK (status IN ('open','briefed','writing','published','updating','archived','rejected')),
  signal_count   SMALLINT NOT NULL DEFAULT 0,
  independent_sources SMALLINT NOT NULL DEFAULT 0,
  brief          JSONB,
  first_seen_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_signal_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at   TIMESTAMPTZ,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stories_open   ON stories(status, priority_score DESC) WHERE status IN ('open','briefed');
CREATE INDEX IF NOT EXISTS idx_stories_recent ON stories(last_signal_at DESC);

ALTER TABLE signals DROP CONSTRAINT IF EXISTS signals_story_id_fkey;
ALTER TABLE signals ADD  CONSTRAINT signals_story_id_fkey
  FOREIGN KEY (story_id) REFERENCES stories(id) ON DELETE SET NULL;

-- ─── Articles: V2 columns ──────────────────────────────────────────────────
ALTER TABLE articles
  ADD COLUMN IF NOT EXISTS story_id            UUID REFERENCES stories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS content_type        TEXT NOT NULL DEFAULT 'news',
  ADD COLUMN IF NOT EXISTS confirmation        TEXT NOT NULL DEFAULT 'reported',
  ADD COLUMN IF NOT EXISTS standfirst          TEXT,
  ADD COLUMN IF NOT EXISTS seo_title           TEXT,
  ADD COLUMN IF NOT EXISTS seo_description     TEXT,
  ADD COLUMN IF NOT EXISTS noindex             BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS word_count          INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS revision            SMALLINT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS view_count          INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_verified_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS decay_due_at        TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS provenance          JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS faq                 JSONB,
  ADD COLUMN IF NOT EXISTS deleted_at          TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_canonical_source BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS search_vector       tsvector;

UPDATE articles
   SET word_count = COALESCE(array_length(
         regexp_split_to_array(
           btrim(regexp_replace(regexp_replace(COALESCE(body_html,''), '<[^>]+>', ' ', 'g'), '\s+', ' ', 'g')),
           ' '),
         1), 0)
 WHERE word_count = 0 AND body_html IS NOT NULL;

CREATE OR REPLACE FUNCTION articles_search_refresh() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $fn$
BEGIN
  NEW.search_vector :=
      setweight(to_tsvector('simple', COALESCE(NEW.title, '')), 'A')
   || setweight(to_tsvector('simple', COALESCE(NEW.summary, '')), 'B')
   || setweight(to_tsvector('simple', array_to_string(COALESCE(NEW.tags, '{}'), ' ')), 'B')
   || setweight(to_tsvector('simple', left(regexp_replace(COALESCE(NEW.body_html, ''), '<[^>]+>', ' ', 'g'), 40000)), 'D');
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_articles_search ON articles;
CREATE TRIGGER trg_articles_search
  BEFORE INSERT OR UPDATE OF title, summary, tags, body_html ON articles
  FOR EACH ROW EXECUTE FUNCTION articles_search_refresh();

-- Backfill the vector for rows written before the trigger existed.
UPDATE articles SET title = title WHERE search_vector IS NULL;

CREATE INDEX IF NOT EXISTS idx_articles_search     ON articles USING gin (search_vector);
CREATE INDEX IF NOT EXISTS idx_articles_title_trgm ON articles USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_articles_feed
  ON articles(locale, published_at DESC)
  WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_articles_game_feed
  ON articles(game_key, locale, published_at DESC)
  WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_articles_story ON articles(story_id);
CREATE INDEX IF NOT EXISTS idx_articles_group ON articles(translation_group);
CREATE INDEX IF NOT EXISTS idx_articles_decay ON articles(decay_due_at)
  WHERE status = 'published' AND deleted_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_articles_locale_slug ON articles(locale, slug);

-- ─── Article <-> entity links (the internal-linking substrate) ─────────────
CREATE TABLE IF NOT EXISTS article_entities (
  article_id  UUID NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  entity_id   UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  relevance   SMALLINT NOT NULL DEFAULT 50,
  PRIMARY KEY (article_id, entity_id)
);
CREATE INDEX IF NOT EXISTS idx_article_entities_entity ON article_entities(entity_id);

-- ─── Revisions (rollback when a refresh damages a good article) ────────────
CREATE TABLE IF NOT EXISTS article_revisions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id   UUID NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  revision     SMALLINT NOT NULL,
  title        TEXT NOT NULL,
  summary      TEXT,
  body_html    TEXT,
  change_note  TEXT,
  changed_by   TEXT NOT NULL DEFAULT 'newsroom',
  provenance   JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (article_id, revision)
);

-- ─── Source claim mapping (which fact rests on which source) ───────────────
ALTER TABLE article_sources
  ADD COLUMN IF NOT EXISTS publisher    TEXT,
  ADD COLUMN IF NOT EXISTS source_type  TEXT,
  ADD COLUMN IF NOT EXISTS reliability  SMALLINT,
  ADD COLUMN IF NOT EXISTS claim        TEXT,
  ADD COLUMN IF NOT EXISTS retrieved_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_article_sources_article ON article_sources(article_id);

-- ─── Job queue ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS jobs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind            TEXT NOT NULL,
  -- Two jobs with the same key never both run. This is what stops a retried
  -- trigger from publishing the same story twice.
  idempotency_key TEXT UNIQUE,
  payload         JSONB NOT NULL DEFAULT '{}'::jsonb,
  status          TEXT NOT NULL DEFAULT 'queued'
                  CHECK (status IN ('queued','running','retrying','completed','failed','cancelled','needs_review')),
  priority        SMALLINT NOT NULL DEFAULT 50,
  run_after       TIMESTAMPTZ NOT NULL DEFAULT now(),
  attempts        SMALLINT NOT NULL DEFAULT 0,
  max_attempts    SMALLINT NOT NULL DEFAULT 3,
  locked_at       TIMESTAMPTZ,
  locked_by       TEXT,
  started_at      TIMESTAMPTZ,
  finished_at     TIMESTAMPTZ,
  error           TEXT,
  result          JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_jobs_claim ON jobs(status, run_after, priority DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_kind  ON jobs(kind, created_at DESC);

-- Atomic claim: SKIP LOCKED so two concurrent workers never take the same job.
CREATE OR REPLACE FUNCTION claim_jobs(p_kinds TEXT[], p_limit INT, p_worker TEXT)
RETURNS SETOF jobs LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
BEGIN
  RETURN QUERY
  UPDATE jobs j
     SET status = 'running', locked_at = now(), locked_by = p_worker,
         started_at = COALESCE(j.started_at, now()), attempts = j.attempts + 1
   WHERE j.id IN (
     SELECT id FROM jobs
      WHERE status IN ('queued','retrying')
        AND run_after <= now()
        AND (p_kinds IS NULL OR kind = ANY(p_kinds))
      ORDER BY priority DESC, run_after
      LIMIT p_limit
      FOR UPDATE SKIP LOCKED
   )
  RETURNING j.*;
END;
$fn$;

REVOKE ALL ON FUNCTION claim_jobs(TEXT[], INT, TEXT) FROM PUBLIC, anon, authenticated;

-- ─── Redirects (slug changes and the forum teardown) ───────────────────────
CREATE TABLE IF NOT EXISTS redirects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_path   TEXT UNIQUE NOT NULL,
  to_path     TEXT,
  status_code SMALLINT NOT NULL DEFAULT 301 CHECK (status_code IN (301, 308, 410)),
  reason      TEXT,
  hits        INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── Social queue ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS social_posts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform      TEXT NOT NULL DEFAULT 'x',
  account       TEXT NOT NULL DEFAULT 'gtavicenews',
  locale        TEXT NOT NULL DEFAULT 'en',
  article_id    UUID REFERENCES articles(id) ON DELETE CASCADE,
  story_id      UUID REFERENCES stories(id) ON DELETE SET NULL,
  post_type     TEXT NOT NULL DEFAULT 'article'
                CHECK (post_type IN ('breaking','article','thread','fact','easter_egg','trivia','poll','guide','countdown','reaction')),
  body          TEXT NOT NULL,
  media_url     TEXT,
  dedupe_key    TEXT UNIQUE,
  status        TEXT NOT NULL DEFAULT 'queued'
                CHECK (status IN ('queued','posting','posted','failed','cancelled','skipped')),
  scheduled_for TIMESTAMPTZ NOT NULL DEFAULT now(),
  posted_at     TIMESTAMPTZ,
  external_id   TEXT,
  attempts      SMALLINT NOT NULL DEFAULT 0,
  error         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_social_due ON social_posts(status, scheduled_for);

-- ─── Editorial backlog (gaps + evergreen opportunities) ────────────────────
CREATE TABLE IF NOT EXISTS editorial_topics (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug_key      TEXT UNIQUE NOT NULL,
  title         TEXT NOT NULL,
  game_key      TEXT REFERENCES games(key) ON DELETE SET NULL,
  content_type  TEXT NOT NULL DEFAULT 'guide',
  intent        TEXT,
  cluster       TEXT,
  origin        TEXT NOT NULL DEFAULT 'seed' CHECK (origin IN ('seed','gap_engine','trend','manual','decay')),
  score         NUMERIC(6,2) NOT NULL DEFAULT 50,
  status        TEXT NOT NULL DEFAULT 'open'
                CHECK (status IN ('open','claimed','written','published','rejected')),
  article_id    UUID REFERENCES articles(id) ON DELETE SET NULL,
  notes         JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_editorial_open ON editorial_topics(status, score DESC);

-- ─── Page metrics (the performance feedback loop) ──────────────────────────
CREATE TABLE IF NOT EXISTS page_metrics (
  path        TEXT NOT NULL,
  day         DATE NOT NULL,
  locale      TEXT,
  game_key    TEXT,
  article_id  UUID REFERENCES articles(id) ON DELETE CASCADE,
  views       INTEGER NOT NULL DEFAULT 0,
  uniques     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (path, day)
);
CREATE INDEX IF NOT EXISTS idx_page_metrics_article ON page_metrics(article_id, day DESC);

-- ─── Newsroom observability ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS newsroom_events (
  id          BIGSERIAL PRIMARY KEY,
  at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  stage       TEXT NOT NULL,
  level       TEXT NOT NULL DEFAULT 'info' CHECK (level IN ('debug','info','warn','error')),
  message     TEXT NOT NULL,
  ref_id      UUID,
  data        JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_newsroom_events_at    ON newsroom_events(at DESC);
CREATE INDEX IF NOT EXISTS idx_newsroom_events_stage ON newsroom_events(stage, at DESC);

-- ─── AI cost/usage ledger ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ai_usage (
  id             BIGSERIAL PRIMARY KEY,
  at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  provider       TEXT NOT NULL,
  model          TEXT NOT NULL,
  task           TEXT NOT NULL,
  prompt_version TEXT,
  input_tokens   INTEGER NOT NULL DEFAULT 0,
  output_tokens  INTEGER NOT NULL DEFAULT 0,
  est_cost_usd   NUMERIC(10,6) NOT NULL DEFAULT 0,
  ref_id         UUID,
  ok             BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_at ON ai_usage(at DESC);

-- ============================================================================
-- RLS. Everything the public reads goes through the anon key, so read policies
-- are explicit and narrow; every write path uses the service role, which
-- bypasses RLS. No table below grants anon INSERT/UPDATE/DELETE.
-- ============================================================================
ALTER TABLE site_settings       ENABLE ROW LEVEL SECURITY;
ALTER TABLE locales             ENABLE ROW LEVEL SECURITY;
ALTER TABLE games               ENABLE ROW LEVEL SECURITY;
ALTER TABLE entities            ENABLE ROW LEVEL SECURITY;
ALTER TABLE entity_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE news_sources        ENABLE ROW LEVEL SECURITY;
ALTER TABLE signals             ENABLE ROW LEVEL SECURITY;
ALTER TABLE stories             ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_entities    ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_revisions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs                ENABLE ROW LEVEL SECURITY;
ALTER TABLE redirects           ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_posts        ENABLE ROW LEVEL SECURITY;
ALTER TABLE editorial_topics    ENABLE ROW LEVEL SECURITY;
ALTER TABLE page_metrics        ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsroom_events     ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage            ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public reads locales" ON locales;
CREATE POLICY "public reads locales" ON locales FOR SELECT USING (is_active);

DROP POLICY IF EXISTS "public reads games" ON games;
CREATE POLICY "public reads games" ON games FOR SELECT USING (true);

DROP POLICY IF EXISTS "public reads entities" ON entities;
CREATE POLICY "public reads entities" ON entities FOR SELECT USING (status = 'published');

DROP POLICY IF EXISTS "public reads entity_translations" ON entity_translations;
CREATE POLICY "public reads entity_translations" ON entity_translations FOR SELECT
  USING (EXISTS (SELECT 1 FROM entities e WHERE e.id = entity_id AND e.status = 'published'));

DROP POLICY IF EXISTS "public reads article_entities" ON article_entities;
CREATE POLICY "public reads article_entities" ON article_entities FOR SELECT USING (true);

DROP POLICY IF EXISTS "public reads redirects" ON redirects;
CREATE POLICY "public reads redirects" ON redirects FOR SELECT USING (true);

-- site_settings holds the launch flag the frontend needs; nothing secret.
DROP POLICY IF EXISTS "public reads site_settings" ON site_settings;
CREATE POLICY "public reads site_settings" ON site_settings FOR SELECT USING (key = 'launch');

-- signals, stories, jobs, social_posts, ai_usage, newsroom_events,
-- news_sources, editorial_topics and page_metrics get NO anon policy on
-- purpose: they are newsroom internals reachable only via the service role.
