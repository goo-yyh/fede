---
{
  "date": "2026-12-31",
  "track": "fe",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Vue 3",
    "ResizeObserver",
    "Toolbar overflow",
    "Responsive layout"
  ],
  "sources": [
    {
      "title": "Strelit UI Kit #99 · Add overflow-aware toolbar primitive",
      "url": "https://github.com/dey-joydeep/strelit-ui-kit/pull/99",
      "date": "2026-12-29",
      "accessed": "2026-12-30",
      "status": "Merged Dec 29 UTC. The toolbar observes width, reserves space for the overflow trigger and restores actions as space returns. This independent Vue postcard uses a fixed order and a simple disclosure instead of priority sorting and menu navigation. Sizes and artwork are local. No release inferred."
    }
  ],
  "zh": {
    "title": "工具栏变窄后，怎样找回画帆船的按钮？",
    "summary": "你在给海湾明信片挑图案。工具栏变窄时，放不下的按钮要收进「更多」，一行里不能留下半个按钮。\n起初 4 个图案都开着。点「窄」把工具栏缩到 210 px，打开「更多」，点「帆船」。再点「宽」恢复到 320 px。\n\n窄栏只显示「太阳」「云朵」和「更多」。展开后能看到「飞鸟」和「帆船」，画面仍有帆船。\n点「帆船」后列表收起，船消失，太阳、云朵和飞鸟都还在。\n恢复宽栏后，4 个图案按钮同排显示，「更多」消失。「帆船」仍处于关闭状态，再点一次船才回来。",
    "focus": "按实际按钮宽度先试排全部图案，只有确实溢出才为更多和间距留位。按钮在行内与折叠区之间切换时，图案开关按 ID 保留。",
    "result": "210 px 时收起后 2 项。关闭帆船再恢复到 320 px，4 个按钮同排，帆船仍关闭，点按可恢复。",
    "reason": ""
  },
  "en": {
    "title": "Where does the sailboat button go when the toolbar shrinks?",
    "summary": "You are choosing motifs for a bay postcard. Move any buttons that no longer fit into More so the toolbar never shows half a button.\nAll 4 motifs start on. Click Narrow to shrink the toolbar to 210 px, open More and click Boat. Then click Wide to restore 320 px.\n\nThe narrow row shows only Sun, Clouds and More. Opening More reveals Birds and Boat. The boat is still in the picture.\nClicking Boat closes the list and hides the boat. The sun, clouds and birds stay in place.\nAt full width all 4 motif buttons fit in one row and More disappears. Boat stays off until you click it again.",
    "focus": "Measure all controls and try the full row before reserving space for More and its gap. Keep each motif keyed by ID as its button moves between the row and the disclosure.",
    "result": "At 210 px the last 2 actions collapse. Turn Boat off and return to 320 px. All 4 buttons fit and the boat stays hidden until toggled again.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "vue",
  "entry": "index.html",
  "environment": "Chrome 159 · Vue 3.5.47 · macOS arm64",
  "checks": [
    {
      "selector": ".row [aria-pressed=true]:visible",
      "count": 4
    },
    {
      "selector": "#more:visible",
      "count": 0
    },
    {
      "selector": "#boat:visible",
      "count": 1
    },
    {
      "selector": "#narrow",
      "click": true
    },
    {
      "selector": "output",
      "text": "210 px"
    },
    {
      "selector": ".row [aria-pressed]:visible",
      "count": 2
    },
    {
      "selector": ".row [data-id=sun] + [data-id=cloud] + #more[aria-expanded=false]:visible",
      "count": 1
    },
    {
      "selector": "#more",
      "click": true
    },
    {
      "selector": "#extra button:visible",
      "count": 2
    },
    {
      "selector": "#extra [data-id=birds] + [data-id=boat][aria-pressed=true]:visible",
      "count": 1
    },
    {
      "selector": "#boat:visible",
      "count": 1
    },
    {
      "selector": "#extra [data-id=boat]",
      "click": true
    },
    {
      "selector": "#more:focus[aria-expanded=false]",
      "count": 1
    },
    {
      "selector": "#extra:visible",
      "count": 0
    },
    {
      "selector": "#boat:visible",
      "count": 0
    },
    {
      "selector": "#sun:visible, #cloud:visible, #birds:visible",
      "count": 3
    },
    {
      "selector": "#wide",
      "click": true
    },
    {
      "selector": "output",
      "text": "320 px"
    },
    {
      "selector": ".row [aria-pressed]:visible",
      "count": 4
    },
    {
      "selector": "#more:visible",
      "count": 0
    },
    {
      "selector": ".row [data-id=boat][aria-pressed=false]",
      "count": 1
    },
    {
      "selector": "#boat:visible",
      "count": 0
    },
    {
      "selector": ".row [data-id=boat]",
      "click": true
    },
    {
      "selector": "#boat:visible",
      "count": 1
    },
    {
      "selector": ".row [aria-pressed=true]",
      "count": 4
    }
  ],
  "output": "",
  "excerpts": {
    "App.vue:1-116": "8cbe9f4d899d7a34",
    "Bay.vue:1-46": "4f2300cd3a129c65",
    "fit.js:1-44": "74bd6bd5f381262f",
    "main.js:1-3": "870d9a52c89bb42f",
    "postcard.css:1-142": "6cf73e06efaef98e"
  }
}
---

@@ zh solution
### 代码
{{code:fit.js:1-44}}
{{code:App.vue:1-116}}
{{code:Bay.vue:1-46}}
{{code:main.js:1-3}}
{{code:postcard.css:1-142}}

@@ en solution
### Code
{{code:fit.js:1-44}}
{{code:App.vue:1-116}}
{{code:Bay.vue:1-46}}
{{code:main.js:1-3}}
{{code:postcard.css:1-142}}

@@ file fit.js javascript
import { onMounted, onUnmounted } from 'vue';

function fit(space, widths, more, gap) {
  const total = widths.reduce((a, b) => a + b, 0);
  // [zh] 全放得下时，无须为「更多」挤掉最后一项。
  // [en] If all fit, More must not displace the last one.
  if (total + gap * (widths.length - 1) <= space) {
    return widths.length;
  }

  // [zh] 先放「更多」，每添一个图案就多一个间距。
  // [en] Start with More. Each motif adds one gap.
  let used = more;
  let count = 0;
  for (const width of widths) {
    used += width + gap;
    if (used > space) {
      break;
    }
    count++;
  }
  return count;
}

export function watchRow(row, measure, update) {
  function layout() {
    const width = (node) => node.getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(row.value).columnGap);
    const widths = Array.from(measure.value.children, width);
    const more = widths.pop();
    update(fit(width(row.value), widths, more, gap));
  }
  const observer = new ResizeObserver(layout);
  onMounted(() => {
    layout();
    observer.observe(row.value);
    // [zh] 测量副本始终保留全部标签，折叠不会改变读数。
    // [en] Measure all labels even when some are tucked away.
    for (const item of measure.value.children) {
      observer.observe(item);
    }
  });
  onUnmounted(() => observer.disconnect());
}

@@ file App.vue vue
<script setup>
import { ref, reactive, nextTick } from 'vue';
import Bay from './Bay.vue';
import { watchRow } from './fit.js';
const t = (zh, en) => (document.documentElement.lang === 'zh' ? zh : en);
const items = [
  { id: 'sun', label: t('太阳', 'Sun') },
  { id: 'cloud', label: t('云朵', 'Clouds') },
  { id: 'birds', label: t('飞鸟', 'Birds') },
  { id: 'boat', label: t('帆船', 'Boat') },
];
const moreLabel = t('更多', 'More');
const shown = reactive({ sun: true, cloud: true, birds: true, boat: true });
const size = ref(320);
const count = ref(items.length);
const open = ref(false);
const row = ref(null);
const measure = ref(null);
const more = ref(null);

function close() {
  if (open.value) {
    open.value = false;
    more.value.focus();
  }
}
function toggle(id) {
  shown[id] = !shown[id];
  close();
}

watchRow(row, measure, async (next) => {
  if (next === count.value) {
    return;
  }
  const active = document.activeElement;
  const id = active.dataset.id;
  const restore = active === more.value || id;
  count.value = next;
  open.value = false;
  if (restore) {
    await nextTick();
    const button = row.value.querySelector('[data-id="' + id + '"]');
    const target =
      button ||
      (next < items.length ? more.value : row.value.children[next - 1]);
    target.focus();
  }
});
</script>

<template>
  <main>
    <header>
      <h1>{{ t('海湾明信片', 'Bay postcard') }}</h1>
      <span>PORTO · 07</span>
    </header>
    <Bay :shown="shown" />
    <label for="size"
      >{{ t('工具栏宽度', 'Toolbar width')
      }}<output>{{ size }} px</output></label
    >
    <section>
      <button id="narrow" @click="size = 210">{{ t('窄', 'Narrow') }}</button>
      <input type="range" id="size" min="210" max="320" v-model.number="size" />
      <button id="wide" @click="size = 320">{{ t('宽', 'Wide') }}</button>
    </section>
    <div
      class="tools"
      :style="{ width: size + 'px' }"
      @keydown.esc="close"
      @focusout="
        !$event.currentTarget.contains($event.relatedTarget) && (open = false)
      "
    >
      <div ref="row" class="row">
        <button
          v-for="item in items.slice(0, count)"
          :key="item.id"
          :data-id="item.id"
          :aria-pressed="shown[item.id]"
          @click="toggle(item.id)"
        >
          {{ item.label }}
        </button>
        <button
          v-show="count < items.length"
          ref="more"
          id="more"
          aria-controls="extra"
          :aria-expanded="open"
          @click="open = !open"
        >
          {{ moreLabel }} {{ open ? '−' : '+' }}
        </button>
      </div>
      <div id="extra" v-show="open">
        <button
          v-for="item in items.slice(count)"
          :key="item.id"
          :data-id="item.id"
          :aria-pressed="shown[item.id]"
          @click="toggle(item.id)"
        >
          {{ item.label }}
        </button>
      </div>
    </div>
    <div class="ruler" ref="measure" aria-hidden="true" inert>
      <button v-for="item in items" :key="item.id" :data-id="item.id">
        {{ item.label }}
      </button>
      <button class="more">{{ moreLabel }} +</button>
    </div>
  </main>
</template>

@@ file Bay.vue vue
<script setup>
defineProps({ shown: Object });
</script>
<template>
  <svg viewBox="0 0 360 192" aria-hidden="true">
    <rect width="360" height="192" fill="#ffd6a1" />
    <circle
      id="sun"
      v-show="shown.sun"
      cx="238"
      cy="72"
      r="43"
      fill="#fc643e"
    />
    <path
      id="cloud"
      v-show="shown.cloud"
      fill="#fff8dc"
      d="M16 50q2-11 21-12a24 24 0 0 1 46-4q25-4 27 16zM265 61q5-10 16-8a16 16 0 0 1 31 0q18-1 21 8z"
    />
    <path
      id="birds"
      v-show="shown.birds"
      d="M127 30q11 0 14 8q5-8 16-8m1 21q8 0 11 6q4-6 12-6"
      stroke="#18384a"
      stroke-width="3"
      fill="none"
      stroke-linecap="round"
    />
    <path fill="#d48961" d="M0 95L62 64l70 34 29-6 48 20 61-21 90-16v58H0Z" />
    <path fill="#20515b" d="M0 73l58 18 40 24H0Zm360-1-46 9-40 21-33 13h119Z" />
    <path fill="#359998" d="M0 114h360v78H0Z" />
    <path fill="#126675" d="M0 152l173 24-53 5 240-19v30H0Z" />
    <path
      stroke="#ffda96"
      stroke-width="3"
      d="M198 120h66m-78 8h52m-18 9h49m-69 9h40m-25 10h44"
    />
    <g id="boat" v-show="shown.boat">
      <path fill="#fff6da" d="M139 66v75H89Zm6 20 30 55h-30Z" />
      <path fill="#163949" d="M81 145h104l-13 12H96Z" />
      <path fill="#ef573d" d="M139 65v-13l-24 6Z" />
      <path stroke="#fcf1cc" stroke-width="2" d="M63 158h83m-46 6h68" />
    </g>
  </svg>
</template>

@@ file main.js javascript
import { createApp } from 'vue';
import App from './App.vue';
createApp(App).mount('#app');

@@ file postcard.css css
body {
  margin: 0;
  background: #e9e6dc;
  color: #153e47;
}

main {
  max-width: 384px;
  margin: auto;
  padding: 14px 12px;
}

header,
label,
section,
.row,
#extra {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

header {
  margin-bottom: 10px;
}

h1 {
  margin: 0;
  font:
    bold 25px Georgia,
    serif;
}

span {
  font-size: 12px;
  letter-spacing: 2px;
  font-weight: 700;
}

svg {
  display: block;
  width: 100%;
  border: 7px solid #fffdf6;
  box-shadow: 0 3px 7px #332b191a;
}

label {
  margin: 16px 0 4px;
  font-size: 14px;
  font-weight: 650;
}

output {
  font: bold 14px monospace;
}

input {
  accent-color: #136462;
  width: 0;
  flex: 1;
  height: 40px;
  margin: 0;
}

button {
  font: 600 14px system-ui;
  min-width: 58px;
  white-space: nowrap;
  flex: none;
  color: inherit;
  border: 1px solid #9baba4;
  background: #fffdf6;
  border-radius: 8px;
  padding: 0 4px;
  height: 44px;
}

button[data-id='boat'] {
  min-width: 94px;
}

section button {
  background: transparent;
}

button[aria-pressed='true'] {
  background: #144e52;
  color: #fff8de;
  box-shadow: inset 0 -4px #f59962;
  border-color: #144e52;
}

button[aria-pressed='false'] {
  text-decoration: line-through;
}

.row button[data-id] {
  flex-grow: 1;
}

button:hover {
  border-color: #bd4518;
}

:focus-visible {
  outline: 3px solid #b03b10;
  outline-offset: 2px;
}

.tools {
  max-width: 100%;
  margin: 10px auto 0;
}

.row {
  justify-content: flex-start;
  background: #d3d6cb;
  border-radius: 8px;
}

#more,
.more {
  width: 70px;
  margin-left: auto;
  background: #fad4a6;
  border-color: #b48560;
}

#extra {
  justify-content: flex-end;
  margin-top: 8px;
}

.ruler {
  display: flex;
  position: absolute;
  visibility: hidden;
  width: 0;
  height: 0;
  overflow: hidden;
}

@@ file index.html html
<div id="app"></div>
