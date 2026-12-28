// Step 8 will fill in sign-in / sync controls.
export async function mountSettingsView(main: HTMLElement): Promise<void> {
  main.innerHTML = `
  <section class="space-y-4">
    <h2 class="font-display text-2xl text-gold">Settings</h2>
    <p class="text-muted text-sm">Sync &amp; account controls land here in step 8. Currently local-only.</p>
  </section>`;
}
