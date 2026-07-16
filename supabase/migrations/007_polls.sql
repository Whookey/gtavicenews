-- GTAViceNews — Community Polls
-- PostgreSQL 15 compatible. Safe to re-run.

CREATE TABLE IF NOT EXISTS polls (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  question_en   TEXT        NOT NULL,
  question_tr   TEXT        NOT NULL,
  question_es   TEXT        NOT NULL,
  question_de   TEXT        NOT NULL,
  options       JSONB       NOT NULL, -- [{"id":"a","label_en":"...","label_tr":"...","label_es":"...","label_de":"..."}]
  is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS poll_votes (
  user_id     UUID        REFERENCES profiles(id) ON DELETE CASCADE,
  poll_id     UUID        REFERENCES polls(id) ON DELETE CASCADE,
  option_id   TEXT        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, poll_id)
);

CREATE INDEX IF NOT EXISTS idx_poll_votes_poll ON poll_votes(poll_id);
CREATE INDEX IF NOT EXISTS idx_polls_active ON polls(is_active, created_at DESC);

ALTER TABLE polls      ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_votes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public polls are viewable" ON polls;
CREATE POLICY "Public polls are viewable" ON polls FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Poll votes are viewable" ON poll_votes;
CREATE POLICY "Poll votes are viewable" ON poll_votes FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Authenticated users can vote on polls" ON poll_votes;
CREATE POLICY "Authenticated users can vote on polls" ON poll_votes FOR ALL USING (auth.uid() = user_id);

-- Launch poll — community opinion, not game-fact content.
INSERT INTO polls (question_en, question_tr, question_es, question_de, options)
SELECT
  'Which GTA VI protagonist are you more hyped to play as?',
  'GTA VI''de hangi ana karakteri oynamak için daha heyecanlısın?',
  '¿Qué protagonista de GTA VI te emociona más jugar?',
  'Welchen GTA-VI-Protagonisten spielst du lieber?',
  '[
    {"id":"lucia","label_en":"Lucia Caminos","label_tr":"Lucia Caminos","label_es":"Lucia Caminos","label_de":"Lucia Caminos"},
    {"id":"jason","label_en":"Jason Duval","label_tr":"Jason Duval","label_es":"Jason Duval","label_de":"Jason Duval"},
    {"id":"both","label_en":"Both equally","label_tr":"İkisi de eşit","label_es":"Ambos por igual","label_de":"Beide gleich"}
  ]'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM polls WHERE question_en = 'Which GTA VI protagonist are you more hyped to play as?'
);
