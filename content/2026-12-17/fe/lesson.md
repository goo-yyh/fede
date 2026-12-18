---
{
  "date": "2026-12-17",
  "track": "fe",
  "revision": 7,
  "types": [
    "工程实现",
    "工程难题"
  ],
  "tags": [
    "JavaScript",
    "DOM",
    "Scroll anchoring"
  ],
  "sources": [
    {
      "title": "Rusty Teams v0.10.0 · Scroll up through chat history",
      "url": "https://github.com/danieldaeschle/rusty-teams/releases/tag/v0.10.0",
      "date": "2026-12-15",
      "accessed": "2026-12-17",
      "status": "Released. The local browser example simulates a reconnect with concurrent older and newer messages. It does not connect to Teams or reproduce its native UI.",
      "version": "v0.10.0"
    },
    {
      "title": "Rusty Teams PR #454 · Load older messages and handle overlapping history",
      "url": "https://github.com/danieldaeschle/rusty-teams/pull/454",
      "date": "2026-12-14",
      "accessed": "2026-12-17",
      "status": "Merged. The demo uses ordered batches of immutable messages with overlapping IDs. It does not implement cursors, edits or network recovery."
    },
    {
      "title": "MDN · Element.getBoundingClientRect()",
      "url": "https://developer.mozilla.org/en-US/docs/Web/API/Element/getBoundingClientRect",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "Measure the position of a visible row relative to the viewport."
    },
    {
      "title": "MDN · Element.scrollHeight",
      "url": "https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollHeight",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "Bottom detection with rounded heights and fractional scrollTop."
    },
    {
      "title": "MDN · overflow-anchor",
      "url": "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow-anchor",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "Disable native scroll anchoring for the list where supported."
    }
  ],
  "zh": {
    "title": "群聊重连后，接着读刚才那条消息",
    "summary": "你在骑行群里好不容易翻到了集合地点，手机一恢复网络，聊天窗口就跳到了最新回复。请让群聊在你翻记录时记住阅读位置，回到底部后再自动跟随新消息。\n预览顶部是小林发的「明早 8 点，东门集合」。点「模拟重连」，上方会补进 3 条旧消息，下方会收到 2 条新回复，服务器还会把集合通知再发一遍。\n\n集合通知留在原处，只出现一次。向上滚动能看到补回的 3 条记录。\n点「↓ 2 条新消息」，窗口跳到「谢谢，明早见！」，新消息计数清零。\n在底部点「模拟来信」，新回复自动滚入视野。点「定位集合点」回看旧消息，再点「模拟来信」，窗口停在原处，按钮显示「↓ 1 条新消息」。",
    "focus": "上下两端同时插入聊天记录时，按消息 ID 去重，用首条可见消息的位移恢复阅读位置，在更新前判断是否应跟随到底部。",
    "result": "重连补入 3 条旧消息和 2 条新回复，集合通知只出现一次，位置偏移 0 px。跳到最新后计数清零，再上翻收到 1 条新回复时保留阅读位置。",
    "reason": ""
  },
  "en": {
    "title": "Keep your place when a group chat reconnects",
    "summary": "You scroll up in your cycling group to find the meeting point, but the chat jumps to the latest reply as soon as your phone reconnects. Keep the reader in place while they browse older messages and follow new replies only at the bottom.\nIn the preview, Lin’s “Meet at the east gate at 8 am” is at the top. Click “Reconnect” to load 3 earlier messages above and 2 replies below, with Lin’s message also included in the incoming history.\n\nThe meeting point stays at the top and appears only once. Scroll up to see the 3 earlier messages.\nClick “↓ 2 new” to jump to “Thanks, see you tomorrow!” and clear the count.\nAt the bottom, click “New reply” and the reply scrolls into view. Click “Find meetup”, then “New reply” again. The view stays put and the button reads “↓ 1 new”.",
    "focus": "Deduplicate by message ID and track the first visible row when both ends of the chat grow. Decide whether to follow new replies before the update.",
    "result": "Reconnecting adds 3 older messages and 2 new replies. The meeting point appears once with a shift of 0 px. Jumping to the end clears the count. After scrolling up, 1 more reply leaves the reading position unchanged.",
    "reason": ""
  },
  "mode": "browser",
  "entry": "index.html",
  "environment": "Chrome 159.0.8154.59 · macOS arm64",
  "checks": [
    {
      "selector": "#chat li",
      "count": 8
    },
    {
      "selector": "#chat .meeting:first-child",
      "count": 1
    },
    {
      "selector": "#chat .meeting time",
      "text": "20:08"
    },
    {
      "selector": "#reply:visible",
      "count": 0
    },
    {
      "selector": "#sync:visible",
      "count": 1
    },
    {
      "selector": "#latest[data-unread=\"0\"]:enabled",
      "count": 1
    },
    {
      "selector": "#sync",
      "click": true
    },
    {
      "selector": "#chat li",
      "count": 13
    },
    {
      "selector": "#chat .meeting",
      "count": 1
    },
    {
      "selector": "#chat .meeting:nth-child(4)",
      "count": 1
    },
    {
      "selector": "#chat li[data-id=\"1\"]:first-child",
      "count": 1
    },
    {
      "selector": "#chat li[data-id=\"2\"]:nth-child(2)",
      "count": 1
    },
    {
      "selector": "#chat li[data-id=\"3\"]:nth-child(3)",
      "count": 1
    },
    {
      "selector": "#chat li[data-id=\"12\"]:nth-child(12)",
      "count": 1
    },
    {
      "selector": "#chat li[data-id=\"13\"]:last-child",
      "count": 1
    },
    {
      "selector": "#chat li:last-child time",
      "text": "20:16"
    },
    {
      "selector": "#status",
      "text": "3"
    },
    {
      "selector": "#status",
      "text": " 0 px"
    },
    {
      "selector": "#latest[data-unread=\"2\"]:enabled",
      "count": 1
    },
    {
      "selector": "#latest",
      "text": "↓ 2"
    },
    {
      "selector": "#sync:visible",
      "count": 0
    },
    {
      "selector": "#latest",
      "click": true
    },
    {
      "selector": "#latest[data-unread=\"0\"]:disabled",
      "count": 1
    },
    {
      "selector": "#reply",
      "click": true
    },
    {
      "selector": "#chat li[data-id=\"14\"]:last-child",
      "count": 1
    },
    {
      "selector": "#latest[data-unread=\"0\"]:disabled",
      "count": 1
    },
    {
      "selector": "#chat li",
      "count": 14
    },
    {
      "selector": "#locate",
      "click": true
    },
    {
      "selector": "#latest[data-unread=\"0\"]:enabled",
      "count": 1
    },
    {
      "selector": "#reply",
      "click": true
    },
    {
      "selector": "#latest[data-unread=\"1\"]:enabled",
      "count": 1
    },
    {
      "selector": "#latest",
      "text": "↓ 1"
    },
    {
      "selector": "#status",
      "text": " 0 px"
    },
    {
      "selector": "#chat li[data-id=\"15\"]:last-child",
      "count": 1
    },
    {
      "selector": "#reply",
      "click": true
    },
    {
      "selector": "#latest[data-unread=\"2\"]:enabled",
      "count": 1
    },
    {
      "selector": "#chat li",
      "count": 16
    },
    {
      "selector": "#reply:disabled",
      "count": 1
    },
    {
      "selector": "#latest",
      "click": true
    },
    {
      "selector": "#latest[data-unread=\"0\"]:disabled",
      "count": 1
    }
  ],
  "output": "",
  "excerpts": {
    "src/anchor.js:1-51": "6b4294fbb94eddb1",
    "src/chat.js:20-49": "728dfea6a9e6b80b",
    "src/chat.js:51-84": "b4991cfee40b9fb2"
  }
}
---

@@ zh solution
### 代码
{{code:src/anchor.js:1-51}}
{{code:src/chat.js:20-49}}
{{code:src/chat.js:51-84}}

@@ en solution
### Code
{{code:src/anchor.js:1-51}}
{{code:src/chat.js:20-49}}
{{code:src/chat.js:51-84}}

@@ file index.html html
<main>
  <header>
    <svg aria-hidden="true" viewBox="0 0 40 40" width="38" height="38">
      <rect width="40" height="40" rx="11" fill="#193f38" />
      <circle cx="27" cy="12" r="5" fill="#ffbb62" />
      <path d="M5 29 16 12 27 29Z" fill="#b5e6c7" />
      <path d="M17 29 27 19 36 29Z" fill="#63b797" />
    </svg>
    <h1></h1>
    <span id="connection"></span>
    <button id="locate"></button>
  </header>
  <ol id="chat" tabindex="0"></ol>
  <footer>
    <output id="status"></output>
    <div>
      <button id="sync"></button>
      <button id="reply" hidden></button>
      <button id="latest"></button>
    </div>
  </footer>
</main>

@@ file src/messages.js javascript
const zh = document.documentElement.lang === 'zh';
const t = (cn, en) => (zh ? cn : en);

const people = [t('小林', 'Lin'), t('阿凯', 'Kai'), t('米娅', 'Mia')];

const meeting = [
  4,
  '20:08',
  0,
  t('明早 8 点，东门集合。', 'Meet at the east gate at 8 am.'),
];

const cached = [
  meeting,
  [5, '20:09', 2, t('是公园东门吗？', 'The east gate of the park?')],
  [6, '20:09', 0, t('对，旁边有家面包店。', 'Yes, by the bakery.')],
  [7, '20:10', 1, t('我从桥那边骑过来。', 'I’ll ride over from the bridge.')],
  [8, '20:11', 2, t('那我带上气筒。', 'I’ll bring a pump.')],
  [9, '20:12', 1, t('谁有多余的头盔？', 'Does anyone have a spare helmet?')],
  [10, '20:13', 0, t('我回去找找。', 'I’ll check at home.')],
  [11, '20:14', 2, t('记得带水！', 'Bring water!')],
];

const historyPage = [
  [1, '20:03', 1, t('明天走哪条线？', 'Which route tomorrow?')],
  [
    2,
    '20:05',
    0,
    t('沿河骑，到灯塔再折返。', 'Along the river and back via the lighthouse.'),
  ],
  [3, '20:07', 2, t('几点出发？在哪儿碰头？', 'When and where shall we meet?')],
  meeting,
];

const missed = [
  [12, '20:15', 0, t('找到备用头盔了。', 'Found a spare helmet.')],
  [13, '20:16', 1, t('谢谢，明早见！', 'Thanks, see you tomorrow!')],
];

const replies = [
  [14, '20:17', 2, t('我会提前十分钟到。', 'I’ll be ten minutes early.')],
  [15, '20:18', 0, t('我也早点到。', 'I’ll be early too.')],
  [16, '20:19', 1, t('给大家带点面包吧。', 'I’ll bring bread for everyone.')],
];

function messageRow([id, time, author, text]) {
  const row = document.createElement('li');
  row.dataset.id = id;
  row.dataset.author = author;
  if (id === meeting[0]) {
    row.className = 'meeting';
  }

  const name = document.createElement('b');
  const stamp = document.createElement('time');
  const body = document.createElement('p');
  name.textContent = people[author];
  stamp.textContent = time;
  body.textContent = text;
  row.append(name, stamp, body);
  return row;
}

@@ file src/anchor.js javascript
function atBottom(list) {
  // [zh] 高度是整数，滚动距离可能有小数。
  // [en] Heights are integers, but scrollTop can be fractional.
  return list.scrollHeight - list.clientHeight - list.scrollTop <= 1;
}

function mergeMessages(list, older, newer) {
  const rows = Array.from(list.children);
  const seen = new Set(rows.map((row) => row.dataset.id));

  // [zh] 两页可能包含同一条消息。按消息 ID 去重，同一分钟的不同回复都要保留。
  // [en] Pages can overlap. Deduplicate by ID to keep distinct replies in the same minute.
  function unseen([id]) {
    const key = String(id);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  }

  const before = older.filter(unseen).map(messageRow);
  const after = newer.filter(unseen).map(messageRow);

  // [zh] 先看读者是否在底部。等新消息插入后再判断就晚了。
  // [en] Decide whether to follow before appending replies changes the bottom.
  const follow = atBottom(list);
  const top = list.getBoundingClientRect().top;
  const first = follow
    ? null
    : rows.find((row) => row.getBoundingClientRect().bottom > top);
  const position = () => first?.getBoundingClientRect().top ?? 0;
  const previous = position();

  list.prepend(...before);
  list.append(...after);

  if (!first) {
    list.scrollTop = list.scrollHeight;
  } else {
    // [zh] 总高度还包括底部的新回复，只补偿原来那条消息实际移动的距离。
    // [en] Total height includes new replies below. Compensate only for the original row’s movement.
    list.scrollTop += position() - previous;
  }

  return {
    added: before.length,
    unread: first ? after.length : 0,
    shift: first ? Math.round(position() - previous) : null,
  };
}

@@ file src/chat.js javascript
const get = (id) => document.getElementById(id);
const chat = get('chat');
const sync = get('sync');
const reply = get('reply');
const latest = get('latest');
const info = get('status');
const connection = get('connection');
const locate = get('locate');
let unread = 0;

document.querySelector('h1').textContent = t('周末骑行群', 'Weekend ride');
chat.setAttribute('aria-label', t('群聊记录', 'Chat history'));
chat.append(...cached.map(messageRow));
connection.textContent = t('离线', 'Offline');
locate.textContent = t('定位集合点', 'Find meetup');
sync.textContent = t('模拟重连', 'Reconnect');
reply.textContent = t('模拟来信', 'New reply');
info.textContent = t('正在查看断线前的聊天记录', 'Showing cached messages');

function updateButton() {
  // [zh] 手动滚到底部和点击按钮都表示已读。离开底部时只统计后续来信。
  // [en] Scrolling to the end also clears the count. Only later arrivals count as new.
  latest.disabled = atBottom(chat);
  if (latest.disabled) {
    unread = 0;
  }
  latest.dataset.unread = unread;
  if (unread) {
    latest.textContent = t('↓ ' + unread + ' 条新消息', '↓ ' + unread + ' new');
  } else {
    latest.textContent = latest.disabled
      ? t('已是最新', 'Up to date')
      : t('↓ 回到底部', '↓ Latest');
  }
}

function receive(older, newer) {
  const { added, unread: arrivals, shift } = mergeMessages(chat, older, newer);
  unread += arrivals;
  const history = added
    ? t('补入 ' + added + ' 条旧消息', added + ' older')
    : t('收到新回复', 'New reply');
  const effect =
    shift === null
      ? t('已跟随到底部', 'At latest')
      : t('阅读位置偏移 ', 'Shift ') + shift + ' px';
  info.textContent = history + ' · ' + effect;
  updateButton();
}

sync.onclick = () => {
  receive(historyPage, missed);
  connection.textContent = t('在线', 'Online');
  connection.className = 'online';
  sync.hidden = true;
  reply.hidden = false;
};

reply.onclick = () => {
  receive([], [replies.shift()]);
  reply.disabled = replies.length === 0;
};

locate.onclick = () => {
  const row = chat.querySelector('.meeting');
  chat.scrollTop +=
    row.getBoundingClientRect().top - chat.getBoundingClientRect().top;
  info.textContent = t(
    '已定位到 20:08 的集合通知',
    'Showing the 20:08 meetup message',
  );
  updateButton();
};

latest.onclick = () => {
  chat.scrollTop = chat.scrollHeight;
  info.textContent = t('已跳到最新消息', 'Jumped to the latest reply');
  updateButton();
};

chat.onscroll = updateButton;
// [zh] 沙箱首次执行脚本时可能还没有尺寸，等列表完成布局再判断是否到底。
// [en] The sandbox can start at zero size. Check the bottom after layout.
new ResizeObserver(updateButton).observe(chat);

@@ file chat.css css
body {
  margin: 0;
  background: #f5f6f4;
  font:
    14px/1.5 system-ui,
    sans-serif;
  color: #1b302d;
}

main {
  width: min(94%, 518px);
  margin: clamp(12px, 5vh, 48px) auto 64px;
  border: 1px solid #dee4e0;
  border-radius: 16px;
  background: white;
  overflow: hidden;
  box-shadow: 0 8px 26px #213c3110;
}

header,
footer div {
  display: flex;
  align-items: center;
  gap: 8px;
}

header {
  padding: 14px 12px;
  border-bottom: 1px solid #e6ebe8;
}

h1 {
  font-size: 16px;
  margin: 0;
}

#connection {
  margin-right: auto;
  color: #765227;
  background: #fff2dc;
  border-radius: 16px;
  padding: 3px 10px;
  font-size: 12px;
}

#connection.online {
  color: #086754;
  background: #e0f6eb;
}

ol {
  margin: 0;
  padding: 0;
  height: clamp(152px, 90vh - 186px, 365px);
  overflow-y: auto;
  overscroll-behavior: contain;
  overflow-anchor: none;
}

li {
  display: grid;
  grid-template-columns: 32px 1fr auto;
  align-items: center;
  gap: 2px 10px;
  padding: 10px 18px;
}

li::before {
  content: '';
  grid-row: span 2;
  align-self: start;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background:
    radial-gradient(circle at 65% 32%, #fed881 19%, transparent 21%),
    linear-gradient(155deg, #ffedc4 50%, #ed9058 51%);
}

li[data-author='1']::before {
  background: repeating-linear-gradient(45deg, #9fc6ea 0 5px, #e0eafd 5px 10px);
}

li[data-author='2']::before {
  background: radial-gradient(
    circle,
    #296e65 23%,
    #a6dec2 25% 50%,
    #dcf4e4 51%
  );
}

.meeting {
  background: #fff7e5;
  box-shadow: inset 3px 0 #f3ab4e;
}

b,
time,
output {
  font-size: 12px;
}

time,
output {
  color: #5b6b67;
  font-variant-numeric: tabular-nums;
}

p {
  margin: 0;
  grid-column: 2 / -1;
}

footer {
  border-top: 1px solid #e6ebe8;
  padding: 12px 16px 16px;
}

output {
  display: block;
  margin-bottom: 10px;
}

button {
  flex: 1;
  border: none;
  border-radius: 8px;
  padding: 10px 4px;
  font: 600 13px/1.5 system-ui;
  background: #e9f2ef;
  color: #0c604f;
}

#locate {
  flex: none;
  padding: 5px 8px;
  font-size: 12px;
}

#sync,
#latest:not([data-unread='0']) {
  background: #086150;
  color: white;
}

button:enabled:hover {
  filter: brightness(0.92);
}

button:disabled {
  background: #f2f4f3;
  color: #66726e;
  cursor: default;
}
