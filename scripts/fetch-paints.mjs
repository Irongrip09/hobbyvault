// Fetches the Citadel paint catalogue from Arcturus5404/miniature-paints
// (the same source Zoomma1/Warhammer-paint-finder builds paints.json from)
// and vendors it as src/data/paints.json so the app works offline.
import { mkdirSync, writeFileSync } from 'node:fs';

const SRC = 'https://raw.githubusercontent.com/Arcturus5404/miniature-paints/main/paints/Citadel_Colour.md';

const res = await fetch(SRC);
if (!res.ok) throw new Error('fetch failed: ' + res.status);
const md = await res.text();

function normType(set) {
  const s = set.toLowerCase();
  if (s.includes('spray')) return 'Spray';
  if (s.includes('air')) return 'Air';
  if (s.includes('base')) return 'Base';
  if (s.includes('layer')) return 'Layer';
  if (s.includes('shade')) return 'Shade';
  if (s.includes('technical')) return 'Technical';
  if (s.includes('contrast')) return 'Contrast';
  if (s.includes('dry')) return 'Dry';
  return 'Other';
}

const byName = new Map(); // lowercase name → index in paints
const paints = [];
for (const line of md.split('\n')) {
  if (!line.startsWith('|')) continue;
  const cols = line.split('|').map((c) => c.trim());
  // |Name|Set|R|G|B|Hex|  → cols[1]=Name, cols[2]=Set, cols[6]=Hex cell
  const name = (cols[1] ?? '').replace(/^'|'$/g, '');
  const set = cols[2] ?? '';
  const hexCell = cols[6] ?? '';
  if (!name || name === 'Name' || set.startsWith('---')) continue;
  const m = hexCell.match(/#([0-9A-Fa-f]{6})/);
  if (!m) continue;
  const entry = {
    name,
    brand: 'Citadel Colour',
    type: normType(set),
    hex: '#' + m[1].toUpperCase(),
  };
  const key = name.toLowerCase();
  const existing = byName.get(key);
  // Prefer the "real" paint over Air/Spray duplicates of the same colour.
  const rank = (t) => ({ Base: 0, Layer: 1, Contrast: 2, Shade: 3, Technical: 4, Dry: 5, Spray: 6, Air: 7, Other: 8 })[t] ?? 9;
  if (existing === undefined) {
    byName.set(key, paints.length);
    paints.push(entry);
  } else if (rank(entry.type) < rank(paints[existing].type)) {
    paints[existing] = entry;
  }
}

paints.sort((a, b) => a.name.localeCompare(b.name));
mkdirSync('src/data', { recursive: true });
writeFileSync('src/data/paints.json', JSON.stringify(paints, null, 2) + '\n');
console.log('vendored', paints.length, 'Citadel paints → src/data/paints.json');
