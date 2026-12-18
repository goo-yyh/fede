const mast = document.querySelector<HTMLElement>('.mast')!;
const trigger = document.querySelector<HTMLButtonElement>('#mast-toggle')!;
const navigation = document.getElementById('site-nav')!;
const historyLink = document.querySelector<HTMLAnchorElement>('#history-link')!;
const locale = document.querySelector<HTMLAnchorElement>('#locale');
let timer: number;

function reveal(open: boolean) {
  clearTimeout(timer);
  navigation.inert = !open;
  trigger.setAttribute('aria-expanded', String(open));
  if (!open) return;

  // Switch languages in place, but take only the selected pane into another edition.
  if (locale) {
    locale.search = location.search;
    locale.hash = location.hash;
  }
  if (historyLink.getAttribute('aria-current') !== 'page') {
    const track = new URLSearchParams(location.search).get('track');
    historyLink.search = track === 'fe' || track === 'be' ? '?track=' + track : '';
  }
}

reveal(false);
mast.addEventListener('pointerenter', (event) => {
  clearTimeout(timer);
  if (event.pointerType === 'mouse' && navigation.inert && !event.buttons) {
    timer = window.setTimeout(() => reveal(true), 90);
  }
});
mast.addEventListener('pointerleave', (event) => {
  clearTimeout(timer);
  if (event.pointerType === 'mouse' && !mast.querySelector(':focus-visible')) {
    timer = window.setTimeout(() => reveal(false), 150);
  }
});
trigger.addEventListener('pointerdown', () => clearTimeout(timer));
trigger.addEventListener('click', () => reveal(navigation.inert));
mast.addEventListener('focusout', (event) => {
  if (!mast.contains(event.relatedTarget as Node | null)) reveal(false);
});
document.addEventListener(
  'pointerdown',
  (event) => {
    if (!mast.contains(event.target as Node)) reveal(false);
  },
  true,
);
document.addEventListener(
  'keydown',
  (event) => {
    if (event.key !== 'Escape' || navigation.inert) return;
    event.stopPropagation();
    if (mast.contains(document.activeElement)) trigger.focus({ preventScroll: true });
    reveal(false);
  },
  true,
);
window.addEventListener('pagehide', () => reveal(false));
historyLink.addEventListener('click', () => reveal(false));
locale?.addEventListener('click', () => {
  try {
    localStorage.setItem('fede.language', locale.pathname.slice(1, 3));
  } catch {}
});

export {};
