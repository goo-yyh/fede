---
{
  "date": "2026-12-27",
  "track": "fe",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "React",
    "CSS sticky",
    "Scroll padding",
    "Keyboard navigation"
  ],
  "sources": [
    {
      "title": "Fix overlapping sticky order basket column headers",
      "url": "https://github.com/tarunxt/investment-engine/pull/1941",
      "date": "2026-12-24",
      "accessed": "2026-12-26",
      "status": "Merged Dec 24 UTC. The order basket fix supplies an opaque fallback for the sticky header and tests it while scrolling. The fictional timetable adds a frozen station column, corner stacking, keyboard navigation and local sample times."
    }
  ],
  "zh": {
    "title": "滚到时刻表右下角，还能看清是哪站哪趟车吗？",
    "summary": "乘客在宽表里查车，滚到后几站就容易看错时刻对应的车次。请让站名和车次始终贴着各自的行和列。\n起初选中北港 C101 的 07:00。把表格向右滚到最后一列，再向下滚到底，点海角 C108 的 11:34，最后点「复位」。\n\n横滚时站名留在左边，竖滚时车次留在顶端。左上角的「车站」始终清晰，没有时刻透出来。\n选中 11:34 后，海角和 C108 同时带下划线，表下方显示 C108、海角和 11:34。\n复位后回到左上角，只有北港 C101 的 07:00 被选中。",
    "focus": "同一滚动区内分别固定列头与行头，用不透明底色和更高的交叉格遮住滑过的内容。方向键移动时为两条固定边预留滚动空间。",
    "result": "滚到右下角仍可读到海角与 C108。选中 11:34 后可复位到北港 C101 的 07:00。",
    "reason": ""
  },
  "en": {
    "title": "Keep the station and train in sight at the far end of a timetable",
    "summary": "Passengers can match a time to the wrong train once they scroll down a wide timetable. Keep stations aligned with their rows and train numbers with their columns.\nStart with 07:00 selected for C101 at North Pier. Scroll right to the last column, then down to the bottom, select 11:34 for C108 at Land’s End and press Reset.\n\nStations stay on the left as you scroll sideways and trains stay at the top as you scroll down. The Station corner stays legible with no times showing through.\nSelecting 11:34 underlines both Land’s End and C108. The strip below shows C108, Land’s End and 11:34.\nReset returns to the top left with only 07:00 for C101 at North Pier selected.",
    "focus": "Pin row and column headers on separate axes in one scrollport. Opaque backgrounds and a raised corner hide passing cells. Reserve both edges when moving focus with the arrow keys.",
    "result": "Land’s End and C108 remain legible at the bottom right. After selecting 11:34, Reset returns to 07:00 for C101 at North Pier.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "react",
  "entry": "index.html",
  "environment": "Chrome 159 · React 18.3.1 · macOS arm64",
  "checks": [
    {
      "selector": "tbody tr",
      "count": 9
    },
    {
      "selector": "thead th",
      "count": 9
    },
    {
      "selector": "[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": "#t0-0[aria-pressed=true]",
      "text": "07:00"
    },
    {
      "selector": "output",
      "text": "07:00"
    },
    {
      "selector": "#t8-7",
      "click": true
    },
    {
      "selector": "th.picked",
      "count": 2
    },
    {
      "selector": "tbody tr:last-child th.picked",
      "count": 1
    },
    {
      "selector": "thead .picked",
      "text": "C108"
    },
    {
      "selector": "#t8-7[aria-pressed=true]",
      "text": "11:34"
    },
    {
      "selector": "[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": "output b",
      "text": "C108"
    },
    {
      "selector": "output strong",
      "text": "11:34"
    },
    {
      "selector": "#reset",
      "click": true
    },
    {
      "selector": "th.picked",
      "count": 2
    },
    {
      "selector": "tbody tr:first-child th.picked",
      "count": 1
    },
    {
      "selector": "thead .picked",
      "text": "C101"
    },
    {
      "selector": "[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": "#t0-0[aria-pressed=true]",
      "text": "07:00"
    },
    {
      "selector": "output strong",
      "text": "07:00"
    }
  ],
  "output": "",
  "excerpts": {
    "App.tsx:1-138": "919cd8023e6e6312",
    "main.tsx:1-5": "ae2e23159d759bb6",
    "timetable.css:1-200": "172c16077b699620"
  }
}
---

@@ zh solution
### 代码
{{code:timetable.css:1-200}}
{{code:App.tsx:1-138}}
{{code:main.tsx:1-5}}

@@ en solution
### Code
{{code:timetable.css:1-200}}
{{code:App.tsx:1-138}}
{{code:main.tsx:1-5}}

@@ file timetable.css css
body {
  margin: 0;
  background: #f8f6ee;
  color: #103a3c;
  font: 15px system-ui;
}

main {
  max-width: 760px;
  margin: auto;
  padding: 0 14px;
}

header,
output {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

header {
  padding: 14px 0;
}

small {
  font: bold 12px system-ui;
  letter-spacing: 1.4px;
  color: #10665d;
}

h1 {
  margin: 2px 0 0;
  font-size: 25px;
}

button {
  border: 0;
  color: inherit;
  background: transparent;
}

#reset {
  font: 600 14px system-ui;
  border: 1px solid #54817c;
  border-radius: 6px;
  padding: 0 14px;
  min-height: 44px;
}

.pane {
  --station: 114px;
  --head: 44px;
  overflow: auto;
  container-type: inline-size;
  height: calc(var(--head) + 5 * 46px + 2px);
  border: 1px solid #174b4b;
  scroll-padding: var(--head) 0 0 var(--station);
}

@media (max-height: 450px) {
  .pane {
    height: calc(var(--head) + 4 * 46px + 2px);
  }
}

table {
  --columns: 2;
  border-spacing: 0;
  white-space: nowrap;
  background: white;
}

/* [zh] 扣除站名列后按整列分宽，滚到两端时不留下半个时刻。 */
/* [en] Divide the space after the station column into whole columns so neither end cuts a time in half. */
@container (min-width:330px) {
  table {
    --columns: 3;
  }
}

@container (min-width:420px) {
  table {
    --columns: 4;
  }
}

@container (min-width:520px) {
  table {
    --columns: 5;
  }
}

@container (min-width:600px) {
  table {
    --columns: 6;
  }
}

td,
th {
  padding: 0;
  box-shadow: inset -1px -1px #18393222;
}

/* [zh] 两组表头各自只锁一个方向。底色必须不透明，才能盖住滑过的时刻。 */
/* [en] Pin each set of headers on one axis. Opaque fills hide times sliding underneath. */
th {
  position: sticky;
  z-index: 1;
}

thead th {
  top: 0;
  height: var(--head);
  background: #123d41;
  color: white;
  letter-spacing: 1px;
}

tbody th,
#corner {
  left: 0;
  min-width: var(--station);
  padding-left: 12px;
  text-align: left;
}

tbody th {
  background: #e4eeeb;
}

/* [zh] 左上角同时属于两条固定边，交会时必须盖住另外两层。 */
/* [en] The corner belongs to both frozen edges and must paint above both layers. */
#corner {
  z-index: 2;
}

tr:nth-child(even) td {
  background: #f1f6f4;
}

td button {
  display: block;
  width: max(68px, calc((100cqw - var(--station)) / var(--columns)));
  height: 46px;
  font:
    16px ui-monospace,
    monospace;
}

button:hover:not([aria-pressed='true']) {
  background: #cae6e1;
}

.picked {
  background: #ffda85;
  color: #31260a;
  text-decoration: underline;
  text-underline-offset: 4px;
}

[aria-pressed='true'] {
  background: #ffda85;
  color: #31260a;
  font-weight: bold;
  box-shadow: inset 0 0 0 3px #99600e;
}

button:focus-visible {
  outline: 3px solid #1555c0;
  outline-offset: -4px;
}

output {
  padding: 12px 14px;
  color: white;
  background: #123d41;
}

b {
  letter-spacing: 1px;
  color: #ffda85;
}

span {
  flex: 1;
}

strong {
  font:
    bold 22px ui-monospace,
    monospace;
}

p {
  margin: 10px 0;
  font-size: 14px;
  line-height: 1.5;
}

@@ file App.tsx tsx
import React from 'react';
import { useRef, useState } from 'react';

const t = (zh: string, en: string) =>
  document.documentElement.lang === 'zh' ? zh : en;
const stops = [
  t('北港', 'North Pier'),
  t('松林', 'Pines'),
  t('白沙', 'Sands'),
  t('石桥', 'Bridge'),
  t('西湾', 'West Bay'),
  t('盐田', 'Salt Flats'),
  t('灯塔', 'Beacon'),
  t('南岬', 'Cape'),
  t('海角', 'Land’s End'),
];
const trains = Array.from({ length: 8 }, (_, i) => 'C' + (101 + i));
const start = { row: 0, col: 0 };

function time(row: number, col: number) {
  const minutes = 420 + col * 30 + row * 8;
  const pad = (n: number) => String(n).padStart(2, '0');
  return pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60);
}

export default function App() {
  const pane = useRef<HTMLDivElement>(null);
  const [pick, setPick] = useState(start);
  const [cursor, setCursor] = useState(start);

  function navigate(
    e: React.KeyboardEvent<HTMLButtonElement>,
    row: number,
    col: number,
  ) {
    switch (e.key) {
      case 'ArrowUp':
        row--;
        break;
      case 'ArrowDown':
        row++;
        break;
      case 'ArrowLeft':
        col--;
        break;
      case 'ArrowRight':
        col++;
        break;
      default:
        return;
    }
    e.preventDefault();
    const next = pane.current?.querySelector<HTMLButtonElement>(
      '#t' + row + '-' + col,
    );
    if (next) {
      // [zh] 方向键只移动焦点，按回车才改选。滚动时为固定的两条表头留出空间。
      // [en] Arrows only move focus. Enter selects. Leave room for both sticky headers when scrolling.
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  function reset() {
    setPick(start);
    setCursor(start);
    pane.current?.scrollTo(0, 0);
  }

  return (
    <main>
      <header>
        <div>
          <small>{t('海岸线  /  南行', 'COAST LINE  /  SOUTH')}</small>
          <h1>{t('列车时刻表', 'Train times')}</h1>
        </div>
        <button id="reset" onClick={reset}>
          ↖ {t('复位', 'Reset')}
        </button>
      </header>
      <div className="pane" ref={pane}>
        <table aria-label={t('南行时刻表', 'Southbound timetable')}>
          <thead>
            <tr>
              <th id="corner" scope="col">
                {t('车站', 'Station')}
              </th>
              {trains.map((train, j) => (
                <th
                  scope="col"
                  key={train}
                  className={pick.col === j ? 'picked' : ''}
                >
                  {train}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {stops.map((stop, i) => (
              <tr key={stop}>
                <th scope="row" className={pick.row === i ? 'picked' : ''}>
                  {stop}
                </th>
                {trains.map((train, j) => (
                  <td key={train}>
                    <button
                      id={'t' + i + '-' + j}
                      aria-label={[stop, train, time(i, j)].join(' ')}
                      aria-pressed={pick.row === i && pick.col === j}
                      tabIndex={cursor.row === i && cursor.col === j ? 0 : -1}
                      onFocus={() => setCursor({ row: i, col: j })}
                      onKeyDown={(e) => navigate(e, i, j)}
                      onClick={() => setPick({ row: i, col: j })}
                    >
                      {time(i, j)}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <output>
        <b>{trains[pick.col]}</b>
        <span>{stops[pick.row]}</span>
        <strong>{time(pick.row, pick.col)}</strong>
      </output>
      <p>
        {t(
          '滚动查表，点选时刻。也可用方向键移动，回车选定。',
          'Scroll and tap a time, or use the arrow keys and Enter.',
        )}
      </p>
    </main>
  );
}

@@ file main.tsx tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';

createRoot(document.getElementById('app')!).render(<App />);

@@ file index.html html
<div id="app"></div>
