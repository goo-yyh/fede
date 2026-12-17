---
{
  "date": "2026-12-17",
  "track": "fe",
  "revision": 2,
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
    "title": "用 CSS 区分视频播放、缓冲、停滞和暂停，每次只显示一个状态",
    "summary": "让视频状态标签在多个 CSS 伪类同时匹配时保持互斥。",
    "focus": "媒体伪类的包含关系与 :not()。",
    "result": "空源显示「缓冲中」，画布送入一帧后显示「播放态」，暂停后显示「暂停」。",
    "reason": ""
  },
  "en": {
    "title": "Show one CSS video badge at a time for playing, buffering, stalled or paused",
    "summary": "Keep video badges mutually exclusive when CSS media states overlap.",
    "focus": "Overlapping media pseudo-classes and :not().",
    "result": "The empty source shows Buffering, the canvas frame shows Active, and pausing shows Paused.",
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
    "player.js:43-64": "460b258df131fd2d",
    "player.js:7-15": "10b50238a6260453",
    "state.css:1-19": "1754c89f5f621ba7"
  }
}
---

@@ zh solution
### 实现
{{code:state.css:1-19}}
{{code:index.html:2-9}}
{{code:player.js:7-15}}
{{code:player.js:17-26}}
{{code:player.js:43-64}}

@@ en solution
### Implementation
{{code:state.css:1-19}}
{{code:index.html:2-9}}
{{code:player.js:7-15}}
{{code:player.js:17-26}}
{{code:player.js:43-64}}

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
#badge span { display: none; }
#badge .fallback { display: inline; }

@supports selector(video:playing:buffering:stalled)
      and selector(video:paused) {
  video:is(:paused, :playing) + #badge .fallback {
    display: none;
  }

  /* :stalled ⊂ :buffering ⊂ :playing */
  /* 每层排除更具体的状态，只亮一个标签。 */
  /* Exclude narrower states to show one badge. */
  video:paused + #badge .paused,
  video:playing:not(:buffering) + #badge .active,
  video:buffering:not(:stalled) + #badge .buffering,
  video:stalled + #badge .stalled {
    display: inline;
  }
}

body { margin: 0; font: 14px/1.5 system-ui; background: #fff; color: #162423; }
main { margin: 12px; position: relative; }
video { display: block; width: 100%; height: 98px; background: #142826; border-radius: 9px; }
#badge { position: absolute; top: 10px; left: 10px; font: 600 12px/1.5 system-ui; }
#badge span { padding: 4px 10px; background: white; border-radius: 20px; }
#badge .active { background: #8df2c0; }
#badge .buffering { background: #ffe29a; }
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
    // 不追加媒体片段，让播放器一直等首帧。
    // Withhold data so the first frame never arrives.
    url = URL.createObjectURL(new MediaSource());
    video.src = url;
  }
  video.play().catch(error => {
    // 切换媒体源后，忽略旧请求迟到的错误。
    // Ignore late failures from a previous source.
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
