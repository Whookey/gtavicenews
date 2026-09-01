-- Who the cover image belongs to.
--
-- Split out from cover_alt because the two say different things and a reader
-- needs both. cover_alt describes what the picture shows, for someone who
-- cannot see it. cover_credit names the rights holder, which is what makes
-- illustrating an article with Rockstar's own promotional art honest use
-- rather than quiet appropriation -- and what an ad network looks for when it
-- checks whether a site is republishing images it has no claim to.
ALTER TABLE articles ADD COLUMN IF NOT EXISTS cover_credit TEXT;

COMMENT ON COLUMN articles.cover_credit IS
  'Rights holder for cover_url, rendered visibly under the image. NULL only when there is no cover.';
