---
{
  "date": "2026-12-29",
  "track": "fe",
  "revision": 2,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Vue 3",
    "SVG",
    "Pointer capture",
    "Layer order"
  ],
  "sources": [
    {
      "title": "Reorder layers with touch, mouse or keyboard",
      "url": "https://github.com/saikumar305/folia/pull/27",
      "date": "2026-12-25",
      "accessed": "2026-12-28",
      "status": "Merged Dec 25 UTC. Folia added dedicated handles, capture, a drop indicator, keyboard controls and a single undoable edit per drop. This three-layer Vue scene, its live SVG preview and Escape behavior are local. No locking or edge scrolling."
    },
    {
      "title": "Element: setPointerCapture() method",
      "url": "https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture",
      "date": "living",
      "accessed": "2026-12-28",
      "status": "Subsequent events for the captured pointer target the capturing element."
    }
  ],
  "zh": {
    "title": "把太阳拖到山后，松手前先看遮挡效果",
    "summary": "在剪纸画里调整图层时，太阳要移到云带和山脊后面。拖到一半就想换位置时，画面要跟着变，列表里的落点却不能跟着跑。\n初始从前到后是太阳、云带、山脊。抓住「太阳」左侧的手柄，向下依次越过云带和山脊两行的中线，松手后点一次「撤销」。\n\n越过云带中线后，云带盖住一部分太阳，太阳仍挡着山脊。三行留在原位，插入线出现在云带下方。\n越过山脊中线后，山脊遮住太阳下部，插入线移到末尾。松手后列表变为云带、山脊、太阳，画面保持不变。\n撤销一次就恢复原图和原顺序。重复拖动，松手前按 Esc 也能恢复，松手后仍没有可撤销的操作。",
    "focus": "指针捕获后按静止行的中点计算插入位，跳过源行。试排结果反向投影到 SVG，松手才写入一次历史，取消不留中间步骤。",
    "result": "云带和山脊依次遮住太阳。松手只产生一次可撤销的换层，按 Esc 取消不产生记录。",
    "reason": ""
  },
  "en": {
    "title": "Preview the sun behind the ridge before dropping its layer",
    "summary": "In a paper cutout, the sun needs to sit behind both the cloud and the ridge. As you try different positions, the picture should change while the drop targets stay still.\nStart with Sun, Cloud, Ridge from front to back. Drag the grip to the left of Sun down past the middle of Cloud and then Ridge. Release and click Undo once.\n\nPast the middle of Cloud, the cloud covers part of the sun, which still covers the ridge. The rows stay put and an insertion line appears below Cloud.\nPast the middle of Ridge, the ridge hides the lower part of the sun and the line moves to the bottom. Release to get Cloud, Ridge, Sun with no change to the picture.\nOne Undo restores the picture and list. Drag again and press Esc before releasing. Both return to their original state and there is still nothing to undo after release.",
    "focus": "Count stationary row midpoints under pointer capture, skipping the source. Reverse the tentative stack for SVG painting. Commit just once on release and discard intermediate positions on cancellation.",
    "result": "Cloud and Ridge cover the sun in turn. Dropping creates one undoable move. Esc adds no history.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "vue",
  "entry": "index.html",
  "environment": "Chrome 159 · Vue 3.5.47 · macOS arm64",
  "checks": [
    {
      "selector": "li[data-id=\"sun\"]:first-child + li[data-id=\"cloud\"] + li[data-id=\"ridge\"]:last-child",
      "count": 1
    },
    {
      "selector": "use[href=\"#ridge\"] + use[href=\"#cloud\"] + use[href=\"#sun\"]:last-child",
      "count": 1
    },
    {
      "selector": "#undo:disabled",
      "count": 1
    },
    {
      "selector": ".held",
      "count": 0
    },
    {
      "selector": "[data-id=\"sun\"] .down",
      "click": true
    },
    {
      "selector": "li[data-id=\"cloud\"]:first-child + li[data-id=\"sun\"] + li[data-id=\"ridge\"]:last-child",
      "count": 1
    },
    {
      "selector": "use[href=\"#ridge\"] + use[href=\"#sun\"] + use[href=\"#cloud\"]:last-child",
      "count": 1
    },
    {
      "selector": "[data-id=\"sun\"] .grip:focus",
      "count": 1
    },
    {
      "selector": "#undo:enabled",
      "count": 1
    },
    {
      "selector": "[data-id=\"sun\"] .down",
      "click": true
    },
    {
      "selector": "li[data-id=\"cloud\"]:first-child + li[data-id=\"ridge\"] + li[data-id=\"sun\"]:last-child",
      "count": 1
    },
    {
      "selector": "use[href=\"#sun\"] + use[href=\"#ridge\"] + use[href=\"#cloud\"]:last-child",
      "count": 1
    },
    {
      "selector": "[data-id=\"sun\"] .down:disabled",
      "count": 1
    },
    {
      "selector": "#undo",
      "click": true
    },
    {
      "selector": "li[data-id=\"cloud\"]:first-child + li[data-id=\"sun\"] + li[data-id=\"ridge\"]:last-child",
      "count": 1
    },
    {
      "selector": "use[href=\"#ridge\"] + use[href=\"#sun\"] + use[href=\"#cloud\"]:last-child",
      "count": 1
    },
    {
      "selector": "#undo",
      "click": true
    },
    {
      "selector": "li[data-id=\"sun\"]:first-child + li[data-id=\"cloud\"] + li[data-id=\"ridge\"]:last-child",
      "count": 1
    },
    {
      "selector": "use[href=\"#ridge\"] + use[href=\"#cloud\"] + use[href=\"#sun\"]:last-child",
      "count": 1
    },
    {
      "selector": "#undo:disabled",
      "count": 1
    }
  ],
  "output": "",
  "excerpts": {
    "App.vue:1-139": "de5278ae548b4860",
    "main.js:1-4": "cd47dd91c9353ba3",
    "studio.css:1-158": "2cffb49fb6bb7ea9",
    "useLayers.js:1-109": "57e86e5103434e2f"
  }
}
---

@@ zh solution
### 代码
{{code:useLayers.js:1-109}}
{{code:App.vue:1-139}}
{{code:studio.css:1-158}}
{{code:main.js:1-4}}

@@ en solution
### Code
{{code:useLayers.js:1-109}}
{{code:App.vue:1-139}}
{{code:studio.css:1-158}}
{{code:main.js:1-4}}

@@ file useLayers.js javascript
import { computed, nextTick, ref } from 'vue';

export function useLayers() {
  const order = ref(['sun', 'cloud', 'ridge']);
  const history = ref([]);
  const list = ref(null);
  const drag = ref(null);

  function moved(from, to) {
    const copy = [...order.value];
    const [id] = copy.splice(from, 1);
    copy.splice(to, 0, id);
    return copy;
  }

  // [zh] 只预览画面，保留列表的落点。
  // [en] Keep drop targets still during preview.
  const preview = computed(() => {
    const d = drag.value;
    if (!d) {
      return order.value;
    }
    return moved(d.from, d.to);
  });
  // [zh] 首行在最前，SVG 要最后画它。
  // [en] Paint the front row last in SVG.
  const paint = computed(() => {
    const layers = [...preview.value];
    return layers.reverse();
  });

  function begin(e, from) {
    if (drag.value || !e.isPrimary || e.button !== 0) {
      return;
    }
    const grip = e.currentTarget;
    grip.focus({ preventScroll: true });
    // [zh] 离开手柄后仍接收移动和松手事件。
    // [en] Keep tracking outside the grip.
    grip.setPointerCapture(e.pointerId);
    const pointer = e.pointerId;
    drag.value = { pointer, from, to: from };
  }

  function track(e) {
    const d = drag.value;
    if (!d || d.pointer !== e.pointerId) {
      return;
    }
    // [zh] 数指针上方的行中点，跳过原行。
    // [en] Count midpoints above, skip the source.
    const rows = [...list.value.children];
    d.to = rows.filter((row, i) => {
      const box = row.getBoundingClientRect();
      const mid = box.top + box.height / 2;
      return i !== d.from && e.clientY > mid;
    }).length;
  }

  function commit(from, to) {
    if (drag.value || from === to) {
      return;
    }
    if (to < 0 || to >= order.value.length) {
      return;
    }
    history.value.push(order.value);
    order.value = moved(from, to);
    nextTick(() =>
      list.value.children[to]
        .querySelector('.grip')
        .focus({ preventScroll: true }),
    );
  }

  function finish(e, save) {
    const d = drag.value;
    if (!d || d.pointer !== e.pointerId) {
      return;
    }
    track(e);
    // [zh] 先结束手势，失去捕获时就不会重复提交。
    // [en] End once, before capture is lost.
    drag.value = null;
    if (save) {
      commit(d.from, d.to);
    }
  }

  function undo() {
    if (!drag.value && history.value.length) {
      order.value = history.value.pop();
    }
  }

  return {
    order,
    history,
    list,
    drag,
    preview,
    paint,
    begin,
    track,
    commit,
    finish,
    undo,
  };
}

@@ file App.vue vue
<script setup>
import { useLayers } from './useLayers.js';

const t = (zh, en) => (document.documentElement.lang === 'zh' ? zh : en);
const labels = {
  sun: t('太阳', 'Sun'),
  cloud: t('云带', 'Cloud'),
  ridge: t('山脊', 'Ridge'),
};

const {
  order,
  history,
  list,
  drag,
  preview,
  paint,
  begin,
  track,
  commit,
  finish,
  undo,
} = useLayers();
</script>

<template>
  <main @keydown.esc="drag = null">
    <header>
      <h1>{{ t('落日剪纸', 'Paper sunset') }}</h1>
      <button id="undo" :disabled="!!drag || !history.length" @click="undo">
        {{ t('撤销', 'Undo') }}
      </button>
    </header>
    <section>
      <svg
        viewBox="0 0 320 180"
        role="img"
        :aria-label="t('剪纸预览', 'Paper cutout preview')"
      >
        <defs>
          <linearGradient id="sky" x2="0" y2="1">
            <stop stop-color="#ef998c" />
            <stop offset="1" stop-color="#ffe7aa" />
          </linearGradient>
          <circle id="sun" cx="189" cy="84" r="56" fill="#fff4b0" />
          <path
            id="cloud"
            d="M28 68h26q7 -12 17 -8q17 -25 35 3q20 -7 24 5h41a4 4 0 0 1 0 8H28a4 4 0 0 1 0 -8 M217 40h21q9 -17 21 -4q12 -5 15 4h16a3 3 0 0 1 0 6h-73a3 3 0 0 1 0 -6"
            fill="#fff7ec"
          />
          <g id="ridge">
            <path
              d="M0 88L46 103L109 77L154 105L210 86L259 60L320 82V180H0Z"
              fill="#89506b"
            />
            <path
              d="M0 110L43 90L132 126L173 114L209 122L268 91L320 88V180H0Z"
              fill="#493e62"
            />
            <path
              d="M0 127Q58 114 155 153Q221 111 320 125V180H0Z"
              fill="#202e48"
            />
            <path
              v-for="x in [23, 42, 264, 280, 296]"
              :key="x"
              :transform="'translate(' + x + ' ' + (114 + (x % 9)) + ')'"
              d="M0 -26L-8 -4H-5L-12 22H12L5 -4H8Z"
              fill="#202e48"
            />
          </g>
        </defs>
        <rect width="320" height="180" fill="url(#sky)" />
        <path
          d="M33 41q6 -2 11 4q4 -7 11 -7 M62 28q4 -2 8 2q2 -5 8 -5"
          stroke="#633d50"
          stroke-width="2"
          fill="none"
        />
        <use v-for="id in paint" :key="id" :href="'#' + id" :data-layer="id" />
      </svg>
      <ol ref="list">
        <li
          v-for="(id, i) in order"
          :key="id"
          :data-id="id"
          :class="{
            held: drag?.from === i,
            before: drag && drag.to === i && i < drag.from,
            after: drag && drag.to === i && i > drag.from,
          }"
        >
          <button
            class="grip"
            :aria-label="t('拖动', 'Drag ') + labels[id]"
            @pointerdown="begin($event, i)"
            @pointermove="track"
            @pointerup="finish($event, true)"
            @pointercancel="finish($event, false)"
            @lostpointercapture="finish($event, false)"
            @keydown.up.prevent="commit(i, i - 1)"
            @keydown.down.prevent="commit(i, i + 1)"
          >
            ⠿
          </button>
          <strong>{{ labels[id] }}</strong>
          <button
            class="up"
            :aria-label="t('上移', 'Raise ') + labels[id]"
            :disabled="!!drag || i === 0"
            @click="commit(i, i - 1)"
          >
            ↑
          </button>
          <button
            class="down"
            :aria-label="t('下移', 'Lower ') + labels[id]"
            :disabled="!!drag || i === order.length - 1"
            @click="commit(i, i + 1)"
          >
            ↓
          </button>
        </li>
      </ol>
    </section>
    <output aria-live="polite"
      >{{ t('从前到后', 'Front to back') }} ·
      {{ preview.map((id) => labels[id]).join(' → ') }}</output
    >
    <p>
      {{
        t(
          '拖动左侧手柄，或用 ↑ ↓ 换层。按 Esc 取消拖动。',
          'Drag a grip or use ↑ ↓ to reorder. Esc cancels a drag.',
        )
      }}
    </p>
  </main>
</template>

@@ file studio.css css
body {
  margin: 0;
  color: #302636;
  background: #faf6ed;
}

main {
  max-width: 740px;
  margin: auto;
  padding: 14px;
}

header,
li {
  display: flex;
  align-items: center;
}

header {
  justify-content: space-between;
  margin-bottom: 12px;
}

h1 {
  font-size: 21px;
  letter-spacing: -0.02em;
  margin: 0;
}

section {
  display: grid;
  grid-template-columns: 1.45fr 1fr;
  gap: 16px;
  align-items: center;
}

svg {
  display: block;
  width: 100%;
  border-radius: 6px;
}

ol {
  padding: 0;
  margin: 0;
  list-style: none;
  display: grid;
  gap: 8px;
}

li {
  position: relative;
  background: white;
  border: 1px solid #d9cebd;
  border-radius: 6px;
  user-select: none;
}

strong {
  margin-left: 8px;
  flex: 1;
  font-size: 15px;
}

button {
  min-width: 44px;
  min-height: 44px;
  border: none;
  background: transparent;
  color: #493e62;
  font: bold 20px system-ui;
  border-radius: 5px;
}

button:disabled {
  color: #bdb5bf;
  cursor: default;
}

button:enabled:hover {
  background: #f1e8e3;
}

button:focus-visible {
  outline: 3px solid #2559aa;
  outline-offset: -3px;
}

#undo {
  font-size: 14px;
  padding: 0 16px;
  background: #493e62;
  color: white;
}

#undo:disabled {
  background: #e9e2db;
  color: #6a5e62;
}

.grip {
  cursor: grab;
  touch-action: none;
}

.held,
.held .grip {
  background: #ffebbf;
  cursor: grabbing;
}

.before::before,
.after::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  height: 4px;
  background: #a93c24;
  border-radius: 3px;
}

.before::before {
  top: -7px;
}

.after::after {
  bottom: -7px;
}

output {
  display: block;
  font-size: 14px;
  font-weight: 650;
  margin-top: 12px;
}

p {
  font-size: 13px;
  color: #685966;
  margin: 4px 0 0;
}

@media (max-width: 555px) {
  section {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  svg {
    max-width: 292px;
    justify-self: center;
  }

  main {
    padding: 10px 14px;
  }
}

@@ file main.js javascript
import { createApp } from 'vue';
import App from './App.vue';

createApp(App).mount('#app');

@@ file index.html html
<div id="app"></div>
