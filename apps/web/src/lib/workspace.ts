export function workspace(root: HTMLElement) {
  const prefix = root.dataset.panel ? root.dataset.panel + '-' : '';
  const get = <T extends HTMLElement = HTMLElement>(id: string) =>
    document.getElementById(prefix + id) as T;
  const config = JSON.parse(get('reader-config').textContent!);
  const zh = config.l === 'zh';
  const question = get('file-question');
  const files = Array.from(root.querySelectorAll<HTMLElement>('[data-file]'));
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('.file-link'));
  const tree = get('tree'),
    editor = root.querySelector<HTMLElement>('.editor')!;
  const treeButton = root.querySelector<HTMLButtonElement>('.toggle-tree')!;
  const copy = get<HTMLButtonElement>('copy');
  const wrap = root.querySelector<HTMLButtonElement>('.wrap')!;
  const result = root.querySelector<HTMLButtonElement>('.show-result')!;
  const restart = get<HTMLButtonElement>('restart');
  const toast = get('notice'),
    stage = get('stage'),
    demo = get('demo'),
    run = get<HTMLButtonElement>('run');

  let active = files[0],
    range: number[] = [];
  let frame: HTMLIFrameElement | undefined,
    session = '',
    deadline = 0;
  const msg = (text: string) => {
    toast.textContent = text;
    toast.hidden = !text;
  };
  const sourceText = (file: HTMLElement) =>
    [...file.querySelectorAll('.line')].map((line) => line.textContent).join('\n') + '\n';
  function questionMarkdown() {
    const [description, expected] = question.querySelectorAll('dt');
    const items = [...question.querySelectorAll('li')].map((li, i) => `${i + 1}. ${li.textContent}`);
    return (
      [
        '# ' + question.querySelector('h2')!.textContent,
        '## ' + description.textContent,
        question.querySelector('dd')!.textContent,
        '## ' + expected.textContent,
        items.join('\n'),
      ].join('\n\n') + '\n'
    );
  }
  function stop() {
    window.clearTimeout(deadline);
    frame?.remove();
    frame = undefined;
    session = '';
    demo.hidden = true;
    editor.hidden = false;
    msg('');
    if (stage) stage.hidden = true;
    if (restart) restart.hidden = true;
    get('results').hidden = true;
  }
  function remember() {
    const url = new URL(location.href);
    if (url.hash.startsWith('#' + prefix + 'file-')) url.hash = '';
    url.searchParams.set(prefix + 'file', active.dataset.file!);
    if (range.length) url.searchParams.set(prefix + 'lines', range.join('-'));
    else url.searchParams.delete(prefix + 'lines');
    history.replaceState(null, '', url);
  }
  function select(path: string, lines: number[] = [], save = true) {
    const next = files.find((f) => f.dataset.file === path);
    if (!next) return;
    stop();
    active = next;
    const display = active.dataset.label ?? path;
    get('path').textContent = display;
    get('path').title = display;
    wrap.hidden = active === question;
    const group = links.find((a) => a.dataset.path === path)?.closest('details');
    if (group) group.open = true;
    files.forEach((f) => (f.hidden = f !== next));
    links.forEach((a) => a.setAttribute('aria-current', String(a.dataset.path === path)));
    const rows = active.querySelectorAll<HTMLElement>('.line');
    range =
      lines.length === 2 && lines[0] >= 1 && lines[1] >= lines[0] && lines[1] <= rows.length
        ? lines
        : [];
    rows.forEach((row, i) =>
      row.classList.toggle('hot', !!range.length && i + 1 >= range[0] && i + 1 <= range[1]),
    );
    pendingLine = range[0] || 0;
    align();
    if (save) remember();
  }
  // Align an explicit line link only after its panel has a layout. Never reset a user's scroll on resize.
  let pendingLine = 0;
  function align() {
    if (!pendingLine || root.hidden) return;
    const row = active.querySelector<HTMLElement>('.hot');
    const pre = active.querySelector('pre')!;
    if (!row || !pre.clientHeight) return;
    pre.scrollTop = Math.max(
      0,
      row.getBoundingClientRect().top - pre.getBoundingClientRect().top + pre.scrollTop - 48,
    );
    pendingLine = 0;
  }
  // A wider editor wraps fewer lines and can clamp scrollTop. Keep the same
  // line in view and restore the exact split position if the reader didn't move.
  let split:
    { view: HTMLElement; top: number; left: number; wideTop: number; wideLeft: number } | undefined;
  function resize(layout: () => void) {
    if (editor.hidden) return layout();
    const view = active.querySelector('pre') ?? active;
    const { scrollTop: top, scrollLeft: left } = view;
    const atEnd = top > 0 && top + view.clientHeight >= view.scrollHeight - 1;
    const y = view.getBoundingClientRect().top;
    const line =
      top && !atEnd
        ? [...view.querySelectorAll('.line')].find((row) => row.getBoundingClientRect().bottom > y)
        : null;
    const offset = line ? y - line.getBoundingClientRect().top : 0;
    layout();
    if (split?.view === view && top === split.wideTop && left === split.wideLeft) {
      view.scrollTo(split.left, split.top);
    } else if (atEnd) {
      view.scrollTop = view.scrollHeight;
    } else if (line) {
      view.scrollTop +=
        line.getBoundingClientRect().top -
        view.getBoundingClientRect().top +
        Math.min(offset, line.clientHeight - 1);
    }
    split = root.classList.contains('solo')
      ? { view, top, left, wideTop: view.scrollTop, wideLeft: view.scrollLeft }
      : undefined;
  }
  const params = new URLSearchParams(location.search);
  const target = files.find((f) => f.dataset.file === params.get(prefix + 'file'))?.dataset.file;
  document.documentElement.classList.add('interactive');
  select(
    target || config.initial,
    target ? (params.get(prefix + 'lines') || '').split('-').map(Number) : [],
    false,
  );
  for (const link of links) {
    link.onclick = (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.shiftKey) return;
      ev.preventDefault();
      select(link.dataset.path!);
    };
  }
  const openHash = () => {
    if (!location.hash.startsWith('#' + prefix + 'file-')) return;
    const file = files.find((f) => f.id === location.hash.slice(1));
    if (file) select(file.dataset.file!);
  };
  window.addEventListener('hashchange', openHash);
  openHash();
  treeButton.onclick = () => {
    tree.hidden = !tree.hidden;
    treeButton.setAttribute('aria-expanded', String(!tree.hidden));
  };
  wrap.onclick = () => wrap.setAttribute('aria-pressed', String(editor.classList.toggle('wrapped')));
  let copiedTimer = 0;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(active === question ? questionMarkdown() : sourceText(active));
      const label = copy.querySelector('span')!;
      copy.classList.add('copied');
      label.textContent = zh ? '已复制' : 'Copied';
      clearTimeout(copiedTimer);
      copiedTimer = window.setTimeout(() => {
        copy.classList.remove('copied');
        label.textContent = zh ? '复制' : 'Copy';
      }, 1400);
    } catch {
      msg(
        zh ? '无法访问剪贴板，请选中代码手动复制。' : 'Clipboard unavailable. Select and copy the text.',
      );
    }
  };
  window.addEventListener('pagehide', stop);
  async function start() {
    stop();
    const ticket = (session = crypto.randomUUID());
    demo.hidden = false;
    editor.hidden = true;
    stage.hidden = false;
    restart.hidden = false;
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
      // Only actual source files are part of the runnable project.
      const data = files
        .filter((file) => file !== question)
        .map((file) => ({
          path: file.dataset.file!,
          language: file.dataset.language!,
          content: sourceText(file),
        }));
      const view = document.createElement('iframe');
      view.title = zh ? '运行预览' : 'Live preview';
      view.sandbox.add('allow-scripts');
      view.referrerPolicy = 'no-referrer';
      view.srcdoc = buildPreview(data, ticket, library, config.l, config.compiled);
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
  const supported =
    run &&
    (!config.temporal ||
      typeof Reflect.get(globalThis, 'Temporal')?.PlainDateTime?.prototype?.toZonedDateTime ===
        'function') &&
    (!config.media ||
      (typeof MediaSource !== 'undefined' &&
        CSS.supports('selector(video:playing:buffering:stalled) and selector(video:paused)'))) &&
    'srcdoc' in HTMLIFrameElement.prototype &&
    !!globalThis.crypto?.randomUUID;
  if (supported) {
    get('mode-label').textContent = zh ? '运行预览' : 'Preview';
    run.hidden = false;
    run.onclick = start;
    restart.onclick = start;
  } else {
    result.hidden = false;
    result.onclick = () => {
      stop();
      demo.hidden = false;
      editor.hidden = true;
      get('results').hidden = false;
    };
  }
  function back() {
    stop();
    (supported ? run : result).focus({ preventScroll: true });
  }
  get('stop').onclick = back;
  root.addEventListener('keydown', (ev) => {
    // Escape dismisses an open popover before it exits the preview underneath.
    if (ev.key === 'Escape' && !demo.hidden && !document.querySelector(':popover-open')) back();
  });
  return { stop, align, resize };
}
