// Copyright (c) 2026 Benjamin Benno Falkner
// SPDX-License-Identifier: MIT

/*
 * Setting the end of the lesson (`data-end-time` on #deck, see
 * core/phaseTimer.ts) from the menu, and arming the phase timer: it only
 * shows while `data-timer="armed"` is on #deck (set in the markup, or with
 * the switch in the menu). Time and switch chosen here replace the markup's
 * and are saved for the rest of the day, so a reload keeps them; on another
 * day the markup applies again.
 */

export interface LessonSettings {
  /** "09:45", or null when not set from the menu */
  time: string | null;
  /** null when not set from the menu */
  armed: boolean | null;
}

/** "2026-11-15" in local time */
export function dayOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** What was set from the menu today under `key`. */
export function loadLesson(key: string, now: Date): LessonSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (saved?.day !== dayOf(now)) return { time: null, armed: null };
    return {
      time: typeof saved.time === 'string' && /^\d{1,2}:\d{2}$/.test(saved.time) ? saved.time : null,
      armed: typeof saved.armed === 'boolean' ? saved.armed : null,
    };
  } catch {
    return { time: null, armed: null };
  }
}

export function saveLesson(key: string, settings: LessonSettings, now: Date): void {
  try {
    localStorage.setItem(key, JSON.stringify({ day: dayOf(now), ...settings }));
  } catch {
    // storage blocked or full: the settings still apply until the page is left
  }
}

const DAY = 24 * 60;
const MINUTE_STEP = 5;

/** "9:45" → minutes after midnight, or null */
function toMinutes(time: string | undefined): number | null {
  const m = time?.trim().match(/^(\d{1,2}):(\d{2})$/);
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null;
}

function fromMinutes(minutes: number): string {
  const t = ((minutes % DAY) + DAY) % DAY;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

/**
 * One tap on the panel's arrows: the hour by ±1, the minutes by ±5 onto the
 * 5-minute grid (9:43 goes up to 9:45 and down to 9:40), across the hour and
 * around midnight.
 */
export function stepTime(time: string, part: 'h' | 'm', dir: 1 | -1): string {
  const t = toMinutes(time) ?? 0;
  if (part === 'h') return fromMinutes(t + dir * 60);
  const grid = dir > 0 ? Math.floor(t / MINUTE_STEP) * MINUTE_STEP + MINUTE_STEP : Math.ceil(t / MINUTE_STEP) * MINUTE_STEP - MINUTE_STEP;
  return fromMinutes(grid);
}

/**
 * Wires the menu's end-time panel: large arrow buttons (touch and pen) above
 * and below the hour and the minutes; each tap sets #deck's data-end-time at
 * once. Without a time yet, the panel starts at the current time.
 */
export function setupEndTime(lesson: HTMLElement, panel: HTMLElement, storageKey: string, onChange: () => void) {
  const hours = panel.querySelector<HTMLElement>('[data-part="h"]');
  const minutes = panel.querySelector<HTMLElement>('[data-part="m"]');
  if (!hours || !minutes) throw new Error('edodeck: #end-time-panel needs [data-part="h"] and [data-part="m"]');
  const arm = panel.querySelector<HTMLElement>('[data-arm]');
  const saved = loadLesson(storageKey, new Date());
  if (saved.time) lesson.dataset.endTime = saved.time;
  if (saved.armed !== null) setArmed(saved.armed);

  function isArmed(): boolean { return lesson.dataset.timer === 'armed'; }
  function setArmed(on: boolean): void {
    if (on) lesson.dataset.timer = 'armed';
    else delete lesson.dataset.timer;
  }
  const save = (): void => {
    saveLesson(storageKey, { time: toMinutes(lesson.dataset.endTime) === null ? null : lesson.dataset.endTime!.trim(), armed: isArmed() }, new Date());
  };
  const showArmed = (): void => arm?.setAttribute('aria-checked', String(isArmed()));

  const current = (): string => {
    const t = toMinutes(lesson.dataset.endTime);
    if (t !== null) return fromMinutes(t);
    const now = new Date();
    return fromMinutes(Math.ceil((now.getHours() * 60 + now.getMinutes()) / MINUTE_STEP) * MINUTE_STEP);
  };
  const show = (time: string): void => {
    [hours.textContent, minutes.textContent] = time.split(':') as [string, string];
  };

  const onClick = (e: Event): void => {
    const target = e.target as Element;
    if (target.closest('[data-arm]')) {
      if (toMinutes(lesson.dataset.endTime) === null) lesson.dataset.endTime = current();
      setArmed(!isArmed());
      showArmed();
    } else {
      const step = target.closest<HTMLElement>('[data-step]')?.dataset.step;
      if (!step) return;
      const time = stepTime(current(), step[0] as 'h' | 'm', step[1] === '+' ? 1 : -1);
      lesson.dataset.endTime = time;
      show(time);
    }
    save();
    onChange();
  };
  panel.addEventListener('click', onClick);
  const close = (): void => panel.classList.remove('open');
  let onClose: (() => void) | undefined;
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') { close(); onClose?.(); }
  };
  panel.addEventListener('keydown', onKey);

  return {
    /** open or close the panel; returns whether it is open */
    toggle(): boolean {
      const open = panel.classList.toggle('open');
      if (open) { show(current()); showArmed(); }
      return open;
    },
    close,
    /** called when the panel closes itself (Escape) */
    onClose(fn: () => void): void { onClose = fn; },
    destroy(): void {
      panel.removeEventListener('click', onClick);
      panel.removeEventListener('keydown', onKey);
    },
  };
}
