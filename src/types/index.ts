export type Locale = 'en' | 'tr' | 'es' | 'de';
export type Section = 'news' | 'guides';
export type TrustLabel = 'official' | 'trusted_source' | 'rumor' | 'speculation';

// ─── Existing article types ───────────────────────────────────────────────────

export interface ArticleSource {
  id: string;
  source_name: string;
  source_url: string;
  source_date?: string | null;
  sort_order: number;
}

export interface ArticleFrontmatter {
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  author: string;
  category: string;
  tags: string[];
  cover?: string;
  coverAlt?: string;
  featured: boolean;
  draft: boolean;
  locale: Locale;
  slug: string;
  translations: Partial<Record<Locale, string>>;
  keywords: string[];
  views?: number;
  trust_label?: TrustLabel;
  game_tag?: string;
  difficulty?: string;
}

export interface Article {
  /** Satirin kendi kimligi: forum konusu `source_article_id` ile buna bagli. */
  id: string;
  frontmatter: ArticleFrontmatter;
  content: string;
  contentHtml: string;
  readingTime: number;
  section: Section;
  sources?: ArticleSource[];
}

export interface DbArticleRow {
  id: string;
  translation_group?: string;
  locale: Locale;
  slug: string;
  title: string;
  summary: string;
  body_html?: string;
  cover_url?: string;
  cover_alt?: string;
  category?: string;
  tags: string[];
  trust_label: TrustLabel;
  status: string;
  published_at?: string;
  updated_at: string;
  created_at: string;
  author_name: string;
  article_sources?: ArticleSource[];
}

export interface DbGuideRow {
  id: string;
  translation_group?: string;
  locale: Locale;
  slug: string;
  title: string;
  summary: string;
  body_html?: string;
  cover_url?: string;
  cover_alt?: string;
  category?: string;
  game_tag: string;
  difficulty?: string;
  status: string;
  published_at?: string;
  updated_at: string;
  created_at: string;
}

export interface CategoryItem {
  key: string;
  icon: string;
  accentColor: 'pink' | 'yellow' | 'cyan';
}

export interface NavItem {
  href: string;
  label: string;
  key: string;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface SeoProps {
  title: string;
  description: string;
  locale: Locale;
  pathname: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  keywords?: string[];
  noindex?: boolean;
}

export interface HreflangEntry {
  hreflang: string;
  href: string;
}

// ─── Community / User types ───────────────────────────────────────────────────

export type UserRole = 'user' | 'moderator' | 'admin';
export type TheoryVerdict = 'likely' | 'possible' | 'fake';

export interface UserProfile {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  bio: string | null;
  location: string | null;
  website: string | null;
  twitter_handle: string | null;
  favorite_character: string | null;
  joined_at: string;
  xp: number;
  level: number;
  reputation: number;
  post_count: number;
  theory_count: number;
  follower_count: number;
  following_count: number;
  is_banned: boolean;
  is_shadow_banned: boolean;
  is_moderator: boolean;
  is_admin: boolean;
  streak_days: number;
  last_active_at: string;
  badge_ids: string[];
}

export interface ForumCategory {
  id: string;
  slug: string;
  name_en: string;
  name_tr: string;
  name_es: string;
  name_de: string;
  description_en: string | null;
  description_tr: string | null;
  description_es: string | null;
  description_de: string | null;
  icon: string;
  color: string;
  sort_order: number;
  thread_count: number;
  is_locked: boolean;
  created_at: string;
  [key: string]: unknown;
}

export interface ForumThread {
  id: string;
  category_id: string;
  category_slug?: string;
  author_id: string | null;
  locale: string;
  title: string;
  body_html: string;
  tags: string[];
  is_pinned: boolean;
  is_locked: boolean;
  is_featured: boolean;
  is_shadow_banned: boolean;
  status: string;
  view_count: number;
  reply_count: number;
  vote_score: number;
  last_reply_at: string;
  created_at: string;
  updated_at: string;
  author?: UserProfile | null;
  category?: ForumCategory | null;
  user_vote?: number | null;
}

export interface ForumReply {
  id: string;
  thread_id: string;
  author_id: string | null;
  parent_id: string | null;
  body_html: string;
  is_accepted: boolean;
  is_shadow_banned: boolean;
  vote_score: number;
  created_at: string;
  updated_at: string;
  author?: UserProfile | null;
  children?: ForumReply[];
  user_vote?: number | null;
}

export interface Theory {
  id: string;
  author_id: string | null;
  locale: string;
  title: string;
  summary: string;
  body_html: string;
  cover_url: string | null;
  tags: string[];
  credibility_score: number;
  vote_likely: number;
  vote_possible: number;
  vote_fake: number;
  is_featured: boolean;
  is_verified: boolean;
  status: string;
  view_count: number;
  reply_count: number;
  created_at: string;
  updated_at: string;
  author?: UserProfile | null;
  user_verdict?: TheoryVerdict | null;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  xp_reward: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface UserAchievement {
  user_id: string;
  achievement_id: string;
  earned_at: string;
  achievement?: Achievement;
}

export interface Crew {
  id: string;
  owner_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  member_count: number;
  reputation: number;
  is_recruiting: boolean;
  is_verified: boolean;
  created_at: string;
  owner?: UserProfile | null;
}

export interface Notification {
  id: string;
  user_id: string;
  type: 'mention' | 'reply' | 'vote' | 'follow' | 'achievement' | 'system';
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  user: UserProfile;
  score: number;
  delta?: number;
}

// ─── Gamification ────────────────────────────────────────────────────────────

export const XP_PER_LEVEL = 500;

export const RANK_NAMES: Record<number, string> = {
  1: 'Street Rookie',
  2: 'Vice Wanderer',
  3: 'Neon Chaser',
  4: 'Vice Insider',
  5: 'Theory Hawk',
  6: 'Rockstar Detective',
  7: 'Vice Veteran',
  8: 'Forum Legend',
  9: 'Vice Elite',
  10: 'Vice Legend',
};

export function getRankName(level: number): string {
  const clamped = Math.min(Math.max(level, 1), 10);
  return RANK_NAMES[clamped] ?? 'Vice Legend';
}

export function getLevelFromXP(xp: number): number {
  return Math.max(1, Math.min(10, Math.floor(xp / XP_PER_LEVEL) + 1));
}

export function getXPProgress(xp: number): { current: number; needed: number; pct: number } {
  const level = getLevelFromXP(xp);
  const levelStart = (level - 1) * XP_PER_LEVEL;
  const current = xp - levelStart;
  const pct = Math.min(100, Math.round((current / XP_PER_LEVEL) * 100));
  return { current, needed: XP_PER_LEVEL, pct };
}

export const BADGES: Record<string, { label: string; icon: string; color: string }> = {
  early_adopter: { label: 'Early Adopter', icon: '🌟', color: '#ffd37a' },
  theorist: { label: 'Theorist', icon: '🔍', color: '#5df2ff' },
  sharpshooter: { label: 'Sharpshooter', icon: '🎯', color: '#ff7d66' },
  vice_legend: { label: 'Vice Legend', icon: '👑', color: '#ffd37a' },
  forum_veteran: { label: 'Forum Veteran', icon: '⚔️', color: '#a78bfa' },
  leak_hunter: { label: 'Leak Hunter', icon: '📡', color: '#5df2ff' },
  crew_captain: { label: 'Crew Captain', icon: '🏴', color: '#ff7d66' },
  verified: { label: 'Verified', icon: '✓', color: '#22c55e' },
};
