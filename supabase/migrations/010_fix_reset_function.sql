-- Fix: reset_fresh_launch()'s profiles UPDATE had no WHERE clause, which
-- Supabase's safeupdate extension rejects ("UPDATE requires a WHERE clause").
-- CREATE OR REPLACE is safe to rerun.
CREATE OR REPLACE FUNCTION reset_fresh_launch() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  TRUNCATE TABLE
    article_sources, content_images, articles, guides,
    feed_items, feed_sources,
    pipeline_runs, pipeline_config,
    thread_votes, reply_votes, saved_threads, forum_replies, forum_threads,
    theory_votes, theories,
    user_achievements, crew_members, crews,
    notifications, reports,
    poll_votes, polls
    CASCADE;

  INSERT INTO pipeline_config DEFAULT VALUES;

  UPDATE profiles SET
    xp = 0, level = 1, reputation = 0,
    post_count = 0, theory_count = 0,
    follower_count = 0, following_count = 0,
    streak_days = 0, badge_ids = '{}'
  WHERE id IS NOT NULL;
END;
$$;
