// Copyright (c) 2026 Benjamin Benno Falkner
// SPDX-License-Identifier: MIT

/*
 * Lesson phases at the end of a presentation, timed by the clock, not by the
 * slides: `data-end-time="09:45"` on #deck is the end of the lesson, and
 * `data-remaining-time="10min"` on a slide starts a phase 10 minutes before
 * that end. The phase lasts until the next such slide's phase starts, or until
 * the end of the lesson, and also covers the slides after it that have no
 * time of their own (e.g. slides inserted during the lesson). The timer only
 * runs while `data-timer="armed"` is on #deck (the switch in the menu,
 * features/endTime.ts). While one of its
 * slides is shown, a timer counts down to the phase's end: green while there
 * is at least the planned time left (being early leaves more), turning red as
 * it runs out, and counting the overrun past zero.
 */

const MINUTE = 60_000;

/** "10min", "90s", "1h", "1h30min" or a plain number of minutes → milliseconds */
export function parseDuration(text: string | undefined): number | null {
  const t = text?.trim().toLowerCase();
  if (!t) return null;
  if (/^\d+(\.\d+)?$/.test(t)) return Number(t) * MINUTE;
  const compact = t.replace(/\s+/g, '');
  const parts = [...compact.matchAll(/(\d+(?:\.\d+)?)(h|min|m|s)/g)];
  if (!parts.length || parts.map((p) => p[0]).join('') !== compact) return null;
  const unit = { h: 60 * MINUTE, min: MINUTE, m: MINUTE, s: 1000 } as const;
  return parts.reduce((sum, p) => sum + Number(p[1]) * unit[p[2] as keyof typeof unit], 0);
}

/** "09:45" → that time today (of `now`), as a timestamp */
export function parseEndTime(text: string | undefined, now: Date): number | null {
  const m = text?.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  const end = new Date(now);
  end.setHours(Number(m[1]), Number(m[2]), 0, 0);
  return end.getTime();
}

export interface Phase {
  /** timestamps */
  start: number;
  end: number;
}

/** The phase `slide` belongs to, or null when it is before the first timed slide. */
export function phaseOf(slides: HTMLElement[], slide: HTMLElement, lessonEnd: number): Phase | null {
  const index = slides.indexOf(slide);
  const timed = (s: HTMLElement): number | null => parseDuration(s.dataset.remainingTime);
  let own = -1;
  for (let i = index; i >= 0 && own < 0; i--) if (timed(slides[i]!) !== null) own = i;
  if (own < 0) return null;
  const start = lessonEnd - timed(slides[own]!)!;
  let end = lessonEnd;
  for (let i = own + 1; i < slides.length; i++) {
    const rest = timed(slides[i]!);
    if (rest !== null) { end = lessonEnd - rest; break; }
  }
  return { start, end: Math.max(start, end) };
}

export interface TimerView {
  /** e.g. "4:32", or "+1:05" past the end */
  text: string;
  /** 0 = green (the planned time or more left) … 1 = red (no time left) */
  level: number;
}

export function timerView(phase: Phase, now: number): TimerView {
  const left = phase.end - now;
  const planned = phase.end - phase.start;
  const level = left <= 0 ? 1 : planned <= 0 ? 0 : Math.min(1, Math.max(0, 1 - left / planned));
  const seconds = Math.ceil(Math.abs(left) / 1000);
  const text = `${left < 0 && seconds ? '+' : ''}${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  return { text, level };
}

/** How long before the first phase the progress bar starts to change color. */
export const LEAD_WARNING = 5 * MINUTE;

/** When the first phase starts (the timed slides at the end), or null without any. */
export function firstPhaseStart(slides: HTMLElement[], lessonEnd: number): number | null {
  const times = slides.map((s) => parseDuration(s.dataset.remainingTime)).filter((t): t is number => t !== null);
  return times.length ? lessonEnd - Math.max(...times) : null;
}

export interface LeadView {
  /** 0 = blue … 1 = orange, from LEAD_WARNING before the first phase to its start */
  level: number;
  /** past the start of the first phase while still on the slides before it */
  overrun: boolean;
}

/** The progress bar on the slides before the first phase. */
export function leadView(phaseStart: number, now: number): LeadView {
  const left = phaseStart - now;
  return { level: Math.min(1, Math.max(0, 1 - left / LEAD_WARNING)), overrun: left < 0 };
}

/**
 * Shows the timer of the current slide's phase in `el` (hidden without one).
 * On the slides before the first phase, the progress bar turns from blue to
 * orange during the last LEAD_WARNING before it, and red once that time has
 * passed – the timed slides at the end no longer get their planned time; the
 * timer then shows by how much.
 */
export function createPhaseTimer(el: HTMLElement, lesson: HTMLElement, slides: HTMLElement[], progressBar: HTMLElement) {
  let timer: ReturnType<typeof setInterval> | undefined;
  let current: HTMLElement | null = null;

  function render(): void {
    const now = new Date();
    const lessonEnd = lesson.dataset.timer === 'armed' ? parseEndTime(lesson.dataset.endTime, now) : null;
    const phase = current && lessonEnd !== null ? phaseOf(slides, current, lessonEnd) : null;
    const start = !phase && lessonEnd !== null ? firstPhaseStart(slides, lessonEnd) : null;
    const lead = start !== null ? leadView(start, now.getTime()) : null;

    progressBar.style.setProperty('--edodeck-lead-level', `${Math.round((lead?.level ?? 0) * 100)}%`);
    progressBar.classList.toggle('overrun', !!lead?.overrun);
    // in a phase: its own timer; before the first phase: only when overrunning
    const view = phase ? timerView(phase, now.getTime()) : lead?.overrun ? timerView({ start: start!, end: start! }, now.getTime()) : null;
    el.classList.toggle('active', !!view);
    if (view) {
      el.textContent = view.text;
      el.style.setProperty('--edodeck-phase-level', `${Math.round(view.level * 100)}%`);
    }
    if (phase || lead) timer ??= setInterval(render, 1000);
    else { clearInterval(timer); timer = undefined; }
  }

  return {
    show(slide: HTMLElement): void { current = slide; render(); },
    /** draw again, e.g. after the end time changed */
    refresh: render,
    destroy(): void {
      clearInterval(timer);
      timer = undefined;
      el.classList.remove('active');
      progressBar.classList.remove('overrun');
      progressBar.style.removeProperty('--edodeck-lead-level');
    },
  };
}
