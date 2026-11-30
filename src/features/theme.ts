// Copyright (c) 2026 Benjamin Benno Falkner
// SPDX-License-Identifier: MIT
import { stringsFor } from '../strings';

/** Theme selection is scoped to the presentation, including embedded decks. */
export function setupThemeToggle(viewport: HTMLElement) {
  const button = viewport.querySelector<HTMLButtonElement>('[data-action="theme"]');
  const t = stringsFor(viewport);
  const preference = window.matchMedia('(prefers-color-scheme: light)');
  const originalLight = viewport.classList.contains('light');
  const originalDark = viewport.classList.contains('dark');
  let mode = originalDark ? 2 : originalLight ? 1 : 0;
  const labels = [t.themeAuto, t.themeLight, t.themeDark];
  function apply() {
    const light = mode === 1 || mode === 0 && preference.matches;
    viewport.classList.toggle('light', light);
    viewport.classList.toggle('dark', !light);
    if (button) {
      button.textContent = ['A', '☀', '☾'][mode]!;
      const label = `${t.theme}: ${labels[mode]} → ${labels[(mode + 1) % 3]}`;
      button.setAttribute('aria-label', label);
      button.title = label;
    }
  }
  preference.addEventListener('change', apply);
  apply();
  return {
    cycle() { mode = (mode + 1) % 3; apply(); },
    destroy() {
      preference.removeEventListener('change', apply);
      viewport.classList.toggle('light', originalLight);
      viewport.classList.toggle('dark', originalDark);
    },
  };
}
