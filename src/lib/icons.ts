import { createIcons, icons } from 'lucide';

/** Replace all <i data-lucide="…"> placeholders with inline SVGs. Call after every render. */
export function renderIcons(): void {
  createIcons({ icons });
}

/** Helper for templates: an icon placeholder with size classes. */
export function icon(name: string, cls = 'w-4 h-4'): string {
  return `<i data-lucide="${name}" class="${cls}"></i>`;
}
