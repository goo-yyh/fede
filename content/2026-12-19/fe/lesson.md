---
{
  "date": "2026-12-19",
  "track": "fe",
  "revision": 1,
  "types": [
    "工程实现",
    "工程难题"
  ],
  "tags": [
    "JavaScript",
    "Intl.DateTimeFormat",
    "Time series"
  ],
  "sources": [
    {
      "title": "Kestra issue #23787 · Logs chart ignores the configured time zone",
      "url": "https://github.com/kestra-io/kestra/issues/23787",
      "date": "2026-12-15",
      "accessed": "2026-12-18",
      "status": "Reported and reproduced on December 15. Chart and detail times can disagree when browser and selected zones differ. The shop, receipts and repeated-hour test are local examples."
    },
    {
      "title": "Statistics Graph Chart Card v2026.12.3 · Period bars and clock changes",
      "url": "https://github.com/cataseven/Statistics-Graph-Chart-Card/releases/tag/v2026.12.3",
      "date": "2026-12-15",
      "accessed": "2026-12-18",
      "status": "Released. Grouped bars now span the periods they represent. The exercise groups orders into elapsed hours within a fixed shift and does not implement calendar-day comparisons.",
      "version": "v2026.12.3"
    },
    {
      "title": "NIST · Daylight Saving Time Rules",
      "url": "https://www.nist.gov/pml/time-and-frequency-division/popular-links/daylight-saving-time-dst",
      "date": "living",
      "accessed": "2026-12-18",
      "status": "The US transition on November 1, 2026 moves clocks from 02:00 back to 01:00 in locations observing the rule."
    },
    {
      "title": "MDN · Intl.DateTimeFormat constructor",
      "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat",
      "date": "living",
      "accessed": "2026-12-18",
      "status": "Explicit time zones and the shortOffset format."
    },
    {
      "title": "MDN · Intl.DateTimeFormat.prototype.formatToParts()",
      "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/formatToParts",
      "date": "living",
      "accessed": "2026-12-18",
      "status": "Read the clock fields and offset for each instant."
    }
  ],
  "zh": {
    "title": "按小时查订单，分清纽约的两个凌晨 1 点",
    "summary": "纽约的时钟拨慢了 1 小时，咖啡店的夜班店员手里有两批凌晨 1 点到 2 点之间的小票。请做一张能点开明细的小时订单图，让上海的同事切换时区后也能查到同一批订单。\n打开 2026-11-01 的夜班记录，5 小时里共有 7 单。先点左边的 01:00，再点右边的 01:00，最后切到「上海」。\n\n左边的 01:00 标着 GMT-4，只有 #102 和 #103 两单。\n右边的 01:00 标着 GMT-5，明细换成 #104、#105 和 #106。恰好在这次 01:00 下单的 #104 排第一。\n切到上海后，选中的柱子显示 14:00。这三单的时间依次变成 14:00、14:12 和 14:47，订单号和顺序不变。",
    "focus": "按实际经过的小时划分左闭右开区间，用起始时刻标识选中项，柱子与明细按同一指定时区逐条显示偏移。",
    "result": "纽约两次 01:00 分别有 2 和 3 单。切到上海后，后一批仍是 #104、#105、#106，选中的小时变成 14:00。",
    "reason": ""
  },
  "en": {
    "title": "Look up orders from each of New York’s two 1 a.m. hours",
    "summary": "The clocks go back an hour during the night shift at a New York café, leaving two batches of receipts stamped between 1 and 2 a.m. Build an hourly chart that lets staff inspect orders and keep the same selection when a colleague switches to Shanghai time.\nOpen the 2026-11-01 shift with 7 orders over 5 hours. Click the left 01:00 bar, then the right 01:00 bar, then “Shanghai”.\n\nThe left 01:00 bar reads GMT-4 and lists only #102 and #103.\nThe right 01:00 bar reads GMT-5 and lists #104, #105 and #106. Order #104, placed exactly at this second 01:00, comes first.\nIn Shanghai time the selected bar reads 14:00. The same three orders now show 14:00, 14:12 and 14:47, with their IDs and order unchanged.",
    "focus": "Group by elapsed hours, including the start and excluding the end. Keep the selection by start instant. Display each bar and row with the offset for that instant in the selected zone.",
    "result": "The two 01:00 hours in New York contain 2 and 3 orders. In Shanghai the second group still contains #104, #105 and #106, with 14:00 selected.",
    "reason": ""
  },
  "mode": "browser",
  "entry": "index.html",
  "environment": "Chrome 159.0.8154.108 · macOS arm64",
  "checks": [
    {
      "selector": "#ny[aria-pressed=\"true\"]",
      "count": 1
    },
    {
      "selector": "#summary",
      "text": "2026-11-01 · 7"
    },
    {
      "selector": "#chart button",
      "count": 5
    },
    {
      "selector": "#chart time:text-is(\"01:00\")",
      "count": 2
    },
    {
      "selector": "#hour-0 time",
      "text": "00:00"
    },
    {
      "selector": "#hour-3 time",
      "text": "02:00"
    },
    {
      "selector": "#hour-4 time",
      "text": "03:00"
    },
    {
      "selector": "#hour-1 b",
      "text": "2"
    },
    {
      "selector": "#hour-2 b",
      "text": "3"
    },
    {
      "selector": "#hour-1",
      "click": true
    },
    {
      "selector": "#hour-1[aria-pressed=\"true\"]",
      "count": 1
    },
    {
      "selector": "#chart [aria-pressed=\"true\"]",
      "count": 1
    },
    {
      "selector": "#hour-1 small",
      "text": "GMT-4"
    },
    {
      "selector": "#period",
      "text": "01:00 · GMT-4"
    },
    {
      "selector": "#orders li",
      "count": 2
    },
    {
      "selector": "#orders li:nth-child(1) strong",
      "text": "#102"
    },
    {
      "selector": "#orders li:nth-child(1) time",
      "text": "01:12 · GMT-4"
    },
    {
      "selector": "#orders li:nth-child(2) strong",
      "text": "#103"
    },
    {
      "selector": "#orders li:nth-child(2) time",
      "text": "01:59 · GMT-4"
    },
    {
      "selector": "#hour-2",
      "click": true
    },
    {
      "selector": "#hour-2[aria-pressed=\"true\"]",
      "count": 1
    },
    {
      "selector": "#chart [aria-pressed=\"true\"]",
      "count": 1
    },
    {
      "selector": "#hour-2 small",
      "text": "GMT-5"
    },
    {
      "selector": "#period",
      "text": "01:00 · GMT-5"
    },
    {
      "selector": "#orders li",
      "count": 3
    },
    {
      "selector": "#orders li:nth-child(1) strong",
      "text": "#104"
    },
    {
      "selector": "#orders li:nth-child(1) time",
      "text": "01:00 · GMT-5"
    },
    {
      "selector": "#orders li:nth-child(2) strong",
      "text": "#105"
    },
    {
      "selector": "#orders li:nth-child(2) time",
      "text": "01:12 · GMT-5"
    },
    {
      "selector": "#orders li:nth-child(3) strong",
      "text": "#106"
    },
    {
      "selector": "#orders li:nth-child(3) time",
      "text": "01:47 · GMT-5"
    },
    {
      "selector": "#sh",
      "click": true
    },
    {
      "selector": "#sh[aria-pressed=\"true\"]",
      "count": 1
    },
    {
      "selector": ".zones [aria-pressed=\"true\"]",
      "count": 1
    },
    {
      "selector": "#summary",
      "text": "2026-11-01 · 7"
    },
    {
      "selector": "#hour-2[aria-pressed=\"true\"]",
      "count": 1
    },
    {
      "selector": "#hour-2 time",
      "text": "14:00"
    },
    {
      "selector": "#hour-2 small",
      "text": "GMT+8"
    },
    {
      "selector": "#period",
      "text": "14:00 · GMT+8"
    },
    {
      "selector": "#orders li",
      "count": 3
    },
    {
      "selector": "#orders li:nth-child(1) strong",
      "text": "#104"
    },
    {
      "selector": "#orders li:nth-child(1) time",
      "text": "14:00 · GMT+8"
    },
    {
      "selector": "#orders li:nth-child(2) strong",
      "text": "#105"
    },
    {
      "selector": "#orders li:nth-child(2) time",
      "text": "14:12 · GMT+8"
    },
    {
      "selector": "#orders li:nth-child(3) strong",
      "text": "#106"
    },
    {
      "selector": "#orders li:nth-child(3) time",
      "text": "14:47 · GMT+8"
    },
    {
      "selector": "#ny",
      "click": true
    },
    {
      "selector": "#hour-2[aria-pressed=\"true\"]",
      "count": 1
    },
    {
      "selector": "#period",
      "text": "01:00 · GMT-5"
    },
    {
      "selector": "#hour-3",
      "click": true
    },
    {
      "selector": "#orders li",
      "count": 1
    },
    {
      "selector": "#orders li:nth-child(1) strong",
      "text": "#107"
    },
    {
      "selector": "#orders li:nth-child(1) time",
      "text": "02:00 · GMT-5"
    },
    {
      "selector": "#hour-4",
      "click": true
    },
    {
      "selector": "#hour-4[aria-pressed=\"true\"]",
      "count": 1
    },
    {
      "selector": "#hour-4 b",
      "text": "0"
    },
    {
      "selector": "#orders li",
      "count": 0
    },
    {
      "selector": "#empty:visible",
      "count": 1
    },
    {
      "selector": "#hour-0",
      "click": true
    },
    {
      "selector": "#empty:visible",
      "count": 0
    },
    {
      "selector": "#orders li",
      "count": 1
    },
    {
      "selector": "#orders li:nth-child(1) strong",
      "text": "#101"
    },
    {
      "selector": "#orders li:nth-child(1) time",
      "text": "00:19 · GMT-4"
    }
  ],
  "output": "",
  "excerpts": {
    "src/dashboard.js:14-31": "41256175d3408c4d",
    "src/dashboard.js:47-70": "130785694927ef5c",
    "src/hours.js:1-49": "2fa570dd4ccd8cc8",
    "src/orders.js:7-24": "1ec8f545f2dbdce6"
  }
}
---

@@ zh solution
### 代码
{{code:src/hours.js:1-49}}
{{code:src/orders.js:7-24}}
{{code:src/dashboard.js:47-70}}
{{code:src/dashboard.js:14-31}}

@@ en solution
### Code
{{code:src/hours.js:1-49}}
{{code:src/orders.js:7-24}}
{{code:src/dashboard.js:47-70}}
{{code:src/dashboard.js:14-31}}

@@ file index.html html
<main>
  <header>
    <div>
      <h1></h1>
      <span id="summary"></span>
    </div>
    <div class="zones">
      <button id="ny"></button>
      <button id="sh"></button>
    </div>
  </header>
  <div id="chart"></div>
  <section aria-live="polite">
    <div class="heading">
      <strong id="period"></strong>
      <span id="total"></span>
    </div>
    <ol id="orders"></ol>
    <p id="empty" hidden></p>
  </section>
</main>
<template id="column">
  <button aria-controls="orders">
    <b></b>
    <span class="bar"></span>
    <time></time>
    <small></small>
  </button>
</template>
<template id="receipt">
  <li><strong></strong><span></span><time></time></li>
</template>

@@ file src/hours.js javascript
const hour = 60 * 60 * 1000;

function splitShift(start, length, orders) {
  // [zh] 先按经过的小时建好全部区间。无人下单的小时也要占一格。
  // [en] Allocate elapsed hours up front so an empty hour still has a column.
  const slots = Array.from({ length }, (_, i) => ({
    start: start + i * hour,
    orders: [],
  }));

  for (const order of orders) {
    // [zh] 区间含起点、不含终点。整点订单进入新的一栏，下班时的订单不计。
    // [en] Each hour includes its start and excludes its end, including the shift cutoff.
    const index = Math.floor((order.at - start) / hour);
    if (index >= 0 && index < slots.length) {
      slots[index].orders.push(order);
    }
  }
  for (const slot of slots) {
    slot.orders.sort((a, b) => a.at - b.at);
  }
  return slots;
}

function clockFor(timeZone) {
  // [zh] 柱子和明细共用时区。每个时刻单独取偏移，因为同一班内偏移也会变。
  // [en] Share a zone across the chart and rows. Read the offset per instant as it can change mid-shift.
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZoneName: 'shortOffset',
  });

  return (at) => {
    const parts = Object.fromEntries(
      formatter.formatToParts(at).map(({ type, value }) => [type, value]),
    );
    return {
      date: [parts.year, parts.month, parts.day].join('-'),
      time: parts.hour + ':' + parts.minute,
      offset: parts.timeZoneName,
    };
  };
}

@@ file src/orders.js javascript
const zh = document.documentElement.lang === 'zh';
const t = (cn, en) => (zh ? cn : en);
const tea = t('红茶', 'Black tea');
const latte = t('拿铁', 'Latte');
const cocoa = t('热可可', 'Hot cocoa');

const orders = [
  [101, '04:19', tea],
  [102, '05:12', latte],
  [103, '05:59', cocoa],
  [105, '06:12', tea],
  [104, '06:00', latte],
  [106, '06:47', latte],
  [107, '07:00', cocoa],
  [108, '09:00', tea],
].map(([id, time, item]) => ({
  id,
  item,
  at: Date.parse('2026-11-01T' + time + ':00Z'),
}));

const shift = splitShift(Date.parse('2026-11-01T04:00:00Z'), 5, orders);
const peak = Math.max(1, ...shift.map((slot) => slot.orders.length));
const total = shift.reduce((sum, slot) => sum + slot.orders.length, 0);

@@ file src/dashboard.js javascript
const get = (selector) => document.querySelector(selector);
const clone = (selector) =>
  get(selector).content.firstElementChild.cloneNode(true);
const zones = { ny: 'America/New_York', sh: 'Asia/Shanghai' };
const count = (n) => (zh ? n + ' 单' : n + (n === 1 ? ' order' : ' orders'));
let current = shift[0].start;
let zone = 'ny';

get('h1').textContent = t('夜班订单', 'Night shift');
get('#ny').textContent = t('纽约', 'New York');
get('#sh').textContent = t('上海', 'Shanghai');
get('#empty').textContent = t('这个小时没有订单', 'No orders this hour');

function drawRows(slot, clock) {
  const { time, offset } = clock(slot.start);
  get('#period').textContent = time + ' · ' + offset;
  get('#total').textContent = count(slot.orders.length);
  get('#empty').hidden = slot.orders.length > 0;

  const rows = slot.orders.map((order) => {
    const row = clone('#receipt');
    const { time, offset } = clock(order.at);
    row.querySelector('strong').textContent = '#' + order.id;
    row.querySelector('span').textContent = order.item;
    const stamp = row.querySelector('time');
    stamp.dateTime = new Date(order.at).toISOString();
    stamp.textContent = time + ' · ' + offset;
    return row;
  });
  get('#orders').replaceChildren(...rows);
}

const columns = shift.map((slot, i) => {
  const button = clone('#column');
  button.id = 'hour-' + i;
  const amount = slot.orders.length;
  button.querySelector('b').textContent = amount;
  button.querySelector('.bar').style.height = (amount / peak) * 78 + 'px';
  button.onclick = () => {
    current = slot.start;
    render();
  };
  get('#chart').append(button);
  return button;
});

function render() {
  const clock = clockFor(zones[zone]);
  get('#summary').textContent =
    clock(shift[0].start).date + ' · ' + count(total);
  for (const key of Object.keys(zones)) {
    get('#' + key).setAttribute('aria-pressed', zone === key);
  }
  shift.forEach((slot, i) => {
    const button = columns[i];
    const { time, offset } = clock(slot.start);
    const label = button.querySelector('time');
    label.dateTime = new Date(slot.start).toISOString();
    label.textContent = time;
    button.querySelector('small').textContent = offset;

    // [zh] 两根柱子都可能写着 01:00。用起始时刻选中一根，切时区时也保留它。
    // [en] Two bars can both read 01:00. Select by instant to keep the same one across zone changes.
    const selected = slot.start === current;
    button.setAttribute('aria-pressed', selected);
    if (selected) {
      drawRows(slot, clock);
    }
  });
}

for (const key of Object.keys(zones)) {
  get('#' + key).onclick = () => {
    zone = key;
    render();
  };
}
render();

@@ file orders.css css
body {
  margin: 0;
  color: #263330;
  font: 14px/1.5 system-ui;
  font-variant-numeric: tabular-nums;
}

main {
  max-width: 600px;
  margin: auto;
  padding: 14px clamp(8px, 3vw, 20px);
}

header,
.zones,
.heading,
li {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

h1 {
  margin: 0;
  font-size: 18px;
  letter-spacing: -0.03em;
}

#summary,
#total,
small {
  font-size: 12px;
  color: #5a6864;
}

button {
  border: 0;
  font: inherit;
  font-variant-numeric: tabular-nums;
  color: inherit;
  background: transparent;
}

.zones {
  padding: 3px;
  border-radius: 9px;
  background: #f1f3f1;
}

.zones button {
  padding: 7px clamp(8px, 2vw, 13px);
  font-size: 13px;
  border-radius: 6px;
}

.zones [aria-pressed='true'] {
  color: white;
  background: #1c4d42;
}

#chart {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 4px;
  margin-block: 12px;
}

#chart button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  padding: 8px 0;
  border-radius: 8px;
}

#chart button:hover {
  background: #edf6f3;
}

#chart [aria-pressed='true'] {
  background: #fff1dd;
  box-shadow: inset 0 0 0 1px #edb267;
}

.bar {
  margin-block: 4px 7px;
  width: min(58%, 52px);
  border-radius: 5px 5px 0 0;
  background: #438979;
}

[aria-pressed='true'] .bar {
  background: #df7821;
}

#chart time {
  font-size: 13px;
  font-weight: 600;
}

section {
  border-top: 1px solid #dfe5e1;
}

.heading,
li {
  padding: 9px 8px;
}

ol {
  margin: 0;
  padding: 0;
}

li {
  border-top: 1px dashed #dfe5e1;
  font-size: 13px;
  gap: 12px;
}

li strong {
  color: #216457;
  font-family: monospace;
}

li time {
  margin-left: auto;
}

p {
  text-align: center;
  color: #5a6864;
}
