interface Edition {
  date: string;
  fe: string;
  be: string;
}

function setup(picker: HTMLElement) {
  const editions: Edition[] = JSON.parse(picker.dataset.editions!);
  const current = picker.dataset.current!;
  const months = [...new Set(editions.map(({ date }) => date.slice(0, 7)))];
  const monthLabel = new Intl.DateTimeFormat(document.documentElement.lang, {
    year: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
  const days = picker.querySelector<HTMLElement>('.days')!;
  const heading = picker.querySelector<HTMLElement>('.month-bar strong')!;
  const previous = picker.querySelector<HTMLButtonElement>('.prev-month')!;
  const next = picker.querySelector<HTMLButtonElement>('.next-month')!;
  const [fe, be] = picker.querySelectorAll<HTMLElement>('.edition-preview span');
  const toggles = document.querySelectorAll<HTMLButtonElement>('.date-toggle');
  let anchor: HTMLButtonElement;
  let monthIndex: number;

  function preview(day: Edition) {
    fe.textContent = day.fe;
    be.textContent = day.be;
    fe.title = day.fe;
    be.title = day.be;
  }

  // Month order follows the published editions, newest first. Skip months without content.
  function showMonth(index: number) {
    monthIndex = index;
    const month = months[index];
    const published = editions.filter(({ date }) => date.startsWith(month));
    const byDate = new Map(published.map((day) => [day.date, day]));
    const selected = byDate.get(current) ?? published[0];
    const first = new Date(month + '-01T00:00:00Z');
    const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
    heading.textContent = monthLabel.format(first);
    previous.disabled = index === months.length - 1;
    next.disabled = index === 0;
    previous.hidden = next.hidden = months.length === 1;
    days.replaceChildren();
    const suffix = trackQuery();
    for (let day = 1; day <= last.getUTCDate(); day++) {
      const date = month + '-' + String(day).padStart(2, '0');
      const edition = byDate.get(date);
      const cell = document.createElement(edition ? 'a' : 'span');
      if (day === 1) cell.style.gridColumnStart = String(((first.getUTCDay() + 6) % 7) + 1);
      cell.textContent = String(day);
      if (edition && cell instanceof HTMLAnchorElement) {
        cell.dataset.date = date;
        cell.href = '../' + date + '/' + suffix;
        cell.setAttribute('aria-label', date + ' · ' + edition.fe + ' · ' + edition.be);
        if (date === current) {
          cell.setAttribute('aria-current', 'date');
          cell.onclick = (event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            picker.hidePopover();
          };
        }
        cell.onpointerenter = cell.onfocus = () => preview(edition);
        cell.onpointerleave = cell.onblur = () => preview(selected);
      }
      days.append(cell);
    }
    preview(selected);
  }

  function trackQuery() {
    const track = new URLSearchParams(location.search).get('track');
    return track === 'fe' || track === 'be' ? '?track=' + track : '';
  }

  function position() {
    const box = anchor.closest('.panel-bar')!.getBoundingClientRect();
    picker.style.setProperty('--left', box.left + 10 + 'px');
    picker.style.top = Math.max(8, box.bottom + 4) + 'px';
  }

  previous.onclick = () => showMonth(monthIndex + 1);
  next.onclick = () => showMonth(monthIndex - 1);
  for (const button of toggles) {
    button.addEventListener('click', () => {
      anchor = button;
    });
  }
  picker.addEventListener('beforetoggle', (event) => {
    if ((event as ToggleEvent).newState !== 'open') return;
    for (const link of picker.querySelectorAll<HTMLAnchorElement>('.edition-links a[href]')) {
      link.search = trackQuery();
    }
    showMonth(months.indexOf(current.slice(0, 7)));
    position();
  });
  window.addEventListener('resize', () => {
    if (!picker.matches(':popover-open')) return;
    if (!anchor.offsetWidth) picker.hidePopover();
    else position();
  });
  window.addEventListener('pagehide', () => picker.hidePopover());

  // The History link opens the calendar once. A reload or shared URL opens just the reader.
  function openCalendar() {
    const button = [...toggles].find((el) => el.offsetWidth);
    button?.focus({ preventScroll: true });
    if (!picker.matches(':popover-open')) button?.click();
  }
  document.getElementById('history-link')!.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openCalendar();
  });
  if (location.hash === '#date-picker') {
    history.replaceState(history.state, '', location.pathname + location.search);
    if (document.readyState === 'complete') openCalendar();
    else window.addEventListener('DOMContentLoaded', openCalendar, { once: true });
  }
}

const picker = document.getElementById('date-picker');
if (picker) setup(picker);

export {};
