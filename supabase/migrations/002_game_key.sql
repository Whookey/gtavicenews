-- Migration: Add game_key column to articles and guides
-- Run in Supabase SQL editor: Dashboard → SQL Editor → Paste & Run

ALTER TABLE articles ADD COLUMN IF NOT EXISTS game_key TEXT DEFAULT 'gta6';
ALTER TABLE guides   ADD COLUMN IF NOT EXISTS game_key TEXT DEFAULT 'gta6';

-- Backfill existing rows
UPDATE articles SET game_key = 'gta6' WHERE game_key IS NULL;
UPDATE guides   SET game_key = 'gta6' WHERE game_key IS NULL;

-- Indexes for filtering
CREATE INDEX IF NOT EXISTS idx_articles_game_key ON articles(game_key);
CREATE INDEX IF NOT EXISTS idx_guides_game_key   ON guides(game_key);

-- Also add pipeline_run_id to articles if missing (used by publisher)
ALTER TABLE articles ADD COLUMN IF NOT EXISTS pipeline_run_id UUID REFERENCES pipeline_runs(id) ON DELETE SET NULL;

COMMENT ON COLUMN articles.game_key IS 'Which GTA game this article covers: gta6, gta_online, gta5, gta4, gta_sa, gta_vc, gta3, gta_series';
COMMENT ON COLUMN guides.game_key   IS 'Which GTA game this guide covers';
