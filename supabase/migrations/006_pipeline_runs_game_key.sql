-- Migration 006: Add game_key to pipeline_runs
-- The per-game cron routes insert game_key into pipeline_runs, but the column
-- was never created — every game-specific run failed at the insert step.
-- Run in Supabase SQL editor: Dashboard → SQL Editor → Paste & Run

ALTER TABLE pipeline_runs ADD COLUMN IF NOT EXISTS game_key TEXT DEFAULT 'gta6';

CREATE INDEX IF NOT EXISTS idx_pipeline_runs_game_key ON pipeline_runs(game_key);

COMMENT ON COLUMN pipeline_runs.game_key IS 'Which GTA game this run covered: gta6, gta_online, gta5, gta4, gta_sa, gta_vc, gta3, gta_series';
