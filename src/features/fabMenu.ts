// Copyright (c) 2026 Benjamin Benno Falkner
// SPDX-License-Identifier: MIT

export interface FabMenuActions {
  prev(): void;
  next(): void;
  fullscreen(): void;
  notes(): void;
  annotate(): void;
  print(): void;
  addSlide(): void;
  removeSlide(): void;
  camera(): void;
  reset(): void;
  theme(): void;
  endTime(): void;
}

export interface FabMenu {
  close(): void;
  isOpen(): boolean;
  setActionActive(action: string, on: boolean): void;
}

/**
 * A child of the stage (not the browser window) — stays correctly
 * positioned even with letterboxing. Deliberately stays open across slide
 * changes; it isn't tied to any single slide.
 */
export function setupFabMenu(root: ParentNode, actions: FabMenuActions): FabMenu {
  const menu = root.querySelector<HTMLElement>('#fab-menu');
  const toggle = root.querySelector<HTMLElement>('#fab-toggle');
  if (!menu || !toggle) throw new Error('setupFabMenu: #fab-menu / #fab-toggle not found');

  // the settings column (notes, end of lesson, theme, print) above the gear
  const settings = menu.querySelector<HTMLElement>('#fab-settings');
  const settingsToggle = menu.querySelector<HTMLElement>('#fab-settings-toggle');
  const setSettingsOpen = (open: boolean): void => {
    settings?.classList.toggle('open', open);
    settingsToggle?.setAttribute('aria-expanded', String(open));
  };
  settingsToggle?.addEventListener('click', () => setSettingsOpen(!settings?.classList.contains('open')));

  toggle.addEventListener('click', () => {
    if (!menu.classList.toggle('open')) setSettingsOpen(false);
  });

  menu.querySelectorAll<HTMLElement>('#fab-items .fab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      switch (btn.dataset.action) {
        case 'prev':
          actions.prev();
          break;
        case 'next':
          actions.next();
          break;
        case 'fullscreen':
          actions.fullscreen();
          break;
        case 'notes':
          actions.notes();
          break;
        case 'annotate':
          actions.annotate();
          break;
        case 'addSlide':
          actions.addSlide();
          break;
        case 'removeSlide':
          actions.removeSlide();
          break;
        case 'camera':
          actions.camera();
          break;
        case 'reset':
          actions.reset();
          break;
        case 'endTime':
          actions.endTime();
          break;
        case 'theme':
          actions.theme();
          break;
        case 'print':
          actions.print();
          break;
      }
    });
  });

  return {
    close: () => {
      menu.classList.remove('open');
      setSettingsOpen(false);
    },
    isOpen: () => menu.classList.contains('open'),
    setActionActive: (action, on) => {
      menu.querySelector<HTMLElement>(`#fab-items [data-action="${action}"]`)?.classList.toggle('active', on);
    },
  };
}
