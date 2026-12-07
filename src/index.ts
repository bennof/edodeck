// Copyright (c) 2026 Benjamin Benno Falkner
// SPDX-License-Identifier: MIT

import { getBaseSize, watchStageScale } from './core/stage';
import { createDeck } from './core/deck';
import type { Deck } from './core/deck';
import { registerMount } from './core/mounts';
import { createNotesPanel } from './core/notes';
import { setupPrintLayers } from './core/print';
import { SlideKeys } from './core/slideKeys';
import { createPhaseTimer } from './core/phaseTimer';
import { drawingsKey, loadInserted, migrateLegacy, saveInserted } from './core/savedState';
import { DrawLayer } from './draw';
import { setupFabMenu } from './features/fabMenu';
import { setupThemeToggle } from './features/theme';
import { setupEndTime } from './features/endTime';
import { setupWorkTimer } from './features/workTimer';
import { ensureChrome } from './features/chrome';
import { setupYoutubeEmbeds } from './features/youtube';
import { setupYoutubePrintQr } from './features/youtubeQr';
import { renderMath } from './features/katex';
import type { MathRenderer } from './features/katex';
import { setupCamera } from './features/camera';
import { setupSound } from './features/sound';
import type { SoundOptions } from './features/sound';
import type { MountDefinition } from './types';
import type { AudioManager } from './audio';

export type { MountDefinition, Deck, SoundOptions, MathRenderer };
export { registerMount };
export * from './audio';
export { DrawLayer } from './draw';
export type { DrawOptions } from './draw';

export interface InitOptions {
  /**
   * Where this presentation saves its drawings, inserted slides and end time
   * in localStorage. Default: `data-storage-key` on #deck, else the page's path.
   */
  annotationStorageKey?: string;
  /** Root under which #stage/#deck/... are looked up. Defaults to document. */
  root?: ParentNode;
  /** Enables data-music/data-sound playback via src/features/sound.ts. Omit to skip audio entirely (no AudioContext is created unless this is set). */
  sound?: SoundOptions;
  /** Custom renderer for [data-tex] elements. Defaults to the page's KaTeX global (window.katex); without either, [data-tex] is left untouched. */
  renderMath?: MathRenderer;
}

export interface EdoDeck {
  /** Insert and open a blank slide after the current slide. */
  addSlide(): void;
  /** Delete the current slide if it was inserted during the presentation; false otherwise. */
  removeSlide(): boolean;
  advance(): void;
  retreat(): void;
  goTo(index: number, fragmentIndex?: number): void;
  getCurrent(): number;
  getCurrentFragmentIndex(): number;
  /** Set only when InitOptions.sound was provided. */
  audio: AudioManager | null;
  destroy(): void;
}

function required<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`edodeck: required element "${selector}" not found`);
  return el;
}

/**
 * Wires up existing deck markup into a working presentation. The markup only
 * needs #viewport > #stage > #deck > .slide (see examples/demo.html); the UI
 * around it (drawing layer, FAB menu, progress, ...) is generated
 * here. (The markup itself will later be generated server-side from the
 * shared JSON intermediate state.)
 */
export function init(options: InitOptions = {}): EdoDeck {
  const root = options.root ?? document;

  const viewport = required<HTMLElement>(root, '#viewport');
  const stage = required<HTMLElement>(root, '#stage');
  const deckEl = required<HTMLElement>(root, '#deck');
  // FAB menu, progress, timer ring and notes panel are
  // generated here — they're UI, not content, so they don't belong in the
  // slide markup (unless the markup provides one itself, which is then used).
  const chrome = ensureChrome(viewport, stage);
  const { progressBar, timerRing, timerFill, notesDebug, phaseTimer: phaseTimerEl, endTimePanel, workTimer: workTimerEl, camera: cameraEl } = chrome.elements;

  const stopStageScale = watchStageScale(stage);

  // Everything about this lesson – storage key, end time, timer – is on #deck;
  // #stage is only the scaled canvas.
  const storageKey = options.annotationStorageKey ?? (deckEl.dataset.storageKey?.trim() || `edodeck:${location.pathname}`);
  migrateLegacy(storageKey);
  // The drawing layer (edodraw) brings its canvas and toolbar into #stage, so
  // both scale with the slides; the pen button in the menu switches it on.
  const { w, h } = getBaseSize(stage);
  const drawing = new DrawLayer(stage, { storageKey: drawingsKey(storageKey), width: w, height: h });
  const slides = [...deckEl.querySelectorAll<HTMLElement>('.slide')];
  const keys = new SlideKeys(slides);
  keys.restore(deckEl, slides, loadInserted(storageKey));
  const saveDrawing = (): void => drawing.save(keys.key(slides[deck.getCurrent()]!));

  const notes = createNotesPanel(notesDebug);
  const stopYoutube = setupYoutubeEmbeds(root);
  setupYoutubePrintQr(root);

  const sound = options.sound ? setupSound(options.sound) : null;
  const phaseTimer = createPhaseTimer(phaseTimerEl, deckEl, slides, progressBar);
  const removeSlideButton = setupConfirmButton(required<HTMLButtonElement>(viewport, '#fab-items [data-action="removeSlide"]'));

  const deck = createDeck(
    { deck: deckEl, slides, keys, progressBar, timerRing, timerFill },
    notes,
    drawing,
    (inserted) => saveInserted(storageKey, inserted),
    {
      onSlideChange: (index, slide) => {
        phaseTimer.show(slide);
        removeSlideButton.show(slide);
        sound?.onSlideChange(index, slide);
      },
      onFragmentReveal: sound?.onFragmentReveal,
    }
  );

  const theme = setupThemeToggle(viewport);
  const endTime = setupEndTime(deckEl, endTimePanel, `${storageKey}:end-time`, () => phaseTimer.refresh());
  phaseTimer.refresh();
  const workTimer = setupWorkTimer(endTimePanel, workTimerEl, `${storageKey}:work-timer`);
  const camera = setupCamera(cameraEl, viewport, `${storageKey}:camera`, (on) => fabMenu.setActionActive('camera', on));
  const resetButton = setupConfirmButton(required<HTMLButtonElement>(viewport, '#fab-items [data-action="reset"]'));
  const fabMenu = setupFabMenu(root, {
    theme: theme.cycle,
    endTime: () => fabMenu.setActionActive('endTime', endTime.toggle()),
    addSlide: () => {
      deck.addSlide();
      drawing.setActive(true);
      fabMenu.setActionActive('annotate', true);
    },
    camera: () => fabMenu.setActionActive('camera', camera.toggle()),
    reset: () => {
      if (!resetButton.confirm()) return;
      // everything this presentation saved on this device (drawings, inserted
      // slides, end of lesson, work time, camera), then the page as it comes from the server
      window.removeEventListener('beforeunload', onBeforeUnload);
      try {
        for (const key of Object.keys(localStorage)) {
          if (key === storageKey || key.startsWith(`${storageKey}:`)) localStorage.removeItem(key);
        }
      } catch {
        // storage blocked: nothing was saved either
      }
      location.reload();
    },
    removeSlide: () => {
      if (removeSlideButton.confirm()) deck.removeSlide();
    },
    prev: () => deck.retreat(),
    next: () => deck.advance(),
    fullscreen: () => {
      // Fullscreens #viewport itself, not the whole page — in .inline mode
      // (base.css) that's the difference between the browser tab merely
      // losing its chrome (deck stays whatever small size it had) and the
      // presentation actually taking over the screen: the UA fullscreen
      // styles force #viewport to fill the screen exactly, so
      // watchStageScale()'s resize() (core/stage.ts, which measures
      // #viewport's own size) then rescales the stage to fit it. In the
      // default fullscreen mode this is a no-op change — #viewport already
      // filled the window either way.
      if (!document.fullscreenElement) viewport.requestFullscreen().catch(() => {});
      else document.exitFullscreen();
    },
    notes: () => fabMenu.setActionActive('notes', notes.toggle()),
    annotate: () => {
      const on = !drawing.isActive();
      drawing.setActive(on);
      fabMenu.setActionActive('annotate', on);
    },
    print: () => window.print(),
  });

  endTime.onClose(() => fabMenu.setActionActive('endTime', false));

  const stopPrintLayers = setupPrintLayers(slides, {
    saveCurrent: saveDrawing,
    getDataUrl: (i) => drawing.get(keys.key(slides[i]!)),
  });

  const onBeforeUnload = saveDrawing;
  window.addEventListener('beforeunload', onBeforeUnload);

  // A deck embedded in a page (.inline) must not steal the page's arrow/space
  // scrolling or typing: it only listens while the pointer is over it, focus
  // is inside it, or it is fullscreen. A fullscreen-mode deck owns the page.
  const inline = viewport.classList.contains('inline');
  const onKeydown = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, button, [contenteditable]')) return;
    if (inline && document.fullscreenElement !== viewport && !viewport.matches(':hover, :focus-within')) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
      deck.advance();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      deck.retreat();
    } else if (e.key.toLowerCase() === 'n') {
      fabMenu.setActionActive('notes', notes.toggle());
    } else if (e.key === 'Escape' && fabMenu.isOpen()) {
      fabMenu.close();
    }
  };
  window.addEventListener('keydown', onKeydown);

  renderMath(root, options.renderMath);

  return {
    addSlide: deck.addSlide,
    removeSlide: deck.removeSlide,
    advance: deck.advance,
    retreat: deck.retreat,
    goTo: deck.goTo,
    getCurrentFragmentIndex: deck.getCurrentFragmentIndex,
    getCurrent: deck.getCurrent,
    audio: sound?.audio ?? null,
    destroy: () => {
      saveDrawing();
      theme.destroy();
      endTime.destroy();
      workTimer.destroy();
      stopStageScale();
      stopYoutube();
      stopPrintLayers();
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('keydown', onKeydown);
      deck.destroy();
      phaseTimer.destroy();
      removeSlideButton.destroy();
      resetButton.destroy();
      camera.destroy();
      drawing.destroy();
      deckEl.querySelectorAll('[data-edodeck-inserted]').forEach(slide => slide.remove());
      chrome.created.forEach((node) => node.remove());
    },
  };
}

/**
 * A menu button that needs a second tap (delete slide, reset): the first tap
 * arms it (red, "tap again"), a second one within 3 s confirms. The delete
 * button is only usable on slides inserted during the presentation (prepared
 * slides are changed in the HTML).
 */
function setupConfirmButton(button: HTMLButtonElement) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const arm = (on: boolean): void => {
    clearTimeout(timer);
    button.classList.toggle('confirm', on);
    const label = (on ? button.dataset.confirmLabel : button.dataset.label) ?? '';
    button.setAttribute('aria-label', label);
    button.title = label;
    if (on) timer = setTimeout(() => arm(false), 3000);
  };
  return {
    /** the current slide changed */
    show(slide: HTMLElement): void {
      arm(false);
      button.disabled = !slide.dataset.edodeckInserted;
    },
    /** a tap: true when it confirms an armed button */
    confirm(): boolean {
      const armed = button.classList.contains('confirm');
      arm(!armed);
      return armed;
    },
    destroy(): void { arm(false); },
  };
}
