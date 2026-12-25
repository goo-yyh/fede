---
{
  "date": "2026-12-26",
  "track": "fe",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Vue 3",
    "HTMLDialogElement",
    "Keyboard focus",
    "nextTick"
  ],
  "sources": [
    {
      "title": "fix(a11y): trap focus in the delete dialog, keep focus after removals and raise contrast",
      "url": "https://github.com/juanescobarsv/validated-todo-list/pull/13",
      "date": "2026-12-25",
      "accessed": "2026-12-25",
      "status": "Merged Dec 25 UTC. The React task list uses a native modal and focuses the list heading after removal. This Vue print shortlist instead chooses an adjacent button and supports undo."
    }
  ],
  "zh": {
    "title": "移除一张版画后，键盘焦点该去哪儿？",
    "summary": "策展人用键盘精简版画选集，移除作品时原按钮也会消失。请把焦点移到相邻作品，让策展人能直接按回车继续操作。\n选集依次是沙丘、珊瑚礁、雪峰，点珊瑚礁的「移除」后按 Esc 取消。按回车重开对话框，按 Tab 再按回车确认移除。再按回车，按 Esc 退出后点「撤销」。\n\n对话框打开时蓝框停在「取消」。按 Esc 后三张都在，蓝框回到珊瑚礁的「移除」。\n确认后只剩沙丘和雪峰，蓝框移到雪峰的「移除」。再按回车打开的是雪峰的对话框。\n撤销后珊瑚礁回到中间，蓝框也回到它的「移除」。",
    "focus": "区分取消时仍在的触发按钮和确认时已卸载的按钮。关闭原生对话框后按删除位置选择相邻项，等 Vue 更新完成再把焦点交给对应按钮或撤销入口。",
    "result": "取消后焦点回到珊瑚礁，确认后移到雪峰，撤销后回到中间的珊瑚礁。删空时可直接撤销。",
    "reason": ""
  },
  "en": {
    "title": "Where should keyboard focus go after removing a print?",
    "summary": "Removing a print from a curator’s shortlist also removes the focused button. Move focus to a neighboring print so the curator can continue by pressing Enter.\nWith Dunes, Reef and Peaks in that order, click Remove on Reef and press Esc to cancel. Press Enter to reopen the dialog, then Tab and Enter to confirm removal. Press Enter once more, dismiss with Esc and click Undo.\n\nThe dialog opens with a blue outline on Cancel. Esc keeps all three prints and returns the outline to Remove on Reef.\nConfirmation leaves Dunes and Peaks, with the outline on Remove for Peaks. Pressing Enter again opens the dialog for Peaks.\nUndo restores Reef in the middle and returns the outline to its Remove button.",
    "focus": "On cancel the opener survives, but on confirmation it unmounts. Close the native dialog, find a neighbor from the removed position and wait for Vue to render before focusing the next control or Undo.",
    "result": "Focus returns to Reef on cancel, moves to Peaks on confirmation and returns to Reef in the middle on undo. An empty list puts focus on Undo.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "vue",
  "entry": "index.html",
  "environment": "Chrome 159 · Vue 3.5.47 · macOS arm64",
  "checks": [
    {
      "selector": "li",
      "count": 3
    },
    {
      "selector": "#undo:disabled",
      "count": 1
    },
    {
      "selector": "#reef",
      "click": true
    },
    {
      "selector": "dialog:modal",
      "count": 1
    },
    {
      "selector": "#cancel:focus",
      "count": 1
    },
    {
      "selector": "#cancel",
      "click": true
    },
    {
      "selector": "li",
      "count": 3
    },
    {
      "selector": "#reef:focus",
      "count": 1
    },
    {
      "selector": "#reef",
      "click": true
    },
    {
      "selector": "dialog:modal",
      "count": 1
    },
    {
      "selector": "#cancel:focus",
      "count": 1
    },
    {
      "selector": "#confirm",
      "click": true
    },
    {
      "selector": "dialog:modal",
      "count": 0
    },
    {
      "selector": "#reef",
      "count": 0
    },
    {
      "selector": "#peaks:focus",
      "count": 1
    },
    {
      "selector": "li",
      "count": 2
    },
    {
      "selector": "li:first-child #dunes",
      "count": 1
    },
    {
      "selector": "#peaks",
      "click": true
    },
    {
      "selector": "dialog:modal",
      "count": 1
    },
    {
      "selector": "#cancel:focus",
      "count": 1
    },
    {
      "selector": "#cancel",
      "click": true
    },
    {
      "selector": "#peaks:focus",
      "count": 1
    },
    {
      "selector": "#undo",
      "click": true
    },
    {
      "selector": "#reef:focus",
      "count": 1
    },
    {
      "selector": "li:nth-child(2) #reef",
      "count": 1
    },
    {
      "selector": "#peaks",
      "click": true
    },
    {
      "selector": "dialog:modal",
      "count": 1
    },
    {
      "selector": "#cancel:focus",
      "count": 1
    },
    {
      "selector": "#confirm",
      "click": true
    },
    {
      "selector": "dialog:modal",
      "count": 0
    },
    {
      "selector": "#peaks",
      "count": 0
    },
    {
      "selector": "#reef:focus",
      "count": 1
    },
    {
      "selector": "#reef",
      "click": true
    },
    {
      "selector": "dialog:modal",
      "count": 1
    },
    {
      "selector": "#cancel:focus",
      "count": 1
    },
    {
      "selector": "#confirm",
      "click": true
    },
    {
      "selector": "dialog:modal",
      "count": 0
    },
    {
      "selector": "#reef",
      "count": 0
    },
    {
      "selector": "#dunes:focus",
      "count": 1
    },
    {
      "selector": "#dunes",
      "click": true
    },
    {
      "selector": "dialog:modal",
      "count": 1
    },
    {
      "selector": "#cancel:focus",
      "count": 1
    },
    {
      "selector": "#confirm",
      "click": true
    },
    {
      "selector": "dialog:modal",
      "count": 0
    },
    {
      "selector": "#dunes",
      "count": 0
    },
    {
      "selector": "#undo:focus",
      "count": 1
    },
    {
      "selector": "li",
      "count": 0
    },
    {
      "selector": "#undo",
      "click": true
    },
    {
      "selector": "#dunes:focus",
      "count": 1
    },
    {
      "selector": "#undo",
      "click": true
    },
    {
      "selector": "#reef:focus",
      "count": 1
    },
    {
      "selector": "#undo",
      "click": true
    },
    {
      "selector": "#peaks:focus",
      "count": 1
    },
    {
      "selector": "li",
      "count": 3
    },
    {
      "selector": "li:first-child #dunes",
      "count": 1
    },
    {
      "selector": "li:nth-child(2) #reef",
      "count": 1
    },
    {
      "selector": "li:last-child #peaks",
      "count": 1
    },
    {
      "selector": "#undo:disabled",
      "count": 1
    }
  ],
  "output": "",
  "excerpts": {
    "App.vue:1-121": "683ff54fafbcc73d",
    "PrintArt.vue:1-38": "d6fb263a38fd5cbc",
    "main.js:1-4": "cd47dd91c9353ba3",
    "prints.css:1-127": "6c2646335c6ec8da"
  }
}
---

@@ zh solution
### 代码
{{code:App.vue:1-121}}
{{code:PrintArt.vue:1-38}}
{{code:prints.css:1-127}}
{{code:main.js:1-4}}

@@ en solution
### Code
{{code:App.vue:1-121}}
{{code:PrintArt.vue:1-38}}
{{code:prints.css:1-127}}
{{code:main.js:1-4}}

@@ file App.vue vue
<script setup>
import { nextTick, ref } from 'vue';
import PrintArt from './PrintArt.vue';

const t = (zh, en) => (document.documentElement.lang === 'zh' ? zh : en);
const prints = ref([
  { id: 'dunes', name: t('沙丘', 'Dunes'), code: '01' },
  { id: 'reef', name: t('珊瑚礁', 'Reef'), code: '02' },
  { id: 'peaks', name: t('雪峰', 'Peaks'), code: '03' },
]);
const pending = ref(null);
const history = ref([]);
const dialog = ref(null);
const undoButton = ref(null);
const buttons = new Map();

function remember(id, node) {
  if (node) {
    buttons.set(id, node);
  } else {
    buttons.delete(id);
  }
}

async function ask(print) {
  pending.value = print;
  await nextTick();
  dialog.value.showModal();
}

async function finish(remove) {
  const print = pending.value;
  if (!print) {
    return;
  }
  // [zh] 先关对话框，让浏览器先完成自己的焦点恢复。取消时仍可回到原按钮。
  // [en] Close first so the browser finishes restoring focus. On cancellation the original button survives.
  dialog.value.close();
  pending.value = null;
  if (!remove) {
    buttons.get(print.id).focus();
    return;
  }
  const remaining = prints.value;
  const index = remaining.findIndex((item) => item.id === print.id);
  history.value.push({ print, index });
  remaining.splice(index, 1);
  // [zh] 删除后原位置就是下一张。尾项改选前一张，删空则让撤销按钮接手。
  // [en] The next print takes this slot. Fall back to the previous print at the end or Undo when empty.
  const target = remaining[index] ?? remaining[index - 1];
  await nextTick();
  (target ? buttons.get(target.id) : undoButton.value).focus();
}

async function undo() {
  const { print, index } = history.value.pop();
  prints.value.splice(index, 0, print);
  // [zh] 恢复数据时按钮还没挂载。等这一轮渲染完成，再按作品编号定位。
  // [en] The button is still unmounted when the data returns. Wait for the render, then look it up by print ID.
  await nextTick();
  buttons.get(print.id).focus();
}
</script>

<template>
  <main>
    <header>
      <h1>{{ t('版画选集', 'Print shortlist') }}</h1>
      <button
        id="undo"
        ref="undoButton"
        :disabled="!history.length"
        @click="undo"
      >
        ↶ {{ t('撤销', 'Undo') }}
      </button>
    </header>
    <ul>
      <li v-for="print in prints" :key="print.id">
        <PrintArt :kind="print.id" />
        <div>
          <small>№ {{ print.code }}</small> <strong>{{ print.name }}</strong>
        </div>
        <button
          :id="print.id"
          :ref="(node) => remember(print.id, node)"
          :aria-label="t('移除', 'Remove ') + print.name"
          @click="ask(print)"
        >
          {{ t('移除', 'Remove') }}
        </button>
      </li>
    </ul>
    <p role="status">
      {{
        prints.length
          ? t('已选 ' + prints.length + ' 张', prints.length + ' selected')
          : t('选集已空，可撤销移除。', 'No prints left. Undo to restore one.')
      }}
    </p>
    <dialog
      ref="dialog"
      aria-labelledby="question"
      @cancel.prevent="finish(false)"
    >
      <h2 id="question">
        {{
          t('移除《' + pending?.name + '》？', 'Remove ' + pending?.name + '?')
        }}
      </h2>
      <footer>
        <button id="cancel" autofocus @click="finish(false)">
          {{ t('取消', 'Cancel') }}
        </button>
        <button id="confirm" @click="finish(true)">
          {{ t('确认移除', 'Remove print') }}
        </button>
      </footer>
    </dialog>
  </main>
</template>

@@ file PrintArt.vue vue
<script setup>
defineProps({ kind: String });
</script>
<template>
  <svg viewBox="0 0 120 76" aria-hidden="true">
    <g v-show="kind === 'dunes'">
      <path fill="#f7c280" d="M0 0H120V76H0Z" />
      <circle fill="#fff6cf" cx="78" cy="26" r="16" />
      <path fill="#df703b" d="M0 51Q36 13 67 37T120 40V76H0Z" />
      <path fill="#ffdc9d" d="M0 51Q22 29 43 30Q22 38 16 76H0Z" />
      <path fill="#803837" d="M0 76Q53 57 120 26V76Z" />
      <path fill="#c34628" d="M46 76Q99 48 120 26V76Z" />
    </g>
    <g v-show="kind === 'reef'">
      <path fill="#86d6c6" d="M0 0H120V76H0Z" />
      <path fill="#207e86" d="M0 26Q34 61 120 13V76H0Z" />
      <path fill="#123c52" d="M0 41Q74 46 120 65V76H0Z" />
      <path
        fill="none"
        stroke="#ff8661"
        stroke-width="6"
        stroke-linecap="round"
        d="M40 76Q40 50 35 17M37 40Q15 40 15 27M39 56Q59 53 57 32M37 29L47 20M74 76L84 47M80 61L72 53M78 66L94 57"
      />
      <path
        fill="#fff1aa"
        d="M73 22Q81 12 90 22L96 17V27L90 22Q81 32 73 22M53 10Q58 4 64 10L68 7V13L64 10Q58 16 53 10"
      />
    </g>
    <g v-show="kind === 'peaks'">
      <path fill="#bbbadd" d="M0 0H120V76H0Z" />
      <circle cx="33" cy="25" r="15" fill="#ffe1c8" />
      <path fill="#6063a4" d="M0 60L37 29L51 40L76 10L120 56V76H0Z" />
      <path fill="#fffaf2" d="M51 40L76 10L99 34L81 28L77 37L69 29L39 62Z" />
      <path fill="#303258" d="M0 47L37 66L76 42L90 51L120 34V76H0Z" />
    </g>
  </svg>
</template>

@@ file prints.css css
body {
  margin: 0;
  background: #f9f6ee;
  color: #222e34;
  font: 16px system-ui;
}

main {
  max-width: 560px;
  margin: auto;
  padding: 0 18px;
}

header,
li,
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

header {
  padding: 16px 0;
  border-bottom: 2px solid;
}

h1,
h2 {
  margin: 0;
  font:
    bold 27px Georgia,
    serif;
}

ul {
  padding: 0;
  margin: 0;
}

li {
  border-bottom: 1px solid #ccc7bc;
  padding: 12px 0;
}

li:focus-within {
  background: #efece0;
}

svg {
  width: 32%;
  max-width: 120px;
}

li div {
  flex: 1;
}

small {
  display: block;
  font: 13px monospace;
  letter-spacing: 1px;
  color: #625b4e;
  margin-bottom: 4px;
}

strong {
  font-size: 18px;
}

button {
  color: inherit;
  background: transparent;
  border: 1px solid #99968c;
  border-radius: 6px;
  min-height: 44px;
  padding: 0 14px;
  font: 600 15px system-ui;
}

button:disabled {
  color: #706f68;
  border-style: dashed;
  cursor: default;
}

button:enabled:hover {
  background: #e9e4d8;
}

button:focus {
  outline: 3px solid #045dbf;
  outline-offset: 2px;
}

p {
  font-size: 14px;
  color: #625b4e;
}

dialog {
  width: min(340px, 90%);
  background: #fffdf7;
  color: inherit;
  padding: 22px;
  border: 0;
  border-radius: 10px;
}

dialog::backdrop {
  background: #101c28a8;
}

h2 {
  font-size: 23px;
  margin-bottom: 24px;
}

#confirm {
  background: #9c321e;
  border-color: #9c321e;
  color: white;
}

#confirm:hover {
  background: #772111;
}

@@ file main.js javascript
import { createApp } from 'vue';
import App from './App.vue';

createApp(App).mount('#app');

@@ file index.html html
<div id="app"></div>
