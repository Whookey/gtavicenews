export type Locale = 'tr' | 'es' | 'de';
export type Section = 'news' | 'guides';
export type TrustLabel = 'official' | 'trusted_source' | 'rumor' | 'speculation';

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
  frontmatter: ArticleFrontmatter;
  content: string;
  contentHtml: string;
  readingTime: number;
  section: Section;
  sources?: ArticleSource[];
}

// Raw Supabase row types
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
