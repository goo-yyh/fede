---
{
  "date": "2026-12-25",
  "track": "fe",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "React",
    "SVG",
    "clip-path",
    "Pointer Events"
  ],
  "sources": [
    {
      "title": "Replace hold to compare with a draggable before/after split view",
      "url": "https://github.com/exterkamp/scuba-fix/pull/3",
      "date": "2026-12-21",
      "accessed": "2026-12-24",
      "status": "scuba-fix #3 merged December 21 UTC. The Angular image preview clips the corrected canvas and supports pointer and keyboard comparison. This independent React example draws a fictional lighthouse in two palettes with shared SVG geometry and restores the starting split on cancellation."
    }
  ],
  "zh": {
    "title": "对比日景和暮景，拖动时别让灯塔错位",
    "summary": "插画师要对照同一张海报的日景和暮景配色。拖动分界线时，如果一侧的图跟着变窄，就没法对比塔身同一处的颜色。\n起初左边是日景，右边是暮景。把正中的圆钮向右拖到分界线穿过灯塔，再拖到最右端松手，最后点「居中」。\n\n分界线经过塔身时，左边露出日景，右边保留暮景。塔顶不动，两侧的横条连成一条。\n松手后整幅画都是日景，日景占比为 100%，圆钮仍在画面内。\n点「居中」后日景回到 50%，右半幅恢复暮景。",
    "focus": "两幅等大的插图共用坐标，只裁切上层。圆钮在两端向内收，分段映射抓取点两侧的距离，避免拿起圆钮时画面跳动。",
    "result": "拖过塔身时两层轮廓重合。右端显示 100% 日景，居中后回到 50%。",
    "reason": ""
  },
  "en": {
    "title": "Keep the lighthouse aligned as you slide from day to dusk",
    "summary": "An illustrator wants to compare daylight and dusk colors on the same poster. If one picture shrinks with the divider, it becomes impossible to compare the same spot on the tower.\nDay starts on the left and dusk on the right. Drag the center knob right until the divider crosses the tower. Keep dragging to the right edge, release, then select Center.\n\nAs the divider crosses the tower, daylight appears on the left and dusk remains on the right. The roof stays put and the stripe lines up across the seam.\nRelease to see the whole scene in daylight at 100%. The knob stays inside the picture.\nSelect Center to return to 50% daylight and restore dusk on the right half.",
    "focus": "Clip the upper of two equally sized illustrations in a shared coordinate system. Map each side of the grab point separately to keep an inset knob from causing a jump at the edges.",
    "result": "The two tower outlines coincide as the divider passes. The right edge shows 100% daylight and Center returns to 50%.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "react",
  "entry": "index.html",
  "environment": "Chrome 159.0.8154.113 · macOS arm64 · React 18.3.1",
  "checks": [
    {
      "selector": "svg .tower",
      "count": 2
    },
    {
      "selector": "[role=slider][aria-valuenow=\"50\"]",
      "count": 1
    },
    {
      "selector": "output",
      "text": "50%"
    },
    {
      "selector": "#to50[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": "button[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": ".scene[style*=\"--cut: 50%\"]",
      "count": 1
    },
    {
      "selector": "svg .tower",
      "count": 2
    },
    {
      "selector": "#to0",
      "click": true
    },
    {
      "selector": "[role=slider][aria-valuenow=\"0\"]",
      "count": 1
    },
    {
      "selector": "output",
      "text": "0%"
    },
    {
      "selector": "#to0[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": "button[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": ".scene[style*=\"--cut: 0%\"]",
      "count": 1
    },
    {
      "selector": "svg .tower",
      "count": 2
    },
    {
      "selector": "#to100",
      "click": true
    },
    {
      "selector": "[role=slider][aria-valuenow=\"100\"]",
      "count": 1
    },
    {
      "selector": "output",
      "text": "100%"
    },
    {
      "selector": "#to100[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": "button[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": ".scene[style*=\"--cut: 100%\"]",
      "count": 1
    },
    {
      "selector": "svg .tower",
      "count": 2
    },
    {
      "selector": "#to50",
      "click": true
    },
    {
      "selector": "[role=slider][aria-valuenow=\"50\"]",
      "count": 1
    },
    {
      "selector": "output",
      "text": "50%"
    },
    {
      "selector": "#to50[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": "button[aria-pressed=true]",
      "count": 1
    },
    {
      "selector": ".scene[style*=\"--cut: 50%\"]",
      "count": 1
    },
    {
      "selector": "svg .tower",
      "count": 2
    }
  ],
  "output": "",
  "excerpts": {
    "Coast.tsx:1-62": "7a5c5b58256a8575",
    "coast.css:1-141": "e68d1566a43bd11d",
    "main.tsx:1-146": "136b48448e366978"
  }
}
---

@@ zh solution
### 代码
{{code:coast.css:1-141}}
{{code:main.tsx:1-146}}
{{code:Coast.tsx:1-62}}

@@ en solution
### Code
{{code:coast.css:1-141}}
{{code:main.tsx:1-146}}
{{code:Coast.tsx:1-62}}

@@ file coast.css css
body {
  margin: 0;
  background: #f9f5ea;
  color: #193537;
  font: 16px system-ui;
}

main {
  max-width: 680px;
  margin: auto;
  padding: 0 16px;
}

header,
nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

header {
  padding: 15px 0;
}

h1 {
  margin: 0;
  font:
    bold 26px Georgia,
    serif;
}

output {
  font:
    600 14px ui-monospace,
    monospace;
}

.scene {
  position: relative;
  aspect-ratio: 600/320;
  cursor: ew-resize;
  touch-action: none;
  user-select: none;
  overflow: hidden;
  border-radius: 6px;
}

svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.day {
  --sky: #73cbd7;
  --light: #ffeaba;
  --sun: #fff7cc;
  --sea: #268896;
  --ink: #14383f;
  --rock: #538071;
  --paper: #fffbe9;
  --paint: #d74c31;
}

.dusk {
  /* [zh] 两层始终占满同一画框。只裁掉暮景左侧，塔身穿过分界线时才不会错位。 */
  /* [en] Both layers fill the same frame. Clip only the left of the dusk layer to keep the tower aligned across the seam. */
  clip-path: inset(0 0 0 var(--cut));
  --sky: #443875;
  --light: #ff9261;
  --sun: #ffc66c;
  --sea: #53457f;
  --ink: #191e42;
  --rock: #483355;
  --paper: #ffc198;
  --paint: #953453;
}

.line {
  position: absolute;
  left: var(--cut);
  height: 100%;
  width: 2px;
  transform: translateX(-50%);
  background: white;
  box-shadow: 0 0 4px #10142566;
}

.knob {
  position: absolute;
  top: 74%;
  left: clamp(26px, var(--cut), 100% - 26px);
  transform: translate(-50%, -50%);
  background: white;
  color: #193537;
  box-shadow: 0 2px 9px #1115;
  border-radius: 50%;
  width: 44px;
  height: 44px;
  display: grid;
  place-content: center;
  font: bold 24px system-ui;
}

nav {
  margin: 14px 0 10px;
}

button {
  border: 1px solid #869c93;
  color: inherit;
  background: transparent;
  border-radius: 6px;
  height: 44px;
  flex: 1;
  font: 600 15px system-ui;
}

button:hover {
  background: #ebe7da;
}

button[aria-pressed='true'] {
  background: #193537;
  color: white;
  border-color: #193537;
}

:focus-visible {
  outline: 3px solid #cd4826;
  outline-offset: 2px;
}

p {
  margin: 0 0 14px;
  font-size: 14px;
  color: #445d5b;
}

@@ file main.tsx tsx
import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Coast } from './Coast.tsx';

const t = (zh: string, en: string) =>
  document.documentElement.lang === 'zh' ? zh : en;
const clamp = (x: number) => Math.max(0, Math.min(100, x));
type Grab = { id: number; start: number; anchor: number };
type Pointer = React.PointerEvent<HTMLDivElement>;

function App() {
  const [day, setDay] = useState(50);
  const drag = useRef<Grab | null>(null);
  const thumb = useRef<HTMLSpanElement>(null);

  function move(e: Pointer) {
    const grab = drag.current;
    if (!grab || grab.id !== e.pointerId) {
      return;
    }
    const { width, left } = e.currentTarget.getBoundingClientRect();
    const x = clamp((100 * (e.clientX - left)) / width);
    const { anchor, start } = grab;
    // [zh] 圆钮在画面边缘会向内收。把按下点两侧的路程分别映射到剩余画幅，按下时不跳，拖到边缘仍能走满。
    // [en] The knob sits inset at the edges. Scale each side of the grab point separately so the split starts still and can reach both ends.
    if (x === 0 || x === 100) {
      setDay(x);
    } else if (x < anchor) {
      setDay((start * x) / anchor);
    } else if (x > anchor) {
      setDay(start + ((100 - start) * (x - anchor)) / (100 - anchor));
    } else {
      setDay(start);
    }
  }

  function begin(e: Pointer) {
    if (drag.current || e.button !== 0) {
      return;
    }
    const scene = e.currentTarget;
    const { width, left } = scene.getBoundingClientRect();
    const onKnob = thumb.current?.contains(e.target as Node);
    drag.current = {
      id: e.pointerId,
      start: day,
      anchor: onKnob ? clamp((100 * (e.clientX - left)) / width) : day,
    };
    thumb.current?.focus({ preventScroll: true });
    scene.setPointerCapture(e.pointerId);
    move(e);
  }

  function finish(e: Pointer) {
    const grab = drag.current;
    if (grab?.id !== e.pointerId) {
      return;
    }
    // [zh] 正常松手之后也会丢失捕获。先结束手势，避免随后的事件把结果撤回。
    // [en] A normal release also loses capture. End the gesture so the later event cannot undo the result.
    if (e.type === 'pointerup') {
      move(e);
    } else {
      setDay(grab.start);
    }
    drag.current = null;
  }

  function step(e: React.KeyboardEvent) {
    const target: Record<string, number> = {
      ArrowLeft: day - 1,
      ArrowDown: day - 1,
      ArrowRight: day + 1,
      ArrowUp: day + 1,
      Home: 0,
      End: 100,
    };
    if (Object.hasOwn(target, e.key) && !drag.current) {
      e.preventDefault();
      setDay(clamp(Math.round(target[e.key])));
    }
  }

  const value = Math.round(day);
  return (
    <main>
      <header>
        <h1>{t('北岬灯塔', 'North Cape')}</h1>
        <output>
          {t('日景', 'Day')} {value}%
        </output>
      </header>
      <div
        className="scene"
        style={{ '--cut': day + '%' } as React.CSSProperties}
        onPointerDown={begin}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
      >
        <Coast tone="day" />
        <Coast tone="dusk" />
        <span className="line" />
        <span
          className="knob"
          ref={thumb}
          role="slider"
          tabIndex={0}
          aria-label={t('日景占比', 'Daylight coverage')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={value}
          aria-valuetext={value + '%'}
          onKeyDown={step}
        >
          ‹ ›
        </span>
      </div>
      <nav aria-label={t('切换画面', 'Views')}>
        {[
          [100, t('全日景', 'Day')],
          [50, t('居中', 'Center')],
          [0, t('全暮景', 'Dusk')],
        ].map(([n, label]) => (
          <button
            key={n}
            id={'to' + n}
            aria-pressed={day === n}
            onClick={() => setDay(Number(n))}
          >
            {label}
          </button>
        ))}
      </nav>
      <p>
        {t(
          '拖动分界线，或用方向键微调。',
          'Drag the divider or fine-tune with arrow keys.',
        )}
      </p>
    </main>
  );
}

createRoot(document.getElementById('app')!).render(<App />);

@@ file Coast.tsx tsx
import React from 'react';

export function Coast({ tone }: { tone: 'day' | 'dusk' }) {
  return (
    <svg viewBox="0 0 600 320" className={tone} aria-hidden="true">
      <defs>
        <linearGradient id={tone} x2="0" y2="1">
          <stop stopColor="var(--sky)" />
          <stop offset=".65" stopColor="var(--light)" />
        </linearGradient>
      </defs>
      <path fill={'url(#' + tone + ')'} d="M0 0H600V320H0Z" />
      <circle cx="154" cy="113" r="54" fill="var(--sun)" />
      <path
        fill="none"
        stroke="var(--ink)"
        strokeWidth="3"
        d="M225 79q12 -2 16 7q3 -9 16 -11M257 58q9 0 12 6q4 -9 13 -9M203 57q8 0 12 5q4 -8 12 -9"
      />
      <path
        fill="var(--rock)"
        opacity=".55"
        d="M0 168L55 151L112 174L178 164L285 200H0Z"
      />
      <path fill="var(--sea)" d="M0 190H600V320H0Z" />
      <path
        stroke="var(--sun)"
        strokeWidth="4"
        d="M96 199H220M134 209H190M102 220H165M139 231H201M120 244H170M152 259H212M123 277H181"
      />
      <path
        stroke="var(--light)"
        strokeWidth="2"
        d="M12 226H78M46 270H99M220 236H271M235 214H303M68 295H205M242 291H342"
      />
      <g className="tower">
        <path fill="var(--paper)" d="M375 100H405L417 210H363Z" />
        <path
          fill="var(--paint)"
          d="M371 135H409L412 162H368Z M374 80H406V103H374Z"
        />
        <path fill="var(--sun)" d="M378 83H402V99H378Z" />
        <path
          fill="var(--ink)"
          d="M366 80L390 61L414 80Z M367 100H413V106H367Z M386 113H394V126H386Z M384 181H396V207H384Z"
        />
        <path fill="var(--ink)" opacity=".2" d="M396 106H406L417 209H399Z" />
      </g>
      <path
        fill="var(--rock)"
        d="M600 150L514 183L475 176L441 198L354 199L318 222L406 237L350 266L277 272L204 320H600Z"
      />
      <path
        fill="var(--ink)"
        d="M600 190L486 212L452 243L399 248L342 298L291 300L250 320H600Z"
      />
      <path fill="var(--paper)" d="M444 203V171H485V203Z" />
      <path fill="var(--paint)" d="M435 174L464 154L494 174Z" />
      <path fill="var(--sun)" d="M452 181H462V192H452Z" />
    </svg>
  );
}

@@ file index.html html
<div id="app"></div>
