# Content pipeline

## The rule that governs everything

**A claim that cannot be traced to retrieved source text is not published.**

Every other rule here is downstream of that one.

## How an article gets made

### 1. Signals

17 sources, polled on their own cadence with conditional GET. A cheap keyword
pass scores relevance before any model is involved — a general gaming feed
carries ~50 items an hour and maybe two concern GTA, and asking a model about
the other 48 would cost more per day than the articles do.

The relevance gate requires the game to be named **in the headline**. A GTA
mention in the body almost always means the article is about something else
("Fable Reboot's Main Story Is About 20 Hours Long" named GTA 6 in passing and
became a story before this rule existed).

### 2. Stories

Signals are grouped by headline similarity — containment and Jaccard,
best-of-two, with a floor of two shared meaningful words. Plain Jaccard
under-merges paraphrases, because the longer headline's extra words inflate the
union and drag the score below threshold for a pair any editor would call the
same story.

From the group we derive:

- **confirmation** — from *who* carried it, never from how big it sounds.
  Official source → `confirmed`. Two independent publishers → `reported`. One
  trusted outlet → `unconfirmed`. Otherwise → `speculation`.
- **importance** — 0-100, and **capped by publisher count**: one publisher
  cannot exceed 58 however excitable the wording. Corroboration is a ceiling,
  not a bonus. Before this cap, a single-source item about a Godzilla remaster
  reached 87 and outranked corroborated GTA VI reporting.

Google News items count as their *publisher*, not as Google — otherwise three
Google queries turn one blog post into a corroborated fact.

### 3. Retrieval

The story's source URLs are fetched and the article text extracted. Aggregator
links are skipped: they carry no fetchable article, and "news.google.com" is
not a source.

If nothing is retrievable and fewer than two publishers gave a substantial
syndicated summary, **the story is not written**. It stays open and waits for
more reporting.

### 4. Writing

One model call, English only, with the retrieved source text inline. The house
style in `prompts.ts` is written as prohibitions with examples, because "write
naturally" produces nothing while "never open with 'In the ever-evolving world
of'" produces a measurable change.

The writer must return `key_facts` mapping each load-bearing claim to the
source number supporting it. A claim it cannot map, it must remove.

### 5. Fact check

A second call with a different job: adversarial, and given only the claims and
the source text — not the article, so it cannot be persuaded by the prose. If a
third or more of the claims are unsupported, the article is held for review.

This catches real hallucinations. On the first live run it held an article in
which the writer had invented publication dates for three sources whose feeds
had supplied only headlines.

### 6. The gate

`runQC` runs last and has the final say, whatever the model returned:

- sources present (unconditional)
- length against the **content type's** floor, not one global minimum
- banned constructions ("game-changer", "only time will tell", ...)
- certainty language matching the story's confirmation level
- **every outbound link must be to a domain we retrieved**
- not a near-duplicate of something already live

The previous system published on `confidence >= 0.82` — a number the writer
supplied about its own output.

### 7. After publication

Three independent jobs: translate, social, link entities. Each is separately
idempotent, so a German timeout cannot delay the Spanish version or the tweet,
and none of them can damage the article that is already live.

## Updating rather than duplicating

When new signals arrive on a published story it becomes `updating`, and
`refreshArticle` edits the existing piece in place — same URL, same rankings,
previous text kept as a revision.

Articles asserting volatile facts (release dates, prices, platforms) also carry
a decay horizon and are re-examined on schedule, highest-traffic first.

A refresh that fails the gate leaves the published article exactly as it was.

## Evergreen

News decays; guides do not. `editorial_topics` holds a seeded topical map — the
GTA VI launch cluster exists *before* launch day — plus gaps found by analysing
what the site is missing relative to each game's editorial priority.

Evergreen pieces are synthesised from our own published, sourced reporting,
never from model recall. A topic with nothing behind it is not written.

## Content types and length

There is no global minimum word count. Each type carries its own floor, target
and ceiling (`config/site.ts`). A 300-word breaking flash told well is a better
article than 900 words of restatement, and the previous system's blanket
700-word floor is what produced the padding.
