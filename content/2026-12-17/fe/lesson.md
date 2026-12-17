---
{
  "date": "2026-12-17",
  "track": "fe",
  "revision": 6,
  "types": [
    "最新技术",
    "工程实现"
  ],
  "tags": [
    "Temporal",
    "JavaScript",
    "IANA"
  ],
  "sources": [
    {
      "title": "WebKit Features for Safari 27.3 · Temporal",
      "url": "https://webkit.org/blog/18661/webkit-features-for-safari-27-3/",
      "date": "2026-12-14",
      "accessed": "2026-12-17",
      "status": "Released. This local scheduling demo is independent of Safari and does not send posts.",
      "version": "Safari 27.3"
    },
    {
      "title": "MDN · Temporal.PlainDateTime.prototype.toZonedDateTime()",
      "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/PlainDateTime/toZonedDateTime",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "API reference"
    },
    {
      "title": "MDN · Temporal.ZonedDateTime",
      "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/ZonedDateTime",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "API reference"
    }
  ],
  "zh": {
    "title": "给定时发布加上夏令时检查",
    "summary": "纽约切换夏令时，有些钟点会被跳过或出现两次，导致帖子发错时间。用 Temporal 做一个排期面板，把当地时间换算成唯一的 UTC 时刻。\n\n普通时间自动选中，修改时间或时区后清除上次确认。\n春季跳过的 02:30 无法确认。\n秋季回拨的 01:30 必须在 05:30Z 和 06:30Z 中二选一。",
    "focus": "用时区规则把当地时间映射到所有有效的 UTC 时刻，区分跳时和回拨，避免静默改动排期。",
    "result": "纽约春季跳时当天的 02:30 不存在，回拨日的 01:30 可选 05:30Z 或 06:30Z。豪勋爵岛回拨的两个候选时刻相差 30 分钟。",
    "reason": "预览需要浏览器原生支持 Temporal。只在本地确认排期，不会发送帖子。"
  },
  "en": {
    "title": "Schedule posts across clock changes",
    "summary": "New York’s clock changes can skip or repeat a local time. Use Temporal to confirm one UTC time for a post.\n\nAuto-select unique times. Edits clear confirmation.\nBlock 02:30 in the spring gap.\nFor the repeated 01:30, require a choice of 05:30Z or 06:30Z.",
    "focus": "Map a wall time to every valid instant for its zone. Detect gaps and folds without silently changing a schedule.",
    "result": "In New York, 02:30 is skipped in the spring gap. The repeated 01:30 maps to 05:30Z or 06:30Z. Lord Howe’s two choices are 30 minutes apart.",
    "reason": "Preview requires native Temporal support. It confirms a time locally and does not send a post."
  },
  "mode": "browser",
  "entry": "index.html",
  "environment": "Chrome 159.0.8154.59 · macOS arm64",
  "checks": [
    {
      "selector": "#choices input",
      "count": 2
    },
    {
      "selector": "#choices :checked",
      "count": 0
    },
    {
      "selector": "#confirm:disabled",
      "count": 1
    },
    {
      "selector": "#choices label:first-child",
      "text": "UTC-04:00"
    },
    {
      "selector": "#choices label:first-child",
      "text": "2027-11-07 05:30:00Z"
    },
    {
      "selector": "#choices label:nth-child(2)",
      "text": "UTC-05:00"
    },
    {
      "selector": "#choices label:nth-child(2)",
      "text": "2027-11-07 06:30:00Z"
    },
    {
      "selector": "#choices label:nth-child(2)",
      "click": true
    },
    {
      "selector": "#confirm",
      "click": true
    },
    {
      "selector": "#receipt",
      "text": "2027-11-07T06:30:00Z"
    },
    {
      "selector": "#confirm:disabled",
      "count": 1
    },
    {
      "selector": "#choices label:first-child",
      "click": true
    },
    {
      "selector": "#receipt:empty",
      "count": 1
    },
    {
      "selector": "#confirm",
      "click": true
    },
    {
      "selector": "#receipt",
      "text": "2027-11-07T05:30:00Z"
    },
    {
      "selector": "#gap",
      "click": true
    },
    {
      "selector": "#choices input",
      "count": 0
    },
    {
      "selector": "#message",
      "text": "does not exist"
    },
    {
      "selector": "#confirm:disabled",
      "count": 1
    },
    {
      "selector": "#receipt:empty",
      "count": 1
    },
    {
      "selector": "#normal",
      "click": true
    },
    {
      "selector": "#choices input",
      "count": 1
    },
    {
      "selector": "#choices :checked",
      "count": 1
    },
    {
      "selector": "#confirm",
      "click": true
    },
    {
      "selector": "#receipt",
      "text": "2027-03-15T13:00:00Z"
    },
    {
      "selector": "#half",
      "click": true
    },
    {
      "selector": "#receipt:empty",
      "count": 1
    },
    {
      "selector": "#choices input",
      "count": 2
    },
    {
      "selector": "#choices :checked",
      "count": 0
    },
    {
      "selector": "#confirm:disabled",
      "count": 1
    },
    {
      "selector": "#choices label:first-child",
      "text": "2027-04-03 14:45:00Z"
    },
    {
      "selector": "#choices label:nth-child(2)",
      "text": "2027-04-03 15:15:00Z"
    },
    {
      "selector": "#choices label:first-child",
      "click": true
    },
    {
      "selector": "#confirm",
      "click": true
    },
    {
      "selector": "#receipt",
      "text": "2027-04-03T14:45:00Z"
    },
    {
      "selector": "#fold",
      "click": true
    },
    {
      "selector": "#receipt:empty",
      "count": 1
    },
    {
      "selector": "#confirm:disabled",
      "count": 1
    },
    {
      "selector": "#choices input",
      "count": 2
    }
  ],
  "output": "",
  "excerpts": {
    "src/planner.js:48-59": "ecfe50d42f1fd197",
    "src/planner.js:9-46": "c88531912814da6a",
    "src/slots.js:1-23": "83da10f2e5c7121f"
  }
}
---

@@ zh solution
### 代码
{{code:src/slots.js:1-23}}
{{code:src/planner.js:9-46}}
{{code:src/planner.js:48-59}}

@@ en solution
### Code
{{code:src/slots.js:1-23}}
{{code:src/planner.js:9-46}}
{{code:src/planner.js:48-59}}

@@ file index.html html
<main lang="en">
  <header>
    <h1>Release planner</h1>
    <span>Local preview</span>
  </header>
  <nav aria-label="Try a date">
    <button id="normal" data-time="2027-03-15T09:00">Normal</button>
    <button id="gap" data-time="2027-03-14T02:30">Spring gap</button>
    <button id="fold" data-time="2027-11-07T01:30">Fall back</button>
    <button
      id="half"
      data-zone="Australia/Lord_Howe"
      data-time="2027-04-04T01:45"
    >
      30 min shift
    </button>
  </nav>
  <section>
    <label
      >Time zone
      <select id="zone">
        <option value="America/New_York">New York</option>
        <option value="Europe/Berlin">Berlin</option>
        <option value="Asia/Shanghai">Shanghai</option>
        <option value="Australia/Lord_Howe">Lord Howe</option>
      </select>
    </label>
    <label
      >Local time
      <input
        id="time"
        type="datetime-local"
        min="0001-01-01T00:00"
        max="9999-12-31T23:59"
        value="2027-11-07T01:30"
        required
      />
    </label>
  </section>
  <p id="message" role="status"></p>
  <div id="choices" role="radiogroup" aria-labelledby="message"></div>
  <footer>
    <button id="confirm" disabled>Confirm</button>
    <output id="receipt"></output>
  </footer>
</main>

@@ file src/slots.js javascript
function resolveSlots(value, zone) {
  const wall = Temporal.PlainDateTime.from(value);
  const slots = new Map();

  // [zh] 分别取较早和较晚的解释，偏移量差值由时区规则决定。
  // [en] Ask for both interpretations. The zone determines the offset change.
  for (const disambiguation of ['earlier', 'later']) {
    const local = wall.toZonedDateTime(zone, { disambiguation });

    // [zh] 跳时会把输入挪到别的钟点。转回当地时间后不一致，就不能排期。
    // [en] A gap shifts the clock reading. Discard any result that fails the round trip.
    if (!local.toPlainDateTime().equals(wall)) {
      continue;
    }

    // [zh] 普通时刻两次解析得到同一瞬间，回拨时则保留两个不同的 UTC 值。
    // [en] A normal time resolves twice to one instant. A fold has two distinct UTC keys.
    const utc = local.toInstant().toString({ smallestUnit: 'second' });
    slots.set(utc, local.offset);
  }

  return slots;
}

@@ file src/planner.js javascript
const byId = (id) => document.getElementById(id);
const time = byId('time');
const zone = byId('zone');
const choices = byId('choices');
const confirmSlot = byId('confirm');
const message = byId('message');
const receipt = byId('receipt');

function refresh() {
  // [zh] 每次修改输入都作废上次选择，避免旧的 UTC 值被再次确认。
  // [en] Invalidate the last selection on every edit so a stale instant cannot be confirmed.
  choices.replaceChildren();
  confirmSlot.disabled = true;
  receipt.textContent = '';

  if (!time.validity.valid) {
    message.textContent = 'Enter a date and time to the minute.';
    return;
  }

  const slots = resolveSlots(time.value, zone.value);
  if (slots.size === 0) {
    message.textContent =
      'This local time does not exist. Choose another time.';
    return;
  }

  const unique = slots.size === 1;
  message.textContent = unique
    ? 'One matching time'
    : 'This time occurs twice. Choose one.';
  for (const [utc, offset] of slots) {
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'slot';
    radio.value = utc;
    radio.checked = unique;

    const label = document.createElement('label');
    const stamp = document.createElement('strong');
    stamp.textContent = utc.replace('T', ' ');
    label.append(radio, 'UTC' + offset, stamp);
    choices.append(label);
  }
  confirmSlot.disabled = !unique;
}

choices.onchange = () => {
  receipt.textContent = '';
  confirmSlot.disabled = false;
};

confirmSlot.onclick = () => {
  const selected = choices.querySelector(':checked');
  if (selected) {
    receipt.textContent = 'Confirmed · ' + selected.value;
    confirmSlot.disabled = true;
  }
};

time.oninput = refresh;
zone.onchange = refresh;
for (const preset of document.querySelectorAll('[data-time]')) {
  preset.onclick = () => {
    zone.value = preset.dataset.zone ?? 'America/New_York';
    time.value = preset.dataset.time;
    refresh();
  };
}

refresh();

@@ file planner.css css
body {
  margin: 0;
  color: #19302e;
  font: 14px/1.45 system-ui;
}
main {
  max-width: 640px;
  margin: auto;
  padding: clamp(12px, 3vw, 22px);
}
header,
nav,
footer,
#choices label {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
header {
  justify-content: space-between;
}
h1 {
  margin: 0;
  font-size: 18px;
}
span,
section,
output {
  color: #48625e;
  font-size: 12px;
}
nav {
  margin: 14px 0;
  gap: 5px;
}
button,
select,
#time,
#choices label {
  border: 1px solid #cedbd8;
  background: white;
  color: inherit;
  border-radius: 7px;
  padding: 8px;
}
button {
  font: 600 12px system-ui;
}
nav button {
  flex: auto;
}
button:hover,
#choices label:hover {
  background: #f1f8f5;
}
section {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
section label {
  flex: 1 1 120px;
  min-width: 0;
}
section label + label {
  flex-basis: 205px;
}
select,
#time {
  display: block;
  width: 100%;
  margin-top: 4px;
  min-width: 0;
  font-size: 13px;
  color: #19302e;
}
p {
  margin: 16px 0 8px;
  font-weight: 600;
}
#choices label {
  font:
    12px ui-monospace,
    monospace;
  cursor: pointer;
  margin-bottom: 6px;
}
#choices label:has(:checked) {
  background: #eaf9f2;
  border-color: #078568;
}
input[type='radio'] {
  accent-color: #057559;
  margin: 0 2px;
}
strong {
  margin-left: auto;
}
footer {
  margin-top: 14px;
}
#confirm {
  background: #066b56;
  color: white;
  padding-inline: 18px;
  border: none;
}
#confirm:disabled {
  background: #e8eeec;
  color: #62716e;
  cursor: default;
}
output {
  font-weight: 600;
}
