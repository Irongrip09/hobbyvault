import catalogue from '../data/paints.json';
import { icon } from '../lib/icons';
import { esc } from '../lib/escape';
import { uid } from '../lib/uid';
import { deleteArmy, listArmies, listPaints, putArmy } from '../storage/store';
import type { Army, CataloguePaint, InventoryPaint, Unit } from '../types';

const PAINTS = catalogue as CataloguePaint[];
let paintSearch = '';

function totalPoints(a: Army): number {
  return a.units.reduce((t, u) => t + (Number(u.points) || 0), 0);
}

function paintChipHtml(name: string, owned: boolean, hex: string): string {
  return `
  <span class="chip ${owned ? 'chip-owned' : 'chip-missing'}" title="${owned ? 'In My Paints' : 'Not in My Paints'}">
    <span class="swatch" style="background:${esc(hex)}"></span>${esc(name)}
    <button class="ml-1 hover:text-danger" data-action="unassign-paint" data-name="${esc(name)}" title="Remove">${icon('x', 'w-3 h-3')}</button>
  </span>`;
}

function armyCardHtml(a: Army, inventory: InventoryPaint[]): string {
  const ownedNames = new Set(inventory.map((p) => p.name.toLowerCase()));
  const assigned = a.paintNames
    .map((n) => PAINTS.find((p) => p.name === n))
    .filter((p): p is CataloguePaint => !!p);
  const q = paintSearch.trim().toLowerCase();
  const results = PAINTS.filter(
    (p) => (!q || p.name.toLowerCase().includes(q)) && !a.paintNames.includes(p.name),
  ).slice(0, 8);

  return `
  <div class="card space-y-3" data-id="${a.id}">
    <div class="flex items-center gap-2 flex-wrap">
      <input class="input !w-48 army-name font-semibold" value="${esc(a.name)}" placeholder="Army name" />
      <input class="input !w-44 army-faction" value="${esc(a.faction)}" placeholder="Faction (e.g. Adeptus Astartes)" />
      <span class="chip ml-auto">${a.units.length} unit${a.units.length === 1 ? '' : 's'} · <strong class="text-gold">${totalPoints(a)} pts</strong></span>
      <button class="icon-btn !p-1.5 text-danger" data-action="delete-army" title="Delete army">${icon('trash-2', 'w-4 h-4')}</button>
    </div>

    <div class="space-y-1.5">
      <p class="text-xs text-muted uppercase tracking-wide">Units</p>
      ${a.units.map((u, i) => `
      <div class="flex items-center gap-2" data-unit="${i}">
        <input class="input unit-name" value="${esc(u.name)}" placeholder="Unit name" />
        <input type="number" min="0" step="5" class="input !w-24 unit-points" value="${u.points}" title="Points" />
        <button class="icon-btn !p-1.5 text-danger" data-action="delete-unit" data-unit="${i}" title="Remove unit">${icon('trash-2', 'w-4 h-4')}</button>
      </div>`).join('')}
      <button class="btn !py-1.5 text-xs" data-action="add-unit">${icon('plus', 'w-3.5 h-3.5')} Add unit</button>
    </div>

    <div class="space-y-1.5">
      <p class="text-xs text-muted uppercase tracking-wide">Paints needed for this army</p>
      <div class="flex flex-wrap gap-1.5" data-role="assigned-paints">
        ${assigned.length === 0 ? '<span class="text-muted text-sm">None assigned yet.</span>' : assigned.map((p) => paintChipHtml(p.name, ownedNames.has(p.name.toLowerCase()), p.hex)).join('')}
      </div>
      <div class="relative">
        <span class="absolute left-3 top-1/2 -translate-y-1/2 text-muted">${icon('search', 'w-4 h-4')}</span>
        <input class="input !pl-9 paint-search" placeholder="Search catalogue to assign a paint…" value="${esc(paintSearch)}" autocomplete="off" />
      </div>
      <div class="grid gap-1.5 sm:grid-cols-2${q ? '' : ' hidden'}" data-role="paint-results">${results.map((p) => `
        <button class="card !py-2 flex items-center gap-2 text-left hover:border-gold" data-action="assign-paint" data-name="${esc(p.name)}">
          <span class="swatch" style="background:${esc(p.hex)}"></span>
          <span class="text-sm truncate">${esc(p.name)}</span>
          <span class="chip ml-auto">${esc(p.type)}</span>
        </button>`).join('') || '<span class="text-muted text-sm">No matches.</span>'}</div>
    </div>
  </div>`;
}

export async function mountArmiesView(main: HTMLElement): Promise<void> {
  const render = async (): Promise<void> => {
    const [armies, inventory] = await Promise.all([listArmies(), listPaints()]);
    main.innerHTML = `
  <section class="space-y-4">
    <div class="flex items-center gap-3">
      <h2 class="font-display text-2xl text-gold">My Armies</h2>
      <span class="chip">${armies.length} arm${armies.length === 1 ? 'y' : 'ies'}</span>
    </div>
    <form id="new-army-form" class="card flex gap-2 flex-wrap items-center">
      <input name="name" class="input !w-52" placeholder="New army name (e.g. Raven Guard)" required autocomplete="off" />
      <input name="faction" class="input !w-52" placeholder="Faction" autocomplete="off" />
      <button type="submit" class="btn btn-primary">${icon('plus', 'w-4 h-4')} Add army</button>
    </form>
    <div class="grid gap-3" id="army-list">
      ${armies.map((a) => armyCardHtml(a, inventory)).join('') || '<p class="text-muted text-sm">No armies yet.</p>'}
    </div>
  </section>`;

    main.querySelector<HTMLFormElement>('#new-army-form')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const form = ev.target as HTMLFormElement;
      const name = form.querySelector<HTMLInputElement>('[name="name"]')?.value.trim();
      const faction = form.querySelector<HTMLInputElement>('[name="faction"]')?.value.trim() ?? '';
      if (!name) return;
      const army: Army = { id: uid(), name, faction, units: [], paintNames: [], updatedAt: new Date().toISOString() };
      await putArmy(army);
      paintSearch = '';
      void render();
    });

    main.querySelectorAll<HTMLElement>('#army-list .card[data-id]').forEach((card) => {
      const id = card.dataset.id ?? '';
      const getArmy = async (): Promise<Army | undefined> => (await listArmies()).find((x) => x.id === id);
      // Serialize read-modify-write per card so rapid edits can't clobber each other.
      let chain: Promise<void> = Promise.resolve();
      const save = (mutate: (a: Army) => void): Promise<void> => {
        chain = chain.then(async () => {
          const a = await getArmy();
          if (!a) return;
          mutate(a);
          a.updatedAt = new Date().toISOString();
          await putArmy(a);
          void render();
        });
        return chain;
      };

      card.querySelector<HTMLInputElement>('.army-name')?.addEventListener('change', (e) =>
        void save((a) => { a.name = (e.target as HTMLInputElement).value.trim() || a.name; }),
      );
      card.querySelector<HTMLInputElement>('.army-faction')?.addEventListener('change', (e) =>
        void save((a) => { a.faction = (e.target as HTMLInputElement).value.trim(); }),
      );

      card.querySelectorAll<HTMLElement>('[data-unit]').forEach((row) => {
        const i = Number(row.dataset.unit);
        row.querySelector<HTMLInputElement>('.unit-name')?.addEventListener('change', (e) =>
          void save((a) => { if (a.units[i]) a.units[i].name = (e.target as HTMLInputElement).value; }),
        );
        row.querySelector<HTMLInputElement>('.unit-points')?.addEventListener('change', (e) =>
          void save((a) => { if (a.units[i]) a.units[i].points = Math.max(0, Number((e.target as HTMLInputElement).value) || 0); }),
        );
        row.querySelector<HTMLButtonElement>('[data-action="delete-unit"]')?.addEventListener('click', () =>
          void save((a) => { a.units.splice(i, 1); }),
        );
      });

      card.querySelector<HTMLButtonElement>('[data-action="add-unit"]')?.addEventListener('click', () =>
        void save((a) => { const u: Unit = { id: uid(), name: 'New unit', points: 0 }; a.units.push(u); }),
      );

      // Paint search updates only this card's results dropdown in place
      // (no full re-render per keystroke, focus is preserved).
      const wireResults = (resultsEl: HTMLElement): void => {
        resultsEl.querySelectorAll<HTMLButtonElement>('[data-action="assign-paint"]').forEach((b) =>
          b.addEventListener('click', () =>
            void save((a2) => { const n = b.dataset.name ?? ''; if (!a2.paintNames.includes(n)) a2.paintNames.push(n); }),
          ),
        );
      };
      const updateResults = async (): Promise<void> => {
        const a = await getArmy();
        if (!a) return;
        const q2 = paintSearch.trim().toLowerCase();
        const resultsEl = card.querySelector<HTMLElement>('[data-role="paint-results"]');
        if (!resultsEl) return;
        const results = PAINTS.filter(
          (p) => (!q2 || p.name.toLowerCase().includes(q2)) && !a.paintNames.includes(p.name),
        ).slice(0, 8);
        resultsEl.classList.toggle('hidden', !q2);
        resultsEl.innerHTML = q2
          ? results.map((p) => `
        <button class="card !py-2 flex items-center gap-2 text-left hover:border-gold" data-action="assign-paint" data-name="${esc(p.name)}">
          <span class="swatch" style="background:${esc(p.hex)}"></span>
          <span class="text-sm truncate">${esc(p.name)}</span>
          <span class="chip ml-auto">${esc(p.type)}</span>
        </button>`).join('') || '<span class="text-muted text-sm">No matches.</span>'
          : '';
        wireResults(resultsEl);
      };
      card.querySelectorAll<HTMLButtonElement>('[data-action="assign-paint"]').forEach((b) =>
        b.addEventListener('click', () =>
          void save((a) => { const n = b.dataset.name ?? ''; if (!a.paintNames.includes(n)) a.paintNames.push(n); }),
        ),
      );
      const ps = card.querySelector<HTMLInputElement>('.paint-search');
      ps?.addEventListener('input', () => {
        paintSearch = ps.value;
        void updateResults();
      });
      card.querySelectorAll<HTMLButtonElement>('[data-action="unassign-paint"]').forEach((b) =>
        b.addEventListener('click', () =>
          void save((a) => { a.paintNames = a.paintNames.filter((n) => n !== b.dataset.name); }),
        ),
      );

      card.querySelector<HTMLButtonElement>('[data-action="delete-army"]')?.addEventListener('click', async () => {
        const a = await getArmy();
        if (!a || !confirm(`Delete army “${a.name}”?`)) return;
        await deleteArmy(id);
        void render();
      });
    });
  };

  await render();
}
