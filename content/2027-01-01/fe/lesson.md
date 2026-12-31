---
{
  "date": "2027-01-01",
  "track": "fe",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "React",
    "Marquee selection",
    "Pointer Events",
    "Hit testing"
  ],
  "sources": [
    {
      "title": "designer-GB #29 · Marquee selection and bulk chart edits",
      "url": "https://github.com/stoy109/designer-GB/pull/29",
      "date": "2026-12-31",
      "accessed": "2026-12-31",
      "status": "Merged Dec 31 UTC. The chart editor supports toggling marks with a modified marquee drag from empty lane space. No release inferred. This independent React lighting board uses plain drag, positive area overlap, live inversion and a local cue. It does not implement timeline editing."
    }
  ],
  "zh": {
    "title": "拖框切换一组舞台灯，缩回选框时别留下误亮的灯",
    "summary": "排练时，灯光师要把框里的灯逐盏反转，亮的熄灭，灭的点亮。松手前还得能缩小范围，移出选框的灯应恢复原状。\n起初只有 A1 和 B2 亮着。从 C4 右下方的空白处按住，向左上拖到 B2 中心，先别松手。再拖回 C3 中心，松手后点「复位」。\n\n拖到 B2 时，选框碰到 6 盏灯。B2 熄灭，B3、B4、C2、C3、C4 点亮，框外的 A1 仍亮着。\n退到 C3 时，B2 重新亮起，B3、B4、C2 熄灭。松手后选框消失，只剩 A1、B2、C3、C4 亮着。\n复位后又只有 A1 和 B2 亮着。",
    "focus": "反向拖框时将两端规范成矩形，用实际按钮与选框的正面积交集命中。每次从按下时的灯态反转，缩框移出的灯立即还原，取消不提交。",
    "result": "拖到 B2 时命中 6 盏，退到 C3 后松手只亮 4 盏，复位后亮 2 盏。",
    "reason": ""
  },
  "en": {
    "title": "Shrink a drag selection without leaving stray stage lights on",
    "summary": "During rehearsal the lighting operator wants to flip each light in a box, turning lit ones off and dark ones on. While the drag is still in progress, lights that leave the box should return to their original state.\nOnly A1 and B2 start on. Press in the empty space below and to the right of C4 and drag up and left to the center of B2. Keep holding, move back to the center of C3, release and click Reset.\n\nAt B2 the box overlaps 6 lights. B2 goes dark, B3, B4, C2, C3 and C4 turn on and A1 stays lit outside the box.\nBack at C3, B2 lights up again and B3, B4 and C2 go dark. Release to dismiss the box with only A1, B2, C3 and C4 lit.\nReset leaves only A1 and B2 on again.",
    "focus": "Normalize the two corners and require positive overlap with each button. Flip against the pointer-down snapshot on every move so retreat restores lights immediately and cancellation commits nothing.",
    "result": "The box hits 6 lights at B2. Releasing at C3 leaves 4 on. Reset restores 2 lit lights.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "react",
  "entry": "index.html",
  "environment": "Chrome 159 · React 18.3.1 · macOS arm64",
  "checks": [
    {
      "selector": ".rig button:visible",
      "count": 12
    },
    {
      "selector": "#A1[aria-pressed=true],#B2[aria-pressed=true]",
      "count": 2
    },
    {
      "selector": ".rig [aria-pressed=true]",
      "count": 2
    },
    {
      "selector": "#B2",
      "click": true
    },
    {
      "selector": "#B2[aria-pressed=false]",
      "count": 1
    },
    {
      "selector": "#C3",
      "click": true
    },
    {
      "selector": "#C4",
      "click": true
    },
    {
      "selector": "#A1[aria-pressed=true],#C3[aria-pressed=true],#C4[aria-pressed=true]",
      "count": 3
    },
    {
      "selector": "output",
      "text": "3 / 12"
    },
    {
      "selector": "#reset",
      "click": true
    },
    {
      "selector": "#A1[aria-pressed=true],#B2[aria-pressed=true]",
      "count": 2
    },
    {
      "selector": ".rig [aria-pressed=true]",
      "count": 2
    },
    {
      "selector": "output",
      "text": "2 / 12"
    },
    {
      "selector": ".box",
      "count": 0
    }
  ],
  "output": "",
  "excerpts": {
    "main.tsx:1-52": "039a5cf9a5a78211",
    "marquee.ts:1-47": "f920835c473ef7aa",
    "rig.css:1-115": "0126554815a35707",
    "useRig.ts:1-80": "864fa44076cee3ba"
  }
}
---

@@ zh solution
### 代码
{{code:marquee.ts:1-47}}
{{code:main.tsx:1-52}}
{{code:useRig.ts:1-80}}
{{code:rig.css:1-115}}

@@ en solution
### Code
{{code:marquee.ts:1-47}}
{{code:main.tsx:1-52}}
{{code:useRig.ts:1-80}}
{{code:rig.css:1-115}}

@@ file marquee.ts typescript
export type Point = { x: number; y: number };
export type Drag = {
  id: number;
  start: Point;
  base: Set<string>;
};

export function flip(base: Set<string>, ids: string[]) {
  const next = new Set(base);
  for (const id of ids) {
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
  }
  return next;
}

export function preview(rig: HTMLElement, drag: Drag, end: Point) {
  const { x, y } = drag.start;
  const left = Math.min(x, end.x);
  const top = Math.min(y, end.y);
  const right = Math.max(x, end.x);
  const bottom = Math.max(y, end.y);
  const box = { left, top, width: right - left, height: bottom - top };

  const origin = rig.getBoundingClientRect();
  const hits: string[] = [];
  for (const lamp of rig.querySelectorAll('button')) {
    const r = lamp.getBoundingClientRect();
    // [zh] 转到灯板坐标。只擦到边或选框宽度为零都不算。
    // [en] In board space, ignore edge contact and zero area.
    const dx =
      Math.min(right, r.right - origin.left) -
      Math.max(left, r.left - origin.left);
    const dy =
      Math.min(bottom, r.bottom - origin.top) -
      Math.max(top, r.top - origin.top);
    if (dx > 0 && dy > 0) {
      hits.push(lamp.id);
    }
  }
  // [zh] 每帧从按下时的灯态重算，缩框就能还原离开的灯。
  // [en] Replay from pointer down so retreat restores lights.
  return { box, lit: flip(drag.base, hits) };
}

@@ file main.tsx tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import { useRig } from './useRig.ts';

const ids = ['A', 'B', 'C'].flatMap((row) => [1, 2, 3, 4].map((n) => row + n));
const zh = document.documentElement.lang === 'zh';

function App() {
  const { lit, box, events, toggle, reset } = useRig();
  return (
    <main>
      <header>
        <h1>{zh ? '舞台灯控' : 'Stage lights'}</h1>
        <output>
          {zh ? '已亮' : 'Lit'} · {lit.size} / 12
        </output>
      </header>
      <section
        className="rig"
        tabIndex={-1}
        {...events}
        aria-label={zh ? '灯阵' : 'Lighting rig'}
      >
        {ids.map((id) => (
          <button
            key={id}
            id={id}
            aria-pressed={lit.has(id)}
            onClick={() => toggle(id)}
          >
            <i aria-hidden="true" />
            {id}
          </button>
        ))}
        {box && <div className="box" style={box} />}
      </section>
      <footer>
        <span>
          {zh
            ? '从空白处拖框，或点按单灯。'
            : 'Drag from a gap or tap a light.'}
          <br />
          {zh ? '按 Esc 取消拖动。' : 'Esc cancels a drag.'}
        </span>
        <button id="reset" onClick={reset}>
          {zh ? '复位' : 'Reset'}
        </button>
      </footer>
    </main>
  );
}
createRoot(document.getElementById('app')!).render(<App />);

@@ file useRig.ts typescript
import { useRef, useState } from 'react';
import type { PointerEvent, KeyboardEvent } from 'react';
import { flip, preview, type Drag } from './marquee.ts';

type Input = PointerEvent<HTMLElement>;
const initial = new Set(['A1', 'B2']);
function position(e: Input) {
  const r = e.currentTarget.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

export function useRig() {
  const [saved, setSaved] = useState(initial);
  const [frame, show] = useState<ReturnType<typeof preview> | null>(null);
  const active = useRef<Drag | null>(null);

  function cancel() {
    active.current = null;
    show(null);
  }

  function begin(e: Input) {
    const rig = e.currentTarget;
    if (active.current || e.target !== rig || e.button !== 0 || !e.isPrimary) {
      return;
    }
    rig.focus({ preventScroll: true });
    rig.setPointerCapture(e.pointerId);
    active.current = { id: e.pointerId, start: position(e), base: saved };
  }

  function update(e: Input, finish: boolean) {
    const drag = active.current;
    if (!drag || e.pointerId !== drag.id) {
      return;
    }
    // [zh] 松手位置可能比最后一次移动更远，提交前再测一次。
    // [en] Sample release too. The last move may fall short.
    const next = preview(e.currentTarget, drag, position(e));
    if (finish) {
      setSaved(next.lit);
      cancel();
    } else {
      show(next);
    }
  }

  function lost(e: Input) {
    if (active.current?.id === e.pointerId) {
      cancel();
    }
  }

  const events = {
    onPointerDown: begin,
    onPointerMove: (e: Input) => update(e, false),
    onPointerUp: (e: Input) => update(e, true),
    onLostPointerCapture: lost,
    onPointerCancel: lost,
    onBlur: cancel,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cancel();
      }
    },
  };

  function toggle(id: string) {
    if (!active.current) {
      setSaved((prev) => flip(prev, [id]));
    }
  }

  function reset() {
    cancel();
    setSaved(initial);
  }

  return { events, toggle, reset, lit: frame?.lit ?? saved, box: frame?.box };
}

@@ file rig.css css
body {
  margin: 0;
  background: #101824;
  color: #edf5ff;
}

main {
  max-width: 468px;
  margin: auto;
  padding: 16px 12px;
}

header,
footer,
button {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

h1 {
  margin: 0;
  font-size: 22px;
  letter-spacing: -0.5px;
}

output {
  color: #ffda82;
  font: bold 15px monospace;
}

.rig {
  position: relative;
  overflow: clip;
  margin: 14px 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 26px;
  gap: 12px;
  background:
    radial-gradient(#34435a 1px, transparent 1px) 0 0/10px 10px,
    #080f1b;
  border-radius: 15px;
  box-shadow: inset 0 0 0 1px #3b4b62;
  touch-action: none;
  user-select: none;
  cursor: crosshair;
  outline: none;
}

button {
  justify-content: center;
  border-radius: 9px;
  background: #1b2a40;
  color: #b8c9dd;
  border: 1px solid #40506a;
  font: bold 14px monospace;
  min-height: 44px;
}

.rig button {
  flex-direction: column;
  gap: 5px;
  height: 68px;
}

i {
  width: 24px;
  height: 24px;
  border: 2px solid #62738a;
  border-radius: 50%;
  background: #0b1220;
}

button[aria-pressed='true'] {
  color: #ffdfa3;
  border-color: #fbc772;
  background: #453123;
}

[aria-pressed='true'] i {
  background: #fff7c0;
  border-color: #ffb63a;
  box-shadow:
    0 0 16px #ff9e2d,
    inset 0 0 6px #ffb34e;
}

button:hover {
  border-color: white;
}

button:focus-visible {
  outline: 3px solid #75e8f8;
  outline-offset: 3px;
}

.box {
  position: absolute;
  pointer-events: none;
  background: #76ddff22;
  box-shadow: inset 0 0 0 2px #71eaff;
}

footer {
  color: #c2d2e4;
  font-size: 14px;
  gap: 8px;
}

#reset {
  padding: 0 15px;
  font: 600 14px system-ui;
  color: white;
}

@@ file index.html html
<div id="app"></div>
