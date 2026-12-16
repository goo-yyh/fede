const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const config = JSON.parse(get('reader-config').textContent!);
const zh = config.l === 'zh',
  mobile = matchMedia('(max-width: 1000px)');
const files = Array.from(document.querySelectorAll<HTMLElement>('[data-file]'));
const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.file-link'));
const picker = get<HTMLSelectElement>('file-picker'),
  pane = get('files'),
  editor = pane.querySelector<HTMLElement>('.editor')!;
const placeholder = document.createComment('editor position');
pane.before(placeholder);
const toast = get('notice'),
  stage = get('stage'),
  demo = get('demo'),
  run = get<HTMLButtonElement>('run');
const opener = document.querySelector<HTMLAnchorElement>('.open-files')!;
const grid = document.querySelector<HTMLElement>('.reading-grid')!;
let active = files[0],
  range: number[] = [],
  returnY = 0,
  lastTrigger: HTMLElement | undefined;
let frame: HTMLIFrameElement | undefined,
  session = '',
  deadline = 0;
const msg = (text: string) => {
  toast.textContent = text;
  toast.hidden = !text;
};
const original = (file: HTMLElement) =>
  [...file.querySelectorAll('.line')].map((line) => line.textContent).join('\n') + '\n';
function stop() {
  window.clearTimeout(deadline);
  frame?.remove();
  frame = undefined;
  session = '';
  demo.hidden = true;
  editor.hidden = false;
  msg('');
}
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
  select(active.dataset.file!, range, false);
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
function remember() {
  const url = new URL(location.href);
  url.searchParams.set('file', active.dataset.file!);
  if (range.length) url.searchParams.set('lines', range.join('-'));
  else url.searchParams.delete('lines');
  history.replaceState(null, '', url);
}
function select(path: string, lines: number[] = [], save = true) {
  const next = files.find((f) => f.dataset.file === path);
  if (!next) return;
  stop();
  active = next;
  picker.value = path;
  files.forEach((f) => (f.hidden = f !== next));
  links.forEach((a) => a.setAttribute('aria-current', String(a.dataset.path === path)));
  const rows = active.querySelectorAll<HTMLElement>('.line');
  range =
    lines.length === 2 && lines[0] >= 1 && lines[1] >= lines[0] && lines[1] <= rows.length ? lines : [];
  rows.forEach((row, i) =>
    row.classList.toggle('hot', !!range.length && i + 1 >= range[0] && i + 1 <= range[1]),
  );
  const pre = active.querySelector('pre')!;
  pre.scrollTop = range.length
    ? Math.max(0, (range[0] - 3) * parseFloat(getComputedStyle(pre).lineHeight))
    : 0;
  pre.scrollLeft = 0;
  if (save) remember();
}
const params = new URLSearchParams(location.search);
const target = files.find((f) => f.dataset.file === params.get('file'))?.dataset.file;
document.documentElement.classList.add('interactive');
select(
  target || config.initial,
  target ? (params.get('lines') || '').split('-').map(Number) : config.first,
  false,
);
picker.onchange = () => select(picker.value);
opener.onclick = (ev) => {
  ev.preventDefault();
  open(opener);
};
get('exit').onclick = close;
mobile.addEventListener('change', () => {
  close();
  select(active.dataset.file!, range, false);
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
    select(
      link.dataset.path!,
      link.dataset.from ? [Number(link.dataset.from), Number(link.dataset.to)] : [],
    );
  };
}
get('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(original(active));
    const label = get('copy').querySelector('span')!;
    label.textContent = zh ? '已复制' : 'Copied';
    window.setTimeout(() => (label.textContent = zh ? '复制' : 'Copy'), 1400);
  } catch {
    msg(
      zh ? '无法访问剪贴板，请选中代码手动复制。' : 'Clipboard unavailable. Select and copy the text.',
    );
  }
};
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
      url.searchParams.set('file', active.dataset.file!);
      if (range.length) url.searchParams.set('lines', range.join('-'));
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
window.addEventListener('pagehide', stop);
async function start() {
  stop();
  const ticket = (session = crypto.randomUUID());
  demo.hidden = false;
  editor.hidden = true;
  msg(zh ? '正在启动…' : 'Starting…');
  const fail = (reason: string) => {
    if (ticket === session) {
      stop();
      msg(reason);
    }
  };
  deadline = window.setTimeout(
    () => fail(zh ? '预览启动超时，请重试。' : 'Preview timed out. Try again.'),
    8000,
  );
  try {
    const library =
      config.runtime === 'dom'
        ? ''
        : await fetch('/runtimes/' + config.runtime + '.js').then((r) => {
            if (!r.ok) throw Error('runtime');
            return r.text();
          });
    const { buildPreview } = await import('../../../../packages/preview.mjs');
    if (session !== ticket) return;
    const data = files.map((file) => ({
      path: file.dataset.file!,
      language: file.dataset.language!,
      content: original(file),
    }));
    const view = document.createElement('iframe');
    view.title = zh ? '运行预览' : 'Live preview';
    view.sandbox.add('allow-scripts');
    view.referrerPolicy = 'no-referrer';
    view.srcdoc = buildPreview(data, ticket, library);
    frame = view;
    stage.append(view);
  } catch {
    fail(zh ? '预览未能加载，请重试。' : 'Preview failed to load. Try again.');
  }
}
window.addEventListener('message', (ev) => {
  if (
    !session ||
    ev.source !== frame?.contentWindow ||
    ev.origin !== 'null' ||
    ev.data?.session !== session
  )
    return;
  if (ev.data.type === 'ready') {
    window.clearTimeout(deadline);
    msg('');
  }
  if (ev.data.type === 'error') {
    const text = String(ev.data.message).slice(0, 500);
    stop();
    msg(text || 'Preview error');
  }
});
if (run) {
  const supported =
    (!config.media ||
      (typeof MediaSource !== 'undefined' &&
        CSS.supports('selector(video:playing:buffering:stalled) and selector(video:paused)'))) &&
    'srcdoc' in HTMLIFrameElement.prototype &&
    !!globalThis.crypto?.randomUUID;
  if (supported) {
    run.hidden = false;
    run.onclick = start;
    get('restart').onclick = start;
    get('stop').onclick = stop;
  } else {
    const note = document.createElement('p');
    note.className = 'native';
    note.textContent = zh
      ? '当前浏览器缺少实验所需能力，请查看实测结果。'
      : 'This browser lacks required features. See verified results.';
    pane.append(note);
  }
}
if (params.get('view') === 'code') {
  const url = new URL(location.href);
  url.searchParams.delete('view');
  history.replaceState(null, '', url);
  if (target && mobile.matches) {
    const chapter = document.getElementById(location.hash.slice(1));
    const matches = Array.from(chapter?.querySelectorAll<HTMLElement>('.jump') ?? []);
    const trigger = matches.find(
      (a) => a.dataset.path === target && Number(a.dataset.from) === range[0],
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
export {};
