/**
 * Crawls the running local site and reports broken internal links.
 * Usage: npx tsx scripts/audit-links.ts [startPaths...]
 */
const BASE = 'http://localhost:3000';

const SEEDS = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ['/tr', '/en', '/es', '/de'];

const seen = new Set<string>();
const broken: { url: string; status: number; foundOn: string }[] = [];
const queue: { path: string; from: string }[] = SEEDS.map(p => ({ path: p, from: 'seed' }));

function extractLinks(html: string): string[] {
  const out: string[] = [];
  const re = /href="(\/[^"#?]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) out.push(m[1]);
  return out;
}

async function main() {
  let checked = 0;
  const MAX = 220;

  while (queue.length && checked < MAX) {
    const { path, from } = queue.shift()!;
    if (seen.has(path)) continue;
    seen.add(path);
    checked++;

    let res: Response;
    try {
      res = await fetch(BASE + path, { redirect: 'follow' });
    } catch (e) {
      broken.push({ url: path, status: 0, foundOn: from });
      continue;
    }

    if (!res.ok) {
      broken.push({ url: path, status: res.status, foundOn: from });
      continue;
    }

    const ct = res.headers.get('content-type') ?? '';
    if (!ct.includes('text/html')) continue;

    const html = await res.text();
    // Only follow links from the 4 locale homepages + top-level section pages,
    // to keep the crawl bounded but still cover every nav path a user clicks.
    const depth = path.split('/').filter(Boolean).length;
    if (depth > 3) continue;

    for (const link of extractLinks(html)) {
      if (seen.has(link)) continue;
      if (link.startsWith('/_next') || link.startsWith('/api')) continue;
      queue.push({ path: link, from: path });
    }
  }

  console.log(`Crawled ${checked} internal URLs.`);
  if (!broken.length) {
    console.log('No broken links found.');
  } else {
    console.log(`\n${broken.length} BROKEN:`);
    for (const b of broken) console.log(`  ${b.status}  ${b.url}   (linked from ${b.foundOn})`);
  }
}

main();
