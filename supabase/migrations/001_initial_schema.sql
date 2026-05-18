-- GTAViceNews — Initial Schema
-- PostgreSQL 15 compatible. Safe to re-run.

-- ─────────────────────────────────────────────────────────────
-- EXTENSIONS
-- ─────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────────────────────
-- 1. ARTICLES
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS articles (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  translation_group   UUID,
  locale              CHAR(2)     NOT NULL CHECK (locale IN ('tr','es','de')),
  slug                TEXT        NOT NULL,
  title               TEXT        NOT NULL,
  summary             TEXT        NOT NULL,
  body_html           TEXT,
  cover_url           TEXT,
  cover_alt           TEXT,
  category            TEXT,
  tags                TEXT[]      NOT NULL DEFAULT '{}',
  trust_label         TEXT        NOT NULL DEFAULT 'trusted_source'
                        CHECK (trust_label IN ('official','trusted_source','rumor','speculation')),
  status              TEXT        NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft','published','archived')),
  published_at        TIMESTAMPTZ,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  author_name         TEXT        NOT NULL DEFAULT 'GTAViceNews Team',
  UNIQUE (locale, slug)
);

-- ─────────────────────────────────────────────────────────────
-- 2. ARTICLE SOURCES (mandatory per article)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS article_sources (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id    UUID        NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  source_name   TEXT        NOT NULL,
  source_url    TEXT        NOT NULL,
  source_date   DATE,
  sort_order    SMALLINT    NOT NULL DEFAULT 0
);

-- ─────────────────────────────────────────────────────────────
-- 3. GUIDES
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS guides (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  translation_group   UUID,
  locale              CHAR(2)     NOT NULL CHECK (locale IN ('tr','es','de')),
  slug                TEXT        NOT NULL,
  title               TEXT        NOT NULL,
  summary             TEXT        NOT NULL,
  body_html           TEXT,
  cover_url           TEXT,
  cover_alt           TEXT,
  game_tag            TEXT        NOT NULL DEFAULT 'other'
                        CHECK (game_tag IN (
                          'gta_vi','gta_v','gta_iv','san_andreas',
                          'vice_city','liberty_city','gta_iii','other'
                        )),
  category            TEXT,
  difficulty          TEXT        CHECK (difficulty IN ('beginner','intermediate','advanced')),
  status              TEXT        NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft','published','archived')),
  published_at        TIMESTAMPTZ,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (locale, slug)
);

-- ─────────────────────────────────────────────────────────────
-- 4. CONTENT IMAGES
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS content_images (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id    UUID        REFERENCES articles(id) ON DELETE CASCADE,
  guide_id      UUID        REFERENCES guides(id) ON DELETE CASCADE,
  url           TEXT        NOT NULL,
  alt_text      TEXT,
  caption       TEXT,
  sort_order    SMALLINT    NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT one_parent CHECK (
    (article_id IS NOT NULL AND guide_id IS NULL) OR
    (article_id IS NULL     AND guide_id IS NOT NULL)
  )
);

-- ─────────────────────────────────────────────────────────────
-- 5. FEED SOURCES
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS feed_sources (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT        NOT NULL,
  feed_url        TEXT        NOT NULL UNIQUE,
  site_url        TEXT,
  locale          CHAR(2)     NOT NULL DEFAULT 'tr'
                    CHECK (locale IN ('tr','es','de')),
  is_active       BOOLEAN     NOT NULL DEFAULT TRUE,
  last_fetched_at TIMESTAMPTZ,
  error_count     SMALLINT    NOT NULL DEFAULT 0,
  last_error      TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────
-- 6. FEED ITEMS (RSS — excerpt only, copyright safe)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS feed_items (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id       UUID        NOT NULL REFERENCES feed_sources(id) ON DELETE CASCADE,
  -- Copyright: only headline, excerpt (≤300 chars), source URL,
  -- publish date, thumbnail stored. Full article text NEVER stored.
  guid            TEXT        NOT NULL,
  title           TEXT        NOT NULL,
  excerpt         TEXT,
  source_url      TEXT        NOT NULL,
  thumbnail_url   TEXT,
  locale          CHAR(2)     NOT NULL CHECK (locale IN ('tr','es','de')),
  published_at    TIMESTAMPTZ,
  fetched_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source_id, guid)
);

-- ─────────────────────────────────────────────────────────────
-- INDEXES
-- ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_articles_listing
  ON articles(locale, status, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_articles_translation
  ON articles(translation_group)
  WHERE translation_group IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_articles_slug
  ON articles(locale, slug);

CREATE INDEX IF NOT EXISTS idx_guides_listing
  ON guides(locale, status, game_tag, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_guides_translation
  ON guides(translation_group)
  WHERE translation_group IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_feed_items_listing
  ON feed_items(locale, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_feed_items_source
  ON feed_items(source_id, fetched_at DESC);

-- ─────────────────────────────────────────────────────────────
-- AUTO-UPDATE updated_at
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_articles_updated_at ON articles;
CREATE TRIGGER trg_articles_updated_at
  BEFORE UPDATE ON articles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_guides_updated_at ON guides;
CREATE TRIGGER trg_guides_updated_at
  BEFORE UPDATE ON guides
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ─────────────────────────────────────────────────────────────
ALTER TABLE articles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE guides          ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_images  ENABLE ROW LEVEL SECURITY;
ALTER TABLE feed_sources    ENABLE ROW LEVEL SECURITY;
ALTER TABLE feed_items      ENABLE ROW LEVEL SECURITY;

-- Drop existing policies before recreating (idempotent)
DROP POLICY IF EXISTS "public_read_articles"        ON articles;
DROP POLICY IF EXISTS "public_read_article_sources" ON article_sources;
DROP POLICY IF EXISTS "public_read_guides"          ON guides;
DROP POLICY IF EXISTS "public_read_content_images"  ON content_images;
DROP POLICY IF EXISTS "public_read_feed_sources"    ON feed_sources;
DROP POLICY IF EXISTS "public_read_feed_items"      ON feed_items;

-- Public: only see published rows
CREATE POLICY "public_read_articles"
  ON articles FOR SELECT
  USING (status = 'published');

CREATE POLICY "public_read_article_sources"
  ON article_sources FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM articles a
      WHERE a.id = article_id AND a.status = 'published'
    )
  );

CREATE POLICY "public_read_guides"
  ON guides FOR SELECT
  USING (status = 'published');

CREATE POLICY "public_read_content_images"
  ON content_images FOR SELECT
  USING (TRUE);

CREATE POLICY "public_read_feed_sources"
  ON feed_sources FOR SELECT
  USING (is_active = TRUE);

CREATE POLICY "public_read_feed_items"
  ON feed_items FOR SELECT
  USING (TRUE);

-- Service role bypasses RLS automatically (used for admin writes).
