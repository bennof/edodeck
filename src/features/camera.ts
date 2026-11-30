// Copyright (c) 2026 Benjamin Benno Falkner
// SPDX-License-Identifier: MIT

/*
 * A camera picture over the presentation (picture in picture), e.g. a document
 * camera: switched on in the menu's settings, it shows in a corner and can be
 * dragged or swiped into any of the four corners, or switched to fill the
 * presentation. Its own buttons switch to the next camera, toggle full size
 * and close it. The chosen camera and corner are saved, so the next start
 * uses them again. Browsers allow cameras only on https:// and localhost.
 */

export type Corner = 'tl' | 'tr' | 'bl' | 'br';

interface CameraSettings {
  deviceId?: string;
  corner: Corner;
}

/** The corner nearest to a point, given in fractions (0..1) of the area. */
export function nearestCorner(x: number, y: number): Corner {
  return `${y < 0.5 ? 't' : 'b'}${x < 0.5 ? 'l' : 'r'}` as Corner;
}

/** The camera after `current` in `ids`, from the start when it is unknown. */
export function nextCamera(ids: string[], current: string | undefined): string | undefined {
  if (!ids.length) return undefined;
  const i = current ? ids.indexOf(current) : -1;
  return ids[(i + 1) % ids.length];
}

/** How far a swipe carries on after letting go (ms of its last speed). */
const FLING = 150;

export function setupCamera(box: HTMLElement, area: HTMLElement, storageKey: string, onToggle: (on: boolean) => void) {
  const find = <T extends HTMLElement>(selector: string): T => {
    const found = box.querySelector<T>(selector);
    if (!found) throw new Error(`edodeck: #camera-pip needs ${selector}`);
    return found;
  };
  const video = find<HTMLVideoElement>('video');
  const message = find('.camera-message');
  let stream: MediaStream | null = null;
  let settings = load();
  setCorner(settings.corner);

  function load(): CameraSettings {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      const corner = ['tl', 'tr', 'bl', 'br'].includes(saved?.corner) ? saved.corner : 'br';
      return { corner, deviceId: typeof saved?.deviceId === 'string' ? saved.deviceId : undefined };
    } catch {
      return { corner: 'br' };
    }
  }
  function save(): void {
    try {
      localStorage.setItem(storageKey, JSON.stringify(settings));
    } catch {
      // storage blocked or full: the camera still works until the page is left
    }
  }
  function setCorner(corner: Corner): void {
    settings.corner = corner;
    box.dataset.corner = corner;
  }

  function stop(): void {
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    video.srcObject = null;
  }

  async function start(deviceId = settings.deviceId): Promise<void> {
    stop();
    box.classList.add('active');
    message.textContent = '';
    if (!navigator.mediaDevices?.getUserMedia) {
      message.textContent = box.dataset.errorInsecure ?? '';
      return;
    }
    try {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: deviceId ? { deviceId: { exact: deviceId } } : true, audio: false });
      } catch (error) {
        // the saved camera is gone (unplugged): take any
        if (!deviceId || (error as DOMException).name !== 'OverconstrainedError' && (error as DOMException).name !== 'NotFoundError') throw error;
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      if (!box.classList.contains('active')) { stop(); return; } // closed meanwhile
      video.srcObject = stream;
      settings.deviceId = stream.getVideoTracks()[0]?.getSettings().deviceId ?? deviceId;
      save();
    } catch (error) {
      message.textContent = `${box.dataset.error ?? ''} (${(error as DOMException).name})`;
    }
  }

  function close(): void {
    stop();
    box.classList.remove('active', 'full');
    onToggle(false);
  }

  async function switchCamera(): Promise<void> {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const ids = devices.filter((d) => d.kind === 'videoinput').map((d) => d.deviceId).filter(Boolean);
    const next = nextCamera(ids, settings.deviceId);
    if (next && next !== settings.deviceId) await start(next);
  }

  const onClick = (e: Event): void => {
    const action = (e.target as Element).closest<HTMLElement>('[data-camera]')?.dataset.camera;
    if (action === 'switch') void switchCamera();
    else if (action === 'full') box.classList.toggle('full');
    else if (action === 'close') close();
  };
  box.addEventListener('click', onClick);

  // dragging and swiping: follow the finger, then settle in the nearest corner
  let drag: { id: number; x: number; y: number; dx: number; dy: number; t: number; vx: number; vy: number } | null = null;
  const onDown = (e: PointerEvent): void => {
    e.stopPropagation(); // not a swipe of the deck, not a stroke of the pen
    if (box.classList.contains('full') || (e.target as Element).closest('button')) return;
    box.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: e.timeStamp, vx: 0, vy: 0 };
    box.classList.add('dragging');
  };
  const onMove = (e: PointerEvent): void => {
    if (!drag || e.pointerId !== drag.id) return;
    const dt = Math.max(1, e.timeStamp - drag.t);
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.vx = (dx - drag.dx) / dt;
    drag.vy = (dy - drag.dy) / dt;
    drag.dx = dx;
    drag.dy = dy;
    drag.t = e.timeStamp;
    box.style.translate = `${dx}px ${dy}px`;
  };
  const onUp = (e: PointerEvent): void => {
    if (!drag || e.pointerId !== drag.id) return;
    const r = box.getBoundingClientRect(), a = area.getBoundingClientRect();
    const x = r.left + r.width / 2 + drag.vx * FLING - a.left;
    const y = r.top + r.height / 2 + drag.vy * FLING - a.top;
    drag = null;
    box.classList.remove('dragging');
    box.style.translate = '';
    setCorner(nearestCorner(x / a.width, y / a.height));
    save();
  };
  const onDblClick = (e: Event): void => {
    if (!(e.target as Element).closest('button')) box.classList.toggle('full');
  };
  box.addEventListener('pointerdown', onDown);
  box.addEventListener('pointermove', onMove);
  box.addEventListener('pointerup', onUp);
  box.addEventListener('pointercancel', onUp);
  box.addEventListener('dblclick', onDblClick);

  return {
    /** the menu button: switch the camera on or off; returns whether it is on */
    toggle(): boolean {
      if (box.classList.contains('active')) { close(); return false; }
      void start();
      return true;
    },
    destroy(): void {
      stop();
      box.classList.remove('active', 'full');
      box.removeEventListener('click', onClick);
      box.removeEventListener('pointerdown', onDown);
      box.removeEventListener('pointermove', onMove);
      box.removeEventListener('pointerup', onUp);
      box.removeEventListener('pointercancel', onUp);
      box.removeEventListener('dblclick', onDblClick);
    },
  };
}
