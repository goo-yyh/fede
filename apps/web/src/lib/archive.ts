// Date options are rendered statically so the arrow links still work without scripts.
function setup(picker: HTMLElement) {
  const date = picker.querySelector<HTMLSelectElement>('select[name=date]')!;
  const tag = picker.querySelector<HTMLSelectElement>('select[name=tag]')!;
  const all = tag.options[0];
  const days = Array.from(date.options, (option) => ({
    option,
    path: option.dataset.url!,
    fe: JSON.parse(option.dataset.fe!) as string[],
    be: JSON.parse(option.dataset.be!) as string[],
  }));
  const current = days.find((day) => day.option.defaultSelected)!;
  const older = picker.querySelector<HTMLAnchorElement>('.older')!;
  const newer = picker.querySelector<HTMLAnchorElement>('.newer')!;

  function href(day: (typeof days)[number]) {
    const track = new URLSearchParams(location.search).get('track');
    const params = new URLSearchParams();
    if (track === 'fe' || track === 'be') params.set('track', track);
    if (tag.value) params.set('tag', tag.value);
    return day.path + (params.size ? '?' + params : '');
  }

  function update(selected: string, mode: 'restore' | 'track' | 'tag') {
    const search = new URL(location.href);
    const track = search.searchParams.get('track');
    const topics = (day: (typeof days)[number]) =>
      track === 'fe' || track === 'be' ? day[track] : [...day.fe, ...day.be];
    const values = [...new Set(days.flatMap(topics))].sort();
    tag.replaceChildren(all, ...values.map((name) => new Option(name, name)));
    // Focusing a panel must not take the reader to a different edition.
    const valid = mode === 'track' ? topics(current) : values;
    tag.value = valid.includes(selected) ? selected : '';
    tag.closest('label')!.hidden = !values.length;
    const matches = days.filter((day) => !tag.value || topics(day).includes(tag.value));
    const index = matches.indexOf(current);
    if (index < 0) {
      const next = href(matches[0]);
      if (mode === 'restore') location.replace(next);
      else location.assign(next);
      return;
    }
    date.replaceChildren(...matches.map((day) => day.option));
    date.disabled = matches.length < 2;
    date.value = current.option.value;
    function link(anchor: HTMLAnchorElement, day?: (typeof days)[number]) {
      if (day) anchor.href = href(day);
      else anchor.removeAttribute('href');
      anchor.setAttribute('aria-disabled', String(!day));
    }
    link(older, matches[index + 1]);
    link(newer, matches[index - 1]);
    if (tag.value) search.searchParams.set('tag', tag.value);
    else search.searchParams.delete('tag');
    if (search.href !== location.href) history.replaceState(history.state, '', search);
  }

  date.onchange = () => {
    const day = days.find((d) => d.option.value === date.value);
    if (day && day !== current) location.assign(href(day));
  };
  tag.onchange = () => update(tag.value, 'tag');
  document.addEventListener('fede:track', () => update(tag.value, 'track'));
  const restore = () => update(new URLSearchParams(location.search).get('tag') ?? '', 'restore');
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) restore();
  });
  restore();
}
const picker = document.querySelector<HTMLElement>('#date-picker');
if (picker) setup(picker);
export {};
