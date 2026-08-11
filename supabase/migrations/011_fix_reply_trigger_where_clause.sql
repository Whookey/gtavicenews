-- Fix: update_thread_on_reply()'s forum_categories UPDATE had no WHERE
-- clause, which Supabase's safeupdate extension rejects ("UPDATE requires
-- a WHERE clause") — this silently failed EVERY forum reply insert since
-- launch (the trigger runs in the same transaction as the INSERT, so the
-- whole insert rolled back). Confirmed via a live end-to-end test: posting
-- a reply threw "UPDATE requires a WHERE clause" and never created a row.
--
-- The block was also redundant/misplaced: forum_categories.thread_count
-- should only change when a THREAD is created/removed, not on every reply
-- — update_profile_on_thread() (AFTER INSERT ON forum_threads) already
-- handles that correctly with a proper WHERE clause. Just remove it here.
--
-- Also adding SECURITY DEFINER: without it, this trigger's UPDATE
-- forum_threads runs as the REPLYING user, and forum_threads' only UPDATE
-- policy is "auth.uid() = author_id" — so replying to someone ELSE's
-- thread silently updates 0 rows (reply_count/last_reply_at never bump).
-- Same class of bug as the WHERE-clause one, just silent instead of a
-- thrown error. See migration 012 for the same fix applied to every other
-- counter-maintaining trigger function in the schema.
CREATE OR REPLACE FUNCTION update_thread_on_reply()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE forum_threads
    SET reply_count = reply_count + 1, last_reply_at = NOW()
    WHERE id = NEW.thread_id;
    UPDATE profiles SET post_count = post_count + 1, xp = xp + 5
    WHERE id = NEW.author_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE forum_threads
    SET reply_count = GREATEST(0, reply_count - 1)
    WHERE id = OLD.thread_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;
