-- GTAViceNews — Fresh Launch Hardening
-- Purely additive: new columns, new indexes, dropped redundant index,
-- new forum categories, and the reset_fresh_launch() function (defining
-- it here is non-destructive — only calling it via scripts/reset-content.ts
-- actually wipes data). Safe to run multiple times.

-- ─────────────────────────────────────────────────────────────
-- Drop redundant index (duplicates the implicit UNIQUE(locale, slug) index)
-- ─────────────────────────────────────────────────────────────
DROP INDEX IF EXISTS idx_articles_slug;

-- ─────────────────────────────────────────────────────────────
-- Revive content_images as the real image-metadata table
-- ─────────────────────────────────────────────────────────────
ALTER TABLE content_images
  ADD COLUMN IF NOT EXISTS source            TEXT,
  ADD COLUMN IF NOT EXISTS source_type       TEXT,
  ADD COLUMN IF NOT EXISTS keywords          TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS detected_entities TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS description       TEXT,
  ADD COLUMN IF NOT EXISTS content_hash      TEXT,
  ADD COLUMN IF NOT EXISTS relevance_score   NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS status            TEXT NOT NULL DEFAULT 'candidate'
                              CHECK (status IN ('candidate','selected','rejected')),
  ADD COLUMN IF NOT EXISTS use_count         INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_content_images_hash   ON content_images(content_hash) WHERE content_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_content_images_status ON content_images(status);

-- ─────────────────────────────────────────────────────────────
-- Exact-hash duplicate detection for articles/guides body text
-- ─────────────────────────────────────────────────────────────
ALTER TABLE articles ADD COLUMN IF NOT EXISTS content_hash TEXT;
ALTER TABLE guides   ADD COLUMN IF NOT EXISTS content_hash TEXT;
CREATE INDEX IF NOT EXISTS idx_articles_content_hash ON articles(content_hash) WHERE content_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_guides_content_hash   ON guides(content_hash) WHERE content_hash IS NOT NULL;

-- ─────────────────────────────────────────────────────────────
-- Link forum threads / polls back to the article that spawned them
-- ─────────────────────────────────────────────────────────────
ALTER TABLE forum_threads ADD COLUMN IF NOT EXISTS source_article_id UUID REFERENCES articles(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_forum_threads_source_article
  ON forum_threads(source_article_id) WHERE source_article_id IS NOT NULL;

ALTER TABLE polls ADD COLUMN IF NOT EXISTS source_article_id UUID REFERENCES articles(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_polls_source_article
  ON polls(source_article_id) WHERE source_article_id IS NOT NULL;

-- ─────────────────────────────────────────────────────────────
-- Extra forum categories for cleaner taxonomy routing
-- ─────────────────────────────────────────────────────────────
INSERT INTO forum_categories (slug, name_en, name_tr, name_es, name_de, description_en, description_tr, description_es, description_de, icon, color, sort_order) VALUES
  ('vehicles-weapons', 'Vehicles & Weapons', 'Araçlar & Silahlar', 'Vehículos & Armas', 'Fahrzeuge & Waffen', 'Cars, bikes, weapons and loadouts', 'Araçlar, motosikletler, silahlar', 'Vehículos, motos, armas', 'Autos, Motorräder, Waffen', '🔫', '#f97316', 9),
  ('rockstar-history', 'Rockstar History', 'Rockstar Tarihi', 'Historia de Rockstar', 'Rockstar-Geschichte', 'Rockstar Games history and past titles', 'Rockstar Games tarihi', 'Historia de Rockstar Games', 'Geschichte von Rockstar Games', '📜', '#94a3b8', 10)
ON CONFLICT (slug) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- Fresh-launch reset function — defining it is non-destructive.
-- Called explicitly via scripts/reset-content.ts (sb.rpc('reset_fresh_launch')).
-- TRUNCATE (not per-row DELETE) so AFTER-DELETE counter triggers don't fire
-- thousands of pointless updates on rows also being wiped in the same op.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION reset_fresh_launch() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  TRUNCATE TABLE
    article_sources, content_images, articles, guides,
    feed_items, feed_sources,
    pipeline_runs, pipeline_config,
    thread_votes, reply_votes, saved_threads, forum_replies, forum_threads,
    theory_votes, theories,
    user_achievements, crew_members, crews,
    notifications, reports,
    poll_votes, polls
    CASCADE;

  INSERT INTO pipeline_config DEFAULT VALUES;

  UPDATE profiles SET
    xp = 0, level = 1, reputation = 0,
    post_count = 0, theory_count = 0,
    follower_count = 0, following_count = 0,
    streak_days = 0, badge_ids = '{}'
  WHERE id IS NOT NULL; -- Supabase's safeupdate extension requires a WHERE clause
END;
$$;
