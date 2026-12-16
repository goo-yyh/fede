interface Row {
  date: string;
  track: string;
  href: string;
  title: string;
  label: string;
  tags: string[];
}
const { page, pageSize, rows, l }: { page: number; pageSize: number; rows: Row[]; l: string } =
  JSON.parse(document.querySelector('#archive-data')!.textContent!);
const zh = l === 'zh',
  form = document.querySelector<HTMLFormElement>('#filters')!,
  select = form.querySelector('select')!;
const buttons = Array.from(form.querySelectorAll('button')),
  archive = document.querySelector('#archive')!,
  nav = document.querySelector('.pages')!;
const search = new URLSearchParams(location.search);
let track = search.get('track') ?? 'all';
if (!['fe', 'be'].includes(track)) track = 'all';
select.value = search.get('tag') ?? '';
if (!select.value) select.value = '';
function change() {
  const params = new URLSearchParams();
  if (track !== 'all') params.set('track', track);
  if (select.value) params.set('tag', select.value);
  const query = params.size ? '?' + params.toString() : '';
  const results = rows.filter(
    (e) => (track === 'all' || e.track === track) && (!select.value || e.tags.includes(select.value)),
  );
  const current = Math.min(page, Math.ceil(results.length / pageSize) || 1);
  const path = (p: number) => `/${l}/archive/${p > 1 ? p + '/' : ''}${query}`;
  if (page !== current) {
    location.replace(path(current));
    return;
  }
  history.replaceState(null, '', path(current));
  buttons.forEach((button) =>
    button.setAttribute('aria-pressed', String(button.dataset.track === track)),
  );
  archive.replaceChildren();
  for (const e of results.slice((page - 1) * pageSize, page * pageSize)) {
    const a = document.createElement('a');
    a.className = 'row ' + e.track;
    a.href = e.href;
    for (const [tag, value] of [
      ['time', e.date],
      ['strong', e.label],
      ['span', e.title],
      ['i', '→'],
    ]) {
      const el = document.createElement(tag);
      el.textContent = value;
      a.append(el);
    }
    archive.append(a);
  }
  if (!results.length) archive.textContent = zh ? '没有符合条件的文章。' : 'No matching articles.';
  nav.replaceChildren();
  for (const p of [current - 1, current + 1]) {
    if (p < 1 || p > Math.ceil(results.length / pageSize)) continue;
    const a = document.createElement('a');
    a.href = path(p);
    a.textContent = p < current ? (zh ? '上一页' : 'Previous') : zh ? '下一页' : 'Next';
    nav.append(a);
  }
}
buttons.forEach(
  (button) =>
    (button.onclick = () => {
      track = button.dataset.track!;
      change();
    }),
);
select.onchange = change;
form.hidden = false;
change();
export {};
