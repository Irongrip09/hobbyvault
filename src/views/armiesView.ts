// Step 5 will fill this in (army lists, units, points, paint assignment).
export async function mountArmiesView(main: HTMLElement): Promise<void> {
  main.innerHTML = `
  <section class="space-y-4">
    <h2 class="font-display text-2xl text-gold">My Armies</h2>
    <p class="text-muted text-sm">Armies, units and points land here in step 5.</p>
  </section>`;
}
