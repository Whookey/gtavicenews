/**
 * The knowledge graph, and the internal linking that runs on it.
 *
 * Entities (characters, locations, vehicles, missions...) are the nodes that
 * make this a GTA reference site rather than a stream of dated news. A news
 * article about Lucia links to Lucia's page; Lucia's page lists every article
 * that discussed her. That is what turns a story with a two-day traffic life
 * into a permanent internal link into an evergreen page (#19, #137).
 *
 * Matching is done by alias against a curated entity list rather than by
 * asking a model to guess. A controlled vocabulary is the whole point: an
 * open-ended extractor produces "Vice City", "vice city", "Vice-City" and
 * "VC" as four entities and the graph stops being a graph (#135).
 */

import { createAdminClient } from '../supabase/admin';
import { logInfo, logWarn } from './log';

export interface EntityRow {
  id: string;
  entity_type: string;
  slug: string;
  name: string;
  aliases: string[];
  game_key: string | null;
  importance: number;
}

let cache: { at: number; entities: EntityRow[] } | null = null;
const CACHE_MS = 5 * 60_000;

async function loadEntities(): Promise<EntityRow[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.entities;
  const { data } = await createAdminClient()
    .from('entities')
    .select('id, entity_type, slug, name, aliases, game_key, importance')
    .eq('status', 'published');
  const entities = (data ?? []) as EntityRow[];
  cache = { at: Date.now(), entities };
  return entities;
}

/**
 * Find entities genuinely discussed in a text.
 *
 * Word-boundary matching on the name and every alias. Case-insensitive, but
 * an alias shorter than four characters must match case-sensitively — "CJ" is
 * a character, "cj" in the middle of a URL is not.
 */
export function matchEntities(text: string, entities: EntityRow[]): Array<{ entity: EntityRow; hits: number }> {
  const found: Array<{ entity: EntityRow; hits: number }> = [];

  for (const entity of entities) {
    let hits = 0;
    for (const term of [entity.name, ...entity.aliases]) {
      if (term.length < 3) continue;
      const flags = term.length <= 4 ? 'g' : 'gi';
      const re = new RegExp(`\\b${escapeRegex(term)}\\b`, flags);
      hits += (text.match(re) ?? []).length;
    }
    if (hits > 0) found.push({ entity, hits });
  }

  return found.sort((a, b) => b.hits - a.hits || b.entity.importance - a.entity.importance);
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Link one article into the graph.
 *
 * A single passing mention is not a relationship — an article that says
 * "Vice City" once in a list is not *about* Vice City, and linking it there
 * makes the entity page a dumping ground. Two mentions, or one in the
 * headline, is the bar.
 */
export async function linkEntitiesForArticle(articleId: string): Promise<number> {
  const sb = createAdminClient();

  const { data: article } = await sb
    .from('articles')
    .select('id, title, standfirst, summary, body_html, game_key')
    .eq('id', articleId)
    .single();

  if (!article) return 0;

  const entities = await loadEntities();
  if (entities.length === 0) return 0;

  const title = (article.title as string) ?? '';
  const body = `${title}\n${article.standfirst ?? ''}\n${(article.body_html as string ?? '').replace(/<[^>]+>/g, ' ')}`;

  const matches = matchEntities(body, entities).filter(({ entity, hits }) => {
    const inTitle = matchEntities(title, [entity]).length > 0;
    return hits >= 2 || inTitle;
  });

  if (matches.length === 0) return 0;

  const rows = matches.slice(0, 8).map(({ entity, hits }) => ({
    article_id: articleId,
    entity_id: entity.id,
    relevance: Math.min(100, 40 + hits * 12),
  }));

  const { error } = await sb.from('article_entities').upsert(rows, { onConflict: 'article_id,entity_id' });
  if (error) {
    await logWarn('write', 'entity linking failed', { error: error.message }, articleId);
    return 0;
  }

  await logInfo('write', `linked ${rows.length} entities`, {
    entities: matches.slice(0, 8).map(m => m.entity.slug),
  }, articleId);

  return rows.length;
}

/** Articles that discuss an entity — powers the entity page's story list. */
export async function articlesForEntity(entityId: string, locale: string, limit = 12) {
  const { data } = await createAdminClient()
    .from('article_entities')
    .select('relevance, articles!inner(id, slug, title, standfirst, summary, cover_url, cover_alt, published_at, locale, status, deleted_at, game_key)')
    .eq('entity_id', entityId)
    .order('relevance', { ascending: false })
    .limit(limit * 3);

  return (data ?? [])
    .map(r => r.articles as unknown as Record<string, unknown>)
    .filter(a => a && a.locale === locale && a.status === 'published' && !a.deleted_at)
    .slice(0, limit);
}
