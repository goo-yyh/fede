---
{
  "date": "2026-12-21",
  "track": "fe",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "JavaScript",
    "Data grid",
    "Undo",
    "Batch editing"
  ],
  "sources": [
    {
      "title": "Aster Web PR #41 · Paste, fill, clear and undo in the grid",
      "url": "https://github.com/AsterLabsHQ/aster-web/pull/41",
      "date": "2026-12-19",
      "accessed": "2026-12-20",
      "status": "Merged. Batch edits report skipped cells and their reasons, with undo and redo owned by the caller. This exercise uses six editable source fields in place of the clipboard. The stock counts, single lock, numeric limits and history rules are local choices."
    }
  ],
  "zh": {
    "title": "整块粘贴备货数量，跳过锁定格也不串列",
    "summary": "店员把两行备货数量贴进表格，遇到锁定格时，后面的数字容易错位。请让店员看清哪些格子没改成，并能一次撤销整批改动。\n备货表两行分别是 1、2、3 和 4、5、6，数量限填 0 到 99 的整数，B1 已锁定。保留「待粘贴的数量」里的两行 7、8、9 和 0、x、6，点「粘贴」。\n\n两行变成 7、2、9 和 0、5、6。只有 A1、C1、A2 高亮，提示 B1 已锁定、B2 无效。\n点一次「撤销」，两行恢复原值。点「重做」，这 3 处改动一起回来。\n再点一次「粘贴」，显示已更新 0 格。此时点一次「撤销」就能回到最初的两行。",
    "focus": "保留源单元格与目标坐标的对应关系，只把通过校验且数值有变化的单元格合并为一次可逆编辑。空操作不占用撤销步骤。",
    "result": "粘贴只改变 A1、C1 和 A2。重复粘贴更新 0 格，撤销一次恢复全部 3 格。",
    "reason": ""
  },
  "en": {
    "title": "Paste stock counts without shifting cells past a lock",
    "summary": "A shop assistant pastes two rows of stock counts. Skipping a locked cell can shift the remaining values into the wrong columns. Show which entries were rejected and let the assistant undo the batch in one step.\nThe rows start at 1, 2, 3 and 4, 5, 6. B1 is locked and counts must be integers from 0 to 99. Leave the two rows under “Quantities to paste” at 7, 8, 9 and 0, x, 6 and click “Paste”.\n\nThe rows read 7, 2, 9 and 0, 5, 6. Only A1, C1 and A2 are highlighted. The message identifies B1 as locked and B2 as invalid.\nClick “Undo” once to restore both original rows. Click “Redo” to bring back all 3 changes together.\nClick “Paste” again. The update count is 0. One click on “Undo” now restores both original rows.",
    "focus": "Keep each source address aligned with its target. Group only valid changes into one reversible edit and leave empty edits out of history.",
    "result": "Only A1, C1 and A2 change. Pasting again updates 0 cells and one undo restores all 3.",
    "reason": ""
  },
  "mode": "browser",
  "entry": "index.html",
  "environment": "Chrome 159.0.8154.110 · macOS arm64",
  "checks": [
    {
      "selector": "#A1",
      "text": "1"
    },
    {
      "selector": "#B1",
      "text": "2"
    },
    {
      "selector": "#C1",
      "text": "3"
    },
    {
      "selector": "#A2",
      "text": "4"
    },
    {
      "selector": "#B2",
      "text": "5"
    },
    {
      "selector": "#C2",
      "text": "6"
    },
    {
      "selector": "tbody .changed:visible",
      "count": 0
    },
    {
      "selector": "#B1.locked",
      "count": 1
    },
    {
      "selector": "#undo:disabled",
      "count": 1
    },
    {
      "selector": "#redo:disabled",
      "count": 1
    },
    {
      "selector": "#paste",
      "click": true
    },
    {
      "selector": "#A1",
      "text": "7"
    },
    {
      "selector": "#B1",
      "text": "2"
    },
    {
      "selector": "#C1",
      "text": "9"
    },
    {
      "selector": "#A2",
      "text": "0"
    },
    {
      "selector": "#B2",
      "text": "5"
    },
    {
      "selector": "#C2",
      "text": "6"
    },
    {
      "selector": "tbody .changed:visible",
      "count": 3
    },
    {
      "selector": "#A1.changed,#C1.changed,#A2.changed",
      "count": 3
    },
    {
      "selector": "output",
      "text": "B1"
    },
    {
      "selector": "output",
      "text": "B2"
    },
    {
      "selector": "output",
      "text": "3"
    },
    {
      "selector": "#undo",
      "click": true
    },
    {
      "selector": "#A1",
      "text": "1"
    },
    {
      "selector": "#B1",
      "text": "2"
    },
    {
      "selector": "#C1",
      "text": "3"
    },
    {
      "selector": "#A2",
      "text": "4"
    },
    {
      "selector": "#B2",
      "text": "5"
    },
    {
      "selector": "#C2",
      "text": "6"
    },
    {
      "selector": "tbody .changed:visible",
      "count": 3
    },
    {
      "selector": "#A1.changed,#C1.changed,#A2.changed",
      "count": 3
    },
    {
      "selector": "#undo:disabled",
      "count": 1
    },
    {
      "selector": "#redo:enabled",
      "count": 1
    },
    {
      "selector": "#redo",
      "click": true
    },
    {
      "selector": "#A1",
      "text": "7"
    },
    {
      "selector": "#B1",
      "text": "2"
    },
    {
      "selector": "#C1",
      "text": "9"
    },
    {
      "selector": "#A2",
      "text": "0"
    },
    {
      "selector": "#B2",
      "text": "5"
    },
    {
      "selector": "#C2",
      "text": "6"
    },
    {
      "selector": "tbody .changed:visible",
      "count": 3
    },
    {
      "selector": "#A1.changed,#C1.changed,#A2.changed",
      "count": 3
    },
    {
      "selector": "#redo:disabled",
      "count": 1
    },
    {
      "selector": "#paste",
      "click": true
    },
    {
      "selector": "#A1",
      "text": "7"
    },
    {
      "selector": "#B1",
      "text": "2"
    },
    {
      "selector": "#C1",
      "text": "9"
    },
    {
      "selector": "#A2",
      "text": "0"
    },
    {
      "selector": "#B2",
      "text": "5"
    },
    {
      "selector": "#C2",
      "text": "6"
    },
    {
      "selector": "tbody .changed:visible",
      "count": 0
    },
    {
      "selector": "output",
      "text": "0"
    },
    {
      "selector": "#undo",
      "click": true
    },
    {
      "selector": "#A1",
      "text": "1"
    },
    {
      "selector": "#B1",
      "text": "2"
    },
    {
      "selector": "#C1",
      "text": "3"
    },
    {
      "selector": "#A2",
      "text": "4"
    },
    {
      "selector": "#B2",
      "text": "5"
    },
    {
      "selector": "#C2",
      "text": "6"
    },
    {
      "selector": "tbody .changed:visible",
      "count": 3
    },
    {
      "selector": "#A1.changed,#C1.changed,#A2.changed",
      "count": 3
    },
    {
      "selector": "#undo:disabled",
      "count": 1
    }
  ],
  "output": "",
  "excerpts": {
    "history.js:12-54": "f4ffc2acfe7ea701",
    "view.js:41-70": "74ea57afa99c6408"
  }
}
---

@@ zh solution
### 代码
{{code:history.js:12-54}}
{{code:view.js:41-70}}

@@ en solution
### Code
{{code:history.js:12-54}}
{{code:view.js:41-70}}

@@ file index.html html
<main>
  <h1></h1>
  <table id="sheet">
    <caption></caption>
    <thead>
      <tr>
        <td></td>
        <th>A</th>
        <th>B</th>
        <th>C</th>
      </tr>
    </thead>
    <tbody></tbody>
  </table>
  <fieldset>
    <legend></legend>
    <div id="source"></div>
  </fieldset>
  <nav>
    <button id="paste"></button>
    <button id="undo"></button>
    <button id="redo"></button>
  </nav>
  <output aria-live="polite"></output>
</main>

@@ file history.js javascript
function createSheet(initial, locked) {
  const values = new Map(Object.entries(initial));
  const past = [];
  const future = [];

  function apply(batch, field) {
    for (const change of batch) {
      values.set(change.cell, change[field]);
    }
  }

  function paste(entries) {
    const batch = [];
    const skipped = [];
    for (const [cell, raw] of entries) {
      // [zh] 每个输入都带着原来的坐标。跳过锁定格时，右边的数仍落在原列。
      // [en] Keep each input's address so skipping a locked cell cannot shift its neighbors.
      if (locked.has(cell)) {
        skipped.push([cell, 'locked']);
        continue;
      }
      const text = raw.trim();
      if (!/^\d{1,2}$/.test(text)) {
        skipped.push([cell, 'invalid']);
        continue;
      }
      const before = values.get(cell);
      const after = Number(text);
      if (before !== after) {
        batch.push({ cell, before, after });
      }
    }
    // [zh] 一次粘贴只记一笔。没有实际改动时，保留撤销后仍可重做的那一笔。
    // [en] Record one batch per paste. An empty edit leaves the redo branch intact.
    if (batch.length) {
      apply(batch, 'after');
      past.push(batch);
      future.length = 0;
    }
    return { batch, skipped };
  }

  function replay(undo) {
    const [from, to] = undo ? [past, future] : [future, past];
    const batch = from.pop();
    if (!batch) {
      return [];
    }
    // [zh] 重做使用当时通过校验的值，即使待粘贴的内容已经改变。
    // [en] Redo uses the validated values even if the source has since changed.
    apply(batch, undo ? 'before' : 'after');
    to.push(batch);
    return batch;
  }
  return {
    paste,
    replay,
    read: (cell) => values.get(cell),
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
  };
}

@@ file view.js javascript
const $ = (selector) => document.querySelector(selector);
const t = (zh, en) => (document.documentElement.lang === 'zh' ? zh : en);
const labels = {
  h1: t('备货表', 'Stock plan'),
  caption: t('数量 0–99 · B1 已锁定', 'Units 0–99 · B1 locked'),
  legend: t('待粘贴的数量', 'Quantities to paste'),
  '#paste': t('粘贴', 'Paste'),
  '#undo': t('撤销', 'Undo'),
  '#redo': t('重做', 'Redo'),
};
for (const [key, label] of Object.entries(labels)) {
  $(key).textContent = label;
}

const locked = new Set(['B1']);
const sheet = createSheet({ A1: 1, B1: 2, C1: 3, A2: 4, B2: 5, C2: 6 }, locked);
const inputs = new Map();
const cells = new Map();
const sample = ['7', '8', '9', '0', 'x', '6'];
for (const row of [1, 2]) {
  const tr = $('tbody').insertRow();
  const heading = document.createElement('th');
  heading.textContent = row;
  tr.append(heading);
  for (const col of 'ABC') {
    const address = col + row;
    const td = tr.insertCell();
    td.id = address;
    td.classList.toggle('locked', locked.has(address));
    cells.set(address, td);
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.value = sample[inputs.size];
    input.id = 'in' + address;
    label.append(address, input);
    $('#source').append(label);
    inputs.set(address, input);
  }
}

function render(action, batch, skipped = []) {
  const changed = new Set(batch.map(({ cell }) => cell));
  for (const [address, td] of cells) {
    td.textContent = sheet.read(address);
    td.classList.toggle('changed', changed.has(address));
  }
  $('#undo').disabled = !sheet.canUndo();
  $('#redo').disabled = !sheet.canRedo();
  const reasons = {
    locked: t('已锁定', 'locked'),
    invalid: t('无效', 'invalid'),
  };
  const messages = skipped.map(
    ([cell, reason]) => cell + ' ' + reasons[reason],
  );
  $('output').textContent = action
    ? [action + ' ' + batch.length, ...messages].join(' · ')
    : '';
}

$('#paste').onclick = () => {
  const entries = Array.from(inputs, ([address, input]) => [
    address,
    input.value,
  ]);
  const { batch, skipped } = sheet.paste(entries);
  render(t('已更新', 'Updated'), batch, skipped);
};
$('#undo').onclick = () => render(t('已撤销', 'Undone'), sheet.replay(true));
$('#redo').onclick = () => render(t('已重做', 'Redone'), sheet.replay(false));
render('', []);

@@ file sheet.css css
body {
  margin: 0;
  background: #f6f8fb;
  color: #182d42;
  font: 14px system-ui;
}

main {
  max-width: 460px;
  margin: auto;
  padding: 12px;
}

h1 {
  font-size: 18px;
  margin: 0;
}

table {
  width: 100%;
  table-layout: fixed;
  border-spacing: 3px;
  font-variant-numeric: tabular-nums;
}

caption {
  text-align: left;
  margin: 5px 0;
  color: #42586a;
}

th:first-child,
thead td {
  width: 22px;
}

tbody td {
  background: white;
  border: 1px solid #dbe3e9;
  border-radius: 5px;
  padding: 5px;
  text-align: center;
}

.locked {
  background: #e3e7ec;
  color: #42586a;
}

.changed {
  background: #d0f4e4;
  border-color: #228464;
  color: #12523e;
  font-weight: 700;
}

fieldset {
  border: 0;
  padding: 0;
  margin: 12px 0;
  min-width: 0;
}

legend {
  padding: 0;
  margin-bottom: 6px;
}

#source {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

label {
  display: flex;
  align-items: center;
  gap: 5px;
  color: #47617c;
  font-size: 12px;
}

input {
  min-width: 0;
  width: 100%;
  padding: 5px;
  border: 1px solid #c5d0dd;
  border-radius: 5px;
  font: 16px system-ui;
  text-align: center;
  color: #182d42;
}

nav {
  display: flex;
  gap: 6px;
}

button {
  font: inherit;
  color: #15334f;
  background: #dde6ef;
  border: 0;
  border-radius: 6px;
  padding: 7px 13px;
}

#paste {
  color: white;
  background: #105391;
}

button:disabled {
  opacity: 0.5;
  cursor: default;
}

output {
  display: block;
  margin-top: 9px;
  color: #704817;
}
