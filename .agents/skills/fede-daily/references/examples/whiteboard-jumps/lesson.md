---
{
  "date": "2026-12-17",
  "track": "fe",
  "revision": 10,
  "types": [
    "工程实现",
    "工程难题"
  ],
  "tags": [
    "SVG",
    "Pointer Events",
    "JavaScript"
  ],
  "sources": [
    {
      "title": "GenOffice v0.14.835 · Whiteboard with connectors",
      "url": "https://github.com/genspark-ai/genoffice/releases/tag/v0.14.835",
      "date": "2026-12-13",
      "accessed": "2026-12-17",
      "status": "Released",
      "version": "v0.14.835"
    },
    {
      "title": "GenOffice Whiteboard · Board-wide line jumps, PR #3212",
      "url": "https://github.com/genspark-ai/genoffice/pull/3212",
      "date": "2026-12-17",
      "accessed": "2026-12-18",
      "status": "Merged on December 17. The sample implements a subset for grid-aligned orthogonal connectors."
    },
    {
      "title": "MDN · SVGGraphicsElement.getScreenCTM",
      "url": "https://developer.mozilla.org/en-US/docs/Web/API/SVGGraphicsElement/getScreenCTM",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "API reference"
    },
    {
      "title": "MDN · Element.setPointerCapture",
      "url": "https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "API reference"
    }
  ],
  "zh": {
    "title": "给流程图白板加上自动跨线桥",
    "summary": "画流程图时，两条互不相连的线交叉成「十」字，读图的人很容易在这里拐错弯。请给网格白板加上跨线标记，让人分清哪里只是路过，哪里可以转向。\n从一个网格点拖到另一个点，画出先横后竖的折线。点 Example 可以恢复示例图，图里有 4 处交叉，最后一条支线恰好停在旧线上。\n\n拖动时只更新新线，穿过旧线的部分像小桥一样拱起。\n碰到任一条线的端点或拐角时不加桥，示例里的丁字支线也不加桥。\n点 Gap，4 座桥变成缺口。点 Undo 撤销丁字支线后仍有 4 个缺口。",
    "focus": "按绘制顺序分配正交交叉点，把命中位置按行进方向排序，切换跨线样式时复用原始几何。",
    "result": "示例中有 4 处交叉，末尾的丁字支线不增加桥数。撤销支线再撤销下一条线后剩 2 处交叉。",
    "reason": ""
  },
  "en": {
    "title": "Add automatic line jumps to a diagram editor",
    "summary": "A crossing in a flowchart can look like a junction and send a reader down the wrong path. Mark crossings on a grid so readers can tell where to turn.\nDrag between grid points to draw a line horizontally then vertically. Click Example to restore the diagram with 4 crossings and a final branch that ends on an existing line.\n\nOnly the new line changes during a drag. It arches over the lines it crosses.\nNeither line gets an arch at an endpoint or bend, including the T-junction in the example.\nClick Gap to turn the 4 arcs into gaps. Click Undo to remove the final branch and keep all 4 gaps.",
    "focus": "Assign orthogonal crossings in drawing order, sort along each directed run and reuse the original geometry for different jump styles.",
    "result": "The sample has 4 crossings. Undoing the final T-junction leaves the count unchanged, then undoing one more connector leaves 2 crossings.",
    "reason": ""
  },
  "mode": "browser",
  "entry": "index.html",
  "environment": "Chrome 159.0.8154.59 · macOS arm64",
  "checks": [
    {
      "selector": ".wire",
      "count": 4
    },
    {
      "selector": "output",
      "text": "4 crossings"
    },
    {
      "selector": ".wire[d*=\"A8\"]",
      "count": 2
    },
    {
      "selector": ".wire[d*=\"A8\"][d*=\"A8 8 0 0 0\"]",
      "count": 2
    },
    {
      "selector": ".wire[d*=\"L408,220A8 8 0 0 0 392,220\"]",
      "count": 1
    },
    {
      "selector": ".wire[d*=\"L160,108A8 8 0 0 0 160,92\"]",
      "count": 1
    },
    {
      "selector": ".wire[d*=\"L152,160A8 8 0 0 1 168,160\"]",
      "count": 1
    },
    {
      "selector": ".wire[d*=\"L300,108A8 8 0 0 0 300,92\"]",
      "count": 1
    },
    {
      "selector": ".wire[d=\"M60,280L240,280L240,220\"]",
      "count": 1
    },
    {
      "selector": "#gap",
      "click": true
    },
    {
      "selector": "#gap[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": "button[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": "output",
      "text": "4 crossings"
    },
    {
      "selector": ".wire[d*=\"A\"]",
      "count": 0
    },
    {
      "selector": ".wire[d*=\"L408,220M392,220\"]",
      "count": 1
    },
    {
      "selector": ".wire[d*=\"L152,160M168,160\"]",
      "count": 1
    },
    {
      "selector": "#undo",
      "click": true
    },
    {
      "selector": ".wire",
      "count": 3
    },
    {
      "selector": "output",
      "text": "4 crossings"
    },
    {
      "selector": "#undo",
      "click": true
    },
    {
      "selector": ".wire",
      "count": 2
    },
    {
      "selector": "output",
      "text": "2 crossings"
    },
    {
      "selector": "#flat",
      "click": true
    },
    {
      "selector": "#flat[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": "button[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": ".wire[d=\"M520,220L160,220L160,40\"]",
      "count": 1
    },
    {
      "selector": "output",
      "text": "2 crossings"
    },
    {
      "selector": "#arc",
      "click": true
    },
    {
      "selector": "#arc[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": "button[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": ".wire[d*=\"A8\"]",
      "count": 1
    },
    {
      "selector": "#clear",
      "click": true
    },
    {
      "selector": ".wire",
      "count": 0
    },
    {
      "selector": "output",
      "text": "0 crossings"
    },
    {
      "selector": "#undo:disabled",
      "count": 1
    },
    {
      "selector": "#sample",
      "click": true
    },
    {
      "selector": ".wire",
      "count": 4
    },
    {
      "selector": "output",
      "text": "4 crossings"
    },
    {
      "selector": ".wire[d*=\"A8\"]",
      "count": 2
    }
  ],
  "output": "",
  "excerpts": {
    "src/board.js:58-80": "d6ad953414d7895a",
    "src/bridges.js:1-56": "967c736fa8a829ba",
    "src/drag.js:3-48": "d889b666691211a0"
  }
}
---
@@ zh solution
### 代码
{{code:src/bridges.js:1-56}}
{{code:src/board.js:58-80}}
{{code:src/drag.js:3-48}}

@@ en solution
### Code
{{code:src/bridges.js:1-56}}
{{code:src/board.js:58-80}}
{{code:src/drag.js:3-48}}

@@ file index.html html
<main lang="en">
  <header>
    <strong>Wireboard</strong>
    <nav aria-label="Line jumps">
      <button id="arc" aria-pressed="true">Arc</button>
      <button id="gap" aria-pressed="false">Gap</button>
      <button id="flat" aria-pressed="false">Flat</button>
    </nav>
  </header>
  <svg viewBox="0 0 560 320" aria-label="Drag between dots to draw a wire">
    <defs>
      <pattern
        id="grid"
        width="20"
        height="20"
        patternUnits="userSpaceOnUse"
        x="-10"
        y="-10"
      >
        <circle cx="10" cy="10" r="1.5" fill="#d8dce3" />
      </pattern>
    </defs>
    <rect width="560" height="320" fill="url(#grid)" />
    <g id="wires">
      <g id="saved"></g>
      <g id="draft"></g>
    </g>
  </svg>
  <footer>
    <button id="undo">↶ Undo</button>
    <button id="clear">Clear</button>
    <button id="sample">Example</button>
    <output></output>
  </footer>
  <small>Drag between grid points to draw a connector.</small>
</main>

@@ file src/bridges.js javascript
function segments([[x, y], [u, v]]) {
  return [
    { horizontal: true, fixed: y, from: x, to: u },
    { horizontal: false, fixed: u, from: y, to: v },
  ].filter((part) => part.from !== part.to);
}

function inside(value, { from, to }) {
  // [zh] 排除两端，拐角和丁字接头也就不会被当作穿越。
  // [en] Excluding both ends also rules out elbows and T-junctions.
  return value > Math.min(from, to) && value < Math.max(from, to);
}

function crossings(part, below) {
  const hits = new Set();
  for (const other of below) {
    if (
      part.horizontal !== other.horizontal &&
      inside(other.fixed, part) &&
      inside(part.fixed, other)
    ) {
      hits.add(other.fixed);
    }
  }
  // [zh] 从右往左或从下往上画时，必须先处理坐标较大的交点。
  // [en] Visit larger coordinates first on leftward or upward runs.
  const direction = Math.sign(part.to - part.from);
  return [...hits].sort((a, b) => direction * (a - b));
}

function buildPath(wire, below, style) {
  const parts = segments(wire);
  let path = 'M' + wire[0];
  let count = 0;

  for (const part of parts) {
    const { horizontal, fixed, from, to } = part;
    const point = (n) => (horizontal ? [n, fixed] : [fixed, n]);
    const forward = from < to;
    // [zh] 交点至少相隔一格（20），半径 8 的相邻拱桥不会重叠。
    // [en] With a grid pitch of 20, adjacent radius-8 arcs cannot overlap.
    const radius = forward ? 8 : -8;
    for (const hit of crossings(part, below)) {
      count++;
      if (style === 'flat') {
        continue;
      }
      path += 'L' + point(hit - radius);
      path += style === 'arc' ? `A8 8 0 0 ${Number(forward)} ` : 'M';
      path += point(hit + radius);
    }
    path += 'L' + point(to);
  }

  return { path, count, parts };
}

@@ file src/board.js javascript
const example = [
  [
    [40, 100],
    [400, 280],
  ],
  [
    [520, 220],
    [160, 40],
  ],
  [
    [60, 160],
    [300, 40],
  ],
  [
    [60, 280],
    [240, 220],
  ],
];
const colors = ['#087f72', '#5054cf', '#df591e', '#b43d78'];
const svg = document.querySelector('svg');
const saved = document.querySelector('#saved');
const draft = document.querySelector('#draft');
const below = [];
let committed = 0;
const undo = document.querySelector('#undo');
const clearBoard = document.querySelector('#clear');
const modes = document.querySelectorAll('nav button');
let routes = example.slice();
let mode = 'arc';

function shape(tag, attrs) {
  const node = document.createElementNS(svg.namespaceURI, tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, value);
  }
  return node;
}

function renderWire(wire, index) {
  const { path, count, parts } = buildPath(wire, below, mode);
  const stroke = colors[index % colors.length];
  const group = shape('g', { stroke });
  if (mode === 'arc') {
    group.append(shape('path', { d: path, class: 'outline' }));
  }
  group.append(shape('path', { d: path, class: 'wire' }));
  for (const [cx, cy] of wire) {
    group.append(shape('circle', { cx, cy, r: 6 }));
  }
  return { group, count, parts };
}

function statusText(total) {
  document.querySelector('output').textContent =
    total === 1 ? '1 crossing' : total + ' crossings';
}

function preview(wire) {
  // [zh] 仅新线跨越旧线，拖动时可以复用已绘制的图层和线段。
  // [en] Only the newest wire jumps. Reuse the existing layer and segments.
  const { group, count } = renderWire(wire, routes.length);
  draft.replaceChildren(group);
  statusText(committed + count);
}

function draw() {
  below.length = 0;
  committed = 0;
  const layer = document.createDocumentFragment();
  routes.forEach((wire, index) => {
    const { group, count, parts } = renderWire(wire, index);
    layer.append(group);
    below.push(...parts);
    committed += count;
  });
  saved.replaceChildren(layer);
  draft.replaceChildren();
  statusText(committed);
  undo.disabled = clearBoard.disabled = !routes.length;
}

for (const button of modes) {
  button.onclick = () => {
    mode = button.id;
    for (const item of modes) {
      item.setAttribute('aria-pressed', item === button);
    }
    draw();
  };
}

undo.onclick = () => {
  routes.pop();
  draw();
};
clearBoard.onclick = () => {
  routes = [];
  draw();
};
document.querySelector('#sample').onclick = () => {
  routes = example.slice();
  draw();
};
draw();

@@ file src/drag.js javascript
let drag = null;

function snap({ clientX, clientY }) {
  // [zh] 先把屏幕坐标变回画布坐标，再吸附到网格，缩放后仍然对齐。
  // [en] Invert the view transform before snapping so zoom preserves alignment.
  const point = new DOMPoint(clientX, clientY).matrixTransform(
    svg.getScreenCTM().inverse(),
  );
  const grid = (n, size) =>
    Math.max(20, Math.min(size - 20, Math.round(n / 20) * 20));
  return [grid(point.x, 560), grid(point.y, 320)];
}

svg.onpointerdown = (event) => {
  if (drag || event.button !== 0) {
    return;
  }
  svg.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, start: snap(event) };
};

svg.onpointermove = (event) => {
  if (drag?.id === event.pointerId) {
    preview([drag.start, snap(event)]);
  }
};

svg.onpointerup = (event) => {
  if (drag?.id !== event.pointerId) {
    return;
  }
  const end = snap(event);
  if (drag.start[0] !== end[0] || drag.start[1] !== end[1]) {
    routes.push([drag.start, end]);
  }
  drag = null;
  draw();
};

// [zh] 捕获被取消时清掉预览，未完成的线不能进入撤销历史。
// [en] On capture loss, discard the preview without adding an undo step.
svg.onlostpointercapture = (event) => {
  if (drag?.id === event.pointerId) {
    drag = null;
    draft.replaceChildren();
    statusText(committed);
  }
};

@@ file board.css css
body {
  margin: 0;
  color: #252945;
  font: 14px/1.5 system-ui;
}

main {
  max-width: 840px;
  margin: auto;
}

header,
footer,
nav {
  display: flex;
  align-items: center;
  gap: 4px;
}

header,
footer {
  padding: 12px clamp(8px, 3vw, 22px);
}

strong {
  font-size: clamp(15px, 3vw, 19px);
  letter-spacing: -0.04em;
}

nav {
  background: #eff0f6;
  margin-left: auto;
  border-radius: 9px;
  padding: 3px;
}

button {
  color: inherit;
  font: 600 13px/1.4 system-ui;
  padding: 7px clamp(7px, 2vw, 14px);
  border: 0;
  border-radius: 6px;
  background: transparent;
}

button:enabled:hover {
  background: #e0e2f5;
}

button[aria-pressed='true'],
button[aria-pressed='true']:hover {
  background: #303457;
  color: white;
}

button:disabled {
  opacity: 0.4;
}

svg {
  display: block;
  width: 100%;
  background: #fbfbfe;
  border-block: 1px solid #e2e4ef;
  cursor: crosshair;
  touch-action: none;
  user-select: none;
}

#wires {
  fill: white;
  stroke-width: 4;
  pointer-events: none;
}

path {
  fill: none;
  stroke-width: 5;
  stroke-linejoin: round;
}

.outline {
  stroke: #fbfbfe;
  stroke-width: 12;
}

footer button {
  background: #eff0f6;
}

output {
  margin-left: auto;
  font:
    600 12px Menlo,
    monospace;
  color: #5054af;
}

small {
  display: block;
  text-align: center;
  color: #606481;
}
