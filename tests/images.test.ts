import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isRenderableImage, normalizeImageUrl } from '../src/config/images';
import { officialArtFor, GAME_ART } from '../src/config/game-art';
import { creditForUrl } from '../src/config/credits';

// Each of these is a wrong image that actually shipped, not a hypothetical.

test('stock photography cannot be used as a cover', () => {
  // 36 articles carried Unsplash photographs; one street corner was the cover
  // of fourteen articles across five different games.
  assert.equal(
    isRenderableImage('https://images.unsplash.com/photo-1503891450247-ee5f8ec46dc3?w=1200'),
    false,
  );
});

test('official game art is renderable from every host the registry names', () => {
  for (const [game, art] of Object.entries(GAME_ART)) {
    for (const a of art) {
      assert.ok(isRenderableImage(a.url), `${game}: ${a.url} is not in the host allowlist`);
    }
  }
});

test('every registry entry describes the picture and names a rights holder', () => {
  for (const [game, art] of Object.entries(GAME_ART)) {
    for (const a of art) {
      assert.ok(a.description.length > 15, `${game}: description too short to be alt text`);
      assert.ok(a.credit.length > 0, `${game}: missing credit`);
    }
  }
});

test('the same article always gets the same picture', () => {
  // Alt text and cover are stored per row, so a picture that changed between
  // runs would give four language editions of one story four different heroes.
  const a = officialArtFor('gta6', 'translation-group-abc');
  const b = officialArtFor('gta6', 'translation-group-abc');
  assert.deepEqual(a, b);
});

test('different articles get different pictures', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) seen.add(officialArtFor('gta5', `group-${i}`)!.url);
  assert.ok(seen.size > 3, `only ${seen.size} distinct covers across 40 articles`);
});

test('an unknown game falls back to series art rather than to nothing', () => {
  assert.ok(officialArtFor('gta_unreleased_9', 'seed'));
  assert.ok(officialArtFor(null, 'seed'));
});

test('HTML entities in a feed URL are decoded', () => {
  // Feed XML escapes ampersands, so og:image URLs arrive with &amp; intact and
  // the CDN reads `amp;quality` as an unknown parameter.
  const out = normalizeImageUrl('https://assetsio.gnwcdn.com/x.jpg?width=690&amp;quality=85');
  assert.ok(!out!.includes('&amp;'), out!);
  assert.ok(out!.includes('quality=85'), out!);
});

test('thumbnail widths are raised to something Discover will accept', () => {
  // GameSpot's og:image is ?w=300. Discover requires 1200px, so a 300px cover
  // is not a small picture, it is an article that cannot be surfaced.
  assert.equal(
    normalizeImageUrl('https://www.gamespot.com/a.jpg?w=300'),
    'https://www.gamespot.com/a.jpg?w=1200',
  );
  assert.equal(
    normalizeImageUrl('https://assetsio.gnwcdn.com/a.jpg?width=690'),
    'https://assetsio.gnwcdn.com/a.jpg?width=1200',
  );
});

test('a width that is already large is left alone', () => {
  const url = 'https://assetsio.gnwcdn.com/a.jpg?width=1920&quality=85';
  assert.equal(normalizeImageUrl(url), url);
});

test('a fixed height is dropped when the width is raised', () => {
  // Keeping the original height against a wider image letterboxes it.
  const out = normalizeImageUrl('https://www.gamespot.com/a.jpg?w=300&h=169');
  assert.ok(!out!.includes('h=169'), out!);
});

test('publisher CDNs are credited to the masthead, not the hostname', () => {
  assert.equal(creditForUrl('https://assetsio.gnwcdn.com/a.jpg'), 'Eurogamer');
  assert.equal(creditForUrl('https://assets1.ignimgs.com/a.jpg'), 'IGN');
  assert.equal(creditForUrl('https://i.ytimg.com/vi/x/maxresdefault.jpg'), 'Rockstar Games');
});

test('an unknown host gets no credit rather than a guessed one', () => {
  // A wrong credit attributes someone's work to a party that did not make it.
  assert.equal(creditForUrl('https://example.com/a.jpg'), null);
  assert.equal(creditForUrl(null), null);
});
