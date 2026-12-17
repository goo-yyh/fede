import { workspace } from './workspace';
export function mountReader(root: HTMLElement) {
  const state = workspace(root);
  const { get, select, pane, stop, demo, params, target } = state;
  const mobile = matchMedia('(max-width: 1000px)');
  const placeholder = document.createComment('editor position');
  pane.before(placeholder);
  const opener = document.querySelector<HTMLAnchorElement>('.open-files')!;
  const grid = document.querySelector<HTMLElement>('.reading-grid')!;

  let returnY = 0,
    lastTrigger: HTMLElement | undefined;
  function open(trigger: HTMLElement) {
    if (!mobile.matches) return;
    lastTrigger = trigger;
    const near = trigger.closest('.excerpt');
    if (near) near.after(pane);
    else {
      returnY = window.scrollY;
      const chapter = currentChapter();
      if (chapter) chapter.prepend(pane);
      else grid.prepend(pane);
    }
    pane.classList.add('expanded');
    select(state.file, state.lines, false);
    pane.scrollIntoView({ block: 'start' });
    get('exit').focus({ preventScroll: true });
  }
  function close() {
    stop();
    pane.classList.remove('expanded');
    placeholder.after(pane);
    if (mobile.matches && lastTrigger) {
      lastTrigger.focus({ preventScroll: true });
      if (lastTrigger === opener) window.scrollTo(0, returnY);
      else lastTrigger.scrollIntoView({ block: 'center' });
    }
    lastTrigger = undefined;
  }
  opener.onclick = (ev) => {
    ev.preventDefault();
    open(opener);
  };
  get('exit').onclick = close;
  mobile.addEventListener('change', () => {
    close();
    select(state.file, state.lines, false);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (!demo.hidden) stop();
      else if (mobile.matches) close();
    }
  });
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-path]')) {
    link.onclick = (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      if (link.classList.contains('jump')) {
        const hash = link.closest('section')?.id;
        if (hash) history.replaceState(null, '', '#' + hash);
        open(link);
      }
      state.follow(link);
    };
  }
  function currentChapter() {
    return Array.from(document.querySelectorAll<HTMLElement>('section[data-chapter]'))
      .filter((s) => s.getBoundingClientRect().top < 155)
      .at(-1);
  }
  const langLink = get<HTMLAnchorElement>('locale');
  langLink.addEventListener(
    'click',
    () => {
      const url = new URL(location.href);
      const expanded = pane.classList.contains('expanded');
      const chapter = expanded ? pane.closest('section[data-chapter]') : currentChapter();
      url.hash = chapter?.id ?? '';
      if (expanded) {
        url.searchParams.set('file', state.file);
        if (state.lines.length) url.searchParams.set('lines', state.lines.join('-'));
        url.searchParams.set('view', 'code');
      }
      langLink.hash = url.hash;
      langLink.search = url.search;
    },
    { capture: true },
  );
  pane.querySelector<HTMLAnchorElement>('a[href="#result"]')!.onclick = () => {
    if (mobile.matches) close();
  };
  if (params.get('view') === 'code') {
    const url = new URL(location.href);
    url.searchParams.delete('view');
    history.replaceState(null, '', url);
    if (target && mobile.matches) {
      const chapter = document.getElementById(location.hash.slice(1));
      const matches = Array.from(chapter?.querySelectorAll<HTMLElement>('.jump') ?? []);
      const trigger = matches.find(
        (a) => a.dataset.path === target && Number(a.dataset.from) === state.lines[0],
      );
      window.addEventListener(
        'load',
        () => requestAnimationFrame(() => open(trigger ?? matches[0] ?? opener)),
        { once: true },
      );
    }
  } else if (location.hash.startsWith('#file-')) {
    const file = document.getElementById(location.hash.slice(1));
    if (file?.dataset.file) {
      open(opener);
      select(file.dataset.file);
    }
  }
}
