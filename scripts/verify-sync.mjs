import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(String(e)));
p.on('dialog', d => d.accept());
await p.goto('http://localhost:5173/#/paints', { waitUntil: 'networkidle' });

// install fake GitHub API + sync config BEFORE any navigation (goto reloads wipe page JS)
await p.evaluate(() => {
  const store = {};
  window.__fakeRepo = store;
  const realFetch = window.fetch.bind(window);
  window.fetch = async (url, opts = {}) => {
    const u = String(url);
    const m = u.match(/api\.github\.com\/repos\/([^/]+)\/([^/]+)\/contents\/(.+?)(\?|$)/);
    if (!m) return realFetch(url, opts);
    const path = decodeURIComponent(m[3]);
    const method = (opts.method || 'GET').toUpperCase();
    if (method === 'GET') {
      if (!store[path]) return new Response('{"message":"Not Found"}', { status: 404 });
      return new Response(JSON.stringify({ content: store[path].content, sha: store[path].sha }), { status: 200 });
    }
    if (method === 'PUT') {
      const body = JSON.parse(opts.body);
      store[path] = { content: body.content, sha: 'sha-' + Math.random().toString(36).slice(2) };
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return new Response('{}', { status: 200 });
  };
  localStorage.setItem('hobbyvault-github-sync-cfg', JSON.stringify({ token: 'fake', owner: 'me', repo: 'data', branch: 'main', path: 'hobbyvault-data.json' }));
});

// 1. pure merge logic
const merge = await p.evaluate(async () => {
  const { mergeState } = await import('/hobbyvault/src/sync/sync.ts');
  const tomb = (id, at) => ({ key: 'paints:' + id, table: 'paints', id, at });
  const rec = (id, updatedAt) => ({ id, catalogueName: id, name: id, hex: '#000', type: 'Base', count: 1, notes: '', dateAdded: updatedAt, updatedAt });
  const local = { version: 1, savedAt: '', paints: [rec('a', '2026-01-01'), rec('b', '2026-03-01'), rec('c', '2026-01-01')], armies: [], tombstones: [] };
  const remote = { version: 1, savedAt: '', paints: [rec('a', '2026-02-01'), rec('b', '2026-01-15'), rec('d', '2026-01-01')], armies: [], tombstones: [tomb('c', '2026-02-01')] };
  const { merged, changed } = mergeState(local, remote);
  return { changed, ids: merged.paints.map((x) => x.id + '@' + x.updatedAt).sort(), tombs: merged.tombstones.length };
});
console.log('merge (expect a@02-01, b@03-01, d added, c deleted):', JSON.stringify(merge));

// 2. add a paint via UI, then sync — should push to fake repo
await p.fill('#catalogue-search', 'abaddon');
await p.click('#catalogue-grid .card[data-name="Abaddon Black"] [data-action="add-paint"]');
await p.waitForTimeout(300);
const r1 = await p.evaluate(async () => (await import('/hobbyvault/src/sync/sync.ts')).syncNow());
console.log('sync1:', JSON.stringify(r1));
const remote = await p.evaluate(() => JSON.parse(atob(window.__fakeRepo['hobbyvault-data.json'].content)));
console.log('remote paints:', remote.paints.map((x) => x.name));
console.log('header badge:', (await p.locator('#sync-status').textContent()).trim());

// 3. simulate the PC writing a newer army remotely, then pull on this "phone"
await p.evaluate(() => {
  const f = window.__fakeRepo['hobbyvault-data.json'];
  const payload = JSON.parse(atob(f.content));
  payload.armies.push({ id: 'army-remote', name: 'Remote Army', faction: 'X', units: [{ id: 'u1', name: 'Unit', points: 50 }], paintNames: [], updatedAt: new Date().toISOString() });
  f.content = btoa(JSON.stringify(payload, null, 2));
});
const r2 = await p.evaluate(async () => (await import('/hobbyvault/src/sync/sync.ts')).syncNow());
console.log('sync2:', JSON.stringify(r2));
await p.evaluate(() => { location.hash = '#/armies'; });
await p.waitForTimeout(500);
console.log('armies view count (expect 1):', await p.locator('#army-list .card[data-id]').count());
console.log('pageerrors:', JSON.stringify(errs));
await b.close();
