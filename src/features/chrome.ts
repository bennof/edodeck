// Copyright (c) 2026 Benjamin Benno Falkner
// SPDX-License-Identifier: MIT

// The deck's UI chrome — drawing canvas and toolbar, FAB menu, progress bar,
// timer ring, notes panel — is not content, so it is not part of the
// slide markup. init() calls ensureChrome() to generate whatever is missing
// inside #viewport (markup that already provides an element is used as is).

import { stringsFor } from '../strings';

const SVG_NS = 'http://www.w3.org/2000/svg';

type Shape = [tag: string, attrs: Record<string, string>];

const ICONS = {
  eraser: [['path', { d: 'M20 20H8l-6-6a2 2 0 0 1 0-2.8l9-9a2 2 0 0 1 2.8 0l6 6a2 2 0 0 1 0 2.8L13 18' }]],
  clear: [
    ['polyline', { points: '3 6 5 6 21 6' }],
    ['path', { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' }],
  ],
  toggle: [
    ['line', { x1: '12', y1: '5', x2: '12', y2: '19' }],
    ['line', { x1: '5', y1: '12', x2: '19', y2: '12' }],
  ],
  prev: [['polyline', { points: '15 18 9 12 15 6' }]],
  next: [['polyline', { points: '9 18 15 12 9 6' }]],
  fullscreen: [
    ['path', { d: 'M8 3H5a2 2 0 0 0-2 2v3' }],
    ['path', { d: 'M21 8V5a2 2 0 0 0-2-2h-3' }],
    ['path', { d: 'M3 16v3a2 2 0 0 0 2 2h3' }],
    ['path', { d: 'M16 21h3a2 2 0 0 0 2-2v-3' }],
  ],
  notes: [['path', { d: 'M4 4h16v12H8l-4 4z' }]],
  annotate: [
    ['path', { d: 'M12 20h9' }],
    ['path', { d: 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z' }],
  ],
  addSlide: [
    ['rect', { x: '3', y: '3', width: '18', height: '18', rx: '2' }],
    ['path', { d: 'M12 7v10M7 12h10' }],
  ],
  removeSlide: [
    ['rect', { x: '3', y: '3', width: '18', height: '18', rx: '2' }],
    ['path', { d: 'M8 12h8' }],
  ],
  settings: [
    ['path', { d: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z' }],
    ['circle', { cx: '12', cy: '12', r: '3' }],
  ],
  camera: [
    ['path', { d: 'm16 13 5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 11' }],
    ['rect', { x: '2', y: '6', width: '14', height: '12', rx: '2' }],
  ],
  reset: [
    ['path', { d: 'M3 12a9 9 0 1 0 3-6.7L3 8' }],
    ['path', { d: 'M3 3v5h5' }],
  ],
  endTime: [
    ['circle', { cx: '12', cy: '12', r: '9' }],
    ['polyline', { points: '12 7 12 12 15 14' }],
  ],
  print: [
    ['polyline', { points: '6 9 6 2 18 2 18 9' }],
    ['path', { d: 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2' }],
    ['rect', { x: '6', y: '14', width: '12', height: '8' }],
  ],
} satisfies Record<string, Shape[]>;

function svgEl(tag: string, attrs: Record<string, string>): SVGElement {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  return el;
}

function icon(shapes: Shape[]): SVGElement {
  const svg = svgEl('svg', {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  });
  shapes.forEach(([tag, attrs]) => svg.appendChild(svgEl(tag, attrs)));
  return svg;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  children: Node[] = []
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

function button(className: string, label: string, shapes: Shape[], attrs: Record<string, string> = {}): HTMLButtonElement {
  return el('button', { class: className, 'aria-label': label, ...attrs }, [icon(shapes)]);
}

export interface ChromeElements {
  annotateCanvas: HTMLCanvasElement;
  progressBar: HTMLElement;
  timerRing: SVGSVGElement;
  timerFill: SVGCircleElement;
  notesDebug: HTMLElement;
  phaseTimer: HTMLElement;
  endTimePanel: HTMLElement;
  workTimer: HTMLElement;
  camera: HTMLElement;
}

export interface Chrome {
  elements: ChromeElements;
  /** Elements that were generated (not already in the markup) — removed again on destroy. */
  created: Element[];
}

const SWATCH_COLORS = ['#ff5c5c', '#ffd23f', '#6fa8ff', '#ffffff', '#000000'];

/** Finds each chrome element inside the viewport, generating the ones the
 * markup doesn't provide. Children of #stage (canvas, toolbar, FAB menu) are
 * scaled with it; the rest are children of #viewport itself, so they keep a
 * constant real size (see chrome.css). */
export function ensureChrome(viewport: HTMLElement, stage: HTMLElement): Chrome {
  const created: Element[] = [];
  const t = stringsFor(viewport);

  function ensure<T extends Element>(parent: HTMLElement, selector: string, make: () => T): T {
    const existing = viewport.querySelector<T>(selector);
    if (existing) return existing;
    const node = make();
    parent.appendChild(node);
    created.push(node);
    return node;
  }

  // -- in #stage
  const annotateCanvas = ensure(stage, '#annotate-canvas', () => el('canvas', { id: 'annotate-canvas' }));

  ensure(stage, '#annotate-toolbar', () =>
    el('div', { id: 'annotate-toolbar' }, [
      ...SWATCH_COLORS.map((color, i) =>
        el('div', { class: i === 0 ? 'swatch active' : 'swatch', 'data-color': color, style: `background:${color}` })
      ),
      button('annotate-tool-btn', t.eraser, ICONS.eraser, { id: 'annotate-eraser' }),
      button('annotate-tool-btn', t.clearAll, ICONS.clear, { id: 'annotate-clear' }),
    ])
  );

  // The items sit in a row-reverse flex row, so the first one is displayed
  // closest to the toggle and the row reads right to left: next is placed
  // before prev so that on screen it reads  ◀ ▶ +  (and not ▶ ◀ +).
  ensure(stage, '#fab-menu', () =>
    el('div', { id: 'fab-menu' }, [
      button('fab-btn', t.openMenu, ICONS.toggle, { id: 'fab-toggle' }),
      el('div', { id: 'fab-items' }, [
        button('fab-btn', t.next, ICONS.next, { 'data-action': 'next' }),
        button('fab-btn', t.prev, ICONS.prev, { 'data-action': 'prev' }),
        button('fab-btn', t.fullscreen, ICONS.fullscreen, { 'data-action': 'fullscreen' }),
        button('fab-btn', t.annotate, ICONS.annotate, { 'data-action': 'annotate' }),
        button('fab-btn', t.addSlide, ICONS.addSlide, { 'data-action': 'addSlide', title: t.addSlide }),
        button('fab-btn', t.removeSlide, ICONS.removeSlide, {
          'data-action': 'removeSlide', title: t.removeSlide, 'data-label': t.removeSlide, 'data-confirm-label': t.removeSlideConfirm,
        }),
        // settings: a column that opens upwards above the gear
        el('div', { id: 'fab-settings' }, [
          button('fab-btn', t.settings, ICONS.settings, { id: 'fab-settings-toggle', title: t.settings, 'aria-expanded': 'false' }),
          el('div', { id: 'fab-settings-items' }, [
            button('fab-btn', t.notes, ICONS.notes, { 'data-action': 'notes', title: t.notes }),
            button('fab-btn', t.endTime, ICONS.endTime, { 'data-action': 'endTime', title: t.endTime }),
            button('fab-btn', t.theme, ICONS.toggle, { 'data-action': 'theme', title: t.theme }),
            button('fab-btn', t.print, ICONS.print, { 'data-action': 'print', title: t.print }),
            button('fab-btn', t.camera, ICONS.camera, { 'data-action': 'camera', title: t.camera }),
            button('fab-btn', t.reset, ICONS.reset, {
              'data-action': 'reset', title: t.reset, 'data-label': t.reset, 'data-confirm-label': t.resetConfirm,
            }),
          ]),
        ]),
      ]),
    ])
  );
  const fabMenu = viewport.querySelector<HTMLElement>('#fab-menu')!;
  // ▲ above and ▼ below the hour and the minutes, sized for fingers and pens
  const arrow = (step: string, label: string, text: string): HTMLButtonElement =>
    el('button', { type: 'button', class: 'end-time-step', 'data-step': step, 'aria-label': label }, [document.createTextNode(text)]);
  const text = (cls: string, value: string): HTMLSpanElement => el('span', { class: cls }, [document.createTextNode(value)]);
  const workArrow = (step: string, label: string, value: string): HTMLButtonElement =>
    el('button', { type: 'button', class: 'end-time-step', 'data-work-step': step, 'aria-label': label }, [document.createTextNode(value)]);
  const endTimePanel = ensure(fabMenu, '#end-time-panel', () =>
    el('div', { id: 'end-time-panel', role: 'group', 'aria-label': t.endTime }, [
      // end of the lesson (features/endTime.ts)
      el('div', { class: 'end-time-row' }, [
        el('div', { class: 'end-time-side' }, [
          text('end-time-label', t.endTime),
          el('button', { type: 'button', class: 'end-time-arm', role: 'switch', 'aria-checked': 'false', 'data-arm': '' }, [
            el('span', { class: 'end-time-knob' }),
            document.createTextNode(t.armTimer),
          ]),
        ]),
        el('div', { class: 'end-time-clock' }, [
          arrow('h+', t.hourLater, '▲'), el('span'), arrow('m+', t.minutesLater, '▲'),
          el('output', { 'data-part': 'h' }), text('end-time-colon', ':'), el('output', { 'data-part': 'm' }),
          arrow('h-', t.hourEarlier, '▼'), el('span'), arrow('m-', t.minutesEarlier, '▼'),
        ]),
      ]),
      // work time countdown (features/workTimer.ts)
      el('div', { class: 'end-time-row work-time-row' }, [
        el('div', { class: 'end-time-side' }, [
          text('end-time-label', t.workTime),
          el('div', { class: 'work-time-presets' },
            [3, 5, 10, 15].map((m) =>
              el('button', { type: 'button', class: 'work-time-preset', 'data-work': String(m), 'aria-label': `${m} ${t.minutesStart}` }, [document.createTextNode(String(m))])
            )
          ),
          el('div', { class: 'work-time-actions' }, [
            el('button', { type: 'button', class: 'work-time-action', 'data-work-action': 'toggle', 'aria-label': t.workStartPause }, [document.createTextNode('▶')]),
            el('button', { type: 'button', class: 'work-time-action', 'data-work-action': 'stop', 'aria-label': t.workStop }, [document.createTextNode('■')]),
          ]),
        ]),
        el('div', { class: 'end-time-clock' }, [
          workArrow('m+', t.minuteMore, '▲'), el('span'), workArrow('s+', t.secondsMore, '▲'),
          el('output', { 'data-work-part': 'm' }), text('end-time-colon', ':'), el('output', { 'data-work-part': 's' }),
          workArrow('m-', t.minuteLess, '▼'), el('span'), workArrow('s-', t.secondsLess, '▼'),
        ]),
      ]),
    ])
  );

  // -- in #viewport
  const progress = ensure(viewport, '#progress', () => el('div', { id: 'progress' }, [el('div', { id: 'progress-bar' })]));
  const progressBar = progress.querySelector<HTMLElement>('#progress-bar') ?? progress.appendChild(el('div', { id: 'progress-bar' }));

  const timerRing = ensure(viewport, '#timer-ring', () => {
    const ring = svgEl('svg', { id: 'timer-ring', viewBox: '0 0 36 36' }) as SVGSVGElement;
    ring.append(
      svgEl('circle', { class: 'track', cx: '18', cy: '18', r: '15' }),
      svgEl('circle', { class: 'fill', cx: '18', cy: '18', r: '15', 'stroke-dasharray': '94.2', 'stroke-dashoffset': '94.2' })
    );
    return ring;
  });
  const timerFill = timerRing.querySelector<SVGCircleElement>('.fill');
  if (!timerFill) throw new Error('edodeck: #timer-ring needs a .fill circle');

  const notesDebug = ensure(viewport, '#notes-debug', () => el('div', { id: 'notes-debug' }));
  const phaseTimer = ensure(viewport, '#phase-timer', () =>
    el('div', { id: 'phase-timer', role: 'timer', 'aria-label': t.phaseTimer, title: t.phaseTimer })
  );
  const workTimer = ensure(viewport, '#work-timer', () =>
    el('div', { id: 'work-timer', role: 'timer', 'aria-label': t.workTime, title: t.workTime })
  );

  // the camera picture (features/camera.ts) with its own buttons
  const cameraButton = (action: string, label: string, text: string): HTMLButtonElement =>
    el('button', { type: 'button', class: 'camera-btn', 'data-camera': action, 'aria-label': label, title: label }, [document.createTextNode(text)]);
  const camera = ensure(viewport, '#camera-pip', () =>
    el('div', { id: 'camera-pip', 'aria-label': t.camera, 'data-error': t.cameraError, 'data-error-insecure': t.cameraInsecure }, [
      el('video', { autoplay: '', muted: '', playsinline: '' }),
      el('div', { class: 'camera-message', role: 'status' }),
      el('div', { class: 'camera-controls' }, [
        cameraButton('switch', t.cameraSwitch, '⇄'),
        cameraButton('full', t.cameraFull, '⛶'),
        cameraButton('close', t.cameraClose, '✕'),
      ]),
    ])
  );

  return { elements: { annotateCanvas, progressBar, timerRing, timerFill, notesDebug, phaseTimer, endTimePanel, workTimer, camera }, created };
}
