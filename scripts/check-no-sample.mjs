#!/usr/bin/env node
/**
 * Fails if a production build ships sample data or dev-only tools
 * (architecture §2.2, §8) in its client (static) or server output.
 * Run after `npm run build`:
 *   node scripts/check-no-sample.mjs            # checks .next
 *   node scripts/check-no-sample.mjs .next-e2e  # another build folder
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const dist = process.argv[2] ?? process.env.NEXT_DIST_DIR ?? '.next';
// Strings that exist only in data/sample and the dev tools.
const MARKERS = [
  'Aisyah Rahman',
  'p-aisyah',
  'Fire live event',
  'Sample data (dev only)',
  'Component gallery',
];

const roots = ['static', 'server'].map((d) => path.join(dist, d));
for (const root of roots) {
  if (!existsSync(root)) {
    console.error(`No build found at ${root}. Run the production build first.`);
    process.exit(2);
  }
}
const hits = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(js|css|html|json)$/.test(name)) {
      const text = readFileSync(full, 'utf8');
      for (const m of MARKERS) if (text.includes(m)) hits.push(`${full}: "${m}"`);
    }
  }
};
roots.forEach(walk);
if (hits.length) {
  console.error('Sample data or dev tools found in the production build:\n' + hits.join('\n'));
  process.exit(1);
}
console.log(`OK: no sample data or dev tools in ${roots.join(' or ')}`);
