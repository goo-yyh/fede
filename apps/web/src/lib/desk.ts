import { workspace } from './workspace';

const compact = matchMedia('(max-width: 839px)');
const initial = new URLSearchParams(location.search).get('track');
let focus = initial === 'be' || initial === 'fe' ? initial : '';
let current = focus || 'fe';

const panels = Array.from(document.querySelectorAll<HTMLElement>('[data-panel]'), (root) => {
  const track = root.dataset.panel!;
  const source = workspace(root);
  root.querySelector<HTMLButtonElement>('.collapse')!.onclick = () =>
    switchTo(track === 'fe' ? 'be' : 'fe', '.restore');
  root.querySelector<HTMLButtonElement>('.restore')!.onclick = () => switchTo('', '.collapse');
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-show]')) {
    button.onclick = () => switchTo(button.dataset.show!, '[aria-pressed="true"]');
  }
  return { root, track, source };
});

function layout() {
  const visible = compact.matches ? current : focus;
  for (const { root, track, source } of panels) {
    root.hidden = !!visible && visible !== track;
    root.classList.toggle('solo', !!visible);
    if (root.hidden) source.stop();
  }
  for (const panel of panels) if (!panel.root.hidden) panel.source.align();
}
function switchTo(track: string, selector: string) {
  focus = track;
  if (track) current = track;
  const url = new URL(location.href);
  if (track) url.searchParams.set('track', track);
  else url.searchParams.delete('track');
  history.replaceState(history.state, '', url);
  const active = panels.find((p) => p.track === current);
  if (active && !compact.matches) active.source.resize(layout);
  else layout();
  active?.root.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
}
layout();
compact.addEventListener('change', layout);
