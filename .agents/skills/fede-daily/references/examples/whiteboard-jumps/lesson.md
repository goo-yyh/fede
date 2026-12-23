---
{
  "date": "2026-12-17",
  "track": "fe",
  "revision": 12,
  "types": [
    "工程实现",
    "工程难题"
  ],
  "tags": [
    "SVG",
    "Pointer Events",
    "React"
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
  "runtime": "react",
  "entry": "index.html",
  "environment": "Chrome 159 · React 18.3.1",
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
    "main.tsx:111-139": "8eee3abd7051c024",
    "src/bridges.ts:11-66": "892f8a94e896e370",
    "src/drag.ts:1-66": "d673119a8b4c1422"
  }
}
---
@@ zh solution
### 代码
{{code:src/bridges.ts:11-66}}
{{code:main.tsx:111-139}}
{{code:src/drag.ts:1-66}}

@@ en solution
### Code
{{code:src/bridges.ts:11-66}}
{{code:main.tsx:111-139}}
{{code:src/drag.ts:1-66}}

@@ file index.html html
<div id="app"></div>

@@ file src/bridges.ts typescript
export type Point = [x: number, y: number];
export type Wire = [Point, Point];
export type Mode = 'arc' | 'gap' | 'flat';
export type Segment = {
  horizontal: boolean;
  fixed: number;
  from: number;
  to: number;
};

function segments([[x, y], [u, v]]: Wire): Segment[] {
  return [
    { horizontal: true, fixed: y, from: x, to: u },
    { horizontal: false, fixed: u, from: y, to: v },
  ].filter((part) => part.from !== part.to);
}

function inside(value: number, { from, to }: Segment) {
  // [zh] 排除两端，拐角和丁字接头也就不会被当作穿越。
  // [en] Excluding both ends also rules out elbows and T-junctions.
  return value > Math.min(from, to) && value < Math.max(from, to);
}

function crossings(part: Segment, below: Segment[]) {
  const hits = new Set<number>();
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

export function buildPath(wire: Wire, below: Segment[], style: Mode) {
  const parts = segments(wire);
  let path = 'M' + wire[0];
  let count = 0;

  for (const part of parts) {
    const { horizontal, fixed, from, to } = part;
    const point = (n: number) => (horizontal ? [n, fixed] : [fixed, n]);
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

@@ file src/drag.ts typescript
import { useRef, useState, type PointerEvent } from 'react';
import type { Point, Wire } from './bridges.ts';

type BoardPointer = PointerEvent<SVGSVGElement>;

function snap({ currentTarget, clientX, clientY }: BoardPointer): Point {
  // [zh] 先把屏幕坐标变回画布坐标，再吸附到网格，缩放后仍然对齐。
  // [en] Invert the view transform before snapping so zoom preserves alignment.
  const point = new DOMPoint(clientX, clientY).matrixTransform(
    currentTarget.getScreenCTM()!.inverse(),
  );
  const grid = (n: number, size: number) =>
    Math.max(20, Math.min(size - 20, Math.round(n / 20) * 20));
  return [grid(point.x, 560), grid(point.y, 320)];
}

export function useDrawing(commit: (wire: Wire) => void) {
  const drag = useRef<{ id: number; origin: Point } | null>(null);
  const [draft, setDraft] = useState<Wire | null>(null);

  function start(event: BoardPointer) {
    if (drag.current || event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, origin: snap(event) };
  }

  function move(event: BoardPointer) {
    if (drag.current?.id === event.pointerId) {
      setDraft([drag.current.origin, snap(event)]);
    }
  }

  // [zh] 捕获被取消时清掉预览，未完成的线不能进入撤销历史。
  // [en] On capture loss, discard the preview without adding an undo step.
  function cancel(event: BoardPointer) {
    if (drag.current?.id === event.pointerId) {
      drag.current = null;
      setDraft(null);
    }
  }

  function finish(event: BoardPointer) {
    if (drag.current?.id !== event.pointerId) {
      return;
    }
    const { origin } = drag.current;
    const end = snap(event);
    if (origin[0] !== end[0] || origin[1] !== end[1]) {
      commit([origin, end]);
    }
    cancel(event);
  }

  return {
    draft,
    events: {
      onPointerDown: start,
      onPointerMove: move,
      onPointerUp: finish,
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
    },
  };
}

@@ file main.tsx tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import {
  buildPath,
  type Wire,
  type Mode,
  type Segment,
} from './src/bridges.ts';
import { useDrawing } from './src/drag.ts';

const example: Wire[] = [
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
const hint =
  document.documentElement.lang === 'zh'
    ? '在两个网格点之间拖动画线。'
    : 'Drag between grid points to draw a connector.';

function wireShape(wire: Wire, index: number, path: string, mode: Mode) {
  const stroke = colors[index % colors.length];
  return (
    <g key={index} stroke={stroke}>
      {mode === 'arc' && <path d={path} className="outline" />}
      <path d={path} className="wire" />
      {wire.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={6} />
      ))}
    </g>
  );
}

function savedLayer(routes: Wire[], mode: Mode) {
  const below: Segment[] = [];
  let count = 0;
  const shapes = routes.map((wire, index) => {
    const result = buildPath(wire, below, mode);
    below.push(...result.parts);
    count += result.count;
    return wireShape(wire, index, result.path, mode);
  });
  return { below, count, layer: <g id="saved">{shapes}</g> };
}

function Grid() {
  return (
    <>
      <defs>
        <pattern
          id="grid"
          width={20}
          height={20}
          patternUnits="userSpaceOnUse"
          x={-10}
          y={-10}
        >
          <circle cx={10} cy={10} r={1.5} fill="#d8dce3" />
        </pattern>
      </defs>
      <rect width={560} height={320} fill="url(#grid)" />
    </>
  );
}

const modes = [
  { id: 'arc', label: 'Arc' },
  { id: 'gap', label: 'Gap' },
  { id: 'flat', label: 'Flat' },
] as const;

type ToolbarProps = {
  mode: Mode;
  setMode: (mode: Mode) => void;
};

function Toolbar({ mode, setMode }: ToolbarProps) {
  return (
    <header>
      <strong>Wireboard</strong>
      <nav aria-label="Line jumps">
        {modes.map(({ id, label }) => (
          <button
            key={id}
            id={id}
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
          >
            {label}
          </button>
        ))}
      </nav>
    </header>
  );
}

function Board() {
  const [routes, setRoutes] = React.useState(example);
  const [mode, setMode] = React.useState<Mode>('arc');
  const { draft, events } = useDrawing((wire) =>
    setRoutes((prev) => [...prev, wire]),
  );

  // [zh] 仅新线跨越旧线，拖动时可以复用已绘制的图层和线段。
  // [en] Only the newest wire jumps. Reuse the existing layer and segments.
  const saved = React.useMemo(() => savedLayer(routes, mode), [routes, mode]);
  const preview = draft && buildPath(draft, saved.below, mode);
  const total = saved.count + (preview?.count ?? 0);
  const disabled = !routes.length;
  const undo = () => setRoutes((prev) => prev.slice(0, -1));

  return (
    <main>
      <Toolbar mode={mode} setMode={setMode} />
      <svg viewBox="0 0 560 320" aria-label={hint} {...events}>
        <Grid />
        <g id="wires">
          {saved.layer}
          <g id="draft">
            {draft &&
              preview &&
              wireShape(draft, routes.length, preview.path, mode)}
          </g>
        </g>
      </svg>
      <footer>
        <button id="undo" disabled={disabled} onClick={undo}>
          ↶ Undo
        </button>
        <button id="clear" disabled={disabled} onClick={() => setRoutes([])}>
          Clear
        </button>
        <button id="sample" onClick={() => setRoutes(example)}>
          Example
        </button>
        <output>{total === 1 ? '1 crossing' : total + ' crossings'}</output>
      </footer>
      <small>{hint}</small>
    </main>
  );
}

createRoot(document.getElementById('app')!).render(<Board />);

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
