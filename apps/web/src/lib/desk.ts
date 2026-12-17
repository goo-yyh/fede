import { workspace } from './workspace';

const compact = matchMedia('(max-width: 839px)');
const query = new URLSearchParams(location.search);
const initial = query.get('track');
let focus = initial === 'be' || initial === 'fe' ? initial : '';
let current = focus || 'fe';

function updateQuery(key: string, value = '') {
  const url = new URL(location.href);
  if (value) url.searchParams.set(key, value);
  else url.searchParams.delete(key);
  history.replaceState(history.state, '', url);
}

function panel(root: HTMLElement) {
  const track = root.dataset.panel!;
  const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector)!;
  const state = workspace(root);
  const story = get('.story');
  const toggle = get<HTMLButtonElement>('.code-toggle');
  const preview = get<HTMLButtonElement>('.preview');
  const result = get<HTMLButtonElement>('.show-result');
  const chapters = Array.from(story.querySelectorAll<HTMLElement>('[data-chapter]'));
  let trigger: HTMLElement | undefined;
  let code = false;
  let position: { el: HTMLElement; offset: number } | undefined;

  // Keep the same passage in view when text reflows across different column widths.
  function capture() {
    if (root.hidden) return;
    const top = story.getBoundingClientRect().top;
    const el = Array.from(
      story.querySelectorAll<HTMLElement>('.question, .focus, .prose > *, .excerpt, .result, .sources'),
    ).find((item) => item.getBoundingClientRect().bottom > top);
    if (el && story.scrollTop) {
      const rect = el.getBoundingClientRect();
      position = { el, offset: (top - rect.top) / rect.height };
    } else position = undefined;
  }
  function restore() {
    if (position && !root.hidden) {
      const rect = position.el.getBoundingClientRect();
      story.scrollTop += rect.top - story.getBoundingClientRect().top + rect.height * position.offset;
    }
  }
  function chapter() {
    if (root.hidden) return position?.el.closest<HTMLElement>('[data-chapter]')?.dataset.name;
    const top = story.getBoundingClientRect().top + 70;
    return chapters.filter((s) => s.getBoundingClientRect().top <= top).at(-1)?.dataset.name;
  }
  function jump(to: HTMLElement) {
    story.scrollTop += to.getBoundingClientRect().top - story.getBoundingClientRect().top - 24;
  }
  function showCode(on: boolean, save = true) {
    code = on;
    if (!on) state.stop();
    root.classList.toggle('is-code', on);
    state.pane.inert = !on;
    story.inert = on;
    toggle.setAttribute('aria-expanded', String(on));
    if (save) updateQuery(track + '-view', on ? 'code' : '');
  }
  function read() {
    showCode(false);
    (trigger ?? toggle).focus({ preventScroll: true });
    trigger = undefined;
  }
  toggle.onclick = () => (code ? read() : showCode(true));
  const runnable = state.run && !state.run.hidden;
  if (runnable) {
    preview.hidden = false;
    preview.onclick = () => {
      showCode(true);
      state.start();
    };
  } else result.hidden = false;
  function showResult() {
    showCode(false);
    jump(get('.result'));
    story.focus({ preventScroll: true });
  }
  result.onclick = showResult;
  get('.environment a').onclick = (ev) => {
    ev.preventDefault();
    showResult();
  };
  for (const link of root.querySelectorAll<HTMLAnchorElement>('a[data-path]')) {
    link.onclick = (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.shiftKey) return;
      ev.preventDefault();
      if (link.classList.contains('jump')) {
        trigger = link;
        showCode(true);
        toggle.focus({ preventScroll: true });
      }
      state.follow(link);
    };
  }
  root.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape' || !code) return;
    if (state.demo.hidden) read();
    else state.stop();
  });

  get('.collapse').onclick = () => switchTo(track === 'fe' ? 'be' : 'fe', '.restore');
  get('.restore').onclick = () => switchTo('', '.collapse');
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-show]')) {
    button.onclick = () => switchTo(button.dataset.show!, '[aria-pressed="true"]');
  }
  showCode(query.get(track + '-view') === 'code', false);
  const saved = chapters.find((el) => el.dataset.name === query.get(track + '-chapter'));
  if (saved) jump(saved);
  return { root, track, capture, restore, chapter, stop: state.stop };
}

const panels = Array.from(document.querySelectorAll<HTMLElement>('[data-panel]'), panel);
function layout() {
  const visible = compact.matches ? current : focus;
  for (const p of panels) p.capture();
  for (const p of panels) {
    p.root.hidden = !!visible && visible !== p.track;
    p.root.classList.toggle('solo', !!visible);
    if (p.root.hidden) p.stop();
  }
  for (const p of panels) p.restore();
}
function switchTo(track: string, selector: string) {
  focus = track;
  if (track) current = track;
  updateQuery('track', track);
  layout();
  document.dispatchEvent(new Event('fede:track'));
  const active = panels.find((p) => p.track === current);
  active?.root.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
}
layout();
compact.addEventListener('change', layout);
const locale = document.querySelector<HTMLAnchorElement>('#locale')!;
locale.addEventListener('click', () => {
  const params = new URLSearchParams(location.search);
  for (const p of panels) {
    const key = p.track + '-chapter',
      name = p.chapter();
    if (name) params.set(key, name);
    else params.delete(key);
  }
  locale.search = params.toString();
});
