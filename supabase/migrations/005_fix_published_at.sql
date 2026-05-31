-- Fix articles and guides with missing published_at
-- Sets published_at = created_at for all published rows that have no publish date yet
UPDATE articles
SET published_at = created_at
WHERE published_at IS NULL AND status = 'published';

UPDATE guides
SET published_at = created_at
WHERE published_at IS NULL AND status = 'published';
