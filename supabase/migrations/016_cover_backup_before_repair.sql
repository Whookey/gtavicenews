-- Snapshot every cover before the repair rewrites 140 of them.
--
-- The repair is a judgement about what an image depicts, and a judgement can
-- be wrong in a way a schema change cannot. Keeping the previous values in a
-- table rather than trusting the script to be right means the whole change is
-- one UPDATE ... FROM away from being undone.
CREATE TABLE IF NOT EXISTS cover_backup_2026_09_01 AS
SELECT id, cover_url, cover_alt, now() AS backed_up_at
FROM articles;

ALTER TABLE cover_backup_2026_09_01 ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE cover_backup_2026_09_01 IS
  'Pre-repair cover images. Restore: UPDATE articles a SET cover_url=b.cover_url, cover_alt=b.cover_alt FROM cover_backup_2026_09_01 b WHERE b.id=a.id;';
