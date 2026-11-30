// Copyright (c) 2026 Benjamin Benno Falkner
// SPDX-License-Identifier: MIT

/** A slide inserted during the presentation, saved by its place in the deck. */
export interface InsertedSlide {
  id: string;
  /** key of the slide it follows; null = first slide */
  after: string | null;
}

/**
 * Stable keys for saving per-slide state (drawings, inserted slides): the
 * slide's `id`, or `#n` (its position among the prepared slides) when it has
 * none. With ids, saved state stays on its slide when the prepared slides
 * change; slides inserted during the presentation always get an id.
 */
export class SlideKeys {
  private readonly keys = new WeakMap<HTMLElement, string>();

  constructor(prepared: HTMLElement[]) {
    prepared.forEach((slide, i) => this.keys.set(slide, slide.id || `#${i}`));
  }

  key(slide: HTMLElement): string {
    return this.keys.get(slide) ?? slide.id;
  }

  /** A blank slide for inserting; `id` is given when restoring a saved one. */
  createInserted(doc: Document, id = newId()): HTMLElement {
    const slide = doc.createElement('section');
    slide.className = 'slide';
    slide.id = id;
    slide.dataset.edodeckInserted = 'true';
    this.keys.set(slide, id);
    return slide;
  }

  /** The inserted slides of `slides`, in deck order, for saving. */
  inserted(slides: HTMLElement[]): InsertedSlide[] {
    return slides.flatMap((slide, i) =>
      slide.dataset.edodeckInserted
        ? [{ id: this.key(slide), after: i ? this.key(slides[i - 1]!) : null }]
        : []
    );
  }

  /**
   * Put saved inserted slides back into `slides` and the deck element. A slide
   * whose predecessor no longer exists goes to the end, so its drawing stays.
   */
  restore(deckEl: HTMLElement, slides: HTMLElement[], saved: InsertedSlide[]): void {
    for (const { id, after } of saved) {
      if (slides.some((s) => this.key(s) === id)) continue;
      const slide = this.createInserted(deckEl.ownerDocument, id);
      const at = after === null ? 0 : slides.findIndex((s) => this.key(s) === after) + 1 || slides.length;
      if (at > 0) slides[at - 1]!.after(slide);
      else if (slides[0]) slides[0].before(slide);
      else deckEl.append(slide);
      slides.splice(at, 0, slide);
    }
  }
}

function newId(): string {
  return `edodeck-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
