-- GTAViceNews — Semantic dedup prep (documented TODO, not wired to code yet)
--
-- Guarded pgvector setup. Safe to run regardless of plan tier: if the
-- `vector` extension isn't available on this Supabase project, both blocks
-- below are silent no-ops. Do NOT write embedding-generation or
-- similarity-search code against this column until GEMINI_API_KEY is
-- actually working — untested cosine-similarity thresholds tuned on zero
-- real embeddings would be guessing, not engineering. See
-- src/lib/pipeline/publisher.ts's duplicate-content gate for where this
-- plugs in once unblocked.

DO $$ BEGIN
  CREATE EXTENSION IF NOT EXISTS vector;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pgvector unavailable on this Supabase plan — skipping, no embedding column added.';
END $$;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') THEN
    ALTER TABLE articles ADD COLUMN IF NOT EXISTS content_embedding vector(768);
    CREATE INDEX IF NOT EXISTS idx_articles_embedding
      ON articles USING ivfflat (content_embedding vector_cosine_ops) WITH (lists = 100);
  END IF;
END $$;
