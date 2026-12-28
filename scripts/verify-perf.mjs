import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', e => errs.push(String(e)));
p.on('dialog', d => d.accept());
await p.goto('http://localhost:5173/#/paints', { waitUntil: 'networkidle' });
await p.waitForTimeout(300);

// mark the search input; if the view re-renders, the element is replaced and the marker is gone
await p.evaluate(() => { document.querySelector('#catalogue-search').dataset.marker = 'original'; });
await p.click('#catalogue-search');
const t0 = Date.now();
await p.keyboard.type('abaddon', { delay: 30 }); // 7 keystrokes
const elapsed = Date.now() - t0;
const sameEl = await p.evaluate(() => document.querySelector('#catalogue-search')?.dataset.marker === 'original');
const visible = await p.locator('#catalogue-grid .card:not(.hidden)').count();
const countText = await p.locator('#catalogue-count').textContent();
const value = await p.inputValue('#catalogue-search');
console.log('catalogue: 7 chars in', elapsed, 'ms | same input element (no re-render):', sameEl, '| visible:', visible, '| label:', countText.trim(), '| value:', value);

// type filter chip still works in place
await p.keyboard.press('Control+a');
await p.keyboard.type('shade');
await p.click('[data-type="Shade"]');
await p.waitForTimeout(100);
console.log('after Shade filter:', await p.locator('#catalogue-grid .card:not(.hidden)').count(), '| label:', (await p.locator('#catalogue-count').textContent()).trim());

// armies paint search: no full re-render while typing
await p.goto('http://localhost:5173/#/armies', { waitUntil: 'networkidle' });
await p.fill('#new-army-form [name="name"]', 'Perf Army');
await p.click('#new-army-form button[type="submit"]');
await p.waitForTimeout(300);
await p.evaluate(() => { document.querySelector('.paint-search').dataset.marker = 'original'; });
await p.click('.paint-search');
const t1 = Date.now();
await p.keyboard.type('nuln', { delay: 30 });
const elapsed2 = Date.now() - t1;
const sameEl2 = await p.evaluate(() => document.querySelector('.paint-search')?.dataset.marker === 'original');
const results = await p.locator('[data-role="paint-results"]:not(.hidden) [data-action="assign-paint"]').count();
console.log('army paint search: 4 chars in', elapsed2, 'ms | same element:', sameEl2, '| results:', results);
console.log('pageerrors:', JSON.stringify(errs));
await b.close();
