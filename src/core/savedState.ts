// Copyright (c) 2026 Benjamin Benno Falkner
// SPDX-License-Identifier: MIT

import type { InsertedSlide } from './slideKeys';

/**
 * What a presentation keeps in localStorage, all under its storage key:
 * `<key>:drawings` (edodraw, per slide key), `<key>:slides` (the slides
 * inserted during the presentation), plus `:end-time`, `:work-timer` and
 * `:camera` from their features. Storage errors are ignored: the running
 * presentation works without saving.
 */
export const drawingsKey = (storageKey: string): string => `${storageKey}:drawings`;
const slidesKey = (storageKey: string): string => `${storageKey}:slides`;

export function loadInserted(storageKey: string): InsertedSlide[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(slidesKey(storageKey)) ?? '[]');
    return validInserted(saved);
  } catch {
    return [];
  }
}

export function saveInserted(storageKey: string, inserted: InsertedSlide[]): void {
  try {
    localStorage.setItem(slidesKey(storageKey), JSON.stringify(inserted));
  } catch {
    // storage blocked or full
  }
}

/**
 * Older versions kept drawings and inserted slides together in one entry
 * under the bare storage key: `{ annotations, inserted }`, or before that a
 * plain map slide index → PNG (index n is the key `#n` of a prepared slide
 * without id, see slideKeys.ts). Move such an entry to the current keys once.
 */
export function migrateLegacy(storageKey: string): void {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) return;
    const saved = JSON.parse(raw) ?? {};
    const annotations: Record<string, unknown> = saved.annotations ?? saved;
    const pages: Record<string, string> = {};
    for (const [key, value] of Object.entries(annotations)) {
      if (typeof value === 'string') pages[/^\d+$/.test(key) ? `#${key}` : key] = value;
    }
    if (localStorage.getItem(drawingsKey(storageKey)) === null) {
      localStorage.setItem(drawingsKey(storageKey), JSON.stringify({ pages }));
    }
    if (localStorage.getItem(slidesKey(storageKey)) === null) {
      localStorage.setItem(slidesKey(storageKey), JSON.stringify(validInserted(saved.inserted)));
    }
    localStorage.removeItem(storageKey);
  } catch {
    // unreadable or storage blocked: leave it as it is
  }
}

function validInserted(saved: unknown): InsertedSlide[] {
  return Array.isArray(saved)
    ? saved.filter((s: unknown): s is InsertedSlide =>
        typeof (s as InsertedSlide)?.id === 'string' &&
        ((s as InsertedSlide).after === null || typeof (s as InsertedSlide).after === 'string'))
    : [];
}
