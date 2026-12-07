// Copyright (c) 2026 Benjamin Benno Falkner
// SPDX-License-Identifier: MIT

import {
  getFragmentIndex,
  hideLastFragment,
  resetFragments,
  revealFragmentsUpTo,
  revealNextFragment,
  setupFragments,
} from './fragments';
import { handleMounts } from './mounts';
import { createCountdown } from './countdown';
import { createAutoAdvance } from './autoAdvance';
import { handleYoutubeAutoplay } from '../features/youtube';
import type { InsertedSlide, SlideKeys } from './slideKeys';
import type { NotesPanel } from './notes';

export interface DeckElements {
  deck: HTMLElement;
  slides: HTMLElement[];
  /** keys under which drawings and inserted slides are saved */
  keys: SlideKeys;
  progressBar: HTMLElement;
  timerRing: SVGSVGElement;
  timerFill: SVGCircleElement;
}

/** The drawing layer as the deck uses it (edodraw's DrawLayer): one drawing per slide key. */
export interface DeckDrawing {
  save(key: string): void;
  show(key: string): void;
  forget(key: string): void;
}

export interface DeckHooks {
  onSlideChange?(index: number, slide: HTMLElement): void;
  /** Fires when advance() reveals a fragment (not on deep-link jumps via goTo's fragmentIndex). */
  onFragmentReveal?(el: HTMLElement): void;
}

export interface Deck {
  addSlide(): void;
  /** Delete the current slide if it was inserted during the presentation; false otherwise. */
  removeSlide(): boolean;
  advance(): void;
  retreat(): void;
  goTo(index: number, fragmentIndex?: number): void;
  getCurrent(): number;
  getCurrentFragmentIndex(): number;
  destroy(): void;
}

/**
 * Central deck state: navigation (advance/retreat/goTo), progress bar,
 * and the IntersectionObserver that derives the active index from the
 * scroll-snap deck. advance()/retreat() first reveal/hide any open fragments
 * on the current slide before jumping to the neighboring slide — free
 * scrolling/swiping deliberately bypasses that.
 */
export function createDeck(
  els: DeckElements,
  notes: NotesPanel,
  drawing: DeckDrawing,
  /** called with the inserted slides whenever they change, for saving */
  saveInserted: (inserted: InsertedSlide[]) => void,
  hooks: DeckHooks = {}
): Deck {
  const { deck, slides, keys, progressBar, timerRing, timerFill } = els;
  let current = 0;

  slides.forEach(setupFragments);

  const countdown = createCountdown(slides, () => goTo(current + 1));
  const autoAdvance = createAutoAdvance(timerRing, timerFill, () => advance());

  // Set by goTo() when a fragmentIndex is requested for a slide other than
  // the current one — scrollIntoView() is async, so the actual reveal has to
  // wait until setActive() fires for that slide (see the IntersectionObserver
  // below). Consumed exactly once, regardless of match.
  let pendingFragmentTarget: { slideIndex: number; fragmentIndex: number } | null = null;

  /**
   * fragmentIndex, if given, deep-links straight to that fragment step
   * (-1 = none revealed, 0 = first fragment revealed, ...) instead of
   * requiring revealNextFragment() to be stepped through one at a time.
   */
  function goTo(index: number, fragmentIndex?: number): void {
    index = Math.max(0, Math.min(index, slides.length - 1));

    if (index === current) {
      if (fragmentIndex !== undefined) revealFragmentsUpTo(slides[index]!, fragmentIndex);
      return;
    }

    if (fragmentIndex !== undefined) {
      pendingFragmentTarget = { slideIndex: index, fragmentIndex };
    }
    countdown.stop();
    slides[index]!.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function advance(): void {
    const revealed = revealNextFragment(slides[current]!);
    if (revealed) {
      hooks.onFragmentReveal?.(revealed);
      return;
    }
    goTo(current + 1);
  }

  function retreat(): void {
    if (hideLastFragment(slides[current]!)) return;
    goTo(current - 1);
  }

  // Scroll-snap aligns to the *transformed* box of a slide, and a slide that
  // isn't active yet still carries its "enter" transform (translateY/scale,
  // see transitions.css). The deck therefore comes to rest a few percent too
  // far down — the moment the slide activates and the transform is gone, a
  // strip of the next slide shows at the bottom. Once scrolling has settled,
  // put the current slide exactly at the top.
  const onScrollEnd = (): void => {
    const top = slides[current]!.offsetTop - deck.offsetTop;
    if (Math.abs(deck.scrollTop - top) > 2) deck.scrollTo({ top, behavior: 'instant' });
  };
  deck.addEventListener('scrollend', onScrollEnd);

  function setActive(index: number): void {
    if (index !== current) drawing.save(keys.key(slides[current]!));
    current = index;
    const slide = slides[index]!;

    slides.forEach((s, i) => s.classList.toggle('slide-active', i === index));
    progressBar.style.width = ((index + 1) / slides.length) * 100 + '%';
    notes.update(slide);
    handleMounts(slides, index);
    handleYoutubeAutoplay(slides, index);
    resetFragments(slide);
    const pending = pendingFragmentTarget;
    pendingFragmentTarget = null;
    if (pending && pending.slideIndex === index) revealFragmentsUpTo(slide, pending.fragmentIndex);
    if (countdown.activate(slide)) autoAdvance.stop();
    else autoAdvance.start(slide);
    drawing.show(keys.key(slide));
    hooks.onSlideChange?.(index, slide);
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
          const idx = slides.indexOf(entry.target as HTMLElement);
          if (idx !== -1 && idx !== current) setActive(idx);
        }
      });
    },
    { root: deck, threshold: [0.6] }
  );
  slides.forEach((s) => io.observe(s));

  setActive(0);

  function addSlide(): void {
    const index = current + 1;
    drawing.save(keys.key(slides[current]!));
    const slide = keys.createInserted(deck.ownerDocument);
    slides[current]!.after(slide);
    slides.splice(index, 0, slide);
    saveInserted(keys.inserted(slides));
    setupFragments(slide);
    io.observe(slide);
    setActive(index);
    slide.scrollIntoView({ behavior: 'instant', block: 'start' });
  }

  function removeSlide(): boolean {
    const slide = slides[current]!;
    if (!slide.dataset.edodeckInserted || slides.length < 2) return false;
    const index = current;
    drawing.forget(keys.key(slide));
    io.unobserve(slide);
    slide.remove();
    slides.splice(index, 1);
    saveInserted(keys.inserted(slides));
    // back to the slide before; set first, so the deleted slide's drawing is not saved onto it
    current = Math.max(0, index - 1);
    setActive(current);
    slides[current]!.scrollIntoView({ behavior: 'instant', block: 'start' });
    return true;
  }

  return {
    addSlide,
    removeSlide,
    advance,
    retreat,
    goTo,
    getCurrent: () => current,
    getCurrentFragmentIndex: () => getFragmentIndex(slides[current]!),
    destroy: () => {
      handleMounts(slides, -1);
      io.disconnect();
      deck.removeEventListener('scrollend', onScrollEnd);
      autoAdvance.stop();
      countdown.destroy();
    },
  };
}
