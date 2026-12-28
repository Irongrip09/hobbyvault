import catalogue from '../data/paints.json';
import { icon } from '../lib/icons';
import { esc } from '../lib/escape';
import { uid } from '../lib/uid';
import { deletePaint, listPaints, putPaint } from '../storage/store';
import type { CataloguePaint, InventoryPaint } from '../types';

const PAINTS = catalogue as CataloguePaint[];
const TYPES = ['All', ...Array.from(new Set(PAINTS.map((p) => p.type))).sort()];

let query = '';
let typeFilter = 'All';
let invQuery = '';

/* ---------------- inventory (My Paints) ---------------- */

function inventoryHtml(items: InventoryPaint[]): string {
  const totalPots = items.reduce((t, p) => t + p.count, 0);
  const q = invQuery.trim().toLowerCase();
  const shown = items.filter((p) => !q || p.name.toLowerCase().includes(q));
  return `
  <section class="space-y-3" id="inventory">
    <div class="flex items-center gap-3 flex-wrap">
      <h2 class="font-display text-2xl text-gold">My Paints</h2>
      <span class="chip chip-owned">${items.length} paint${items.length === 1 ? '' : 's'} · ${totalPots} pot${totalPots === 1 ? '' : 's'}</span>
      <div class="relative ml-auto w-full sm:w-56">
        <span class="absolute left-3 top-1/2 -translate-y-1/2 text-muted">${icon('search', 'w-4 h-4')}</span>
        <input id="inv-search" class="input !pl-9" placeholder="Search my paints…" value="${esc(invQuery)}" autocomplete="off" />
      </div>
    </div>
    ${
      shown.length === 0
        ? `<p class="text-muted text-sm" id="inv-empty">${items.length === 0 ? 'Nothing here yet — add paints from the catalogue below.' : 'No matches.'}</p>`
        : `<div class="grid gap-2" id="inv-grid">
      ${shown
        .map(
          (p) => `
      <div class="card flex items-center gap-3 py-2.5" data-id="${p.id}" data-name="${esc(p.name)}">
        <span class="swatch !w-6 !h-6" style="background:${esc(p.hex)}" title="${esc(p.hex)}"></span>
        <span class="min-w-0 w-36 shrink-0">
          <span class="block font-medium truncate">${esc(p.name)}</span>
          <span class="chip mt-0.5">${esc(p.type)}</span>
        </span>
        <label class="flex items-center gap-1 text-xs text-muted">pots
          <input type="number" min="0" step="1" class="input !w-16 !px-2 !py-1 inv-count" value="${p.count}" />
        </label>
        <input class="input inv-notes" placeholder="notes…" value="${esc(p.notes)}" />
        <span class="text-[11px] text-muted hidden lg:inline" title="Added ${esc(p.dateAdded)}">${esc(p.dateAdded.slice(0, 10))}</span>
        <button class="icon-btn !p-1.5 text-danger" data-action="delete-paint" title="Remove from My Paints">${icon('trash-2', 'w-4 h-4')}</button>
      </div>`,
        )
        .join('')}
    </div>`
    }
  </section>`;
}

/* ---------------- catalogue ---------------- */

function catalogueHtml(ownedNames: Set<string>): string {
  return `
  <section class="space-y-3 mt-8">
    <div class="flex items-center gap-3">
      <h2 class="font-display text-xl text-gold">Paint Catalogue</h2>
      <span class="text-muted text-sm ml-auto" id="catalogue-count">${PAINTS.length} of ${PAINTS.length}</span>
    </div>
    <div class="relative">
      <span class="absolute left-3 top-1/2 -translate-y-1/2 text-muted">${icon('search', 'w-4 h-4')}</span>
      <input id="catalogue-search" class="input !pl-9" placeholder="Search paints… (try “abaddon”)" value="${esc(query)}" autocomplete="off" />
    </div>
    <div class="flex gap-1.5 flex-wrap" id="type-filters">
      ${TYPES.map(
        (t) => `<button class="chip cursor-pointer${t === typeFilter ? ' !border-gold text-gold' : ''}" data-type="${esc(t)}">${esc(t)}</button>`,
      ).join('')}
    </div>
    <div class="grid gap-2 sm:grid-cols-2" id="catalogue-grid">
      ${PAINTS.map((p) => {
        const owned = ownedNames.has(p.name.toLowerCase());
        return `
      <div class="card flex items-center gap-3 py-2.5" data-name="${esc(p.name)}" data-type="${esc(p.type)}">
        <span class="swatch !w-6 !h-6" style="background:${esc(p.hex)}" title="${esc(p.hex)}"></span>
        <span class="flex-1 min-w-0">
          <span class="block font-medium truncate">${esc(p.name)}</span>
          <span class="chip mt-0.5">${esc(p.type)}</span>
        </span>
        <button class="btn !px-2.5 !py-1.5 ${owned ? 'opacity-40' : ''}" data-action="add-paint" data-name="${esc(p.name)}"
          title="${owned ? 'Already in My Paints' : 'Add to My Paints'}" ${owned ? 'disabled' : ''}>
          ${icon(owned ? 'check' : 'plus', 'w-4 h-4')}
        </button>
      </div>`;
      }).join('')}
    </div>
  </section>`;
}

/* In-place filtering — no re-render while typing (the grid has ~400 cards). */
function applyCatalogueFilter(main: HTMLElement): void {
  const q = query.trim().toLowerCase();
  let shown = 0;
  main.querySelectorAll<HTMLElement>('#catalogue-grid .card').forEach((card) => {
    const ok =
      (typeFilter === 'All' || card.dataset.type === typeFilter) &&
      (!q || (card.dataset.name ?? '').toLowerCase().includes(q));
    card.classList.toggle('hidden', !ok);
    if (ok) shown++;
  });
  const count = main.querySelector('#catalogue-count');
  if (count) count.textContent = `${shown} of ${PAINTS.length}`;
  main.querySelectorAll<HTMLButtonElement>('#type-filters [data-type]').forEach((b) => {
    const active = b.dataset.type === typeFilter;
    b.className = 'chip cursor-pointer' + (active ? ' !border-gold text-gold' : '');
  });
}

function applyInventoryFilter(main: HTMLElement): void {
  const q = invQuery.trim().toLowerCase();
  let shown = 0;
  main.querySelectorAll<HTMLElement>('#inv-grid .card').forEach((card) => {
    const ok = !q || (card.dataset.name ?? '').toLowerCase().includes(q);
    card.classList.toggle('hidden', !ok);
    if (ok) shown++;
  });
  const empty = main.querySelector('#inv-empty');
  if (empty) empty.classList.toggle('hidden', shown !== 0 || q === '');
}

/* ---------------- mount & events ---------------- */

export async function mountPaintsView(main: HTMLElement): Promise<void> {
  const render = async (): Promise<void> => {
    const items = (await listPaints()).sort((a, b) => a.name.localeCompare(b.name));
    const ownedNames = new Set(items.map((p) => p.name.toLowerCase()));
    main.innerHTML = inventoryHtml(items) + catalogueHtml(ownedNames);
    applyCatalogueFilter(main);
    applyInventoryFilter(main);

    // inventory search — filter in place, keep focus, no re-render
    const invSearch = main.querySelector<HTMLInputElement>('#inv-search');
    invSearch?.addEventListener('input', () => {
      invQuery = invSearch.value;
      applyInventoryFilter(main);
    });

    // inventory edits (count / notes) — save on change
    main.querySelectorAll<HTMLElement>('#inv-grid .card[data-id]').forEach((card) => {
      const id = card.dataset.id ?? '';
      const count = card.querySelector<HTMLInputElement>('.inv-count');
      const notes = card.querySelector<HTMLInputElement>('.inv-notes');
      // Serialize read-modify-write so rapid edits can't clobber each other.
      let chain: Promise<void> = Promise.resolve();
      const commit = (): Promise<void> => {
        chain = chain.then(async () => {
          const item = (await listPaints()).find((p) => p.id === id);
          if (!item) return;
          item.count = Math.max(0, Math.floor(Number(count?.value) || 0));
          item.notes = notes?.value ?? '';
          item.updatedAt = new Date().toISOString();
          await putPaint(item);
          void render();
        });
        return chain;
      };
      count?.addEventListener('change', () => void commit());
      notes?.addEventListener('change', () => void commit());
      card.querySelector<HTMLButtonElement>('[data-action="delete-paint"]')?.addEventListener('click', async () => {
        if (!confirm(`Remove ${items.find((p) => p.id === id)?.name ?? 'paint'} from My Paints?`)) return;
        await deletePaint(id);
        void render();
      });
    });

    // catalogue search — filter in place, keep focus, no re-render
    const search = main.querySelector<HTMLInputElement>('#catalogue-search');
    search?.addEventListener('input', () => {
      query = search.value;
      applyCatalogueFilter(main);
    });
    main.querySelectorAll<HTMLButtonElement>('#type-filters [data-type]').forEach((b) =>
      b.addEventListener('click', () => {
        typeFilter = b.dataset.type ?? 'All';
        applyCatalogueFilter(main);
      }),
    );
    main.querySelectorAll<HTMLButtonElement>('[data-action="add-paint"]').forEach((b) =>
      b.addEventListener('click', async () => {
        const name = b.dataset.name ?? '';
        const c = PAINTS.find((p) => p.name === name);
        if (!c) return;
        const now = new Date().toISOString();
        const item: InventoryPaint = {
          id: uid(),
          catalogueName: c.name,
          name: c.name,
          hex: c.hex,
          type: c.type,
          count: 1,
          notes: '',
          dateAdded: now,
          updatedAt: now,
        };
        await putPaint(item);
        void render();
      }),
    );
  };

  await render();
}
