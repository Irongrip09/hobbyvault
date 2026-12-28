import { icon } from '../lib/icons';
import type { Tab } from '../types';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'paints', label: 'My Paints', icon: 'palette' },
  { id: 'armies', label: 'My Armies', icon: 'swords' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

function tabLink(t: { id: Tab; label: string; icon: string }, active: Tab): string {
  const on = t.id === active;
  return `
    <a href="#/${t.id}" data-tab="${t.id}"
       class="flex flex-col md:flex-row items-center md:gap-2.5 px-3 py-2 md:py-2.5 rounded-lg text-xs md:text-sm transition-colors
              ${on ? 'text-gold bg-surface2' : 'text-muted hover:text-cream'}">
      ${icon(t.icon, 'w-5 h-5')}<span>${t.label}</span>
    </a>`;
}

/** Bottom navigation bar — phone-first (hidden on md and up). */
export function bottomNavHtml(active: Tab): string {
  return `
  <nav class="md:hidden fixed bottom-0 inset-x-0 z-20 bg-ink/95 backdrop-blur border-t border-line px-2 py-1.5 safe-area-bottom">
    <div class="grid grid-cols-3 gap-1">${TABS.map((t) => tabLink(t, active)).join('')}</div>
  </nav>`;
}

/** Left sidebar — desktop widths only (hidden below md). */
export function sidebarHtml(active: Tab): string {
  return `
  <nav class="hidden md:flex flex-col gap-1 w-56 shrink-0 p-4 border-r border-line bg-surface/40 min-h-screen sticky top-0">
    ${TABS.map((t) => tabLink(t, active)).join('')}
  </nav>`;
}
