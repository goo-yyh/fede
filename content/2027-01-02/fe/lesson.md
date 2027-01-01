---
{
  "date": "2027-01-02",
  "track": "fe",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Vue",
    "Intl.Segmenter",
    "ResizeObserver",
    "Text measurement"
  ],
  "sources": [
    {
      "title": "Vellum #4466 · Truncate presence names at grapheme boundaries",
      "url": "https://github.com/tae2089/vellum/pull/4466",
      "date": "2026-12-30",
      "accessed": "2027-01-01",
      "status": "Merged into main Dec 30 UTC. Presence names respect grapheme boundaries within a UTF-16 budget where Intl.Segmenter is available. No release inferred. Here two fixed illustration names use measured browser widths and reserved suffixes."
    },
    {
      "title": "raktar-code #891 · Grapheme width truncation",
      "url": "https://github.com/Kiriketsuki/raktar-code/pull/891",
      "date": "2026-12-29",
      "accessed": "2027-01-01",
      "status": "Merged into main Dec 29 UTC. The upstream operation preview searches grapheme endpoints by width using binary search. This independent Vue demo scans short candidates longest first. It makes no performance claim."
    }
  ],
  "zh": {
    "title": "收窄文件名列，保留画作编号和完整表情",
    "summary": "画师要从两幅同名系列画里选出夜景。文件名只差末尾的编号，直接截掉尾部就分不清了。请在中间省略文字，别把画家表情拆开。\n初始选中 Summit👩🏽‍🎨-Study-01.jpg。把「文件名列宽」滑块从最右拖到最左，点末尾为 -02.jpg 的一行，再点「展开」。\n\n拖动时，两行始终分别以 -01.jpg 和 -02.jpg 结尾。👩🏽‍🎨 要么完整显示，要么整个省去。\n拖到 100 px 时两行都有省略号。选中第二行后，对勾移到这一行，预览从日景变成月夜，下方显示完整的 Summit👩🏽‍🎨-Study-02.jpg。\n展开到 260 px 后两行都恢复全名，夜景仍被选中。",
    "focus": "把短文件名按字素簇分段，连同省略号与编号逐个实测候选宽度。缩到肤色或连接符附近也不能切开表情，选择始终绑定完整文件。",
    "result": "100 px 时两行省略中段并保留编号，选中 02 后展开到 260 px，完整文件名和夜景一致。",
    "reason": ""
  },
  "en": {
    "title": "Keep artwork numbers and whole emoji in a narrow file list",
    "summary": "An artist needs the night scene from a pair of studies. Their filenames differ only by the number near the end. Shorten the middle without splitting the artist emoji.\nSummit👩🏽‍🎨-Study-01.jpg starts selected. Drag the Name column slider from the far right to the far left, choose the row ending in -02.jpg, then click Expand.\n\nThe rows keep their -01.jpg and -02.jpg endings throughout the drag. Show all of 👩🏽‍🎨 or none of it.\nAt 100 px both names have an ellipsis. Choosing the second row moves the check mark there, replaces daylight with moonlight and shows Summit👩🏽‍🎨-Study-02.jpg in full below the picture.\nAt 260 px both names are complete again and the night scene stays selected.",
    "focus": "Measure complete candidates including the ellipsis and suffix at grapheme boundaries. A cut near a skin tone modifier or joiner must preserve the whole cluster. Selection retains the original file identity.",
    "result": "At 100 px both labels retain their numbers with a middle ellipsis. After choosing 02 and expanding to 260 px, the full names return with the moonlit scene selected.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "vue",
  "entry": "index.html",
  "environment": "Chrome 159 · Vue 3.5.47 · macOS arm64",
  "checks": [
    {
      "selector": ".name:visible",
      "count": 2
    },
    {
      "selector": "section button:first-child .name",
      "text": "Summit👩🏽‍🎨-Study-01.jpg"
    },
    {
      "selector": "section button:last-child .name",
      "text": "Summit👩🏽‍🎨-Study-02.jpg"
    },
    {
      "selector": "#narrow",
      "click": true
    },
    {
      "selector": "section button:first-child .name",
      "text": "…-01.jpg"
    },
    {
      "selector": "section button:last-child .name",
      "text": "…-02.jpg"
    },
    {
      "selector": "section button:last-child",
      "click": true
    },
    {
      "selector": "section button[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": "svg g:visible",
      "count": 1
    },
    {
      "selector": "figcaption",
      "text": "Summit👩🏽‍🎨-Study-02.jpg"
    },
    {
      "selector": "#wide",
      "click": true
    },
    {
      "selector": "section button:last-child[aria-pressed=true] .name",
      "text": "Summit👩🏽‍🎨-Study-02.jpg"
    },
    {
      "selector": "section button:first-child",
      "click": true
    },
    {
      "selector": "svg g:visible",
      "count": 0
    },
    {
      "selector": "figcaption",
      "text": "Summit👩🏽‍🎨-Study-01.jpg"
    }
  ],
  "output": "",
  "excerpts": {
    "App.vue:1-47": "8714dd485e949ec0",
    "FitName.vue:1-61": "4a9ceed5d6e16b50",
    "Mountain.vue:1-36": "c8ab9a419dd99ca0",
    "main.js:1-3": "870d9a52c89bb42f",
    "style.css:1-120": "2552397c86a32957"
  }
}
---

@@ zh solution
### 代码
{{code:FitName.vue:1-61}}
{{code:App.vue:1-47}}
{{code:Mountain.vue:1-36}}
{{code:style.css:1-120}}
{{code:main.js:1-3}}

@@ en solution
### Code
{{code:FitName.vue:1-61}}
{{code:App.vue:1-47}}
{{code:Mountain.vue:1-36}}
{{code:style.css:1-120}}
{{code:main.js:1-3}}

@@ file FitName.vue vue
<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
const props = defineProps({ stem: String, tail: String });
const split = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const parts = Array.from(split.segment(props.stem), (s) => s.segment);
const full = props.stem + props.tail;
// [zh] 先试原名，再从长到短试排。每次只撤下一个完整字素。
// [en] Try the full name first, then drop one grapheme at a time.
const options = [full];
while (parts.length) {
  parts.pop();
  options.push(parts.join('') + '…' + props.tail);
}
const cell = ref(null);
const samples = ref(null);
const shown = ref(full);
const observer = new ResizeObserver(() => {
  const width = cell.value.getBoundingClientRect().width;
  // [zh] 连同省略号与编号一起量，字体不同也不用估算字宽。
  // [en] Measure each label with its ellipsis and suffix.
  for (const span of samples.value.children) {
    if (span.getBoundingClientRect().width <= width) {
      shown.value = span.textContent;
      return;
    }
  }
  shown.value = props.tail;
});
onMounted(() => {
  observer.observe(cell.value);
  observer.observe(samples.value);
});
onUnmounted(() => observer.disconnect());
</script>
<template>
  <span ref="cell" class="cell">
    <span class="name">{{ shown }}</span>
    <span ref="samples" class="samples" aria-hidden="true">
      <span v-for="option in options" :key="option">{{ option }}</span>
    </span>
  </span>
</template>
<style>
.cell {
  position: relative;
  height: 26px;
  line-height: 26px;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
}

.samples {
  position: absolute;
  left: 0;
  top: 0;
  visibility: hidden;
  display: flex;
  width: max-content;
}
</style>

@@ file App.vue vue
<script setup>
import { ref } from 'vue';
import FitName from './FitName.vue';
import Mountain from './Mountain.vue';
const zh = document.documentElement.lang === 'zh';
const stem = 'Summit👩🏽‍🎨-Study';
const tails = ['-01.jpg', '-02.jpg'];
const selected = ref(tails[0]);
const width = ref(260);
</script>
<template>
  <main>
    <header>
      <h1>{{ zh ? '雪峰画册' : 'Alpine studies' }}</h1>
      <span>{{ zh ? '2 幅' : '2 files' }}</span>
    </header>
    <figure>
      <Mountain :night="selected === tails[1]" />
      <figcaption aria-live="polite">{{ stem + selected }}</figcaption>
    </figure>
    <label for="size">
      {{ zh ? '文件名列宽' : 'Name column' }}
      <output>{{ width }} px</output>
    </label>
    <input id="size" type="range" min="100" max="260" v-model.number="width" />
    <section :style="{ '--name': width + 'px' }">
      <button
        v-for="tail in tails"
        :key="tail"
        :aria-label="stem + tail"
        :aria-pressed="selected === tail"
        @click="selected = tail"
      >
        <FitName :stem="stem" :tail="tail" />
        <span aria-hidden="true">{{ selected === tail ? '✓' : '○' }}</span>
      </button>
    </section>
    <footer>
      <button id="narrow" @click="width = 100">
        {{ zh ? '收窄' : 'Narrow' }}
      </button>
      <button id="wide" @click="width = 260">
        {{ zh ? '展开' : 'Expand' }}
      </button>
    </footer>
  </main>
</template>

@@ file Mountain.vue vue
<script setup>
defineProps({ night: Boolean });
</script>
<template>
  <svg viewBox="0 0 360 110" aria-hidden="true">
    <rect width="360" height="110" :fill="night ? '#233657' : '#ffad79'" />
    <circle :cx="night ? 69 : 270" cy="36" r="21" fill="#fff4bf" />
    <g v-show="night" fill="#fff">
      <circle cx="78" cy="31" r="19" fill="#233657" />
      <circle
        v-for="n in 21"
        :key="n"
        :cx="(n * 71) % 350"
        :cy="(n * 37) % 52"
        r="1"
      />
    </g>
    <path
      d="M0 48 60 75 104 56 142 88 288 39 360 77V110H0Z"
      :fill="night ? '#485186' : '#dc7060'"
    />
    <path
      d="M0 108 85 71 106 78 177 12 222 56 241 52 317 110Z"
      fill="#fff6df"
    />
    <path
      d="M177 12 156 60 175 48 196 90 210 78 264 110H0L83 77 111 90 137 62 141 73Z"
      fill="#415975"
    />
    <path d="M0 77 96 100 132 91 198 110 360 62V110H0Z" fill="#142c40" />
    <path
      d="M287 94 297 54 307 94 M310 90 318 63 326 90 M27 88 36 50 45 88"
      fill="#142c40"
    />
  </svg>
</template>

@@ file style.css css
body {
  margin: 0;
  color: #192f44;
  background: #f7f5ed;
}

main {
  width: min(100% - 28px, 340px);
  margin: 12px auto;
}

header,
label,
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

h1 {
  font-size: 21px;
  letter-spacing: -0.5px;
  margin: 0;
}

header span,
output {
  font: 600 13px monospace;
  color: #395972;
}

figure {
  margin: 8px 0 12px;
  background: #142c40;
  border-radius: 10px;
  overflow: hidden;
}

svg {
  display: block;
  width: 100%;
}

figcaption {
  color: #fff;
  padding: 0 12px 8px;
  font-size: 14px;
  text-align: center;
}

label {
  font-size: 14px;
  font-weight: 600;
}

input {
  width: 100%;
  margin: 0;
  height: 36px;
  accent-color: #106865;
  cursor: ew-resize;
}

section {
  width: max-content;
  max-width: 100%;
  border-right: 2px dashed #9baca9;
  padding-right: 6px;
}

button {
  min-height: 44px;
  border: 0;
  color: inherit;
  font: 500 15px system-ui;
  border-radius: 8px;
  background: #e6e9e4;
}

section button {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, var(--name)) 26px;
  padding: 0 10px;
  width: 100%;
  text-align: left;
  margin-bottom: 4px;
}

section button > span:last-child {
  text-align: right;
  font-weight: bold;
}

button[aria-pressed='true'] {
  background: #11625e;
  color: white;
}

button:hover {
  box-shadow: inset 0 0 0 2px #e2844e;
}

:focus-visible {
  outline: 3px solid #bd5012;
  outline-offset: 1px;
}

footer {
  margin-top: 10px;
  gap: 8px;
}

footer button {
  flex: 1;
  background: #fff;
  border: 1px solid #bcc9c6;
  font-size: 14px;
  font-weight: 600;
}

@@ file main.js javascript
import { createApp } from 'vue';
import App from './App.vue';
createApp(App).mount('#app');

@@ file index.html html
<div id="app"></div>
