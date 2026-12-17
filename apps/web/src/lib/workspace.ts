export function workspace(root: HTMLElement) {
  const prefix = root.dataset.panel ? root.dataset.panel + '-' : '';
  const get = <T extends HTMLElement = HTMLElement>(id: string) =>
    document.getElementById(prefix + id) as T;
  const config = JSON.parse(get('reader-config').textContent!);
  const zh = config.l === 'zh';
  const files = Array.from(root.querySelectorAll<HTMLElement>('[data-file]'));
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('.file-link'));
  const picker = get<HTMLSelectElement>('file-picker'),
    pane = get('files'),
    editor = pane.querySelector<HTMLElement>('.editor')!;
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
  function remember() {
    const url = new URL(location.href);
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
    picker.value = path;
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
    align();
    if (save) remember();
  }
  const params = new URLSearchParams(location.search);
  const target = files.find((f) => f.dataset.file === params.get(prefix + 'file'))?.dataset.file;
  document.documentElement.classList.add('interactive');
  select(
    target || config.initial,
    target ? (params.get(prefix + 'lines') || '').split('-').map(Number) : config.first,
    false,
  );
  picker.onchange = () => select(picker.value);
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

  function follow(link: HTMLAnchorElement) {
    select(
      link.dataset.path!,
      link.dataset.from ? [Number(link.dataset.from), Number(link.dataset.to)] : [],
    );
  }
  function align() {
    const pre = active.querySelector('pre')!;
    pre.scrollTop = range.length
      ? Math.max(0, (range[0] - 3) * parseFloat(getComputedStyle(pre).lineHeight))
      : 0;
    pre.scrollLeft = 0;
  }
  return {
    get,
    select,
    follow,
    pane,
    demo,
    run,
    start,
    stop,
    params,
    target,
    get file() {
      return active.dataset.file!;
    },
    get lines() {
      return range;
    },
  };
}
