-- Two view-count fixes:
--
-- 1. forum_threads.view_count was incremented twice per real visit: the
--    thread page called getThread() once in generateMetadata() and again in
--    the page component, and getThread() fired the increment_thread_views
--    RPC internally on every call. The app code now increments only once,
--    from the page component, guarded by a bot check (src/lib/bot-detection.ts).
--
-- 2. theories.view_count was never incremented at all — no RPC existed.
--    Add increment_theory_views(), mirroring increment_thread_views().
CREATE OR REPLACE FUNCTION increment_theory_views(theory_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE theories
  SET view_count = view_count + 1
  WHERE id = theory_id AND status = 'published';
END;
$$;

GRANT EXECUTE ON FUNCTION increment_theory_views(UUID) TO anon, authenticated;

-- Reset existing counts, which were inflated by double-counting (threads) or
-- otherwise inaccurate/never-populated (theories).
                              UPDATE forum_threads SET view_count = 0;
                              UPDATE theories SET view_count = 0;
