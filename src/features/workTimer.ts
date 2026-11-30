// Copyright (c) 2026 Benjamin Benno Falkner
// SPDX-License-Identifier: MIT

/*
 * A countdown for work times during the lesson, set in the menu's time panel
 * (below the end of the lesson): quick choices that start at once, arrows for
 * minutes and seconds, start/pause and stop. While it is on, it shows large at
 * the top centre – green, turning red as the time runs out, then counting the
 * overrun ("+0:45") until it is stopped. It is saved, so a reload keeps it.
 */

import { timerView, type TimerView } from '../core/phaseTimer';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
/** a saved timer this long past its end is dropped on load */
const STALE = 60 * MINUTE;
const MAX = 99 * MINUTE + 59 * SECOND;

export interface WorkTimer {
  /** the set time, for the color */
  total: number;
  /** timestamp while running, null while paused */
  endsAt: number | null;
  /** time left while paused */
  left: number;
}

export function remaining(t: WorkTimer, now: number): number {
  return t.endsAt !== null ? t.endsAt - now : t.left;
}

/** Start a new timer of `ms`, running. */
export function startNew(ms: number, now: number): WorkTimer {
  return { total: ms, endsAt: now + ms, left: ms };
}

export function pause(t: WorkTimer, now: number): WorkTimer {
  return t.endsAt === null ? t : { ...t, endsAt: null, left: t.endsAt - now };
}

export function resume(t: WorkTimer, now: number): WorkTimer {
  return t.endsAt !== null ? t : { ...t, endsAt: now + t.left };
}

/** ▲/▼: change the time left by `delta` (not below 0), running or not; the color scale follows. */
export function adjust(t: WorkTimer, delta: number, now: number): WorkTimer {
  const left = Math.min(MAX, Math.max(0, remaining(t, now) + delta));
  return { total: left, endsAt: t.endsAt !== null ? now + left : null, left };
}

export function view(t: WorkTimer, now: number): TimerView {
  // as a phase that started `total` before its end
  return timerView({ start: 0, end: t.total }, t.total - remaining(t, now));
}

export function setupWorkTimer(panel: HTMLElement, display: HTMLElement, storageKey: string) {
  const find = (selector: string): HTMLElement => {
    const found = panel.querySelector<HTMLElement>(selector);
    if (!found) throw new Error(`edodeck: the time panel needs ${selector}`);
    return found;
  };
  const minutes = find('[data-work-part="m"]');
  const seconds = find('[data-work-part="s"]');
  const toggle = find('[data-work-action="toggle"]');

  let state: WorkTimer | null = load();
  let draft = 5 * MINUTE; // shown in the panel while no timer is on
  let ticker: ReturnType<typeof setInterval> | undefined;

  function load(): WorkTimer | null {
    try {
      const t = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      if (!t || typeof t.total !== 'number' || typeof t.left !== 'number' || !(t.endsAt === null || typeof t.endsAt === 'number')) return null;
      return remaining(t, Date.now()) < -STALE ? null : t;
    } catch {
      return null;
    }
  }
  function save(): void {
    try {
      if (state) localStorage.setItem(storageKey, JSON.stringify(state));
      else localStorage.removeItem(storageKey);
    } catch {
      // storage blocked or full: the timer still runs until the page is left
    }
  }

  function render(): void {
    const now = Date.now();
    const left = state ? remaining(state, now) : draft;
    const shown = Math.max(0, Math.ceil(left / SECOND));
    minutes.textContent = String(Math.floor(shown / 60)).padStart(2, '0');
    seconds.textContent = String(shown % 60).padStart(2, '0');
    const running = state?.endsAt != null;
    toggle.textContent = running ? '❚❚' : '▶';
    toggle.setAttribute('aria-pressed', String(running));
    display.classList.toggle('active', !!state);
    display.classList.toggle('paused', !!state && !running);
    if (state) {
      const v = view(state, now);
      display.textContent = v.text;
      display.style.setProperty('--edodeck-phase-level', `${Math.round(v.level * 100)}%`);
    }
    if (running) ticker ??= setInterval(render, 250);
    else { clearInterval(ticker); ticker = undefined; }
  }

  const onClick = (e: Event): void => {
    const target = (e.target as Element).closest<HTMLElement>('[data-work], [data-work-step], [data-work-action]');
    if (!target) return;
    const now = Date.now();
    const { work, workStep, workAction } = target.dataset;
    if (work) {
      state = startNew(Number(work) * MINUTE, now);
    } else if (workStep) {
      const delta = (workStep[0] === 'm' ? MINUTE : 15 * SECOND) * (workStep[1] === '+' ? 1 : -1);
      if (state) state = adjust(state, delta, now);
      else draft = Math.min(MAX, Math.max(0, draft + delta));
    } else if (workAction === 'toggle') {
      if (!state) state = draft > 0 ? startNew(draft, now) : null;
      else state = state.endsAt !== null ? pause(state, now) : resume(state, now);
    } else if (workAction === 'stop') {
      if (state) draft = state.total;
      state = null;
    }
    save();
    render();
  };
  panel.addEventListener('click', onClick);
  render();

  return {
    destroy(): void {
      clearInterval(ticker);
      ticker = undefined;
      panel.removeEventListener('click', onClick);
      display.classList.remove('active', 'paused');
    },
  };
}
