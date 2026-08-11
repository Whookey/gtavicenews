import fs from 'fs';
import path from 'path';

const dir = path.join(process.cwd(), 'src', 'messages');
const en = JSON.parse(fs.readFileSync(path.join(dir, 'en.json'), 'utf-8'));

function flatten(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) Object.assign(out, flatten(v as Record<string, unknown>, full));
    else out[full] = String(v);
  }
  return out;
}

const enFlat = flatten(en);
const target = process.argv[2];
const tgt = JSON.parse(fs.readFileSync(path.join(dir, `${target}.json`), 'utf-8'));
const tgtFlat = flatten(tgt);

const missing = Object.keys(enFlat).filter(k => !(k in tgtFlat)).sort();
for (const k of missing) console.log(`${k}\t${enFlat[k]}`);
