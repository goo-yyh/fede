---
{
  "date": "2026-12-17",
  "track": "fe",
  "revision": 1,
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
    "title": "同一个 width，为什么会读出 50%、100px 和 150px？",
    "summary": "面板宽度改了，Typed OM 的读数却没有变化。用一组受控几何数据辨认计算值、布局尺寸和视觉边界。",
    "focus": "测量前先决定消费方使用的坐标系，以及需不需要保留百分比约束。",
    "result": "父容器从 200px 变成 160px 时，计算值仍为 50%，布局宽度从 100px 降至 80px，变换后的边界从 150px 降至 120px。",
    "reason": ""
  },
  "en": {
    "title": "How can one width read as 50%, 100px and 150px?",
    "summary": "Resizing the parent leaves a Typed OM reading unchanged. A controlled geometry experiment separates computed values, layout and visual bounds.",
    "focus": "Choose the coordinate system and decide whether the percentage constraint must survive.",
    "result": "As the parent shrinks from 200px to 160px the computed value stays at 50%, layout width falls from 100px to 80px and transformed bounds fall from 150px to 120px.",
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
    "demo.js:12-16": "5b29d87156cd85f6",
    "demo.js:5-10": "70ac6127bfe8288b"
  }
}
---
@@ zh intro
### 一次替换留下的错位

一个标尺有两项职责。它要把当前值存成可复用的 CSS 规则，还要在标尺最右侧放一条辅助线。旧代码读 `getComputedStyle`，准备迁移到 Typed OM 时，有人把 `parseFloat(style.width)` 简化成了 `map.get("width").value`。容器宽度刚好为 100px 的单元测试通过了。把宽度翻倍，辅助线立刻偏离。

12 月 14 日 web.dev 的平台回顾把 CSS Typed OM 列为刚达到 Baseline 的能力。这个变化值得借机审视已有测量代码。一次 API 升级会让表示方式发生变化，也可能直接改变测量的对象。

@@ zh mechanism
### 三个问题，三个坐标

CSS Typed OM 的 `computedStyleMap()` 提供计算值。这里的 `width` 在计算值阶段仍为百分比，数值 50 有一个配套单位 `percent`。直接读取 `value` 会丢掉决定含义的另一半。

CSSOM 的 `getComputedStyle` 返回解析值。规范为部分属性保留了历史行为。一个确实生成布局盒、宽度属性适用的普通块，在本例中返回已经结合包含块算好的像素宽度。

要把辅助线对齐到可见边缘，再向后走一步。`getBoundingClientRect` 给的是视口坐标系中变换后的边界矩形。这里没有描边、内边距和旋转，左端固定，因此右端向右移动的距离正好是布局宽度乘以缩放系数。

@@ zh implementation
### 固定几何条件

{{code:demo.css:4-7}}

外层只有两个可能的内容宽度。内部占一半，视觉上再放大到 1.5 倍。固定左侧变换原点使边缘的移动容易观察。这里特意保留一个不等于 1 的系数，否则后两项恰好相等，会让回归测试漏掉用错 API 的实现。

{{code:demo.js:5-10}}

同一个函数在同一个同步调用中产生三个读数，中间没有样式写入。最终把对象转回人能读的字符串时才展示单位。若要持久化比例，应当连同单位保存。若要画辅助线，直接读矩形的 `right`，再转换到辅助线所在的坐标系。

@@ zh proof
### 先缩小，再还原

{{code:demo.js:12-16}}

刚插入的 iframe 可能在布局盒生成前就执行脚本。验证时直接同步读取，曾得到 `50% / 50% / 0px`。这里用 `ResizeObserver` 观察包含块，等首次布局和后续尺寸变化时再测量。把输出放在观察区外，减少测量反过来触发尺寸变化的风险。只修改变换时，包含块尺寸可能保持不变，需要另行触发。

首次打开应看到 `50% / 100px / 150px`。点击按钮把包含块从 200px 缩至 160px，读数变为 `50% / 80px / 120px`。再次点击应恢复原结果。这个来回过程还能发现某个值只在初始化时计算一次的问题。

如果只对初始宽度截图，三种错误都有可能碰巧通过。这里同时检查一个应保持不变的值，以及两个应该成比例变化的值。前者隔离了百分比规则，后者隔离了布局和缩放。

@@ zh limits
### 什么情况下要重新推导

有边框时，矩形会包含边框。存在旋转时，轴对齐包围盒的宽度还与高度有关。内联内容跨多行时，单个包围盒可能包括空白区域。若目标是逐行标注，需要检查各个矩形。把本例中的 1.5 当成通用换算系数会导致系统性偏差。

实际界面上还有性能代价。刚写入样式就读取几何信息，浏览器可能需要立即完成布局。一次交互只做一次读取通常容易控制。若循环测量许多元素，先批量写入，再批量读取，并用性能工具确认代价。

@@ en intro
### A migration that passed its test

A ruler needs to preserve its CSS rule for reuse and put a guide at its visible right edge. During a Typed OM migration, someone replaces `parseFloat(style.width)` with `map.get("width").value`. A unit test with a 100px container still passes. Double the container width and the guide drifts.

The December 14 web.dev roundup identifies CSS Typed OM as newly Baseline. This is a useful time to audit measurement code. An API migration can change the quantity being measured as well as its representation.

@@ en mechanism
### Three questions about geometry

Typed OM exposes computed values through `computedStyleMap()`. The width in this example is still a percentage at that stage. The number 50 has a unit, `percent`. Reading only the number discards half the meaning.

CSSOM specifies a resolved value for `getComputedStyle`. Some properties retain historical behavior. For the ordinary block used here, the property applies and a layout box exists, so the result is a pixel width resolved against the containing block.

To position a guide at the visible edge, consider one more stage. `getBoundingClientRect` returns a bounding rectangle in viewport coordinates after transforms. There is no border, padding or rotation here. With the left edge fixed, the span equals the layout width multiplied by the scale factor.

@@ en implementation
### Hold the geometry constant

{{code:demo.css:4-7}}

The outer box has two possible content widths. The child takes half of that space and scales visually by 1.5. The left transform origin makes movement easy to observe. A scale of 1 would make the last two readings coincide, allowing the wrong API to pass a regression test.

{{code:demo.js:5-10}}

The function reads all three values synchronously with no intervening style writes. Unit information survives through the final string conversion. Persist the unit when saving a proportion. For the guide, read `right` from the rectangle and convert that position to the guide's own coordinate system.

@@ en proof
### Shrink and restore

{{code:demo.js:12-16}}

A freshly inserted iframe can start executing its scripts before a layout box exists. An immediate read produced `50% / 50% / 0px` in the validation harness. Observe the container through `ResizeObserver` so the first measurement waits for layout, then measure again on size changes. The output is outside the observed box to avoid a feedback loop. A transform-only change leaves the container dimensions alone and needs a separate trigger.

Initially the display reads `50% / 100px / 150px`. Shrink the container from 200px to 160px and the result becomes `50% / 80px / 120px`. A second click restores the original result. The round trip detects readings that were computed only once during initialization.

A single screenshot can pass by coincidence. This check covers one invariant and two quantities that must scale. The first isolates the percentage rule. The other two separate layout from the transform.

@@ en limits
### When to revisit this calculation

A border contributes to the rectangle. After a rotation the axis-aligned bounding width also depends on height. For a multiline inline element a single bounding box can include empty space. Per-line annotation requires individual rectangles. The 1.5 ratio only follows from the geometry chosen here.

Reading geometry immediately after changing style can force layout. One read per interaction is manageable. When measuring many elements, batch the writes first and the reads second, then confirm the cost with performance tooling.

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
  const width = meter.computedStyleMap().get("width");
  const layout = getComputedStyle(meter).width;
  const rect = meter.getBoundingClientRect().width;
  result.value = [width, layout, rect + "px"].join(" / ");
}

document.querySelector("#resize").onclick = () => {
  track.classList.toggle("narrow");
};
const observer = new ResizeObserver(measure);
observer.observe(track);
