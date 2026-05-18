-- GTAViceNews Community Platform — Full Schema
-- Run this in your Supabase SQL Editor

-- ─── Enable extensions ────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── User Profiles ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id                UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username          TEXT UNIQUE NOT NULL,
  display_name      TEXT,
  avatar_url        TEXT,
  banner_url        TEXT,
  bio               TEXT,
  location          TEXT,
  website           TEXT,
  twitter_handle    TEXT,
  favorite_character TEXT,
  joined_at         TIMESTAMPTZ DEFAULT NOW(),
  xp                INTEGER DEFAULT 0,
  level             INTEGER DEFAULT 1,
  reputation        INTEGER DEFAULT 0,
  post_count        INTEGER DEFAULT 0,
  theory_count      INTEGER DEFAULT 0,
  follower_count    INTEGER DEFAULT 0,
  following_count   INTEGER DEFAULT 0,
  is_banned         BOOLEAN DEFAULT FALSE,
  is_shadow_banned  BOOLEAN DEFAULT FALSE,
  is_moderator      BOOLEAN DEFAULT FALSE,
  is_admin          BOOLEAN DEFAULT FALSE,
  streak_days       INTEGER DEFAULT 0,
  last_active_at    TIMESTAMPTZ DEFAULT NOW(),
  badge_ids         TEXT[] DEFAULT '{}',
  CONSTRAINT username_length CHECK (char_length(username) >= 3 AND char_length(username) <= 24),
  CONSTRAINT username_format CHECK (username ~ '^[a-zA-Z0-9_]+$')
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO profiles (id, username, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data->>'username',
      'user_' || substr(NEW.id::text, 1, 8)
    ),
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ─── Forum Categories ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS forum_categories (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug            TEXT UNIQUE NOT NULL,
  name_en         TEXT NOT NULL,
  name_tr         TEXT NOT NULL,
  name_es         TEXT NOT NULL,
  name_de         TEXT NOT NULL,
  description_en  TEXT,
  description_tr  TEXT,
  description_es  TEXT,
  description_de  TEXT,
  icon            TEXT NOT NULL DEFAULT '💬',
  color           TEXT NOT NULL DEFAULT '#5df2ff',
  sort_order      INTEGER DEFAULT 0,
  thread_count    INTEGER DEFAULT 0,
  is_locked       BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Seed default categories
INSERT INTO forum_categories (slug, name_en, name_tr, name_es, name_de, description_en, description_tr, description_es, description_de, icon, color, sort_order) VALUES
  ('general',    'General Discussion', 'Genel Tartışma',   'Discusión General',    'Allgemeine Diskussion', 'Talk about anything GTA VI related', 'GTA VI ile ilgili her şeyi konuş', 'Habla sobre cualquier cosa de GTA VI', 'Diskutiere über alles zu GTA VI', '💬', '#5df2ff', 1),
  ('theories',   'Theories & Speculation', 'Teoriler & Spekülasyon', 'Teorías & Especulación', 'Theorien & Spekulation', 'Post and discuss your GTA VI theories', 'GTA VI teorilerini paylaş ve tartış', 'Publica y discute teorías de GTA VI', 'Poste und diskutiere GTA VI Theorien', '🔍', '#ffd37a', 2),
  ('leaks',      'Leaks & Rumors',     'Sızıntılar & Söylentiler', 'Filtraciones & Rumores', 'Leaks & Gerüchte', 'Discuss leaks, rumors and insider info', 'Sızıntıları ve söylentileri tartış', 'Discute filtraciones y rumores', 'Diskutiere Leaks und Gerüchte', '📡', '#ff7d66', 3),
  ('characters', 'Characters',         'Karakterler',      'Personajes',           'Charaktere', 'Deep dives on Lucia, Jason, and the cast', 'Lucia, Jason ve kadro hakkında', 'Análisis de Lucia, Jason y el elenco', 'Analysen zu Lucia, Jason und dem Cast', '👤', '#a78bfa', 4),
  ('map',        'Map & Locations',    'Harita & Lokasyonlar', 'Mapa & Ubicaciones', 'Karte & Orte', 'Discuss Vice City map details and locations', 'Vice City harita detaylarını tartış', 'Discute los detalles del mapa de Vice City', 'Diskutiere Karten- und Ortsdetails', '🗺️', '#22c55e', 5),
  ('missions',   'Missions & Story',   'Görevler & Hikaye', 'Misiones & Historia', 'Missionen & Geschichte', 'Story speculation and mission details', 'Hikaye spekülasyonu ve görev detayları', 'Especulación sobre la historia', 'Story-Spekulation und Missionsdetails', '🎯', '#f59e0b', 6),
  ('online',     'Online Mode',        'Online Modu',      'Modo Online',          'Online-Modus', 'GTA Online VI news and discussion', 'GTA Online VI haberleri ve tartışması', 'Noticias y discusión de GTA Online VI', 'GTA Online VI News und Diskussion', '🌐', '#ec4899', 7),
  ('media',      'Media & Content',    'Medya & İçerik',   'Medios & Contenido',   'Medien & Inhalte', 'Screenshots, videos, fan art and more', 'Ekran görüntüleri, videolar, fan sanatı', 'Capturas, vídeos, fan art y más', 'Screenshots, Videos, Fan-Art und mehr', '🎨', '#14b8a6', 8)
ON CONFLICT (slug) DO NOTHING;

-- ─── Forum Threads ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS forum_threads (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id     UUID REFERENCES forum_categories(id) ON DELETE CASCADE NOT NULL,
  author_id       UUID REFERENCES profiles(id) ON DELETE SET NULL,
  locale          TEXT NOT NULL DEFAULT 'en',
  title           TEXT NOT NULL,
  body_html       TEXT NOT NULL,
  tags            TEXT[] DEFAULT '{}',
  is_pinned       BOOLEAN DEFAULT FALSE,
  is_locked       BOOLEAN DEFAULT FALSE,
  is_featured     BOOLEAN DEFAULT FALSE,
  is_reported     BOOLEAN DEFAULT FALSE,
  is_shadow_banned BOOLEAN DEFAULT FALSE,
  status          TEXT DEFAULT 'published' CHECK (status IN ('published', 'draft', 'removed')),
  view_count      INTEGER DEFAULT 0,
  reply_count     INTEGER DEFAULT 0,
  vote_score      INTEGER DEFAULT 0,
  last_reply_at   TIMESTAMPTZ DEFAULT NOW(),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_forum_threads_category ON forum_threads(category_id);
CREATE INDEX IF NOT EXISTS idx_forum_threads_author ON forum_threads(author_id);
CREATE INDEX IF NOT EXISTS idx_forum_threads_status ON forum_threads(status);
CREATE INDEX IF NOT EXISTS idx_forum_threads_pinned ON forum_threads(is_pinned);
CREATE INDEX IF NOT EXISTS idx_forum_threads_created ON forum_threads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_forum_threads_vote_score ON forum_threads(vote_score DESC);

-- ─── Forum Replies ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS forum_replies (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  thread_id       UUID REFERENCES forum_threads(id) ON DELETE CASCADE NOT NULL,
  author_id       UUID REFERENCES profiles(id) ON DELETE SET NULL,
  parent_id       UUID REFERENCES forum_replies(id) ON DELETE CASCADE,
  body_html       TEXT NOT NULL,
  is_accepted     BOOLEAN DEFAULT FALSE,
  is_reported     BOOLEAN DEFAULT FALSE,
  is_shadow_banned BOOLEAN DEFAULT FALSE,
  vote_score      INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_forum_replies_thread ON forum_replies(thread_id);
CREATE INDEX IF NOT EXISTS idx_forum_replies_author ON forum_replies(author_id);
CREATE INDEX IF NOT EXISTS idx_forum_replies_parent ON forum_replies(parent_id);

-- ─── Votes ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS thread_votes (
  user_id     UUID REFERENCES profiles(id) ON DELETE CASCADE,
  thread_id   UUID REFERENCES forum_threads(id) ON DELETE CASCADE,
  value       SMALLINT NOT NULL CHECK (value IN (-1, 1)),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, thread_id)
);

CREATE TABLE IF NOT EXISTS reply_votes (
  user_id     UUID REFERENCES profiles(id) ON DELETE CASCADE,
  reply_id    UUID REFERENCES forum_replies(id) ON DELETE CASCADE,
  value       SMALLINT NOT NULL CHECK (value IN (-1, 1)),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, reply_id)
);

-- Functions to update vote scores
CREATE OR REPLACE FUNCTION update_thread_vote_score()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  UPDATE forum_threads
  SET vote_score = (SELECT COALESCE(SUM(value), 0) FROM thread_votes WHERE thread_id = COALESCE(NEW.thread_id, OLD.thread_id))
  WHERE id = COALESCE(NEW.thread_id, OLD.thread_id);
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE TRIGGER on_thread_vote_change
  AFTER INSERT OR UPDATE OR DELETE ON thread_votes
  FOR EACH ROW EXECUTE FUNCTION update_thread_vote_score();

CREATE OR REPLACE FUNCTION update_reply_vote_score()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  UPDATE forum_replies
  SET vote_score = (SELECT COALESCE(SUM(value), 0) FROM reply_votes WHERE reply_id = COALESCE(NEW.reply_id, OLD.reply_id))
  WHERE id = COALESCE(NEW.reply_id, OLD.reply_id);
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE TRIGGER on_reply_vote_change
  AFTER INSERT OR UPDATE OR DELETE ON reply_votes
  FOR EACH ROW EXECUTE FUNCTION update_reply_vote_score();

-- Update thread reply_count and last_reply_at when reply is added
CREATE OR REPLACE FUNCTION update_thread_on_reply()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE forum_threads
    SET reply_count = reply_count + 1, last_reply_at = NOW()
    WHERE id = NEW.thread_id;
    UPDATE profiles SET post_count = post_count + 1, xp = xp + 5
    WHERE id = NEW.author_id;
    UPDATE forum_categories SET thread_count = (
      SELECT COUNT(*) FROM forum_threads WHERE category_id = forum_categories.id AND status = 'published'
    );
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE forum_threads
    SET reply_count = GREATEST(0, reply_count - 1)
    WHERE id = OLD.thread_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE TRIGGER on_reply_change
  AFTER INSERT OR DELETE ON forum_replies
  FOR EACH ROW EXECUTE FUNCTION update_thread_on_reply();

-- Update profile post_count and XP on thread creation
CREATE OR REPLACE FUNCTION update_profile_on_thread()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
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

CREATE OR REPLACE TRIGGER on_thread_created
  AFTER INSERT ON forum_threads
  FOR EACH ROW EXECUTE FUNCTION update_profile_on_thread();

-- ─── Theories ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS theories (
  id                UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  author_id         UUID REFERENCES profiles(id) ON DELETE SET NULL,
  locale            TEXT NOT NULL DEFAULT 'en',
  title             TEXT NOT NULL,
  summary           TEXT NOT NULL,
  body_html         TEXT NOT NULL,
  cover_url         TEXT,
  tags              TEXT[] DEFAULT '{}',
  credibility_score NUMERIC(5,2) DEFAULT 50,
  vote_likely       INTEGER DEFAULT 0,
  vote_possible     INTEGER DEFAULT 0,
  vote_fake         INTEGER DEFAULT 0,
  is_featured       BOOLEAN DEFAULT FALSE,
  is_verified       BOOLEAN DEFAULT FALSE,
  status            TEXT DEFAULT 'published' CHECK (status IN ('published', 'draft', 'removed')),
  view_count        INTEGER DEFAULT 0,
  reply_count       INTEGER DEFAULT 0,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_theories_author ON theories(author_id);
CREATE INDEX IF NOT EXISTS idx_theories_status ON theories(status);
CREATE INDEX IF NOT EXISTS idx_theories_featured ON theories(is_featured);
CREATE INDEX IF NOT EXISTS idx_theories_credibility ON theories(credibility_score DESC);
CREATE INDEX IF NOT EXISTS idx_theories_created ON theories(created_at DESC);

-- Theory votes
CREATE TABLE IF NOT EXISTS theory_votes (
  user_id     UUID REFERENCES profiles(id) ON DELETE CASCADE,
  theory_id   UUID REFERENCES theories(id) ON DELETE CASCADE,
  verdict     TEXT NOT NULL CHECK (verdict IN ('likely', 'possible', 'fake')),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, theory_id)
);

-- Update credibility score when theory voted
CREATE OR REPLACE FUNCTION update_theory_credibility()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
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

CREATE OR REPLACE TRIGGER on_theory_vote_change
  AFTER INSERT OR UPDATE OR DELETE ON theory_votes
  FOR EACH ROW EXECUTE FUNCTION update_theory_credibility();

-- Update profile theory_count on theory creation
CREATE OR REPLACE FUNCTION update_profile_on_theory()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE profiles SET theory_count = theory_count + 1, xp = xp + 20
    WHERE id = NEW.author_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_theory_created
  AFTER INSERT ON theories
  FOR EACH ROW EXECUTE FUNCTION update_profile_on_theory();

-- ─── Achievements ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS achievements (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL,
  icon        TEXT NOT NULL,
  xp_reward   INTEGER DEFAULT 0,
  rarity      TEXT DEFAULT 'common' CHECK (rarity IN ('common', 'rare', 'epic', 'legendary'))
);

INSERT INTO achievements VALUES
  ('early_adopter',  'Early Adopter',   'One of the first members to join GTAViceNews',   '🌟', 100,  'legendary'),
  ('first_post',     'First Post',      'Posted your first thread',                        '✍️', 10,   'common'),
  ('first_theory',   'First Theory',    'Submitted your first theory',                     '🔍', 20,   'common'),
  ('theorist_5',     'Theorist',        'Submitted 5 theories',                            '📖', 50,   'rare'),
  ('theorist_20',    'Master Theorist', 'Submitted 20 theories',                           '🧠', 150,  'epic'),
  ('forum_10',       'Active Member',   'Posted 10 threads or replies',                    '💬', 30,   'common'),
  ('forum_100',      'Forum Veteran',   'Posted 100 threads or replies',                   '⚔️', 200,  'epic'),
  ('liked_50',       'Popular',         'Received 50 upvotes across all posts',            '👍', 75,   'rare'),
  ('crew_captain',   'Crew Captain',    'Created or led a crew',                           '🏴', 100,  'rare'),
  ('streak_7',       'Dedicated',       '7-day activity streak',                           '🔥', 50,   'rare'),
  ('streak_30',      'Vice Legend',     '30-day activity streak',                          '👑', 300,  'legendary'),
  ('follower_100',   'Influencer',      'Gained 100 followers',                            '⭐', 200,  'epic')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS user_achievements (
  user_id        UUID REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_id TEXT REFERENCES achievements(id),
  earned_at      TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, achievement_id)
);

-- ─── Crews ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS crews (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id      UUID REFERENCES profiles(id) ON DELETE SET NULL,
  name          TEXT UNIQUE NOT NULL,
  slug          TEXT UNIQUE NOT NULL,
  description   TEXT,
  logo_url      TEXT,
  banner_url    TEXT,
  member_count  INTEGER DEFAULT 1,
  reputation    INTEGER DEFAULT 0,
  is_recruiting BOOLEAN DEFAULT TRUE,
  is_verified   BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS crew_members (
  crew_id   UUID REFERENCES crews(id) ON DELETE CASCADE,
  user_id   UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role      TEXT DEFAULT 'member' CHECK (role IN ('owner', 'officer', 'member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (crew_id, user_id)
);

-- ─── Follows ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_follows (
  follower_id  UUID REFERENCES profiles(id) ON DELETE CASCADE,
  following_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id != following_id)
);

CREATE OR REPLACE FUNCTION update_follow_counts()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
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

CREATE OR REPLACE TRIGGER on_follow_change
  AFTER INSERT OR DELETE ON user_follows
  FOR EACH ROW EXECUTE FUNCTION update_follow_counts();

-- ─── Notifications ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  type       TEXT NOT NULL CHECK (type IN ('mention', 'reply', 'vote', 'follow', 'achievement', 'system')),
  title      TEXT NOT NULL,
  body       TEXT,
  link       TEXT,
  is_read    BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- ─── Saved Threads ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS saved_threads (
  user_id    UUID REFERENCES profiles(id) ON DELETE CASCADE,
  thread_id  UUID REFERENCES forum_threads(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, thread_id)
);

-- ─── Reports ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reports (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  reporter_id  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  content_type TEXT NOT NULL CHECK (content_type IN ('thread', 'reply', 'theory', 'profile')),
  content_id   UUID NOT NULL,
  reason       TEXT NOT NULL,
  details      TEXT,
  status       TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
  resolved_by  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  resolved_at  TIMESTAMPTZ
);

-- ─── Row Level Security ───────────────────────────────────────────────────────

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE thread_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE reply_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE theories ENABLE ROW LEVEL SECURITY;
ALTER TABLE theory_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE crews ENABLE ROW LEVEL SECURITY;
ALTER TABLE crew_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Profiles: public read, own update
CREATE POLICY "Public profiles are viewable" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Forum categories: public read
CREATE POLICY "Forum categories are public" ON forum_categories FOR SELECT USING (true);

-- Forum threads: public read published, auth create, own update
CREATE POLICY "Published threads are public" ON forum_threads FOR SELECT USING (status = 'published' AND NOT is_shadow_banned);
CREATE POLICY "Authenticated users can create threads" ON forum_threads FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY "Users can update own threads" ON forum_threads FOR UPDATE USING (auth.uid() = author_id);
CREATE POLICY "Admins can manage threads" ON forum_threads FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND (is_moderator OR is_admin))
);

-- Forum replies: public read, auth create, own update
CREATE POLICY "Replies are public" ON forum_replies FOR SELECT USING (NOT is_shadow_banned);
CREATE POLICY "Authenticated users can create replies" ON forum_replies FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY "Users can update own replies" ON forum_replies FOR UPDATE USING (auth.uid() = author_id);
CREATE POLICY "Admins can manage replies" ON forum_replies FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND (is_moderator OR is_admin))
);

-- Votes: auth only
CREATE POLICY "Authenticated users can vote on threads" ON thread_votes FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Authenticated users can vote on replies" ON reply_votes FOR ALL USING (auth.uid() = user_id);

-- Theories: public read, auth create
CREATE POLICY "Published theories are public" ON theories FOR SELECT USING (status = 'published');
CREATE POLICY "Authenticated users can create theories" ON theories FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY "Users can update own theories" ON theories FOR UPDATE USING (auth.uid() = author_id);

-- Theory votes
CREATE POLICY "Authenticated users can vote on theories" ON theory_votes FOR ALL USING (auth.uid() = user_id);

-- Achievements: public read
CREATE POLICY "Achievements are public" ON achievements FOR SELECT USING (true);
CREATE POLICY "User achievements are public" ON user_achievements FOR SELECT USING (true);

-- Crews: public read, auth create
CREATE POLICY "Crews are public" ON crews FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create crews" ON crews FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Crew owners can update" ON crews FOR UPDATE USING (auth.uid() = owner_id);

-- Crew members: public read
CREATE POLICY "Crew members are public" ON crew_members FOR SELECT USING (true);
CREATE POLICY "Auth users can join crews" ON crew_members FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Members can leave" ON crew_members FOR DELETE USING (auth.uid() = user_id);

-- Follows
CREATE POLICY "Follows are public" ON user_follows FOR SELECT USING (true);
CREATE POLICY "Users can follow" ON user_follows FOR INSERT WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Users can unfollow" ON user_follows FOR DELETE USING (auth.uid() = follower_id);

-- Notifications: own only
CREATE POLICY "Users see own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE USING (auth.uid() = user_id);

-- Saved threads
CREATE POLICY "Users see own saved threads" ON saved_threads FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can save threads" ON saved_threads FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unsave threads" ON saved_threads FOR DELETE USING (auth.uid() = user_id);

-- Reports
CREATE POLICY "Users can create reports" ON reports FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "Admins can see reports" ON reports FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND (is_moderator OR is_admin))
);
