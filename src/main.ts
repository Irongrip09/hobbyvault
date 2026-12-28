import './style.css';

// Step 1: empty styled shell — Cinzel title on the dark+gold theme.
const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <main class="min-h-screen flex flex-col items-center justify-center gap-3">
    <h1 class="font-display font-black text-4xl text-gold tracking-wide">HobbyVault</h1>
    <p class="text-muted text-sm">Warhammer painting recipes — shell coming up…</p>
  </main>
`;
