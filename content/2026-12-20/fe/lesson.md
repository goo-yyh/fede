---
{
  "date": "2026-12-20",
  "track": "fe",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "JavaScript",
    "Selection",
    "Filters",
    "HTMLDialogElement"
  ],
  "sources": [
    {
      "title": "AtelierX #482 · Gallery selections outside the filter",
      "url": "https://github.com/kiritype/AtelierX/issues/482",
      "date": "2026-12-12",
      "accessed": "2026-12-19",
      "status": "Reported with a mock API on v0.8.8. An image no longer matching the filter remained in a batch request. No real deletion was performed.",
      "version": "v0.8.8"
    },
    {
      "title": "AtelierX PR #503 · Confirm filtered-out selections before batch actions",
      "url": "https://github.com/kiritype/AtelierX/pull/503",
      "date": "2026-12-12",
      "accessed": "2026-12-19",
      "status": "Merged. Counts selections outside the filter, supports narrowing the selection and reviewing targets. The four photos, orientation filter, page size and local print list are exercise choices."
    },
    {
      "title": "MDN · HTMLDialogElement.showModal()",
      "url": "https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal",
      "date": "living",
      "accessed": "2026-12-19",
      "status": "A modal dialog makes the rest of its document inert."
    }
  ],
  "zh": {
    "title": "只冲印选中的横图，别漏掉下一页",
    "summary": "你在相册里跨页选了几张照片，切到横图后，之前选的竖图看不见了，却可能一起送去冲印。请让用户在生成冲印清单前核对每张照片。\n相册每页显示 2 张，横图 01、03 和竖图 04 已选中，横图 02 未选。点「横图」，再点「核对清单」。\n\n第一页只显示 01 和 02，只有 01 打勾。清单列出 01、03、04，标出筛选范围外的 04。\n点「取消」，仍选中 3 张，尚未生成清单。点「仅保留符合条件的选择」，再点「下一页」，03 仍打勾。\n再次点「核对清单」，再点「确认生成」。生成的清单只有 01 和 03，切回「全部」也不改变这份清单。",
    "focus": "用完整筛选结果而非当前分页核对跨页选择。确认前冻结目标，取消时保留选择，生成后将名单与继续编辑的选择分开。",
    "result": "已选 3 张中只有 04 不符合筛选条件。保留横图后，生成的清单包含 01 和 03。",
    "reason": ""
  },
  "en": {
    "title": "Print selected landscape photos without missing the next page",
    "summary": "You select photos across several pages of an album. Switching to landscape hides a selected portrait that could still go to print. Build a print list you can review before confirming.\nEach page shows 2 photos. Landscape photos 01 and 03 and portrait 04 are selected. Landscape photo 02 is unchecked. Click “Landscape”, then “Review list”.\n\nPage one shows only 01 and 02 with just 01 checked. The review lists 01, 03 and 04 and flags 04 as outside the filter.\nClick “Cancel”. All 3 remain selected and no list has been created. Click “Keep matching selections”, then “Next”. Photo 03 is still checked.\nClick “Review list” again, then “Create list”. The list contains only 01 and 03 and stays the same when you switch back to “All”.",
    "focus": "Check selections against all filter matches across pages. Freeze targets for review, preserve selection on cancel and separate the created list from later edits.",
    "result": "Only 04 of the 3 selected photos is outside the filter. Keeping landscape photos produces a list containing 01 and 03.",
    "reason": ""
  },
  "mode": "browser",
  "entry": "index.html",
  "environment": "Chrome 159.0.8154.110 · macOS arm64",
  "checks": [
    {
      "selector": "#all[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": "#picked",
      "text": "3"
    },
    {
      "selector": "#outside",
      "text": "0"
    },
    {
      "selector": "#land",
      "click": true
    },
    {
      "selector": "#photos label:visible",
      "count": 2
    },
    {
      "selector": "#p01:checked",
      "count": 1
    },
    {
      "selector": "#p02:not(:checked)",
      "count": 1
    },
    {
      "selector": "#outside",
      "text": "1"
    },
    {
      "selector": "#review",
      "click": true
    },
    {
      "selector": "dialog[open] li:visible",
      "count": 3
    },
    {
      "selector": "li:first-child",
      "text": "01"
    },
    {
      "selector": "li:nth-child(2)",
      "text": "03"
    },
    {
      "selector": "li.outside",
      "count": 1
    },
    {
      "selector": "li.outside strong:visible",
      "text": "04"
    },
    {
      "selector": "li.outside span:visible",
      "count": 1
    },
    {
      "selector": "#cancel",
      "click": true
    },
    {
      "selector": "dialog[open]",
      "count": 0
    },
    {
      "selector": "#picked",
      "text": "3"
    },
    {
      "selector": "#outside",
      "text": "1"
    },
    {
      "selector": "#print",
      "text": "—"
    },
    {
      "selector": "#keep",
      "click": true
    },
    {
      "selector": "#picked",
      "text": "2"
    },
    {
      "selector": "#outside",
      "text": "0"
    },
    {
      "selector": "#next",
      "click": true
    },
    {
      "selector": "#photos label:visible",
      "count": 1
    },
    {
      "selector": "#p03:checked",
      "count": 1
    },
    {
      "selector": "#review",
      "click": true
    },
    {
      "selector": "dialog[open] li:visible",
      "count": 2
    },
    {
      "selector": "li.outside",
      "count": 0
    },
    {
      "selector": "li:first-child",
      "text": "01"
    },
    {
      "selector": "li:last-child",
      "text": "03"
    },
    {
      "selector": "#create",
      "click": true
    },
    {
      "selector": "#print",
      "text": "01 · 03"
    },
    {
      "selector": "#print b",
      "count": 2
    },
    {
      "selector": "#all",
      "click": true
    },
    {
      "selector": "#p01:checked",
      "count": 1
    },
    {
      "selector": "#p02:not(:checked)",
      "count": 1
    },
    {
      "selector": "#next",
      "click": true
    },
    {
      "selector": "#p04:not(:checked)",
      "count": 1
    },
    {
      "selector": "#p03:checked",
      "count": 1
    },
    {
      "selector": "#p04",
      "click": true
    },
    {
      "selector": "#picked",
      "text": "3"
    },
    {
      "selector": "#print",
      "text": "01 · 03"
    },
    {
      "selector": "#print b",
      "count": 2
    },
    {
      "selector": "#p03",
      "click": true
    },
    {
      "selector": "#land",
      "click": true
    },
    {
      "selector": "#keep",
      "click": true
    },
    {
      "selector": "#p01",
      "click": true
    },
    {
      "selector": "#review:disabled",
      "count": 1
    },
    {
      "selector": "#picked",
      "text": "0"
    },
    {
      "selector": "#print",
      "text": "01 · 03"
    }
  ],
  "output": "",
  "excerpts": {
    "src/album.js:51-76": "cf89fdf4814bee5d",
    "src/review.js:17-35": "e96cc288a7e23171",
    "src/selection.js:12-34": "76e21bfae6c47ff7"
  }
}
---

@@ zh solution
### 代码
{{code:src/selection.js:12-34}}
{{code:src/album.js:51-76}}
{{code:src/review.js:17-35}}

@@ en solution
### Code
{{code:src/selection.js:12-34}}
{{code:src/album.js:51-76}}
{{code:src/review.js:17-35}}

@@ file index.html html
<main>
  <header>
    <h1></h1>
    <button id="all"></button>
    <button id="land"></button>
  </header>
  <div id="photos"></div>
  <nav>
    <button id="prev"></button>
    <span id="page"></span>
    <button id="next"></button>
  </nav>
  <p aria-live="polite">
    <span id="totalLabel"></span> <b id="picked"></b> ·
    <span id="outsideLabel"></span> <b id="outside"></b>
  </p>
  <footer><button id="keep"></button> <button id="review"></button></footer>
  <p><span id="printLabel"></span> <output id="print">—</output></p>
</main>
<dialog aria-labelledby="heading">
  <h2 id="heading"></h2>
  <ul></ul>
  <footer><button id="cancel"></button> <button id="create"></button></footer>
</dialog>

@@ file src/selection.js javascript
const photos = [
  { id: '01', landscape: true, sky: '#a7ccef' },
  { id: '02', landscape: true, sky: '#efaf99' },
  { id: '03', landscape: true, sky: '#abdccc' },
  { id: '04', landscape: false, sky: '#c6b7ea' },
];
const selected = new Set(['01', '03', '04']);
const size = 2;
let landscapeOnly = false;
let page = 0;

function selection() {
  const matches = photos.filter((photo) => !landscapeOnly || photo.landscape);
  // [zh] 先在全部匹配项里查找已选照片。翻页只改变画面，不改变筛选范围。
  // [en] Check selections against every match. Paging changes only what is on screen.
  const allowed = new Set(matches.map((photo) => photo.id));
  const targets = photos
    .filter((photo) => selected.has(photo.id))
    .map(({ id }) => ({ id, outside: !allowed.has(id) }));
  return {
    targets,
    hiddenCount: targets.filter((item) => item.outside).length,
    pages: Math.ceil(matches.length / size),
    visible: matches.slice(page * size, (page + 1) * size),
  };
}

function narrow() {
  for (const item of selection().targets) {
    if (item.outside) {
      selected.delete(item.id);
    }
  }
}

@@ file src/album.js javascript
const $ = (selector) => document.querySelector(selector);
const t = (zh, en) => (document.documentElement.lang === 'zh' ? zh : en);
const outside = t('筛选范围外', 'Outside filter');
const labels = {
  h1: t('选片', 'Photos'),
  '#all': t('全部', 'All'),
  '#land': t('横图', 'Landscape'),
  '#prev': t('上一页', 'Previous'),
  '#next': t('下一页', 'Next'),
  '#totalLabel': t('已选', 'Selected'),
  '#outsideLabel': outside,
  '#keep': t('仅保留符合条件的选择', 'Keep matching selections'),
  '#review': t('核对清单', 'Review list'),
  '#printLabel': t('冲印清单', 'Print list'),
  '#heading': t('核对清单', 'Review list'),
  '#cancel': t('取消', 'Cancel'),
  '#create': t('确认生成', 'Create list'),
};
for (const [selector, label] of Object.entries(labels)) {
  $(selector).textContent = label;
}

function card({ id, landscape, sky }) {
  const label = document.createElement('label');
  const image = document.createElement('div');
  image.className = landscape ? 'wide' : 'tall';
  image.style.setProperty('--sky', sky);
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = 'p' + id;
  input.checked = selected.has(id);
  input.onchange = () => {
    if (input.checked) {
      selected.add(id);
    } else {
      selected.delete(id);
    }
    updateCounts(selection());
  };
  label.append(image, input, id);
  return label;
}

function updateCounts({ targets, hiddenCount }) {
  $('#picked').textContent = targets.length;
  $('#outside').textContent = hiddenCount;
  $('#keep').disabled = hiddenCount === 0;
  $('#review').disabled = targets.length === 0;
}

function render(index) {
  page = index;
  const view = selection();
  $('#all').setAttribute('aria-pressed', !landscapeOnly);
  $('#land').setAttribute('aria-pressed', landscapeOnly);
  $('#photos').replaceChildren(...view.visible.map(card));
  $('#prev').disabled = page === 0;
  $('#next').disabled = page + 1 >= view.pages;
  $('#page').textContent = page + 1 + ' / ' + view.pages;
  updateCounts(view);
}

$('#all').onclick = () => {
  landscapeOnly = false;
  render(0);
};
$('#land').onclick = () => {
  landscapeOnly = true;
  render(0);
};
$('#prev').onclick = () => render(page - 1);
$('#next').onclick = () => render(page + 1);
$('#keep').onclick = () => {
  narrow();
  render(page);
};
render(0);

@@ file src/review.js javascript
const dialog = $('dialog');

function line(item) {
  const row = document.createElement('li');
  const number = document.createElement('strong');
  number.textContent = item.id;
  row.append(number);
  if (item.outside) {
    row.className = 'outside';
    const flag = document.createElement('span');
    flag.textContent = outside;
    row.append(flag);
  }
  return row;
}

$('#review').onclick = () => {
  // [zh] 打开时拍下名单。确认只使用用户核对过的编号，取消不改动选择。
  // [en] Snapshot the list on open. Confirm only the reviewed IDs and leave selection intact on cancel.
  const { targets } = selection();
  $('ul').replaceChildren(...targets.map(line));
  $('#create').onclick = () => {
    const list = targets.map(({ id }) => {
      const number = document.createElement('b');
      number.textContent = id;
      return number;
    });
    $('#print').replaceChildren(
      ...list.flatMap((number, i) => (i ? [' · ', number] : [number])),
    );
    dialog.close();
  };
  dialog.showModal();
};
$('#cancel').onclick = () => dialog.close();

@@ file album.css css
body {
  margin: 0;
  font: 14px system-ui;
  color: #21343a;
  background: #f6f5ef;
}

main {
  max-width: 430px;
  margin: auto;
  padding: 12px;
}

header,
footer,
nav,
#photos,
li {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}

h1,
h2 {
  font-size: 18px;
  margin: 0 auto 0 0;
}

button {
  font: inherit;
  padding: 7px 10px;
  border: 0;
  border-radius: 8px;
  background: #e1e6e5;
  color: inherit;
  cursor: pointer;
}

button:disabled {
  opacity: 0.5;
  cursor: default;
}

button[aria-pressed='true'],
#review,
#create {
  background: #185c56;
  color: white;
}

#photos {
  margin: 12px 0;
}

label {
  width: 48%;
  padding: 6px;
  box-sizing: border-box;
  text-align: center;
  cursor: pointer;
  background: white;
  border-radius: 10px;
}

label:has(:checked) {
  box-shadow: inset 0 0 0 2px #278475;
}

label div {
  height: 84px;
  margin: 0 auto 5px;
  border-radius: 6px;
  background:
    radial-gradient(circle at 67% 32%, #fff2bf 9px, transparent 10px),
    linear-gradient(150deg, transparent 55%, #32605b 55%),
    linear-gradient(35deg, #649385 40%, var(--sky) 40%);
}

.wide {
  max-width: 155px;
}

.tall {
  width: 60px;
}

input {
  accent-color: #185c56;
  vertical-align: middle;
}

footer {
  flex-wrap: wrap;
}

p {
  margin: 12px 0;
}

dialog {
  color: inherit;
  width: min(75%, 300px);
  border: 0;
  border-radius: 12px;
}

dialog::backdrop {
  background: #10272f88;
}

ul {
  padding: 0;
}

li {
  padding: 8px 0;
  border-top: 1px solid #e1e6e5;
}

.outside,
#outside {
  color: #a54416;
}
