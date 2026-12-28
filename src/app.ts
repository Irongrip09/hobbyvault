import { headerHtml } from './components/header';
import { bottomNavHtml, sidebarHtml } from './components/nav';
import { renderIcons } from './lib/icons';
import { onRouteChange, parseRoute } from './lib/router';
import { currentSyncStatus } from './sync/status';
import { initSync, SYNC_STATUS_EVENT } from './sync/sync';
import { mountArmiesView } from './views/armiesView';
import { mountPaintsView } from './views/paintsView';
import { mountSettingsView } from './views/settingsView';

async function render(): Promise<void> {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) return;
  const tab = parseRoute();
  app.innerHTML = `
    ${headerHtml(currentSyncStatus())}
    <div class="flex">
      ${sidebarHtml(tab)}
      <main id="view" class="flex-1 p-4 pb-24 md:pb-6 w-full max-w-3xl mx-auto"></main>
    </div>
    ${bottomNavHtml(tab)}
  `;
  const main = app.querySelector<HTMLElement>('#view');
  if (!main) return;
  if (tab === 'armies') await mountArmiesView(main);
  else if (tab === 'settings') await mountSettingsView(main);
  else await mountPaintsView(main);
  renderIcons();
}

export function startApp(): void {
  void render();
  onRouteChange(() => void render());
  void initSync();
  // refresh just the header badge when sync status changes
  window.addEventListener(SYNC_STATUS_EVENT, () => {
    const header = document.querySelector('header');
    if (header) {
      header.outerHTML = headerHtml(currentSyncStatus());
      renderIcons();
    }
  });
}
