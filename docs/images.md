# Images

## The rule

An article's picture must depict what the article is about, or the article
has no picture. There is no third option, and in particular there is no
decorative one.

This is a sourcing rule, not a design preference. V1 treated the hero as a
slot to be filled and filled it two ways, both of which made claims the
reporting did not:

* **36 articles carried Unsplash stock photography.** One photograph of a
  street corner was the cover of fourteen articles across five different
  games. It shows a place that exists in no Grand Theft Auto game.
* **100 carried AI-generated neon cityscapes**, stored under `ai-covers/`.
  These are the serious ones. They are competent, attractive, and invented,
  and one of them sat beneath the headline *"Official GTA VI Visual Confirms
  Dynamic Port of Miami Location"* — where a reader has every reason to take
  the picture for the official visual the headline describes. That is a
  fabricated claim. It differs from an invented quote only in being made in
  pixels.

An illustration that misleads is a factual error in the same way a wrong date
is. The standard applied to sentences applies to pictures.

## Where a cover comes from

In order, in `pickCover` (`newsroom/write.ts`):

1. **The image the outlet published with this exact report.** Nothing beats
   it — someone who read the story chose it.
2. **Official first-party art of the game being written about**, from
   `config/game-art.ts`: Rockstar's own trailer key art and Steam store
   screenshots. Not the specific event, but genuinely the subject.
3. **Nothing.** The article publishes as a clean text card.

Reference pages invert 1 and 2. An evergreen page is not about a single
event, so a news photograph drags the caption of the event it was taken for
onto a page about something more general — which is how *"Rockstar confirms
GTA 6 won't have microtransactions"* ended up captioning *"GTA 6 vs GTA 5:
What Has Actually Changed"*.

## Alt text and credit

Two fields, because they answer different questions.

`cover_alt` says **what the picture shows**, for a reader who cannot see it.
It is never the headline. Under an official GTA V screenshot, a caption
repeating the headline tells a reader the image shows something it does not.

`cover_credit` names **the rights holder**, and renders visibly under the
hero. It is what makes illustrating an article with Rockstar's promotional
art honest use rather than quiet appropriation, and it is what an ad network
looks for when it checks whether a site is republishing images it has no
claim to. `config/credits.ts` maps CDN hostnames back to mastheads, because
Eurogamer's images come from `assetsio.gnwcdn.com` and IGN's from
`ignimgs.com`. An unmapped host gets no credit rather than a guessed one: a
wrong credit attributes someone's work to a party that did not make it.

## Two silent URL faults

Both let the image load, so nothing looked broken while the article quietly
underperformed. `normalizeImageUrl` fixes both:

* Feed XML escapes ampersands, so og:image URLs arrive as
  `?width=690&amp;quality=85` and some CDNs read `amp;quality` as an unknown
  parameter and serve a default rendition.
* Publishers advertise thumbnail widths — GameSpot's og:image is `?w=300`,
  Eurogamer's `?width=690`. Google Discover and the news carousel want 1200px,
  so a 300px cover is not a small picture; it is an article that cannot appear
  on the surfaces that carry most of a games site's traffic. Both CDNs honour
  a raised width, checked against live responses.

## Adding a publisher

One line in `config/images.ts`, paired with the outlet it belongs to, and one
in `config/credits.ts`. The allowlist is shared with `next.config.ts`, so a
host that is not in it returns 400 from `/_next/image` and produces a broken
hero on every copy of the article — which is why covers are validated at
write time and an unrenderable one becomes "no image" instead.

`images.unsplash.com` is deliberately absent. Removing the host is what stops
stock photography coming back by accident.

## Repairing existing rows

```bash
npx tsx scripts/fix-covers.ts          # report
npx tsx scripts/fix-covers.ts --apply  # write
```

Idempotent. Previous values are in `cover_backup_2026_09_01`; restore with the
statement in that table's comment.
