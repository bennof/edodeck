// Copyright (c) 2026 Benjamin Benno Falkner
// SPDX-License-Identifier: MIT

// The deck's own texts, English and German. The language follows the closest
// [lang] attribute above the element in question (e.g. <html lang="de">);
// German for de and de-…, English for everything else, including no lang.

export interface Strings {
  // FAB menu and drawing toolbar (aria labels)
  countdown: string;
  phaseTimer: string;
  endTime: string;
  settings: string;
  camera: string;
  cameraSwitch: string;
  cameraFull: string;
  cameraClose: string;
  cameraError: string;
  cameraInsecure: string;
  reset: string;
  resetConfirm: string;
  armTimer: string;
  workTime: string;
  minutesStart: string;
  workStartPause: string;
  workStop: string;
  minuteMore: string;
  minuteLess: string;
  secondsMore: string;
  secondsLess: string;
  hourLater: string;
  hourEarlier: string;
  minutesLater: string;
  minutesEarlier: string;
  eraser: string;
  clearAll: string;
  openMenu: string;
  prev: string;
  next: string;
  fullscreen: string;
  notes: string;
  annotate: string;
  print: string;
  addSlide: string;
  removeSlide: string;
  removeSlideConfirm: string;
  theme: string;
  themeAuto: string;
  themeLight: string;
  themeDark: string;
  // notes panel
  notesEmpty: string;
  // printed QR code caption for video embeds
  watchVideo: string;
}

const EN: Strings = {
  countdown: 'Countdown in seconds',
  phaseTimer: 'Time left in this phase',
  endTime: 'End of lesson',
  settings: 'Settings',
  camera: 'Camera',
  cameraSwitch: 'Next camera',
  cameraFull: 'Full size',
  cameraClose: 'Close camera',
  cameraError: 'Camera not available',
  cameraInsecure: 'The camera needs https:// (or localhost)',
  reset: 'Reset to the original',
  resetConfirm: 'Tap again: delete everything saved here',
  armTimer: 'Timer on',
  workTime: 'Work time', minutesStart: 'minutes, start', workStartPause: 'Start or pause', workStop: 'Stop',
  minuteMore: 'One minute more', minuteLess: 'One minute less', secondsMore: '15 seconds more', secondsLess: '15 seconds less',
  hourLater: 'One hour later', hourEarlier: 'One hour earlier',
  minutesLater: '5 minutes later', minutesEarlier: '5 minutes earlier',
  eraser: 'Eraser',
  clearAll: 'Clear all',
  openMenu: 'Open menu',
  prev: 'Previous slide',
  next: 'Next slide / next item',
  fullscreen: 'Toggle fullscreen',
  notes: 'Toggle notes',
  annotate: 'Toggle drawing surface',
  print: 'Print as PDF',
  addSlide: 'Add blank slide',
  removeSlide: 'Delete inserted slide',
  removeSlideConfirm: 'Tap again to delete',
  theme: 'Change theme', themeAuto: 'Auto', themeLight: 'Light', themeDark: 'Dark',
  notesEmpty: '(no notes)',
  watchVideo: 'Watch video',
};

const DE: Strings = {
  countdown: 'Countdown in Sekunden',
  phaseTimer: 'Restzeit dieser Phase',
  endTime: 'Stundenende',
  settings: 'Einstellungen',
  camera: 'Kamera',
  cameraSwitch: 'Nächste Kamera',
  cameraFull: 'Vollbild',
  cameraClose: 'Kamera schließen',
  cameraError: 'Kamera nicht verfügbar',
  cameraInsecure: 'Die Kamera braucht https:// (oder localhost)',
  reset: 'Auf Ausgangszustand zurücksetzen',
  resetConfirm: 'Nochmal tippen: alles hier Gespeicherte löschen',
  armTimer: 'Timer scharf',
  workTime: 'Arbeitszeit', minutesStart: 'Minuten, starten', workStartPause: 'Starten oder anhalten', workStop: 'Beenden',
  minuteMore: 'Eine Minute mehr', minuteLess: 'Eine Minute weniger', secondsMore: '15 Sekunden mehr', secondsLess: '15 Sekunden weniger',
  hourLater: 'Eine Stunde später', hourEarlier: 'Eine Stunde früher',
  minutesLater: '5 Minuten später', minutesEarlier: '5 Minuten früher',
  eraser: 'Radierer',
  clearAll: 'Alles löschen',
  openMenu: 'Menü öffnen',
  prev: 'Vorherige Folie',
  next: 'Nächste Folie / nächstes Element',
  fullscreen: 'Vollbild umschalten',
  notes: 'Notizen umschalten',
  annotate: 'Zeichenfläche umschalten',
  print: 'Als PDF drucken',
  addSlide: 'Leere Folie hinzufügen',
  removeSlide: 'Eingefügte Folie löschen',
  removeSlideConfirm: 'Nochmal tippen zum Löschen',
  theme: 'Farbschema wechseln', themeAuto: 'Auto', themeLight: 'Hell', themeDark: 'Dunkel',
  notesEmpty: '(keine Notizen)',
  watchVideo: 'Video ansehen',
};

export function stringsFor(el: Element): Strings {
  const lang = el.closest('[lang]')?.getAttribute('lang')?.trim() ?? '';
  return /^de(?:-|$)/i.test(lang) ? DE : EN;
}
