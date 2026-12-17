---
{
  "date": "2026-12-17",
  "track": "fe",
  "revision": 2,
  "types": [
    "底层原理",
    "工程实现"
  ],
  "tags": [
    "JavaScript",
    "ReadableStream"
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
    "title": "提前退出 ReadableStream 迭代，让下一位读者接着读",
    "summary": "读取首块后退出异步迭代，检查下一位读者能否读到剩余数据。",
    "focus": "读锁释放与底层取消是两个独立信号。",
    "result": "默认退出后流结束，启用 preventCancel 后读到 B。",
    "reason": ""
  },
  "en": {
    "title": "Exit a ReadableStream iterator early and let another reader resume",
    "summary": "Stop after the first chunk and check what a second reader receives.",
    "focus": "Track lock release and source cancellation separately.",
    "result": "Default iteration ends the stream. With preventCancel the next reader receives B.",
    "reason": ""
  },
  "mode": "browser",
  "entry": "index.html",
  "environment": "Chrome 159",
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
    "demo.js:16-27": "018e4d434504dc0d"
  }
}
---
@@ zh solution
### 代码
{{code:demo.js:16-27}}

@@ en solution
### Code
{{code:demo.js:16-27}}

@@ file index.html html
<button id="normal">Default · 默认</button>
<button id="keep">Preserve · 保留</button>
<output id="result" aria-live="polite"></output>

@@ file demo.css css
body { font: 1rem/1.5 system-ui; margin: 1rem; color: #18222e; background: white; }
button { padding: .45rem .8rem; border: 1px solid #8798b3; border-radius: .5rem; background: #f7faff; cursor: pointer; }
output { display: block; margin: .8rem 0; overflow-wrap: anywhere; white-space: pre-wrap; }
output { border-inline-start: 3px solid teal; padding-inline-start: .8rem; }

@@ file demo.js javascript
const result = document.querySelector("#result");
let revision = 0;

async function readHead(preventCancel) {
  const current = ++revision;
  let cancelled = 0;
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue("A");
      controller.enqueue("B");
    },
    cancel() { cancelled++; }
  });

  let head;
  // 提前退出默认取消流。开启 preventCancel 才能保留队列。
  // Set preventCancel to keep queued chunks on break.
  for await (const chunk of stream.values({ preventCancel })) {
    head = chunk;
    break;
  }
  const locked = stream.locked;
  const reader = stream.getReader();
  try {
    // 两组都已解锁，实际读取才能确认 B 是否还在。
    // Both runs release the lock. Only a read confirms B.
    const tail = await reader.read();
    if (current === revision) {
      result.value = [
        "head=" + head,
        "locked=" + locked,
        "cancelled=" + cancelled,
        "next=" + (tail.done ? "done" : tail.value)
      ].join(" / ");
    }
  } finally {
    reader.releaseLock();
    await stream.cancel();
  }
}

document.querySelector("#normal").onclick = () => readHead(false);
document.querySelector("#keep").onclick = () => readHead(true);
