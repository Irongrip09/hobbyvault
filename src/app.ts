import { headerHtml } from './components/header';
import { bottomNavHtml, sidebarHtml } from './components/nav';
import { renderIcons } from './lib/icons';
import { onRouteChange, parseRoute } from './lib/router';
import { currentSyncStatus } from './sync/status';
import { armiesViewHtml } from './views/armiesView';
import { paintsViewHtml } from './views/paintsView';
import { settingsViewHtml } from './views/settingsView';

export function renderShell(): void {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) return;
  const tab = parseRoute();
  const view =
    tab === 'armies' ? armiesViewHtml() : tab === 'settings' ? settingsViewHtml() : paintsViewHtml();
  app.innerHTML = `
    ${headerHtml(currentSyncStatus())}
    <div class="flex">
      ${sidebarHtml(tab)}
      <main id="view" class="flex-1 p-4 pb-24 md:pb-6 max-w-3xl w-full mx-auto">${view}</main>
    </div>
    ${bottomNavHtml(tab)}
  `;
  renderIcons();
}

export function startApp(): void {
  renderShell();
  onRouteChange(renderShell);
}
