---
{
  "date": "2026-12-24",
  "track": "fe",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Vue 3",
    "Popover",
    "ResizeObserver",
    "CSS positioning"
  ],
  "sources": [
    {
      "title": "platformOS common-styling #193 · Popover flips to where there is room, arrow follows it",
      "url": "https://github.com/Platform-OS/pos-modules/pull/193",
      "date": "2026-12-21",
      "accessed": "2026-12-23",
      "status": "Merged on December 21 UTC. The patch uses viewport placement with CSS anchors and detects the side for the arrow. This example uses a fictional observation journal and measures two fixed markers inside a bounded scene with Vue. It assumes room on at least one vertical side.",
      "version": "1.44.0"
    }
  ],
  "zh": {
    "title": "星空手记移到画面内，箭头仍要对准标记",
    "summary": "读流星观测手记时，靠近边角的卡片容易被裁掉。把卡片移回画面时，还得让人一眼看出它属于哪道亮光。\n点夜空左上方的 A，再点右下方的 B，最后再点一次 B。\n\nA 下方出现完整的 21:10 手记，箭头从卡片上沿偏左处指向 A。\nA 的手记消失，22:35 的手记完整显示在 B 上方。箭头从卡片下沿偏右处指向 B，标记仍能点到。\n再点 B 收起卡片，两个标记都回到未选中状态。",
    "focus": "在插图局部坐标系中按实际卡片高度翻转，再按限位后的卡片左边缘计算箭头偏移。只翻转卡片会令箭头偏离边角标记。",
    "result": "21:10 的卡片在 A 下方，22:35 的卡片在 B 上方。箭头对齐标记中心，再点 B 收起。",
    "reason": ""
  },
  "en": {
    "title": "Keep the arrow on its marker when a sky note shifts inward",
    "summary": "Notes near the corners of a meteor journal can be clipped. Keep each note inside the sky illustration while making it clear which streak it describes.\nSelect A at the top left, then B at the bottom right. Select B again.\n\nThe entire 21:10 note appears below A. Its arrow points up at A from the left part of the top edge.\nThe first note disappears. The entire 22:35 note sits above B, with an arrow pointing down at B from the right part of the bottom edge. B stays within reach.\nSelect B again to close the note and leave both markers unselected.",
    "focus": "Flip by measured height in scene coordinates, then offset the arrow from the clamped left edge. Flipping alone leaves a centered arrow pointing past a corner marker.",
    "result": "The 21:10 note sits below A and the 22:35 note above B. Each arrow aligns with its marker center. Selecting B again closes the note.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "vue",
  "entry": "index.html",
  "environment": "Chrome 159.0.8154.113 · macOS arm64 · Vue 3.5.47",
  "checks": [
    {
      "selector": "button[aria-expanded=true]",
      "count": 0
    },
    {
      "selector": "aside:visible",
      "count": 0
    },
    {
      "selector": "aside[data-side]",
      "count": 0
    },
    {
      "selector": "#A",
      "click": true
    },
    {
      "selector": "button[aria-expanded=true]",
      "count": 1
    },
    {
      "selector": "#A[aria-expanded=true]",
      "count": 1
    },
    {
      "selector": "aside",
      "count": 1
    },
    {
      "selector": "aside[data-side=below]:visible",
      "count": 1
    },
    {
      "selector": "aside strong",
      "text": "21:10"
    },
    {
      "selector": "#B",
      "click": true
    },
    {
      "selector": "button[aria-expanded=true]",
      "count": 1
    },
    {
      "selector": "#B[aria-expanded=true]",
      "count": 1
    },
    {
      "selector": "aside",
      "count": 1
    },
    {
      "selector": "aside[data-side=above]:visible",
      "count": 1
    },
    {
      "selector": "aside strong",
      "text": "22:35"
    },
    {
      "selector": "#B",
      "click": true
    },
    {
      "selector": "button[aria-expanded=true]",
      "count": 0
    },
    {
      "selector": "aside:visible",
      "count": 0
    },
    {
      "selector": "aside[data-side]",
      "count": 0
    },
    {
      "selector": "#A",
      "click": true
    },
    {
      "selector": "button[aria-expanded=true]",
      "count": 1
    },
    {
      "selector": "#A[aria-expanded=true]",
      "count": 1
    },
    {
      "selector": "aside",
      "count": 1
    },
    {
      "selector": "aside[data-side=below]:visible",
      "count": 1
    },
    {
      "selector": "aside strong",
      "text": "21:10"
    },
    {
      "selector": "#A",
      "click": true
    },
    {
      "selector": "button[aria-expanded=true]",
      "count": 0
    },
    {
      "selector": "aside:visible",
      "count": 0
    },
    {
      "selector": "aside[data-side]",
      "count": 0
    }
  ],
  "output": "",
  "excerpts": {
    "App.vue:1-144": "f12b55d391e7fa2d",
    "place.js:1-20": "37a72ad90d395338"
  }
}
---

@@ zh solution
### 代码
{{code:place.js:1-20}}
{{code:App.vue:1-144}}

@@ en solution
### Code
{{code:place.js:1-20}}
{{code:App.vue:1-144}}

@@ file place.js javascript
export function place(sky, pin, card) {
  const margin = 12;
  const gap = 21;
  const x = pin.left + pin.width / 2 - sky.left;
  const below = pin.bottom - sky.top + gap;
  // [zh] 这两枚标记各有一侧能放下整张卡片。下方空间不足时，把卡片底边贴近标记上方。
  // [en] Each marker has room on at least one side. If the card won't fit below, place its bottom edge above the marker.
  const above = below + card.height > sky.height - margin;
  const top = above ? pin.top - sky.top - gap - card.height : below;
  // [zh] 卡片受左右边界限制。用标记中心减去最终左边距，才能得到箭头在卡片内的位置。
  // [en] Clamp the card to the scene first. Subtract its final left edge from the marker center to position the arrow inside it.
  const left = Math.max(
    margin,
    Math.min(x - card.width / 2, sky.width - margin - card.width),
  );
  return {
    side: above ? 'above' : 'below',
    style: { left: left + 'px', top: top + 'px', '--tip': x - left + 'px' },
  };
}

@@ file App.vue vue
<template>
  <main @keydown.esc="close">
    <header>
      <span>OBS.　/　07</span>
      <h1>{{ t('流星观测手记', 'Meteor journal') }}</h1>
    </header>
    <section
      ref="sky"
      :aria-label="t('夜空标注', 'Night sky notes')"
      @click.self="close"
    >
      <svg viewBox="0 0 600 360" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="tail" x2="100%" y2="100%">
            <stop stop-color="white" stop-opacity="0" />
            <stop offset="1" stop-color="#fff8c7" />
          </linearGradient>
        </defs>
        <circle
          v-for="i in 160"
          :key="i"
          :cx="(i * 137) % 600"
          :cy="(i * i * 29 + i * 13) % 347"
          :r="i % 5 === 0 ? 1.6 : 0.8"
          fill="#e8f6ff"
        />
        <path
          d="M84 62 L262 132 L260 135 Z M302 114 L508 266 L505 267 Z"
          fill="url(#tail)"
        />
        <path
          d="M0 272 L102 208 L167 251 L212 230 L344 305 L410 274 L600 327 V360 H0Z"
          fill="#353852"
        />
        <path
          d="M0 310 L146 268 L248 312 L313 298 L412 329 L600 304 V360 H0Z"
          fill="#151d33"
        />
      </svg>
      <button
        v-for="note in notes"
        :key="note.id"
        :id="note.id"
        :aria-expanded="selected === note"
        :aria-describedby="selected === note ? 'detail' : undefined"
        @click="toggle(note, $event.currentTarget)"
      >
        {{ note.id }}
      </button>
      <aside
        v-show="selected"
        id="detail"
        ref="card"
        :data-side="layout?.side"
        :style="layout?.style"
        aria-live="polite"
      >
        <strong>{{ selected?.id }}　{{ selected?.time }}</strong>
        <p>{{ selected?.text }}</p>
        <i aria-hidden="true"></i>
      </aside>
    </section>
    <footer>
      {{
        t(
          '点标记读手记，再点一次收起',
          'Select a marker to read it. Select again to close.',
        )
      }}
    </footer>
  </main>
</template>

<script setup>
import { ref, shallowRef, nextTick, onUnmounted } from 'vue';
import { place } from './place.js';

const t = (zh, en) => (document.documentElement.lang === 'zh' ? zh : en);
const notes = [
  {
    id: 'A',
    time: '21:10',
    text: t('第一道亮光划过山顶。', 'The first streak crossed the peak.'),
  },
  {
    id: 'B',
    time: '22:35',
    text: t(
      '第二颗流星落向山脊，尾迹在夜空中多留了一会儿。',
      'The second meteor dipped toward the ridge. Its trail lingered in the sky.',
    ),
  },
];
const sky = ref(null);
const card = ref(null);
const selected = shallowRef(null);
const layout = ref(null);
let anchor;

function measure() {
  if (!card.value || !anchor) {
    return;
  }
  layout.value = place(
    sky.value.getBoundingClientRect(),
    anchor.getBoundingClientRect(),
    card.value.getBoundingClientRect(),
  );
}

// [zh] 换标记会改变文字行数，分栏也会改变画布宽度。两处尺寸变化都要重新定位。
// [en] Switching notes can change the line count. Changing panes can resize the sky. Observe both boxes.
const observer = new ResizeObserver(measure);
onUnmounted(() => observer.disconnect());

function close() {
  observer.disconnect();
  selected.value = null;
  layout.value = null;
  anchor?.focus({ preventScroll: true });
  anchor = null;
}

async function toggle(note, button) {
  if (selected.value === note) {
    close();
    return;
  }
  observer.disconnect();
  anchor = button;
  anchor.focus({ preventScroll: true });
  selected.value = note;
  // [zh] 先隐藏旧位置，等新文字排版后再显示，避免短暂指错标记。
  // [en] Hide the old position until the new text has a size so the arrow never flashes at the previous marker.
  layout.value = null;
  await nextTick();
  if (!card.value) {
    return;
  }
  observer.observe(sky.value);
  observer.observe(card.value);
  measure();
}
</script>

@@ file main.js javascript
import { createApp } from 'vue';
import App from './App.vue';
createApp(App).mount('#app');

@@ file index.html html
<div id="app"></div>

@@ file night.css css
body {
  margin: 0;
  background: #10182d;
  color: #f4f3fe;
  font: 16px system-ui;
}

main {
  max-width: 760px;
  margin: auto;
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px;
}

span {
  order: 1;
  color: #ffd98a;
  font: 600 13px monospace;
}

h1 {
  margin: 0;
  font:
    italic 700 clamp(23px, 5vw, 31px) Georgia,
    serif;
}

section {
  position: relative;
  height: 340px;
  overflow: hidden;
  background:
    radial-gradient(ellipse at 25% 98%, #cd848c, transparent 48%),
    linear-gradient(170deg, #101b3d, #324574 59%, #8c7192);
}

svg {
  width: 100%;
  height: 100%;
  pointer-events: none;
}

button {
  position: absolute;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 2px solid #ffdb91;
  background: #10182d;
  color: #ffdb91;
  font: 700 18px monospace;
  transform: translate(-50%, -50%);
  box-shadow: 0 0 0 6px #ffdb9126;
}

#A {
  left: 12%;
  top: 16%;
}

#B {
  left: 88%;
  top: 80%;
}

button:hover {
  background: #413853;
}

button[aria-expanded='true'] {
  background: #ffdb91;
  color: #10182d;
  box-shadow:
    0 0 0 5px #10182d,
    0 0 0 6px #ffdb91;
}

button:focus-visible {
  outline: 3px solid white;
  outline-offset: 5px;
}

aside {
  position: absolute;
  visibility: hidden;
  width: min(238px, 100% - 24px);
  padding: 14px 17px;
  border-radius: 12px;
  background: #fff6df;
  color: #151d33;
  box-shadow: 0 10px 35px #0e112755;
}

aside[data-side] {
  visibility: visible;
}

strong {
  font: 700 15px monospace;
  color: #873f25;
}

p {
  margin: 5px 0 0;
  font: 15px/1.45 system-ui;
}

i {
  position: absolute;
  left: var(--tip);
  width: 14px;
  height: 14px;
  background: inherit;
  transform: translateX(-50%) rotate(45deg);
}

[data-side='above'] i {
  bottom: -7px;
}

[data-side='below'] i {
  top: -7px;
}

footer {
  padding: 15px 18px;
  color: #c3cdee;
  font-size: 14px;
}
