import fs from 'fs';
import path from 'path';

const LOCALES = ['en', 'tr', 'es', 'de'] as const;
const dir = path.join(process.cwd(), 'src', 'messages');

function flatten(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flatten(v as Record<string, unknown>, full));
    } else {
      keys.push(full);
    }
  }
  return keys;
}

const sets: Record<string, Set<string>> = {};
for (const loc of LOCALES) {
  const json = JSON.parse(fs.readFileSync(path.join(dir, `${loc}.json`), 'utf-8'));
  sets[loc] = new Set(flatten(json));
  console.log(`${loc}: ${sets[loc].size} keys`);
}

// Union of all keys across locales — a key present in ANY locale should
// exist in all of them, otherwise that locale silently renders the raw key.
const union = new Set<string>();
for (const loc of LOCALES) for (const k of sets[loc]) union.add(k);

console.log(`\nUnion: ${union.size} keys\n`);

let anyMissing = false;
for (const loc of LOCALES) {
  const missing = [...union].filter(k => !sets[loc].has(k)).sort();
  if (missing.length) {
    anyMissing = true;
    console.log(`${loc} is missing ${missing.length} key(s):`);
    for (const k of missing) console.log(`   ${k}`);
    console.log('');
  }
}
if (!anyMissing) console.log('All locales have identical key sets.');
