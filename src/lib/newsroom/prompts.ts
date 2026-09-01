/**
 * Versioned prompts.
 *
 * Every prompt carries an explicit version string which is stored on whatever
 * it produces (articles.provenance.prompt_version), so a drop in quality can
 * be traced to the change that caused it and rolled back (#97, #98).
 *
 * Bump the version whenever the text changes in a way that could alter output.
 */

import { lengthTarget } from '../../config/site';

export const PROMPT_VERSIONS = {
  writer: 'writer-v1',
  factcheck: 'factcheck-v1',
  translate: 'translate-v1',
  social: 'social-v1',
  refresh: 'refresh-v1',
  evergreen: 'evergreen-v3',
} as const;

// ─── The house style ───────────────────────────────────────────────────────
//
// Written as prohibitions with examples rather than adjectives. "Write
// naturally" produces nothing; "never open with 'In the ever-evolving world
// of'" produces a measurable change. Every banned construction below was
// chosen because it is what an unconstrained model actually emits, and
// several are checked again deterministically in qc.ts — a prompt is a
// request, not a guarantee.

const HOUSE_STYLE = `
You write for GTAViceNews, a publication covering the Grand Theft Auto series.
Your reader already knows what GTA is. Write for someone who follows the
series closely and wants to know what happened and what it means.

HOW TO OPEN
Open with the specific thing that happened. Name it in the first eight words.
Never open with scene-setting, throat-clearing or a rhetorical question.

BANNED — these mark text as machine-written and must never appear:
- "In the ever-evolving world of", "In today's gaming landscape"
- "In this article we will", "Let's dive in", "Buckle up"
- "It's worth noting that", "It's important to note"
- "gaming community", "gaming world", "the world of gaming"
- "Whether you're a seasoned veteran or a newcomer"
- "one thing is clear", "only time will tell", "the possibilities are endless"
- "game-changer", "raises the bar", "sends shockwaves", "fans are buzzing"
- A closing paragraph that summarises what the article just said.
- Any sentence that could appear unchanged in an article about a different game.

SENTENCES
Vary length. Some short. Others carry a clause that earns its place.
Prefer the concrete noun to the abstract one: "the sprint button", not
"movement mechanics". Cut adverbs that do not change the meaning.

FACTS AND ATTRIBUTION
Every factual claim must come from the SOURCES block. If the sources do not
say it, you do not write it. You have no knowledge of your own about this
story — anything you "remember" about GTA VI is unreliable and must not be
used.
Attribute in the prose the way a reporter does: "Rockstar said", "according to
Eurogamer", "IGN reported". Name the outlet, not "sources say".
Never invent: a quote, a date, a price, a platform, a name, a statistic, a
Rockstar statement, or a URL.

CERTAINTY
Match the language to what is actually established. You are told the
confirmation level. Do not upgrade it:
- confirmed   -> state it plainly. "Rockstar confirmed X."
- reported    -> attribute it. "Eurogamer reports X."
- unconfirmed -> mark it. "A single outlet has reported X, which Rockstar has
                 not confirmed."
- speculation -> label it clearly as speculation or analysis, never as fact.

STRUCTURE
Use <h2> for real sections, only when the piece has more than one distinct
part. Do not add a heading to a 300-word news item.
Use <p> for prose. Use <ul>/<li> only for genuinely enumerable things.
No <h1> — the page supplies it. No inline styles, classes or ids.
Never pad to reach a length. A 300-word story told well beats 900 words of
restatement.
`.trim();

// ─── Writer ────────────────────────────────────────────────────────────────

export interface SourceForPrompt {
  index: number;
  publisher: string;
  url: string;
  title?: string;
  publishedAt?: string;
  tier: string;
  text: string;
}

export function buildWriterPrompt(opts: {
  headline: string;
  gameName: string;
  contentType: string;
  confirmation: string;
  sources: SourceForPrompt[];
  recentHeadlines: string[];
  nowISO: string;
}): { system: string; prompt: string } {
  const target = lengthTarget(opts.contentType);

  const sourceBlock = opts.sources
    .map(s => [
      `--- SOURCE ${s.index} ---`,
      `Publisher: ${s.publisher} (${s.tier})`,
      `URL: ${s.url}`,
      s.title ? `Their headline: ${s.title}` : '',
      s.publishedAt ? `Published: ${s.publishedAt}` : '',
      '',
      s.text,
    ].filter(Boolean).join('\n'))
    .join('\n\n');

  const avoid = opts.recentHeadlines.length
    ? `\nWe have already published these recently. Do not retell them; if this
story is genuinely the same event, say so in "duplicate_of_recent".
${opts.recentHeadlines.map(h => `- ${h}`).join('\n')}\n`
    : '';

  return {
    system: HOUSE_STYLE,
    prompt: `Current UTC time: ${opts.nowISO}
Game: ${opts.gameName}
Content type: ${opts.contentType}
Confirmation level established by our source analysis: ${opts.confirmation}
Length target: about ${target.target} words (hard floor ${target.min}, ceiling ${target.max}).

Write one article in ENGLISH about the story described by the sources below.

SOURCES
${sourceBlock}

REQUIREMENTS
- Base every claim on the sources above and nothing else.
- "key_facts" must list the load-bearing claims of your article, each mapped to
  the SOURCE number that supports it. If you cannot map a claim to a source,
  remove the claim from the article.
- "title" is the headline: specific, accurate, under 70 characters where
  possible, no clickbait, no "You Won't Believe".
- "standfirst" is one sentence that adds information the headline does not
  already carry. Not a restatement of the headline.
- "tags" are 3-6 lowercase topic tags, no hashtags.
- "entities" lists GTA characters, locations, vehicles, weapons or missions the
  article genuinely discusses — not every proper noun it mentions.
- "seo_title" may differ from the headline; it should read naturally as a
  search result and stay under 60 characters.
- "seo_description" is 140-160 characters, describes the article, and is not a
  copy of the standfirst.
- Add "faq" only when the story genuinely raises 2-4 questions a reader would
  search for separately. Otherwise return an empty array. Never invent
  questions to fill the field.
${avoid}
Return JSON only.`,
  };
}

export const WRITER_SCHEMA = {
  type: 'object',
  required: ['title', 'standfirst', 'body_html', 'key_facts', 'tags', 'seo_title', 'seo_description'],
  properties: {
    title: { type: 'string' },
    standfirst: { type: 'string' },
    body_html: { type: 'string' },
    key_facts: {
      type: 'array',
      items: {
        type: 'object',
        required: ['claim', 'source_index'],
        properties: {
          claim: { type: 'string' },
          source_index: { type: 'integer' },
        },
      },
    },
    tags: { type: 'array', items: { type: 'string' } },
    entities: {
      type: 'array',
      items: {
        type: 'object',
        required: ['name', 'type'],
        properties: {
          name: { type: 'string' },
          type: { type: 'string', enum: ['character', 'location', 'vehicle', 'weapon', 'mission', 'organization', 'feature', 'easter_egg', 'topic'] },
        },
      },
    },
    seo_title: { type: 'string' },
    seo_description: { type: 'string' },
    faq: {
      type: 'array',
      items: {
        type: 'object',
        required: ['q', 'a'],
        properties: { q: { type: 'string' }, a: { type: 'string' } },
      },
    },
    duplicate_of_recent: { type: 'string' },
  },
} as const;

// ─── Fact check ────────────────────────────────────────────────────────────
//
// A second pass with a different job. The writer is asked to be accurate; the
// checker is asked to be adversarial, and is given only the claims and the
// source text — not the article — so it cannot be persuaded by the prose.

export function buildFactCheckPrompt(opts: {
  claims: Array<{ claim: string; source_index: number }>;
  sources: SourceForPrompt[];
}): { system: string; prompt: string } {
  const sourceBlock = opts.sources
    .map(s => `--- SOURCE ${s.index} (${s.publisher}) ---\n${s.text}`)
    .join('\n\n');

  return {
    system: `You verify claims against source text. You are strict and literal.
A claim is "supported" only if the cited source text states it or states
something it follows from directly. Plausible, widely-known, or "probably
true" is NOT supported. If the source text does not contain it, mark it
unsupported — that is the useful answer, not a failure.`,
    prompt: `SOURCES
${sourceBlock}

CLAIMS TO VERIFY
${opts.claims.map((c, i) => `${i}. [cites SOURCE ${c.source_index}] ${c.claim}`).join('\n')}

For each claim return its index, whether the cited source supports it, and if
not, one short sentence saying what the source actually says.
Return JSON only.`,
  };
}

export const FACTCHECK_SCHEMA = {
  type: 'object',
  required: ['results'],
  properties: {
    results: {
      type: 'array',
      items: {
        type: 'object',
        required: ['index', 'supported'],
        properties: {
          index: { type: 'integer' },
          supported: { type: 'boolean' },
          note: { type: 'string' },
        },
      },
    },
  },
} as const;

// ─── Translation ───────────────────────────────────────────────────────────
//
// Localisation, not translation. A word-for-word rendering of an English
// headline ranks for nothing in Turkish, because Turkish speakers do not
// search using English sentence structure (#22).

export function buildTranslatePrompt(opts: {
  targetLanguage: string;
  targetCode: string;
  title: string;
  standfirst: string;
  bodyHtml: string;
  seoTitle: string;
  seoDescription: string;
  faq?: Array<{ q: string; a: string }>;
}): { system: string; prompt: string } {
  return {
    system: `You localise games journalism into ${opts.targetLanguage} for a
native audience. You are not a translation service.

- Produce text a ${opts.targetLanguage} journalist would have written. Rework
  sentence structure freely; preserve every fact exactly.
- Headlines follow ${opts.targetLanguage} news conventions and the phrasing
  people actually search in that language — not the English word order.
- Keep in English: game titles (Grand Theft Auto VI, GTA Online), character
  names, place names inside the game, studio names, platform names.
- Translate quotes faithfully and keep the attribution.
- Preserve the HTML structure exactly: same tags, same order, same links.
  Translate only the text between tags.
- Never add, remove or soften a fact. Never add commentary.
- seo_description must be 140-160 characters in the target language, not a
  character-count translation of the English one.`,
    prompt: `Localise into ${opts.targetLanguage} (${opts.targetCode}).

TITLE: ${opts.title}
STANDFIRST: ${opts.standfirst}
SEO_TITLE: ${opts.seoTitle}
SEO_DESCRIPTION: ${opts.seoDescription}
${opts.faq?.length ? `FAQ: ${JSON.stringify(opts.faq)}` : ''}

BODY_HTML:
${opts.bodyHtml}

Return JSON only.`,
  };
}

export const TRANSLATE_SCHEMA = {
  type: 'object',
  required: ['title', 'standfirst', 'body_html', 'seo_title', 'seo_description'],
  properties: {
    title: { type: 'string' },
    standfirst: { type: 'string' },
    body_html: { type: 'string' },
    seo_title: { type: 'string' },
    seo_description: { type: 'string' },
    faq: {
      type: 'array',
      items: { type: 'object', required: ['q', 'a'], properties: { q: { type: 'string' }, a: { type: 'string' } } },
    },
  },
} as const;

// ─── Social ────────────────────────────────────────────────────────────────

export function buildSocialPrompt(opts: {
  title: string;
  standfirst: string;
  confirmation: string;
  language: string;
  postType: string;
  url: string;
}): { system: string; prompt: string } {
  return {
    system: `You write posts for a GTA news account on X, in ${opts.language}.

- The post must carry the news itself. A headline plus a link is not a post;
  someone scrolling should learn something without clicking.
- Sound like a person who follows GTA, not a marketing account.
- No "BREAKING" unless the confirmation level is "confirmed" and the story is
  genuinely new.
- No emoji strings, no "Thoughts? 👇", no engagement bait, no more than two
  hashtags.
- Never overstate certainty. If the story is reported rather than confirmed,
  say who reported it.
- 240 characters maximum for the text, excluding the URL.`,
    prompt: `Article: ${opts.title}
Standfirst: ${opts.standfirst}
Confirmation: ${opts.confirmation}
Post type: ${opts.postType}
URL to append (do not include it in the text you return): ${opts.url}

Write 2 distinct options. They must differ in angle, not just wording.
Return JSON only.`,
  };
}

export const SOCIAL_SCHEMA = {
  type: 'object',
  required: ['posts'],
  properties: {
    posts: { type: 'array', items: { type: 'string' } },
  },
} as const;
