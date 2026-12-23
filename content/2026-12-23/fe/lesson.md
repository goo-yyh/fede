---
{
  "date": "2026-12-23",
  "track": "fe",
  "revision": 2,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Vue 3",
    "ScrollSpy",
    "ResizeObserver",
    "aria-current"
  ],
  "sources": [
    {
      "title": "Treemand #627 · Docs: scroll-spy outline and a mobile On this page menu",
      "url": "https://github.com/aallbrig/treemand/pull/627",
      "date": "2026-12-20",
      "accessed": "2026-12-22",
      "status": "Merged December 20 UTC. The documentation outline tracks headings and selects the last visible section at page bottom. The concert, panel geometry, one-pixel tolerance and Vue implementation are original to this example."
    }
  ],
  "zh": {
    "title": "曲目表滚到底，让目录跟到返场",
    "summary": "翻看音乐会曲目表时，返场只有一首歌，标题怎么滚也到不了列表顶端。请让上方目录始终标出正在看的场次。\n打开「海岸爵士夜」，点「下半场」，在曲目表里向下滚到刚看见「返场」标题，再滚到底。往回滚几行，最后点「上半场」。\n\n「下半场」标题先贴住列表上沿。刚看到「返场」标题时，目录仍标出「下半场」。\n滚到底时能看到完整的《天光》和时长 03:12，尽管「返场」标题还在列表下半部，目录已切到「返场」。\n往回滚几行，标记回到「下半场」。点「上半场」后，《夜航》回到第一首，目录也只标出「上半场」。",
    "focus": "以独立滚动区上沿判断阅读段落，到底时优先选末段。区分短末段刚进入视野与滚动已经触底。",
    "result": "返场标题刚出现时仍标出下半场，触底才切到返场。回滚和点击均能恢复对应场次。",
    "reason": ""
  },
  "en": {
    "title": "Highlight the encore at the bottom of the program",
    "summary": "The encore has just one song, so its heading can never reach the top of the concert program. Keep the current set marked in the navigation above it.\nIn Coast Jazz Night, choose Set two. Scroll down inside the program until the Encore heading appears, then scroll to the bottom. Scroll back a few rows and choose Set one.\n\nThe Set two heading starts at the top of the list. When Encore first comes into view, Set two stays marked.\nAt the bottom, First Light and its duration of 03:12 are fully visible. Encore is now marked even though its heading is still in the lower half of the list.\nScroll back a few rows and the marker returns to Set two. Choose Set one to bring Night Passage back to the top of the track list and mark only Set one.",
    "focus": "Track the section at the top of a nested scroller, giving the final section priority at the bottom. Distinguish a glimpse of a short closing section from reaching the end.",
    "result": "Set two stays marked until the bottom, where Encore takes over. Scrolling back and choosing an earlier set restore the corresponding markers.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "vue",
  "entry": "index.html",
  "environment": "Chrome 159.0.8154.113 · macOS arm64 · Vue 3.5.47",
  "checks": [
    {
      "selector": "nav [aria-current]",
      "count": 1
    },
    {
      "selector": "#go-first[aria-current=\"location\"]:visible",
      "count": 1
    },
    {
      "selector": "#go-second",
      "click": true
    },
    {
      "selector": "nav [aria-current]",
      "count": 1
    },
    {
      "selector": "#go-second[aria-current=\"location\"]:visible",
      "count": 1
    },
    {
      "selector": "#go-encore",
      "click": true
    },
    {
      "selector": "nav [aria-current]",
      "count": 1
    },
    {
      "selector": "#go-encore[aria-current=\"location\"]:visible",
      "count": 1
    },
    {
      "selector": "#go-second",
      "click": true
    },
    {
      "selector": "nav [aria-current]",
      "count": 1
    },
    {
      "selector": "#go-second[aria-current=\"location\"]:visible",
      "count": 1
    },
    {
      "selector": "#go-first",
      "click": true
    },
    {
      "selector": "nav [aria-current]",
      "count": 1
    },
    {
      "selector": "#go-first[aria-current=\"location\"]:visible",
      "count": 1
    },
    {
      "selector": "#go-encore",
      "click": true
    },
    {
      "selector": "nav [aria-current]",
      "count": 1
    },
    {
      "selector": "#go-encore[aria-current=\"location\"]:visible",
      "count": 1
    },
    {
      "selector": "#go-first",
      "click": true
    },
    {
      "selector": "nav [aria-current]",
      "count": 1
    },
    {
      "selector": "#go-first[aria-current=\"location\"]:visible",
      "count": 1
    },
    {
      "selector": "#encore li",
      "count": 1
    },
    {
      "selector": "#encore small",
      "text": "03:12"
    }
  ],
  "output": "",
  "excerpts": {
    "App.vue:1-54": "4b8ed3f427be92fd",
    "program.js:1-31": "52c7c5d65baa5244",
    "reader.js:1-46": "a3ab1ed5dc9c8e66"
  }
}
---

@@ zh solution
### 代码
{{code:reader.js:1-46}}
{{code:App.vue:1-54}}
{{code:program.js:1-31}}

@@ en solution
### Code
{{code:reader.js:1-46}}
{{code:App.vue:1-54}}
{{code:program.js:1-31}}

@@ file App.vue vue
<template>
  <main>
    <header>
      <small>STEREO　 /　 VOL. 08</small>
      <h1>{{ t('海岸爵士夜', 'Coast Jazz Night') }}</h1>
    </header>

    <nav :aria-label="t('场次', 'Sets')">
      <button
        v-for="set in sets"
        :key="set.id"
        :id="'go-' + set.id"
        :aria-controls="set.id"
        :aria-current="current === set.id ? 'location' : undefined"
        @click="jump(set.id)"
      >
        {{ set.label }}
      </button>
    </nav>

    <article
      ref="panel"
      tabindex="0"
      :aria-label="t('曲目表', 'Program')"
      @scroll="sync"
    >
      <section v-for="(set, index) in sets" :key="set.id" :id="set.id">
        <h2>
          <span>{{ String(index + 1).padStart(2, '0') }}</span>
          {{ set.label }}
        </h2>
        <ol>
          <li v-for="[name, time] in set.tracks" :key="name">
            {{ name }}
            <small>{{ time }}</small>
          </li>
        </ol>
      </section>
    </article>

    <footer>{{ hint }}</footer>
  </main>
</template>

<script setup>
import { sets, t } from './program.js';
import { useContents } from './reader.js';

const { panel, current, sync, jump } = useContents(sets);
const hint = t(
  '在曲目表内滚动，或选择上方场次',
  'Scroll the program or choose a set above',
);
</script>

<style>
body {
  margin: 0;
  color: #19203c;
  background: #f9f1df;
  font: 16px system-ui;
}

main {
  max-width: 680px;
  margin: auto;
}

header {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  padding: 16px 20px 18px;
  background: #1c2244;
  color: #ffedc2;
}

header::after {
  content: '';
  position: absolute;
  width: 190px;
  height: 190px;
  top: -39px;
  right: -15px;
  border-radius: 50%;
  z-index: -1;
  background:
    radial-gradient(circle, #1c2244 3px, #ff9466 4px 32px, transparent 33px),
    repeating-radial-gradient(circle, #434982 0 2px, #272e5c 3px 6px);
}

header small {
  letter-spacing: 2px;
  color: #ffac83;
}

h1 {
  margin: 6px 0 0;
  font:
    italic bold clamp(25px, 6.5vw, 40px) Georgia,
    serif;
}

nav {
  display: flex;
  background: #1c2244;
}

button {
  flex: 1;
  min-height: 46px;
  border: 0;
  color: #fff2d7;
  background: transparent;
  font: 600 15px system-ui;
}

button:hover {
  background: #39406d;
}

button[aria-current] {
  color: #1c2244;
  background: #ffac83;
  box-shadow: inset 0 -4px #ac3818;
}

button:focus-visible,
article:focus-visible {
  outline: 3px solid #178c85;
  outline-offset: -4px;
}

article {
  position: relative;
  height: 272px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-color: #99432a #f9f1df;
}

section {
  padding: 0 20px 12px;
}

h2,
li {
  display: flex;
  align-items: center;
  min-height: 44px;
}

h2 {
  margin: 0;
  gap: 12px;
  font-size: 17px;
  border-bottom: 2px solid;
}

span {
  color: #a13820;
  font:
    italic bold 22px Georgia,
    serif;
}

ol {
  margin: 0;
  padding: 0;
}

li {
  justify-content: space-between;
  border-bottom: 1px dotted #b9ad97;
  gap: 12px;
}

small {
  font: 600 13px monospace;
}

li small {
  color: #57526a;
}

footer {
  padding: 12px 20px;
  font-size: 13px;
  color: #514756;
  border-top: 1px solid #c1b49f;
}

@media (max-width: 480px) {
  header::after {
    right: -65px;
  }
}
</style>

@@ file reader.js javascript
import { ref, onMounted, onUnmounted } from 'vue';

export function useContents(sets) {
  const panel = ref(null);
  const current = ref(sets[0].id);
  let observer;

  function sync() {
    const box = panel.value;
    const sections = [...box.querySelectorAll('section')];
    const limit = box.scrollHeight - box.clientHeight;
    // [zh] 返场只有一首，标题到不了顶。留出一像素舍入误差，整页放得下时仍从第一段读起。
    // [en] A one-song encore cannot reach the top. Allow one pixel for rounding and keep the first set when everything fits.
    if (limit > 0 && box.scrollTop >= limit - 1) {
      current.value = sections.at(-1).id;
      return;
    }
    // [zh] 只看越过阅读区上沿的标题。下一段刚露头时，读者还在看上一段。
    // [en] Track headings past the panel's top edge. A glimpse of the next set does not make it current.
    const edge = box.getBoundingClientRect().top + box.clientTop;
    const active = sections.findLast(
      (section) => section.getBoundingClientRect().top <= edge + 1,
    );
    current.value = active?.id ?? sets[0].id;
  }

  function jump(id) {
    const box = panel.value;
    const target = box.querySelector('#' + id);
    // [zh] 只滚动曲目表，浏览器会把目标位置限制在可滚范围内。点击和手动滚动共用同一判断。
    // [en] Scroll only the program. The browser clamps the offset, and both clicks and manual scrolling use the same rule.
    box.scrollTop = target.offsetTop;
    sync();
  }

  onMounted(() => {
    observer = new ResizeObserver(sync);
    observer.observe(panel.value);
    for (const section of panel.value.querySelectorAll('section')) {
      observer.observe(section);
    }
    sync();
  });
  onUnmounted(() => observer.disconnect());
  return { panel, current, sync, jump };
}

@@ file program.js javascript
export const t = (zh, en) => (document.documentElement.lang === 'zh' ? zh : en);

export const sets = [
  {
    id: 'first',
    label: t('上半场', 'Set one'),
    tracks: [
      [t('夜航', 'Night Passage'), '04:32'],
      [t('玻璃站台', 'Glass Platform'), '06:08'],
      [t('蓝调信号', 'Blue Signal'), '05:26'],
      [t('慢车', 'Local Train'), '07:15'],
      [t('山口', 'The Pass'), '03:54'],
    ],
  },
  {
    id: 'second',
    label: t('下半场', 'Set two'),
    tracks: [
      [t('潮声', 'Undertow'), '05:17'],
      [t('南风', 'South Wind'), '04:22'],
      [t('朱红月亮', 'Vermilion Moon'), '06:43'],
      [t('雨线', 'Rain Lines'), '04:19'],
      [t('最后一班渡轮', 'Last Ferry'), '08:01'],
    ],
  },
  {
    id: 'encore',
    label: t('返场', 'Encore'),
    tracks: [[t('天光', 'First Light'), '03:12']],
  },
];

@@ file main.js javascript
import { createApp } from 'vue';
import App from './App.vue';

createApp(App).mount('#app');

@@ file index.html html
<div id="app"></div>
