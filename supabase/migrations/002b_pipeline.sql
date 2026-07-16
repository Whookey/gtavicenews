-- GTAViceNews — Pipeline & Admin Migration
-- Run after 001_initial_schema.sql

-- ─── Pipeline run history ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pipeline_runs (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  status          TEXT        NOT NULL DEFAULT 'running'
                    CHECK (status IN ('running','completed','failed')),
  topics_searched TEXT[]      NOT NULL DEFAULT '{}',
  articles_found  SMALLINT    NOT NULL DEFAULT 0,
  auto_published  SMALLINT    NOT NULL DEFAULT 0,
  sent_to_review  SMALLINT    NOT NULL DEFAULT 0,
  input_tokens    INT         NOT NULL DEFAULT 0,
  output_tokens   INT         NOT NULL DEFAULT 0,
  error_message   TEXT,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at    TIMESTAMPTZ
);

-- ─── Pipeline configuration (single editable row) ─────────────────────────
CREATE TABLE IF NOT EXISTS pipeline_config (
  id                          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  is_active                   BOOLEAN     NOT NULL DEFAULT true,
  daily_limit                 SMALLINT    NOT NULL DEFAULT 2,
  auto_publish_min_confidence DECIMAL(3,2) NOT NULL DEFAULT 0.82,
  auto_publish_source_quality TEXT        NOT NULL DEFAULT 'high'
                                CHECK (auto_publish_source_quality IN ('high','medium','low')),
  news_topics                 TEXT[]      NOT NULL DEFAULT ARRAY['GTA 6 news 2026','Grand Theft Auto VI latest update','Rockstar Games GTA announcement'],
  guide_topics                TEXT[]      NOT NULL DEFAULT ARRAY['GTA V tips beginners','GTA San Andreas secrets','Vice City hidden locations'],
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed single config row
INSERT INTO pipeline_config DEFAULT VALUES ON CONFLICT DO NOTHING;

-- ─── Extend articles ──────────────────────────────────────────────────────
ALTER TABLE articles
  ADD COLUMN IF NOT EXISTS pipeline_run_id  UUID        REFERENCES pipeline_runs(id),
  ADD COLUMN IF NOT EXISTS confidence_score DECIMAL(3,2),
  ADD COLUMN IF NOT EXISTS source_quality   TEXT        CHECK (source_quality IN ('high','medium','low')),
  ADD COLUMN IF NOT EXISTS review_status    TEXT        NOT NULL DEFAULT 'published'
                              CHECK (review_status IN ('published','pending','rejected')),
  ADD COLUMN IF NOT EXISTS is_ai_generated  BOOLEAN     NOT NULL DEFAULT false;

-- ─── Extend guides ────────────────────────────────────────────────────────
ALTER TABLE guides
  ADD COLUMN IF NOT EXISTS pipeline_run_id  UUID,
  ADD COLUMN IF NOT EXISTS confidence_score DECIMAL(3,2),
  ADD COLUMN IF NOT EXISTS source_quality   TEXT        CHECK (source_quality IN ('high','medium','low')),
  ADD COLUMN IF NOT EXISTS review_status    TEXT        NOT NULL DEFAULT 'published'
                              CHECK (review_status IN ('published','pending','rejected')),
  ADD COLUMN IF NOT EXISTS is_ai_generated  BOOLEAN     NOT NULL DEFAULT false;

-- ─── Indexes ──────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_articles_review  ON articles(review_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_pipeline ON articles(pipeline_run_id) WHERE pipeline_run_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_guides_review     ON guides(review_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pipeline_runs_status ON pipeline_runs(status, started_at DESC);

-- ─── RLS for new tables ───────────────────────────────────────────────────
ALTER TABLE pipeline_runs   ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline_config ENABLE ROW LEVEL SECURITY;

-- Public: no read on admin tables (service role bypasses RLS)
-- All access via service role in API routes only

-- ─── Update existing published articles review_status ─────────────────────
UPDATE articles SET review_status = 'published' WHERE review_status IS NULL;
UPDATE guides   SET review_status = 'published' WHERE review_status IS NULL;

-- ─── Auto-update pipeline_config.updated_at ───────────────────────────────
CREATE OR REPLACE FUNCTION set_pipeline_config_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS trg_pipeline_config_updated_at ON pipeline_config;
CREATE TRIGGER trg_pipeline_config_updated_at
  BEFORE UPDATE ON pipeline_config
  FOR EACH ROW EXECUTE FUNCTION set_pipeline_config_updated_at();
