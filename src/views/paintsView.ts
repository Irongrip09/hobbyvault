import catalogue from '../data/paints.json';
import { icon } from '../lib/icons';
import { esc } from '../lib/escape';
import type { CataloguePaint } from '../types';

const PAINTS = catalogue as CataloguePaint[];
const TYPES = ['All', ...Array.from(new Set(PAINTS.map((p) => p.type))).sort()];

let query = '';
let typeFilter = 'All';

function filtered(): CataloguePaint[] {
  const q = query.trim().toLowerCase();
  return PAINTS.filter(
    (p) =>
      (typeFilter === 'All' || p.type === typeFilter) &&
      (!q || p.name.toLowerCase().includes(q)),
  );
}

function catalogueCard(p: CataloguePaint): string {
  return `
  <div class="card flex items-center gap-3 py-2.5" data-name="${esc(p.name)}">
    <span class="swatch !w-6 !h-6" style="background:${esc(p.hex)}" title="${esc(p.hex)}"></span>
    <span class="flex-1 min-w-0">
      <span class="block font-medium truncate">${esc(p.name)}</span>
      <span class="chip mt-0.5">${esc(p.type)}</span>
    </span>
    <button class="btn !px-2.5 !py-1.5" data-action="add-paint" data-name="${esc(p.name)}" title="Add to My Paints">
      ${icon('plus', 'w-4 h-4')}
    </button>
  </div>`;
}

function renderCatalogue(main: HTMLElement): void {
  const list = filtered();
  main.innerHTML = `
  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <h2 class="font-display text-2xl text-gold">Paint Catalogue</h2>
      <span class="text-muted text-sm ml-auto">${list.length} of ${PAINTS.length}</span>
    </div>
    <div class="relative">
      <span class="absolute left-3 top-1/2 -translate-y-1/2 text-muted">${icon('search', 'w-4 h-4')}</span>
      <input id="catalogue-search" class="input !pl-9" placeholder="Search paints… (try “abaddon”)" value="${esc(query)}" autocomplete="off" />
    </div>
    <div class="flex gap-1.5 flex-wrap" id="type-filters">
      ${TYPES.map(
        (t) => `<button class="chip cursor-pointer ${t === typeFilter ? '!border-gold text-gold' : ''}" data-type="${esc(t)}">${esc(t)}</button>`,
      ).join('')}
    </div>
    <div class="grid gap-2 sm:grid-cols-2" id="catalogue-grid">
      ${list.map(catalogueCard).join('')}
    </div>
  </section>`;

  const search = main.querySelector<HTMLInputElement>('#catalogue-search');
  search?.addEventListener('input', () => {
    query = search.value;
    renderCatalogue(main);
    main.querySelector<HTMLInputElement>('#catalogue-search')?.focus();
  });
  main.querySelectorAll<HTMLButtonElement>('#type-filters [data-type]').forEach((b) =>
    b.addEventListener('click', () => {
      typeFilter = b.dataset.type ?? 'All';
      renderCatalogue(main);
    }),
  );
  main.querySelectorAll<HTMLButtonElement>('[data-action="add-paint"]').forEach((b) =>
    b.addEventListener('click', () => {
      // Inventory lands in step 4 — for now flash the choice.
      b.closest('.card')?.classList.add('!border-gold');
    }),
  );
}

export async function mountPaintsView(main: HTMLElement): Promise<void> {
  renderCatalogue(main);
}
