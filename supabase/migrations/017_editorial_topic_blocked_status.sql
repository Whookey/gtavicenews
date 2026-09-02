-- A topic that cannot be written yet, as distinct from one that failed.
--
-- An evergreen page is synthesised from this site's own reporting, so a topic
-- whose subject the archive does not cover cannot be written at all -- "GTA 4
-- Story Explained" against an archive with no GTA IV in it. Returning it to
-- 'open' looked harmless and was not: the nightly pass takes the two
-- highest-scoring open topics, and one that always bails would consume a slot
-- every night forever while producing nothing.
--
-- 'rejected' is the wrong word for it. Nothing was judged and found wanting;
-- the material simply is not there yet, and analyzeGaps reopens the topic once
-- the archive covers its game.
ALTER TABLE editorial_topics DROP CONSTRAINT IF EXISTS editorial_topics_status_check;

ALTER TABLE editorial_topics ADD CONSTRAINT editorial_topics_status_check
  CHECK (status = ANY (ARRAY['open', 'claimed', 'written', 'published', 'rejected', 'blocked']));
