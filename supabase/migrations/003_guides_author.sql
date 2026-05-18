-- Add author_name to guides table
ALTER TABLE guides
  ADD COLUMN IF NOT EXISTS author_name TEXT NOT NULL DEFAULT 'GTAViceNews';
