---
{
  "date": "2026-12-17",
  "track": "fe",
  "revision": 9,
  "types": [
    "底层原理",
    "工程实现"
  ],
  "tags": [
    "ReadableStream",
    "Vue"
  ],
  "sources": [
    {
      "title": "Web.dev · September 2026",
      "url": "https://web.dev/blog/web-platform-09-2026",
      "date": "2026-10-02",
      "accessed": "2026-12-17",
      "status": "stable"
    },
    {
      "title": "WHATWG Streams · asynchronous iteration",
      "url": "https://streams.spec.whatwg.org/#rs-asynciterator",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "stable"
    }
  ],
  "zh": {
    "title": "让第二个读者接着读取 ReadableStream",
    "summary": "一个 ReadableStream 依次收到 A 和 B，第一个读者读到 A 就退出异步迭代，第二个读者却读不到 B。提供「默认」和「保留」两种模式，对比第二个读者接手同一条流时的状态和读取结果。\n\n两种模式下，第一个读者读到 A 并退出后，锁都已释放。\n点「默认」，取消次数为 1，第二个读者看到流已结束。\n点「保留」，取消次数为 0，第二个读者读到 B。",
    "focus": "读锁释放与底层取消是两个独立信号。",
    "result": "默认退出后流结束，启用 preventCancel 后读到 B。",
    "reason": ""
  },
  "en": {
    "title": "Handing off a ReadableStream to another reader",
    "summary": "A ReadableStream queues A and B, but when the first reader exits its asynchronous loop after A, the second reader loses B. Add Default and Preserve modes to compare what happens when another reader takes over the same stream.\n\nIn both modes, the lock is released when the first reader exits after A.\nClick Default to see 1 cancellation and an end-of-stream result for the second reader.\nClick Preserve to see 0 cancellations and B for the second reader.",
    "focus": "Track lock release and source cancellation separately.",
    "result": "Default iteration ends the stream. With preventCancel the next reader receives B.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "vue",
  "entry": "index.html",
  "environment": "Chrome 159 · Vue 3.5.47",
  "checks": [
    {
      "selector": "#normal",
      "click": true
    },
    {
      "selector": "#result",
      "text": "head=A / locked=false / cancelled=1 / next=done"
    },
    {
      "selector": "#keep",
      "click": true
    },
    {
      "selector": "#result",
      "text": "head=A / locked=false / cancelled=0 / next=B"
    },
    {
      "selector": "#normal",
      "click": true
    },
    {
      "selector": "#result",
      "text": "cancelled=1 / next=done"
    }
  ],
  "output": "",
  "excerpts": {
    "App.vue:1-26": "afaa5e01bc9aacd4",
    "reader.js:13-37": "1fa3f9e1df7a0dfe"
  }
}
---
@@ zh solution
### 代码
{{code:reader.js:13-37}}
{{code:App.vue:1-26}}

@@ en solution
### Code
{{code:reader.js:13-37}}
{{code:App.vue:1-26}}

@@ file index.html html
<div id="app"></div>

@@ file demo.css css
body {
  font: 1rem/1.5 system-ui;
  margin: 1rem;
  color: #18222e;
  background: white;
}

button {
  padding: 0.45rem 0.8rem;
  border: 1px solid #8798b3;
  border-radius: 0.5rem;
  background: #f7faff;
  cursor: pointer;
}

button + button {
  margin-left: 0.4rem;
}

output {
  display: block;
  margin: 0.8rem 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  border-inline-start: 3px solid teal;
  padding-inline-start: 0.8rem;
}

@@ file reader.js javascript
export async function readHead(preventCancel) {
  let cancelled = 0;
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue('A');
      controller.enqueue('B');
    },
    cancel() {
      cancelled++;
    },
  });

  let head;
  // [zh] 提前退出默认取消流。开启 preventCancel 才能保留队列。
  // [en] Breaking out cancels the stream unless preventCancel is set.
  for await (const chunk of stream.values({ preventCancel })) {
    head = chunk;
    break;
  }

  const locked = stream.locked;
  const reader = stream.getReader();
  try {
    // [zh] 两组都已解锁，实际读取才能确认 B 是否还在。
    // [en] Both runs release the lock. Only a read confirms B.
    const tail = await reader.read();
    return [
      'head=' + head,
      'locked=' + locked,
      'cancelled=' + cancelled,
      'next=' + (tail.done ? 'done' : tail.value),
    ].join(' / ');
  } finally {
    reader.releaseLock();
    await stream.cancel();
  }
}

@@ file App.vue vue
<template>
  <main>
    <button id="normal" @click="run(false)">
      {{ zh ? '默认' : 'Default' }}
    </button>
    <button id="keep" @click="run(true)">{{ zh ? '保留' : 'Preserve' }}</button>
    <output id="result" aria-live="polite">{{ result }}</output>
  </main>
</template>

<script setup>
import { ref } from 'vue';
import { readHead } from './reader.js';

const zh = document.documentElement.lang === 'zh';
const result = ref('');
let revision = 0;

async function run(preventCancel) {
  const current = ++revision;
  const text = await readHead(preventCancel);
  if (current === revision) {
    result.value = text;
  }
}
</script>

@@ file main.js javascript
import { createApp } from 'vue';
import App from './App.vue';

createApp(App).mount('#app');
