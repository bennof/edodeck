// Copyright (c) 2026 Benjamin Benno Falkner
// SPDX-License-Identifier: MIT
import { stringsFor } from '../strings';

/**
 * Optional countdown content for plain HTML slides. No overlay or separate menu.
 * It starts again from the full time each time its slide is entered; Next
 * leaves the slide at any time.
 */
export function createCountdown(slides: HTMLElement[], onComplete: () => void) {
  const entries = new Map<HTMLElement, { box: HTMLElement; start: () => void }>();
  let active: HTMLElement | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;
  function stop() { clearInterval(timer); timer = undefined; active = null; }
  for (const slide of slides) {
    const seconds = Number(slide.dataset.countdown);
    if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 86400) continue;
    const doc = slide.ownerDocument, t = stringsFor(slide);
    const box = doc.createElement('div'); box.className = 'edodeck-countdown';
    const output = doc.createElement('output'); output.textContent = String(Math.ceil(seconds));
    output.setAttribute('aria-label', t.countdown);
    const entry = { box, start: () => {} };
    entry.start = () => {
      if (active !== slide) return;
      const deadline = Date.now() + seconds * 1000;
      const tick = () => {
        const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
        output.textContent = String(remaining);
        if (remaining === 0) { stop(); onComplete(); }
      };
      timer = setInterval(tick, 100); tick();
    };
    box.append(output); slide.append(box); entries.set(slide, entry);
  }
  return {
    activate(slide: HTMLElement): boolean {
      stop(); active = slide;
      const entry = entries.get(slide);
      entry?.start();
      return !!entry;
    },
    stop,
    destroy() {
      stop();
      for (const entry of entries.values()) { entry.box.remove(); }
    },
  };
}
