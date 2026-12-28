import type { Tab } from '../types';

export function parseRoute(): Tab {
  const h = window.location.hash.replace(/^#\/?/, '');
  if (h.startsWith('armies')) return 'armies';
  if (h.startsWith('settings')) return 'settings';
  return 'paints';
}

export function navigate(tab: Tab): void {
  window.location.hash = `#/${tab}`;
}

export function onRouteChange(cb: () => void): void {
  window.addEventListener('hashchange', cb);
}
