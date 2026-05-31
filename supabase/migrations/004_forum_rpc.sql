-- increment_thread_views: SECURITY DEFINER so anon users can call it
CREATE OR REPLACE FUNCTION increment_thread_views(thread_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE forum_threads
  SET view_count = view_count + 1
  WHERE id = thread_id AND status = 'published';
END;
$$;

-- Grant execute to anon and authenticated roles
GRANT EXECUTE ON FUNCTION increment_thread_views(UUID) TO anon, authenticated;
