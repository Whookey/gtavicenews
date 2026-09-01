/**
 * Localisation.
 *
 * One canonical English article is written first, then localised per language
 * in independent passes. The previous pipeline asked a single model call to
 * emit all four languages at once, which is why runs died with "Writer output
 * truncated — increase maxOutputTokens": four articles do not fit in one
 * response, and when the fourth was cut off the whole story was lost, English
 * included.
 *
 * Independent passes also mean an independent failure. A German timeout leaves
 * the English, Turkish and Spanish versions untouched and live, and only the
 * German job retries (#92).
 */

import { createAdminClient } from '../supabase/admin';
import { completeJSON } from '../ai/provider';
import { buildTranslatePrompt, TRANSLATE_SCHEMA, PROMPT_VERSIONS } from './prompts';
import { runQC } from './qc';
import { allocateSlug } from './publish';
import { countWords } from './qc';
import { LOCALES } from '../../config/locales';
import { logInfo, logWarn, errMessage } from './log';
import { revalidateForArticle } from './revalidate';

interface SourceArticle {
  id: string;
  translation_group: string;
  story_id: string | null;
  locale: string;
  title: string;
  standfirst: string | null;
  summary: string;
  body_html: string;
  seo_title: string | null;
  seo_description: string | null;
  category: string | null;
  content_type: string;
  confirmation: string;
  tags: string[];
  game_key: string | null;
  cover_url: string | null;
  cover_alt: string | null;
  cover_credit: string | null;
  faq: Array<{ q: string; a: string }> | null;
  provenance: Record<string, unknown>;
}

interface TranslateOutput {
  title: string;
  standfirst: string;
  body_html: string;
  seo_title: string;
  seo_description: string;
  faq?: Array<{ q: string; a: string }>;
}

export interface TranslateResult {
  done: string[];
  failed: Array<{ locale: string; error: string }>;
  skipped: string[];
}

export async function translateArticle(articleId: string): Promise<TranslateResult> {
  const sb = createAdminClient();
  const result: TranslateResult = { done: [], failed: [], skipped: [] };

  const { data, error } = await sb
    .from('articles')
    .select('id, translation_group, story_id, locale, title, standfirst, summary, body_html, seo_title, seo_description, category, content_type, confirmation, tags, game_key, cover_url, cover_alt, cover_credit, faq, provenance')
    .eq('id', articleId)
    .single();

  if (error || !data) throw new Error(`cannot load article ${articleId}: ${error?.message}`);
  const source = data as SourceArticle;

  // Which languages already exist for this story — makes the whole job
  // re-runnable without producing duplicates.
  const { data: existing } = await sb
    .from('articles')
    .select('locale')
    .eq('translation_group', source.translation_group);
  const have = new Set((existing ?? []).map(r => r.locale as string));

  const targets = LOCALES.filter(l => l.code !== source.locale && !have.has(l.code));
  if (targets.length === 0) return result;

  const { data: sourceRows } = await sb
    .from('article_sources')
    .select('source_name, source_url, publisher, source_type, reliability, claim, source_date')
    .eq('article_id', source.id)
    .order('sort_order');

  // What the original ran to, so a translation is judged against the article
  // it is a translation OF.
  //
  // A fixed English word floor punishes the language rather than the work.
  // Turkish is agglutinative: "evimde" carries what English needs three words
  // for, so a faithful Turkish rendering of a 720-word guide lands near 615
  // and was being rejected as "too short" for saying the same thing more
  // economically. Nothing was missing from it.
  //
  // 70% is wide enough for that compression and still narrow enough to catch
  // a translation that genuinely dropped a section.
  const sourceWords = countWords(source.body_html);
  const translationFloor = Math.round(sourceWords * 0.7);

  for (const target of targets) {
    try {
      const localized = await translateOne(source, target.code, target.englishName);

      const qc = runQC({
        minWords: translationFloor,
        title: localized.title,
        standfirst: localized.standfirst,
        bodyHtml: localized.body_html,
        seoTitle: localized.seo_title,
        seoDescription: localized.seo_description,
        contentType: source.content_type,
        confirmation: source.confirmation,
        // The English original already proved its sourcing; the translation
        // inherits it. Re-deriving it here would fail every locale for a
        // reason that has nothing to do with the translation.
        sourceUrls: (sourceRows ?? []).map(r => r.source_url as string),
      });

      // A translation that trips the gate is not worth publishing broken, but
      // it must not take the story down either — it is simply absent, and
      // hreflang will not advertise a language we did not ship (#120).
      if (!qc.ok) {
        result.failed.push({ locale: target.code, error: qc.errors.join('; ') });
        await logWarn('translate', `QC rejected ${target.code} translation`, {
          errors: qc.errors, article: source.title,
        }, source.id);
        continue;
      }

      const slug = await allocateSlug(sb, target.code, localized.title);
      const { data: inserted, error: insErr } = await sb.from('articles').insert({
        translation_group: source.translation_group,
        story_id: source.story_id,
        locale: target.code,
        slug,
        title: localized.title,
        standfirst: localized.standfirst,
        summary: localized.standfirst,
        body_html: qc.cleanHtml,
        seo_title: localized.seo_title,
        seo_description: localized.seo_description,
        cover_url: source.cover_url,
        cover_alt: source.cover_alt,
        cover_credit: source.cover_credit,
        category: source.category,
        content_type: source.content_type,
        confirmation: source.confirmation,
        tags: source.tags,
        game_key: source.game_key,
        faq: localized.faq && localized.faq.length > 0 ? localized.faq : null,
        status: 'published',
        review_status: 'published',
        published_at: new Date().toISOString(),
        word_count: countWords(qc.cleanHtml),
        revision: 1,
        is_ai_generated: true,
        author_name: 'GTAViceNews Newsroom',
        trust_label: source.confirmation === 'confirmed' ? 'official'
          : source.confirmation === 'reported' ? 'trusted_source'
          : source.confirmation === 'unconfirmed' ? 'rumor' : 'speculation',
        provenance: {
          ...source.provenance,
          translated_from: source.id,
          prompt_version: PROMPT_VERSIONS.translate,
        },
      }).select('id').single();

      if (insErr) throw new Error(insErr.message);

      // Sources travel with the translation: a reader in any language gets the
      // same citation chain.
      if (inserted && sourceRows?.length) {
        await sb.from('article_sources').insert(
          sourceRows.map((r, i) => ({
            article_id: inserted.id,
            source_name: r.source_name,
            source_url: r.source_url,
            publisher: r.publisher,
            source_type: r.source_type,
            reliability: r.reliability,
            claim: r.claim,
            source_date: r.source_date,
            sort_order: i,
          })),
        );
      }

      await revalidateForArticle(target.code, slug);
      result.done.push(target.code);
    } catch (err) {
      result.failed.push({ locale: target.code, error: errMessage(err) });
      await logWarn('translate', `${target.code} translation failed`, { error: errMessage(err) }, source.id);
    }
  }

  await logInfo('translate', `localised "${source.title.slice(0, 60)}"`, {
    done: result.done, failed: result.failed.map(f => f.locale),
  }, source.id);

  // A partial failure is worth retrying later; a complete one is worth
  // retrying now. Throwing lets the job queue's backoff handle it.
  if (result.done.length === 0 && result.failed.length > 0) {
    throw new Error(`all translations failed: ${result.failed.map(f => `${f.locale}: ${f.error}`).join(' | ')}`);
  }

  return result;
}

async function translateOne(source: SourceArticle, code: string, language: string): Promise<TranslateOutput> {
  const { system, prompt } = buildTranslatePrompt({
    targetLanguage: language,
    targetCode: code,
    title: source.title,
    standfirst: source.standfirst ?? source.summary,
    bodyHtml: source.body_html,
    seoTitle: source.seo_title ?? source.title,
    seoDescription: source.seo_description ?? source.summary,
    faq: source.faq ?? undefined,
  });

  const { data } = await completeJSON<TranslateOutput>({
    task: 'translate',
    system,
    prompt,
    schema: TRANSLATE_SCHEMA as unknown as Record<string, unknown>,
    // Generous: the body comes back in full, and truncation here is the exact
    // failure mode that broke the previous pipeline.
    maxTokens: 12_000,
    temperature: 0.4,
    promptVersion: PROMPT_VERSIONS.translate,
    refId: source.id,
  });

  return data;
}

/** Which languages a story is missing — used by the admin panel and audits. */
export async function translationStatus(translationGroup: string): Promise<{ have: string[]; missing: string[] }> {
  const { data } = await createAdminClient()
    .from('articles')
    .select('locale')
    .eq('translation_group', translationGroup)
    .eq('status', 'published');

  const have = (data ?? []).map(r => r.locale as string);
  return {
    have,
    missing: LOCALES.map(l => l.code).filter(c => !have.includes(c)),
  };
}

