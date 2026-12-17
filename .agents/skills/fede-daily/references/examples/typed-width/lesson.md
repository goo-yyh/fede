---
{
  "date": "2026-12-17",
  "track": "fe",
  "revision": 2,
  "types": [
    "最新技术",
    "底层原理"
  ],
  "tags": [
    "CSS",
    "Typed OM",
    "Layout"
  ],
  "sources": [
    {
      "title": "Web.dev · November 2026",
      "url": "https://web.dev/blog/web-platform-11-2026",
      "date": "2026-12-14",
      "accessed": "2026-12-17",
      "status": "stable"
    },
    {
      "title": "CSS Typed OM · computedStyleMap",
      "url": "https://drafts.css-houdini.org/css-typed-om-1/",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "stable"
    },
    {
      "title": "CSSOM · resolved values",
      "url": "https://drafts.csswg.org/cssom/#resolved-values",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "stable"
    },
    {
      "title": "CSSOM View · bounding box",
      "url": "https://drafts.csswg.org/cssom-view/#dom-element-getboundingclientrect",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "stable"
    }
  ],
  "zh": {
    "title": "父容器变窄时，测出子元素的计算宽度、布局宽度和变换后宽度",
    "summary": "父容器变窄时，对照 CSS 百分比与两种像素读数。",
    "focus": "区分布局尺寸与变换后的视觉边界。",
    "result": "父宽从 200px 降到 160px 后，三项读数为 50%、80px 和 120px。",
    "reason": ""
  },
  "en": {
    "title": "Measure computed, layout and transformed widths as the parent resizes",
    "summary": "Compare a CSS percentage with two pixel readings as the parent narrows.",
    "focus": "Separate layout size from the transformed bounds.",
    "result": "After resizing the parent from 200px to 160px, the readings are 50%, 80px and 120px.",
    "reason": ""
  },
  "mode": "browser",
  "entry": "index.html",
  "environment": "Chrome 159",
  "checks": [
    {
      "selector": "#result",
      "text": "50% / 100px / 150px"
    },
    {
      "selector": "#resize",
      "click": true
    },
    {
      "selector": "#result",
      "text": "50% / 80px / 120px"
    },
    {
      "selector": "#resize",
      "click": true
    },
    {
      "selector": "#result",
      "text": "50% / 100px / 150px"
    }
  ],
  "output": "",
  "excerpts": {
    "demo.css:4-7": "4981c7ee1a648532",
    "demo.js:5-14": "79d664a9dc234f4e"
  }
}
---
@@ zh solution
### 代码
{{code:demo.js:5-14}}
{{code:demo.css:4-7}}

@@ en solution
### Code
{{code:demo.js:5-14}}
{{code:demo.css:4-7}}

@@ file index.html html
<div id="track"><div id="meter"></div></div>
<output id="result" aria-live="polite"></output>
<button id="resize">Resize · 改变父宽度</button>

@@ file demo.css css
body { font: 1rem/1.5 system-ui; margin: 1rem; color: #18222e; background: white; }
button { padding: .45rem .8rem; border: 1px solid #8798b3; border-radius: .5rem; background: #f7faff; cursor: pointer; }
output { display: block; margin: .8rem 0; overflow-wrap: anywhere; white-space: pre-wrap; }
#track { width: 200px; background: #e0e8ee; }
#track.narrow { width: 160px; }
#meter { width: 50%; height: 32px; background: #03675d;
  transform-origin: left; transform: scaleX(1.5); }

@@ file demo.js javascript
const track = document.querySelector("#track");
const meter = document.querySelector("#meter");
const result = document.querySelector("#result");

function measure() {
  // 在这里，Typed OM 保留百分比，布局宽度已解析为像素。
  // Typed OM keeps %. Layout resolves it to pixels.
  const width = meter.computedStyleMap().get("width");
  const layout = getComputedStyle(meter).width;
  // 只有边界矩形计入 scaleX。
  // Only the bounding rectangle includes scaleX.
  const rect = meter.getBoundingClientRect().width;
  result.value = [width, layout, rect + "px"].join(" / ");
}

document.querySelector("#resize").onclick = () => {
  track.classList.toggle("narrow");
};
const observer = new ResizeObserver(measure);
observer.observe(track);
