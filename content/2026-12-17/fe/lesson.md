---
{
  "date": "2026-12-17",
  "track": "fe",
  "revision": 1,
  "types": [
    "最新技术",
    "工程实现"
  ],
  "tags": [
    "CSS",
    "HTMLMediaElement",
    "MediaSource"
  ],
  "sources": [
    {
      "title": "web.dev · New to the web platform in November",
      "url": "https://web.dev/blog/web-platform-11-2026",
      "date": "2026-12-14",
      "accessed": "2026-12-17",
      "status": "Baseline Newly available",
      "version": "Chrome 158"
    },
    {
      "title": "WHATWG HTML · Media element pseudo-classes",
      "url": "https://html.spec.whatwg.org/multipage/semantics-other.html#selector-playing",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "Living Standard"
    },
    {
      "title": "MDN · HTMLMediaElement.play()",
      "url": "https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "Reference"
    },
    {
      "title": "Media Source Extensions · Attaching to a media element",
      "url": "https://www.w3.org/TR/media-source-2/#mediasource-attach",
      "date": "2026-11-09",
      "accessed": "2026-12-17",
      "status": "Working Draft"
    }
  ],
  "zh": {
    "title": "视频还没播出第一帧，为什么已经命中 :playing？",
    "summary": "给播放器接上空媒体源，观察 CSS 同时命中哪些伪类，再让状态栏始终只显示一条提示。",
    "focus": "区分暂停标志、数据就绪程度与下载进展，用互斥选择器决定哪条提示可见。",
    "result": "空源同时命中 :playing 和 :buffering，只显示「缓冲中」。画布提供一帧后只显示「播放态」。暂停后只显示「暂停」。",
    "reason": ""
  },
  "en": {
    "title": "Why does :playing match before the first video frame?",
    "summary": "Attach an empty media source, inspect the overlapping CSS selectors, then make the player show exactly one status label.",
    "focus": "Read the paused flag, data readiness and download progress separately. Make each label visible under a mutually exclusive condition.",
    "result": "The empty source matches :playing and :buffering while showing only Buffering. One canvas frame selects Active. Pausing leaves only Paused.",
    "reason": ""
  },
  "mode": "browser",
  "entry": "index.html",
  "environment": "Chrome 159.0.8154.59 · macOS arm64",
  "checks": [
    {
      "selector": "#state",
      "text": ":playing :buffering"
    },
    {
      "selector": "#badge .buffering:visible",
      "count": 1
    },
    {
      "selector": "#badge span:visible",
      "count": 1
    },
    {
      "selector": "#frame",
      "click": true
    },
    {
      "selector": "#state",
      "text": "readyState    4"
    },
    {
      "selector": "#badge .active:visible",
      "count": 1
    },
    {
      "selector": "#badge span:visible",
      "count": 1
    },
    {
      "selector": "#pause",
      "click": true
    },
    {
      "selector": "#state",
      "text": ":paused"
    },
    {
      "selector": "#badge .paused:visible",
      "count": 1
    },
    {
      "selector": "#badge span:visible",
      "count": 1
    },
    {
      "selector": "#empty",
      "click": true
    },
    {
      "selector": "#empty",
      "click": true
    },
    {
      "selector": "#state",
      "text": ":playing :buffering"
    },
    {
      "selector": "#badge .buffering:visible",
      "count": 1
    },
    {
      "selector": "#badge span:visible",
      "count": 1
    },
    {
      "selector": "#pause",
      "click": true
    },
    {
      "selector": "#state",
      "text": ":paused"
    },
    {
      "selector": "#badge span:visible",
      "count": 1
    }
  ],
  "output": "",
  "excerpts": {
    "index.html:2-9": "f07e51245cf51e98",
    "player.js:17-26": "fc5d6e1f94f935f5",
    "player.js:43-60": "c29975f4d5964cb3",
    "player.js:7-15": "10b50238a6260453",
    "state.css:10-16": "85050e71f87288c1"
  }
}
---

@@ zh symptom
### 一个播放器，两个同时亮起的标签

打开预览，播放器会尝试播放一个空的 `MediaSource`。没有任何视频片段，画面保持暗色，预览面板里却能读到 `paused=false`、`networkState=2`、`readyState=0`。最后一行更有意思，浏览器同时选中了 `:playing` 和 `:buffering`。

产品只给了状态栏一个位置。最直接的实现是给「播放态」「缓冲中」各写一条显示规则，谁匹配就显示谁。这个实现遇到空源，会同时显示两条文案。把缓冲规则移到样式表末尾，问题依旧。

先看这两个选择器最后落在哪个元素上。

{{code:index.html:2-9}}

两条规则分别改写不同 `span` 的 `display`，各自在自己的元素上胜出。**只有声明竞争同一元素的同一属性时，比较它们之间的优先级才有意义。** 要让状态栏只留一条文案，得先弄清哪些条件能同时成立。

[web.dev 在 12 月 14 日发布的回顾](https://web.dev/blog/web-platform-11-2026)记录了 Chrome 158 在 11 月补齐这组媒体伪类的支持。它们进入了 Baseline Newly available，更多播放器可以直接用 CSS 呈现实时状态。恰在这个时候，很容易把原来写在事件监听器里的逻辑照搬过来。

@@ zh predicates
### 把事件名换成判断条件

按 [HTML 规范](https://html.spec.whatwg.org/multipage/semantics-other.html#selector-playing)，四个选择器分别回答四个问题。

- `:paused` 只要求 `paused === true`。第一次打开页面、还没按过任何按钮的媒体元素也可以匹配。
- `:playing` 只要求 `paused === false`。浏览器接受播放请求后，即使元数据还没到，暂停标志也可以先改变。
- `:buffering` 要求未暂停，`networkState` 为 `NETWORK_LOADING`，且 `readyState` 不高于 `HAVE_CURRENT_DATA`。
- `:stalled` 要求满足缓冲条件，同时浏览器当前判定下载已停滞。

这里有两个常量的数值恰好都是 2。网络状态的 2 表示正在加载，而就绪状态的 2 表示已有当前位置的数据、后续数据还不足以继续播放。把这两个字段混在一起，调试时就会把「正在取数据」误读成「已经有数据」。

现在能画出精确的包含关系了。**`:stalled` ⊆ `:buffering` ⊆ `:playing`**。下载停滞时，另外两个选择器仍然匹配。若把三个名字画成互斥的状态节点，第一步就丢掉了浏览器给出的信息。

再看同名事件。`playing` 事件标记一次开始或恢复播放，`:playing` 在等待数据期间也可以持续成立。即使暂停中的媒体收到过 `stalled` 事件，此刻也不会匹配 `:stalled`。事件日志能还原历史，选择器判断的是现在。

@@ zh partition
### 每条文案都排除更具体的情况

产品希望停滞优先于缓冲，缓冲优先于播放态。这一次把优先次序直接写进条件里。

{{code:state.css:10-16}}

从最后一条向上读。停滞占走最小的集合，缓冲集合扣掉停滞，播放集合扣掉全部缓冲。暂停与后三者天然互斥。对支持四个伪类的浏览器，无论数据怎么变化，四个区域都没有交集，合起来又能覆盖所有暂停与未暂停状态。

这里有两个结构约束。`+` 要求 `output` 紧邻 `video`，中间插入一个装饰容器就会破坏匹配。其次，默认样式只显示兜底提示，整组选择器通过 `@supports` 检查才启用细分状态。缺少某个能力的浏览器不应猜测播放是否正常。

如果只改同一个图标的颜色，级联覆盖就很合适。这里的文案需要翻译，还要放进能向辅助技术报告变化的状态区。让各条文字保留在 DOM 中，显示条件和实际文案都能独立检查。

@@ zh playback
### 在播放请求尚未兑现时读取证据

点击「空源」会创建新对象 URL，整个实验不向媒体源追加任何片段。点击「一帧」则把本地画布的 `captureStream()` 接到视频上，只绘制一次。两组实验共享同一套 CSS。

{{code:player.js:43-60}}

这里刻意没有在调用 `inspect()` 之前等待 `video.play()`。[播放请求的 Promise](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play) 在成功开始播放后才兑现。若先等待它，空源最值得观察的那段时间就会被跳过。代码先采一次样，再在媒体事件发生时刷新面板。样式直接跟随浏览器状态，面板只负责记录采样值。

再连续按两次「空源」。第二次启动会暂停视频、停掉旧轨道、撤销旧 URL。旧的播放请求可能稍后才被拒绝，因此每次释放都递增 `session`。错误回调只允许修改自己那一轮的提示。

{{code:player.js:17-26}}

如果当前请求确实被策略拒绝，页面会报告错误名。验证时让 `play()` 返回拒绝的 Promise，面板显示 `NotAllowedError`。这样就能区分「请求没有被允许」和「请求已接受但暂时没有数据」。

@@ zh evidence
### 三个公开字段相同，界面却不同

在 Chrome 159 中依次读取 `paused / networkState / readyState`，得到以下样本。

- 空源为 `false / 2 / 0`。同时匹配播放和缓冲，只显示「缓冲中」。
- 画布提供一帧后为 `false / 2 / 4`。只匹配播放，标签显示「播放态」。
- 另一次受控测试把普通视频下载挂起，等待浏览器判定停滞。字段为 `false / 2 / 0`。三个伪类都匹配，只显示「停滞」。
- 在停滞时暂停，字段变为 `true / 2 / 0`，只显示「暂停」。

第一项与第三项的公开字段完全相同。靠这三个值重写一套 JavaScript 状态机，无法区分这两种情形。直接询问浏览器能保留这项信息。

{{code:player.js:7-15}}

要复验第三项，需在单独的浏览器测试环境里允许本地媒体请求。用 Playwright 拦截一个 HTTP 视频 URL，保持请求未完成，等待 `video.matches(":stalled")` 变为真。页面内的空源遵循[媒体源挂载流程](https://www.w3.org/TR/media-source-2/#mediasource-attach)，没有这个远程下载过程。仅按「空源」无法复现第三项。

临时去掉 CSS 中的两处 `:not()` 后，空源出现两个标签，停滞时出现三个。只断言「缓冲中可见」会放过这一错误。可靠的回归检查应同时核对原始伪类集合、可见标签数量和标签身份。

@@ zh boundary
### 播放态能计入观看时长吗？

画布实验只画了一帧，之后仍持续命中播放态。单凭这个标签，就无法证明用户正在看到新画面。若需求变成观看时长统计，还要定义帧呈现、拖动和后台可见性的处理规则。

本文的四条文案服务于一个很小的状态栏。把结论带进正式播放器之前，还需要给结束、跳转和错误等情形分配显示优先级。最值得保留的判断方法，是先写清每个信号成立的条件，再决定哪些信号可以共用同一块界面。

@@ en symptom
### One player, two labels

Open the preview. The player attempts to play an empty `MediaSource`. There are no video segments, so the rectangle stays dark. Yet the panel reads `paused=false`, `networkState=2` and `readyState=0`. Look at the last line. The browser matches both `:playing` and `:buffering`.

There is room for one label. A straightforward implementation gives Active and Buffering their own display rules. Whenever its selector matches, a label becomes visible. This shows both labels for the empty source. Moving the buffering rule to the end of the stylesheet changes nothing.

Look at the elements those selectors ultimately target.

{{code:index.html:2-9}}

Each rule sets `display` on a different `span` and wins its own cascade. **Comparing the two declarations' specificity only matters if they compete for the same property on the same element.** To leave one label on screen, first determine which conditions can hold simultaneously.

The [December 14 web.dev roundup](https://web.dev/blog/web-platform-11-2026) reports that Chrome 158 added these media pseudo-classes in November, bringing them to Baseline Newly available. More players can now express live status directly in CSS. This is precisely where it becomes tempting to transplant logic from existing event listeners.

@@ en predicates
### Translate event names into conditions

The [HTML specification](https://html.spec.whatwg.org/multipage/semantics-other.html#selector-playing) gives us four distinct tests.

- `:paused` only requires `paused === true`. A freshly loaded player whose controls nobody has touched can match.
- `:playing` only requires `paused === false`. Once the browser accepts a play request, this flag can change before metadata arrives.
- `:buffering` requires an unpaused player with `networkState` equal to `NETWORK_LOADING` and `readyState` no higher than `HAVE_CURRENT_DATA`.
- `:stalled` requires buffering and a browser determination that the download is currently stalled.

Two constants happen to equal 2. On the network scale, 2 indicates loading. On the readiness scale, 2 means data is available at the current position but insufficient to continue playing. Mixing up those fields turns a report of work in progress into a claim about data already available.

That gives us a precise inclusion relationship. **`:stalled` ⊆ `:buffering` ⊆ `:playing`**. During a stall the two broader selectors still match. A diagram that treats these as three mutually exclusive states loses information immediately.

Now consider the similarly named events. A `playing` event marks a start or resumption of playback. The selector can stay true throughout a wait for data. A paused element can receive a `stalled` event while failing to match `:stalled`. The event log records history. The selectors describe the present.

@@ en partition
### Exclude each more specific case

The status bar should prefer Stalled over Buffering and Buffering over Active. Encode that priority in the conditions.

{{code:state.css:10-16}}

Read up from the final rule. Stalled claims the smallest set. Buffering excludes that set. Active excludes all buffering. Paused is already disjoint from the other three. In a browser supporting all four selectors, these regions never intersect and together cover every paused and unpaused state.

Two structural constraints matter. The `+` combinator requires `output` immediately after `video`. Inserting a decorative wrapper between them would break the match. The default styles also show only a fallback until `@supports` accepts the selector set. A partial implementation should leave playback status unknown.

Cascading overrides would work well for the color of a single icon. This design needs translatable text in a live region for assistive technology. Keeping the phrases in the DOM lets us inspect each message and its display condition independently.

@@ en playback
### Sample while the play request is pending

Empty creates a fresh object URL and deliberately appends no media segments. Frame attaches the `captureStream()` output of a local canvas to the video and draws once. Both paths use the same CSS.

{{code:player.js:43-60}}

Notice how `inspect()` runs without waiting for `video.play()`. The [promise returned by play](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play) fulfills once playback successfully starts. Waiting first would hide the very interval the empty source is designed to reveal. We sample immediately, then refresh on media events. CSS tracks the browser directly. The panel reports samples.

Press Empty twice in succession. The second attempt pauses the video, stops old tracks and revokes the previous URL. The previous play promise may reject later. Each release therefore increments `session`, and a rejection handler can only change the message for its own run.

{{code:player.js:17-26}}

A policy rejection of the current request still surfaces in the interface. Injecting a rejected play promise produced `NotAllowedError`. That separates a request the browser refused from one the browser accepted while waiting for data.

@@ en evidence
### Identical fields, different labels

Reading `paused / networkState / readyState` in Chrome 159 produced these samples.

- The empty source yielded `false / 2 / 0`. Playing and buffering both matched, with only Buffering visible.
- After a canvas frame became available, `false / 2 / 4` matched playing alone and showed Active.
- A separate controlled test held a regular video download open until the browser detected a stall. The fields read `false / 2 / 0`. Three selectors matched and only Stalled appeared.
- Pausing during the stall gave `true / 2 / 0`. Only Paused remained.

The first and third cases have identical public field values. A JavaScript state machine reading only those three numbers and flags could never distinguish the two cases. Asking the browser directly preserves that information.

{{code:player.js:7-15}}

To reproduce the third observation, allow a local media request in a separate browser test. Intercept an HTTP video URL with Playwright, leave the request pending and wait until `video.matches(":stalled")` turns true. The preview's empty source follows the [media source attachment algorithm](https://www.w3.org/TR/media-source-2/#mediasource-attach) with no such download. Pressing Empty alone cannot reproduce this case.

Removing the two CSS `:not()` clauses produced two labels on the empty source and three during the stall. An assertion that merely discovers Buffering would pass the broken implementation. Verify the matching selectors, the visible label count and the label's identity together.

@@ en boundary
### Does Active count as watch time?

The canvas drew just one frame. Active stayed on screen afterwards. The label alone cannot prove that the viewer is seeing fresh frames. Measuring watch time requires separate decisions about frame presentation, seeking and background visibility.

These four labels serve a small status bar. A production player still needs display priorities for ending, seeking and errors. The useful habit here is to write down what makes each signal true before deciding which signals can share a piece of the interface.

@@ file index.html html
<main>
  <video muted playsinline aria-label="Local signal"></video>
  <output id="badge" aria-live="polite">
    <span class="fallback">Unsupported · 不支持</span>
    <span class="paused">Paused · 暂停</span>
    <span class="active">Active · 播放态</span>
    <span class="buffering">Buffering · 缓冲中</span>
    <span class="stalled">Stalled · 停滞</span>
  </output>
  <div>
    <button id="empty" disabled>Empty · 空源</button>
    <button id="frame" disabled>Frame · 一帧</button>
    <button id="pause" disabled>Pause · 暂停</button>
  </div>
  <pre id="state">Media probe unavailable · 当前环境无法运行</pre>
  <small role="status"></small>
</main>

@@ file state.css css
body { margin: 0; font: 14px/1.5 system-ui; background: #fff; color: #162423; }
main { margin: 12px; position: relative; }
video { display: block; width: 100%; height: 98px; background: #142826; border-radius: 9px; }
#badge { position: absolute; top: 10px; left: 10px; font: 600 12px/1.5 system-ui; }
#badge span { display: none; padding: 4px 10px; background: white; border-radius: 20px; }
#badge .fallback { display: inline; }
#badge .active { background: #8df2c0; }
#badge .buffering { background: #ffe29a; }

@supports selector(video:playing:buffering:stalled) and selector(video:paused) {
  video:is(:paused, :playing) + #badge .fallback { display: none; }
  video:paused + #badge .paused,
  video:playing:not(:buffering) + #badge .active,
  video:buffering:not(:stalled) + #badge .buffering,
  video:stalled + #badge .stalled { display: inline; }
}

div { display: flex; gap: 6px; flex-wrap: wrap; margin: 12px 0; }
button { flex: auto; padding: 8px 5px; font-size: 12px; color: inherit;
  background: #edf3f1; border: 1px solid #d2e2dc; border-radius: 6px; cursor: pointer; }
button:hover { background: #d7e8e3; }
button:disabled { opacity: .5; cursor: default; }
pre { margin: 0; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; }
small { color: #aa3725; }

@@ file player.js javascript
const video = document.querySelector("video");
const state = document.querySelector("#state");
const warning = document.querySelector("small");
const flags = [":paused", ":playing", ":buffering", ":stalled"];
let url, session = 0;

function inspect() {
  const matches = flags.filter(s => video.matches(s));
  state.textContent = [
    "paused        " + video.paused,
    "networkState  " + video.networkState,
    "readyState    " + video.readyState,
    "matches       " + matches.join(" ")
  ].join("\n");
}

function release() {
  ++session;
  video.pause();
  video.srcObject?.getTracks().forEach(track => track.stop());
  video.srcObject = null;
  video.removeAttribute("src");
  video.load();
  if (url) URL.revokeObjectURL(url);
  url = undefined;
}

function drawFrame() {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 120;
  video.srcObject = canvas.captureStream(5);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#142826";
  ctx.fillRect(0, 0, 400, 120);
  ctx.fillStyle = "#8df2c0";
  for (let x = 6; x < 400; x += 8) {
    const h = 38 + 18 * Math.cos(x / 23) + 8 * Math.sin(x / 7);
    ctx.fillRect(x, 120 - h, 4, h);
  }
}

function start(withFrame) {
  release();
  warning.textContent = "";
  const current = session;
  if (withFrame) {
    drawFrame();
  } else {
    url = URL.createObjectURL(new MediaSource());
    video.src = url;
  }
  video.play().catch(error => {
    if (session !== current || error.name === "AbortError") return;
    release();
    inspect();
    warning.textContent = "Play failed · 播放失败 · " + error.name;
  });
  inspect();
}

if (CSS.supports("selector(video:playing:buffering:stalled) and selector(video:paused)")
    && typeof MediaSource === "function") {
  for (const event of ["loadstart", "emptied", "pause", "playing",
      "waiting", "canplay", "stalled", "progress", "suspend"]) {
    video.addEventListener(event, inspect);
  }
  for (const button of document.querySelectorAll("button")) button.disabled = false;
  const frame = document.querySelector("#frame");
  frame.disabled = !HTMLCanvasElement.prototype.captureStream;
  frame.onclick = () => start(true);
  document.querySelector("#empty").onclick = () => start(false);
  document.querySelector("#pause").onclick = () => { video.pause(); inspect(); };
  window.addEventListener("pagehide", release);
  start(false);
}
