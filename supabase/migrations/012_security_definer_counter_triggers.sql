-- Every trigger function below maintains a counter/aggregate on a row that
-- belongs to a DIFFERENT user than the one performing the action (voting on
-- someone else's thread/reply/theory, replying to someone else's thread,
-- following someone else, creating a thread in a shared category). None of
-- them were SECURITY DEFINER, so they ran under the ACTING user's RLS
-- context — and every target table's UPDATE policy is scoped to
-- "auth.uid() = owner column", so these updates silently affected 0 rows
-- whenever the acting user wasn't the row's owner. No error was ever
-- thrown (an RLS-filtered UPDATE matching 0 rows is not a Postgres error),
-- which is why this went unnoticed: vote scores, reply counts, follower
-- counts, and forum category thread counts have not been updating for
-- anyone except when a user (harmlessly) acted on their own content.
--
-- Fix: add SECURITY DEFINER SET search_path = public to each, the same
-- pattern already used correctly by handle_new_user() and
-- increment_thread_views() elsewhere in this schema. Function bodies are
-- otherwise unchanged.

CREATE OR REPLACE FUNCTION update_thread_vote_score()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE forum_threads
  SET vote_score = (SELECT COALESCE(SUM(value), 0) FROM thread_votes WHERE thread_id = COALESCE(NEW.thread_id, OLD.thread_id))
  WHERE id = COALESCE(NEW.thread_id, OLD.thread_id);
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION update_reply_vote_score()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE forum_replies
  SET vote_score = (SELECT COALESCE(SUM(value), 0) FROM reply_votes WHERE reply_id = COALESCE(NEW.reply_id, OLD.reply_id))
  WHERE id = COALESCE(NEW.reply_id, OLD.reply_id);
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION update_profile_on_thread()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE profiles SET post_count = post_count + 1, xp = xp + 10
    WHERE id = NEW.author_id;
    UPDATE forum_categories SET thread_count = thread_count + 1
    WHERE id = NEW.category_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION update_theory_credibility()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_likely INTEGER;
  v_possible INTEGER;
  v_fake INTEGER;
  v_total INTEGER;
  v_score NUMERIC;
BEGIN
  SELECT
    COUNT(*) FILTER (WHERE verdict = 'likely'),
    COUNT(*) FILTER (WHERE verdict = 'possible'),
    COUNT(*) FILTER (WHERE verdict = 'fake')
  INTO v_likely, v_possible, v_fake
  FROM theory_votes
  WHERE theory_id = COALESCE(NEW.theory_id, OLD.theory_id);

  v_total := v_likely + v_possible + v_fake;

  IF v_total > 0 THEN
    v_score := ((v_likely * 100) + (v_possible * 50)) / v_total::NUMERIC;
  ELSE
    v_score := 50;
  END IF;

  UPDATE theories
  SET
    vote_likely = v_likely,
    vote_possible = v_possible,
    vote_fake = v_fake,
    credibility_score = v_score
  WHERE id = COALESCE(NEW.theory_id, OLD.theory_id);

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION update_profile_on_theory()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE profiles SET theory_count = theory_count + 1, xp = xp + 20
    WHERE id = NEW.author_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION update_follow_counts()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE profiles SET following_count = following_count + 1 WHERE id = NEW.follower_id;
    UPDATE profiles SET follower_count = follower_count + 1 WHERE id = NEW.following_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE profiles SET following_count = GREATEST(0, following_count - 1) WHERE id = OLD.follower_id;
    UPDATE profiles SET follower_count = GREATEST(0, follower_count - 1) WHERE id = OLD.following_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;
