/**
 * Generates the raster icons referenced by app metadata (favicon-32.png,
 * apple-touch-icon.png) from the existing public/favicon.svg. Both were
 * declared in src/app/layout.tsx's `icons` metadata but never actually
 * existed — every browser request for them 404'd.
 *
 * Rerun after changing favicon.svg.
 */
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const pub = path.join(process.cwd(), 'public');
const svg = fs.readFileSync(path.join(pub, 'favicon.svg'));

async function main() {
  await sharp(svg, { density: 384 })
    .resize(32, 32)
    .png()
    .toFile(path.join(pub, 'favicon-32.png'));
  console.log('wrote favicon-32.png');

  // Apple touch icons must be opaque — iOS renders transparency as black
  // and the source SVG's rounded corners would otherwise clip oddly.
  await sharp(svg, { density: 768 })
    .resize(180, 180)
    .flatten({ background: '#0a0a0a' })
    .png()
    .toFile(path.join(pub, 'apple-touch-icon.png'));
  console.log('wrote apple-touch-icon.png');

  await sharp(svg, { density: 768 })
    .resize(192, 192)
    .png()
    .toFile(path.join(pub, 'icon-192.png'));
  console.log('wrote icon-192.png');

  await sharp(svg, { density: 1024 })
    .resize(512, 512)
    .png()
    .toFile(path.join(pub, 'icon-512.png'));
  console.log('wrote icon-512.png');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
