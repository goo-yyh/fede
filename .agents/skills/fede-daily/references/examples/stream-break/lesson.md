---
{
  "date": "2026-12-17",
  "track": "fe",
  "revision": 1,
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
    "title": "读完第一块就 break，下一位消费者还能接手流吗？",
    "summary": "异步迭代在提前退出时会释放锁，还可能取消底层源。只观察 locked 会掩盖数据丢失。",
    "focus": "把释放读锁、取消底层源和队列中是否还剩数据分开测量。",
    "result": "两组在 break 后都没有锁。默认迭代取消 1 次，下一位读者直接结束。preventCancel 保留了 B 块。",
    "reason": ""
  },
  "en": {
    "title": "After break, can another reader resume this stream?",
    "summary": "Leaving async iteration releases the lock and can also cancel the source. Checking locked alone hides data loss.",
    "focus": "Observe reader ownership, source cancellation and unread data separately.",
    "result": "Both streams were unlocked after break. Default iteration cancelled once and the new reader immediately finished. With preventCancel the reader received B.",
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
    "demo.js:15-23": "6eef7e381f4da1e7",
    "demo.js:24-35": "f5e389df571a36da",
    "demo.js:4-13": "3beb0f61760fc62e"
  }
}
---
@@ zh intro
### 一个看似成功的交接

前置处理器先取走一块元数据，再把剩余流交给解码器。日志确认 `stream.locked === false`，下一位读者也顺利取得了读锁，却直接读到结束。问题很可能就出在前置处理器正常退出循环的那一行。

web.dev 的 9 月平台回顾记录了可读流异步迭代进入 Baseline。把手动获取读者的循环改写成 `for await` 时，少了一段样板代码，同时也改变了提前退出的语义。

@@ zh mechanism
### 两件独立的事

读锁控制的是谁能使用流。底层取消表示消费者不再需要剩余数据。按 WHATWG Streams 的异步迭代协议，`break` 会调用迭代器的 `return()`。默认路径会取消流并释放迭代器的读锁。传入 `preventCancel: true` 时仍然释放读锁，但允许其他读者接手。

因此“解锁了”只回答了第一个问题。要证明第二位读者还能消费数据，需要控制待消费内容，并实际读取下一块。

@@ zh implementation
### 把生产者固定下来

{{code:demo.js:4-13}}

生产者一次排入 A 和 B，刻意不调用 `close()`。如果生产者已经关闭，底层取消回调的观测条件会发生变化。保持它打开，才能用回调次数判断取消是否到达底层。这里也没有网络时序，B 在循环开始前就已经存在。

{{code:demo.js:15-23}}

先记录 `locked`，接着获取新读者。颠倒这两行，新读者自己就把锁拿走了。两个实验只改变 `preventCancel`，前置处理器都消费 A，随后的 `read()` 是独立的验证步骤。

@@ zh proof
### 先记录，再清理

{{code:demo.js:24-35}}

运行“默认”，先读到 A，锁为 false，取消次数是 1，第二位读者拿到 done。运行“保留”，前两项完全一致，取消次数是 0，第二位读者拿到 B。再切回默认，结果应当可复现。

注意观测时点。`finally` 会释放新读者并显式取消仍然打开的源。面板保存的是这次清理之前的数据，所以 0 代表交接过程中没有发生取消。若在清理完成后再看计数，两组都可能显示 1。快速切换时还要避免旧异步操作写回最新结果，`revision` 只负责这一件事。

@@ zh limits
### 哪些承诺仍需上层协议保证

保留流不会放回已读走的 A。真实传输的字节块也不一定按元数据边界切分。若第一块中包含正文前缀，交接对象还必须带上尚未消费的字节。若接手方可能缺席，则需要超时或显式取消，避免资源一直处于等待状态。

这个实验只比较提前退出时的取消语义。正常读到末尾、源主动失败、一次读取尚未完成时的终止，都应该分别验证。

@@ en intro
### A handoff that appears successful

A preprocessor consumes a metadata chunk before passing the stream to a decoder. The log says `stream.locked === false`. The next reader acquires the lock successfully, yet its first read reaches the end. The cause can be the statement that exits a perfectly ordinary loop.

The September web.dev roundup reports that async iteration on readable streams reached Baseline. Replacing a manual reader loop with `for await` saves boilerplate and changes what early exit does.

@@ en mechanism
### Two independent decisions

A reader lock governs who can consume the stream. Cancellation signals that the consumer no longer needs the remaining data. Under the WHATWG Streams async iteration protocol, `break` calls the iterator's `return()` method. The default path cancels the stream and releases the iterator's lock. With `preventCancel: true` it still releases the lock and allows another reader to take over.

An unlocked stream answers only the ownership question. To establish that a second reader can consume data, control what is waiting and read the next chunk.

@@ en implementation
### Control the producer

{{code:demo.js:4-13}}

The producer enqueues A and B together and deliberately omits `close()`. Closing the source would change the conditions for observing its cancellation callback. Keeping it open lets the counter detect whether cancellation reached the source. Network timing cannot explain the result here. B already exists before iteration begins.

{{code:demo.js:15-23}}

Record `locked` before acquiring a new reader. Reverse the statements and the new reader would hold the lock itself. Both trials consume A, varying only `preventCancel`. The following `read()` independently checks the handoff.

@@ en proof
### Observe before cleanup

{{code:demo.js:24-35}}

Press Default. The first chunk is A, the lock is false, cancellation count is 1 and the second reader gets done. Press Preserve. The first two readings match, yet the count is 0 and the next chunk is B. Switching back should reproduce the original result.

The sampling point matters. The `finally` block releases the new reader and explicitly cancels any remaining open source. The panel shows values from before that cleanup. A count of 0 means that the handoff did not cancel the stream. Counting after cleanup could produce 1 for both trials. The `revision` check prevents a stale async result from replacing a newer one when the buttons are clicked quickly.

@@ en limits
### What the caller must still guarantee

Preventing cancellation cannot replay A. Transport chunks need not align with metadata boundaries either. If the first chunk includes a prefix of the body, the handoff must carry those unconsumed bytes as well. When the next reader might never arrive, provide a timeout or an explicit cancellation path.

This experiment isolates early exit. Reaching the end normally, a source error and termination during an outstanding read deserve separate checks.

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
  for await (const chunk of stream.values({ preventCancel })) {
    head = chunk;
    break;
  }
  const locked = stream.locked;
  const reader = stream.getReader();
  try {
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
