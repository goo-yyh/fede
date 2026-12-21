---
{
  "date": "2026-12-22",
  "track": "fe",
  "revision": 2,
  "types": [
    "工程实现"
  ],
  "tags": [
    "SVG",
    "Viewport",
    "Zoom",
    "Keyboard navigation",
    "React"
  ],
  "sources": [
    {
      "title": "PV_station PR #82 · Implement viewport maths",
      "url": "https://github.com/Rouxxel/PV_station/pull/82",
      "date": "2026-12-19",
      "accessed": "2026-12-21",
      "status": "Merged December 19 UTC. The image viewport supports cursor-anchored zoom and tests the document point under the cursor. This independent SVG map uses normalized coordinates, fixed-size HTML pins, two zoom steps and its own fictional route."
    },
    {
      "title": "MDN · Element.getBoundingClientRect()",
      "url": "https://developer.mozilla.org/en-US/docs/Web/API/Element/getBoundingClientRect",
      "date": "living",
      "accessed": "2026-12-21",
      "status": "The rectangle is measured relative to the viewport, matching client coordinates."
    }
  ],
  "zh": {
    "title": "接连放大地图，让点中的地标留在原处",
    "summary": "看松湾航线时，想放大右上角的灯塔，地图却从正中放大，灯塔一下就跑出了画面。请让每次点中的地标都留在手指下方。\n全图上有西港 A、栈桥 B 和灯塔 C。先点 C，再点移动后的 B，然后点「上一步」和「全图」。\n\n地图放大到 2×，C 留在右上方原处，B 移到左下方，A 退出画面。\n放大到 4× 时，B 停在刚点的位置，C 退出画面。图钉大小始终不变。\n「上一步」恢复刚才的 2× 画面，「全图」让三个地标回到 1× 时的原位。",
    "focus": "从当前视窗反推锚点，用同一组比例更新 SVG 可见区域和等大图钉。换地标连续放大可检出复用初始原点造成的漂移。",
    "result": "点 C 到 2× 后再点 B 到 4×，各次点中的图钉均保持原位及大小。回退和全图恢复前两幅画面。",
    "reason": ""
  },
  "en": {
    "title": "Keep each landmark in place as you zoom in twice",
    "summary": "On the Pine Bay route, zooming from the middle can move the lighthouse in the upper right out of view. Keep each landmark under your finger when you zoom in.\nThe full map shows West Port A, Pier B and Lighthouse C. Tap C, then tap B at its new location. Choose Back and then Full map.\n\nAt 2×, C stays in place in the upper right, B moves to the lower left and A leaves the map.\nAt 4×, B stays where you just tapped it and C leaves the map. The pins stay the same size throughout.\nBack restores the previous 2× view. Full map returns all three landmarks to their original positions at 1×.",
    "focus": "Recover each anchor from the current view and project fixed-size pins through the same SVG viewport. Switching anchors exposes drift from reusing the initial origin.",
    "result": "Tap C for 2× and then B for 4×. Each tapped pin keeps its position and size. Back and Full map restore the earlier views.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "react",
  "entry": "index.html",
  "environment": "Chrome 159.0.8154.108 · macOS arm64 · React 18.3.1",
  "checks": [
    {
      "selector": "output",
      "text": "1×"
    },
    {
      "selector": "svg[viewBox=\"0 0 600 400\"]",
      "count": 1
    },
    {
      "selector": "#map button:visible",
      "count": 3
    },
    {
      "selector": "#A:visible",
      "count": 1
    },
    {
      "selector": "#B:visible",
      "count": 1
    },
    {
      "selector": "#C:visible",
      "count": 1
    },
    {
      "selector": "footer button:disabled",
      "count": 2
    },
    {
      "selector": "#C",
      "click": true
    },
    {
      "selector": "output",
      "text": "2×"
    },
    {
      "selector": "svg[viewBox=\"222 60 300 200\"]",
      "count": 1
    },
    {
      "selector": "#map button:visible",
      "count": 2
    },
    {
      "selector": "#B:visible",
      "count": 1
    },
    {
      "selector": "#C:visible",
      "count": 1
    },
    {
      "selector": "footer button:disabled",
      "count": 0
    },
    {
      "selector": "#B",
      "click": true
    },
    {
      "selector": "output",
      "text": "4×"
    },
    {
      "selector": "svg[viewBox=\"279 130 150 100\"]",
      "count": 1
    },
    {
      "selector": "#map button:visible",
      "count": 1
    },
    {
      "selector": "#B:visible",
      "count": 1
    },
    {
      "selector": "footer button:disabled",
      "count": 0
    },
    {
      "selector": "#B[aria-disabled=\"true\"]",
      "count": 1
    },
    {
      "selector": "#back",
      "click": true
    },
    {
      "selector": "output",
      "text": "2×"
    },
    {
      "selector": "svg[viewBox=\"222 60 300 200\"]",
      "count": 1
    },
    {
      "selector": "#map button:visible",
      "count": 2
    },
    {
      "selector": "#B:visible",
      "count": 1
    },
    {
      "selector": "#C:visible",
      "count": 1
    },
    {
      "selector": "footer button:disabled",
      "count": 0
    },
    {
      "selector": "#reset",
      "click": true
    },
    {
      "selector": "output",
      "text": "1×"
    },
    {
      "selector": "svg[viewBox=\"0 0 600 400\"]",
      "count": 1
    },
    {
      "selector": "#map button:visible",
      "count": 3
    },
    {
      "selector": "#A:visible",
      "count": 1
    },
    {
      "selector": "#B:visible",
      "count": 1
    },
    {
      "selector": "#C:visible",
      "count": 1
    },
    {
      "selector": "footer button:disabled",
      "count": 2
    },
    {
      "selector": "#A",
      "click": true
    },
    {
      "selector": "output",
      "text": "2×"
    },
    {
      "selector": "svg[viewBox=\"60 144 300 200\"]",
      "count": 1
    },
    {
      "selector": "#map button:visible",
      "count": 2
    },
    {
      "selector": "#A:visible",
      "count": 1
    },
    {
      "selector": "#B:visible",
      "count": 1
    },
    {
      "selector": "footer button:disabled",
      "count": 0
    },
    {
      "selector": "#reset",
      "click": true
    },
    {
      "selector": "output",
      "text": "1×"
    },
    {
      "selector": "svg[viewBox=\"0 0 600 400\"]",
      "count": 1
    },
    {
      "selector": "#map button:visible",
      "count": 3
    },
    {
      "selector": "#A:visible",
      "count": 1
    },
    {
      "selector": "#B:visible",
      "count": 1
    },
    {
      "selector": "#C:visible",
      "count": 1
    },
    {
      "selector": "footer button:disabled",
      "count": 2
    }
  ],
  "output": "",
  "excerpts": {
    "map.js:1-102": "70d0101d84f5addf",
    "viewport.js:1-40": "d0ad651b7ab9f97f"
  }
}
---

@@ zh solution
### 代码
{{code:viewport.js:1-40}}
{{code:map.js:1-102}}

@@ en solution
### Code
{{code:viewport.js:1-40}}
{{code:map.js:1-102}}

@@ file index.html html
<div id="app"></div>
<svg width="0" height="0" aria-hidden="true">
  <defs>
    <pattern id="water" width="44" height="36" patternUnits="userSpaceOnUse">
      <path
        d="M4 10q4 4 8 0t8 0m9 17h7"
        stroke="#69aeb4"
        stroke-width="1.2"
        fill="none"
      />
    </pattern>
    <pattern id="grove" width="22" height="24" patternUnits="userSpaceOnUse">
      <path
        d="M3 12l4-8 4 8M13 22l3-6 3 6"
        stroke="#69996e"
        stroke-width="2"
        fill="none"
      />
    </pattern>
    <path
      id="coast"
      d="M-10 260 Q35 254 52 286 T120 275 Q139 248 207 277 Q235 292 221 315 T270 350 Q332 315 287 264 Q250 212 312 215 Q365 211 348 164 Q333 103 399 129 Q480 160 464 92 Q440 20 524 36 T622 -7 V-20 H-10 Z"
    />
    <g id="hut" stroke="#854435" stroke-width="1.6">
      <rect width="20" height="13" fill="#eb8250" />
      <path d="M0 6h20" />
    </g>

    <g id="route">
      <rect width="600" height="400" fill="url(#water)" />
      <use href="#coast" fill="#f7edcb" stroke="#c7ece1" stroke-width="19" />
      <use href="#coast" fill="none" stroke="#987b54" stroke-width="2" />
      <path fill="#afd19c" d="M0 0H416Q320 21 316 69T206 113T130 193L0 232Z" />
      <path
        fill="url(#grove)"
        d="M0 0H416Q320 21 316 69T206 113T130 193L0 232Z"
      />
      <path
        d="M-4 220Q63 192 98 211T201 202Q221 122 302 127T368 61L423 -5M201 202L262 270L267 331M302 127L290 178L336 200M368 61L444 120M98 211L120 288"
        stroke="#fffdf1"
        stroke-width="10"
        fill="none"
      />
      <g transform="translate(213 204) rotate(-40)">
        <use href="#hut" />
        <use href="#hut" x="26" />
        <use href="#hut" x="8" y="20" />
        <use href="#hut" x="34" y="20" />
      </g>
      <use href="#hut" x="129" y="232" />
      <use href="#hut" x="155" y="232" />
      <use href="#hut" x="306" y="157" />
      <use href="#hut" x="278" y="137" />
      <path
        d="M120 270v34m216-108v36h24"
        stroke="#99573d"
        stroke-width="8"
        fill="none"
      />
      <path
        d="M120 288 Q176 391 290 375 T336 200 Q421 240 444 120"
        fill="none"
        stroke="#175373"
        stroke-width="3"
        stroke-dasharray="8 7"
      />
      <g
        fill="#fffdf4"
        stroke="#205061"
        stroke-width="2"
        transform="translate(434 306) rotate(-24)"
      >
        <path d="M-22 0h44l-8 10h-27zM-14-5L0-38v33zM5-30v25h13z" />
      </g>
      <g transform="translate(550 62)" fill="#133f4c">
        <text text-anchor="middle" y="-25" font-size="17" font-weight="bold">
          N
        </text>
        <path d="M0 -18L11 15 0 8 -11 15Z" />
      </g>
    </g>
  </defs>
</svg>

@@ file viewport.js javascript
const full = { x: 0, y: 0, w: 600, h: 400 };

function project(view, point) {
  return { u: (point.x - view.x) / view.w, v: (point.y - view.y) / view.h };
}

function zoom(view, { u, v }) {
  // [zh] 用当前视窗还原点击处的地图坐标。第二次放大时，地图原点已经移过了。
  // [en] Recover the map point from the current view. Its origin has already shifted on the second zoom.
  const x = view.x + u * view.w;
  const y = view.y + v * view.h;
  const w = view.w / 2;
  const h = view.h / 2;
  // [zh] 新视窗缩小一半，锚点到左上角的距离也减半，屏幕上的相对位置不变。
  // [en] Halve the distance to the new top left along with the view size to keep the same screen fractions.
  return { x: x - u * w, y: y - v * h, w, h };
}

function useViewport() {
  const [views, setViews] = React.useState([full]);
  const limit = views.length === 3;

  function zoomAt(anchor) {
    if (limit) {
      return;
    }
    // [zh] 从栈顶算出新视窗，保留旧对象供「上一步」精确还原。
    // [en] Derive the next view from the top of the stack. Keep the previous object intact for Back.
    setViews([...views, zoom(views.at(-1), anchor)]);
  }

  return {
    view: views.at(-1),
    limit,
    zoomAt,
    canGoBack: views.length > 1,
    back: () => setViews(views.slice(0, -1)),
    reset: () => setViews([full]),
  };
}

@@ file map.js javascript
const h = React.createElement;
const t = (zh, en) => (document.documentElement.lang === 'zh' ? zh : en);
const sites = [
  { id: 'A', name: t('西港', 'West Port'), x: 120, y: 288 },
  { id: 'B', name: t('栈桥', 'Pier'), x: 336, y: 200 },
  { id: 'C', name: t('灯塔', 'Lighthouse'), x: 444, y: 120 },
];

function RouteMap({ view, limit, zoomAt }) {
  function zoomOnMap(event) {
    const bounds = event.currentTarget.getBoundingClientRect();
    zoomAt({
      u: (event.clientX - bounds.left) / bounds.width,
      v: (event.clientY - bounds.top) / bounds.height,
    });
  }

  function renderPin(site) {
    // [zh] 图钉和海岸线共用一个视窗。移出画面的图钉也退出键盘导航。
    // [en] Project pins and coast through the same view. Keep offscreen pins out of keyboard navigation.
    const { u, v } = project(view, site);
    if (u < 0 || u > 1 || v < 0 || v > 1) {
      return null;
    }
    return h(
      'button',
      {
        key: site.id,
        id: site.id,
        'aria-label': site.id + ' · ' + site.name,
        'aria-disabled': limit,
        style: { left: 100 * u + '%', top: 100 * v + '%' },
        // [zh] 键盘激活和点中图钉边缘时，都固定图钉中心。
        // [en] Use the pin center for both keyboard activation and clicks on its rim.
        onClick: () => zoomAt({ u, v }),
      },
      site.id,
    );
  }

  return h(
    'div',
    { id: 'map', className: limit ? 'limit' : '' },
    h(
      'svg',
      {
        viewBox: [view.x, view.y, view.w, view.h].join(' '),
        preserveAspectRatio: 'none',
        'aria-hidden': true,
        onClick: zoomOnMap,
      },
      h('use', { href: '#route' }),
    ),
    sites.map(renderPin),
  );
}

function Atlas() {
  const { view, limit, zoomAt, canGoBack, back, reset } = useViewport();
  const hint = limit
    ? t('已放到最大', 'Maximum zoom')
    : t('点地图或地标放大', 'Tap map or pin to zoom');

  return h(
    'main',
    null,
    h(
      'header',
      null,
      h(
        'div',
        null,
        h('small', null, 'FIELD ATLAS　/　07'),
        h('h1', null, t('松湾航线', 'Pine Bay')),
      ),
      h('output', null, full.w / view.w + '×'),
    ),
    h(RouteMap, { view, limit, zoomAt }),
    h(
      'ol',
      null,
      sites.map(({ id, name }) => h('li', { key: id }, h('b', null, id), name)),
    ),
    h(
      'footer',
      null,
      h('p', null, hint),
      h(
        'button',
        { id: 'back', onClick: back, disabled: !canGoBack },
        t('上一步', 'Back'),
      ),
      h(
        'button',
        { id: 'reset', onClick: reset, disabled: !canGoBack },
        t('全图', 'Full map'),
      ),
    ),
  );
}

ReactDOM.createRoot(document.getElementById('app')).render(h(Atlas));

@@ file atlas.css css
body {
  margin: 0;
  background: #f8f5ea;
  color: #153944;
  font: 15px system-ui;
}

main {
  max-width: 720px;
  margin: auto;
  padding: 16px;
}

header,
footer,
ol,
li {
  display: flex;
  align-items: center;
  gap: 8px;
}

header,
ol {
  justify-content: space-between;
}

header {
  margin-bottom: 12px;
}

small {
  font: 700 11px monospace;
  letter-spacing: 1.6px;
  color: #7c4a2e;
}

h1 {
  margin: 2px 0 0;
  font:
    bold 30px Georgia,
    serif;
}

output {
  font: bold 23px monospace;
}

#map {
  position: relative;
  overflow: clip;
  cursor: zoom-in;
  background: #98d3d4;
  box-shadow: 0 0 0 1px #507e7c;
  touch-action: manipulation;
}

svg {
  display: block;
}

#map svg {
  width: 100%;
  aspect-ratio: 3/2;
}

button {
  background: #163e49;
  color: white;
  min-height: 44px;
  border: none;
  font: 600 14px system-ui;
  border-radius: 7px;
  padding: 0 14px;
}

button:focus-visible {
  outline: 3px solid #6118b5;
  outline-offset: 3px;
}

#map button {
  position: absolute;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  width: 44px;
  padding: 0;
  border: 5px solid transparent;
  background-clip: padding-box;
  font:
    bold 17px Georgia,
    serif;
  filter: drop-shadow(0 2px 2px #20455166);
}

#map button:after {
  content: '';
  position: absolute;
  inset: -2px;
  border: 2px solid white;
  border-radius: 50%;
}

#map:not(.limit) button:is(:hover, :focus-visible) {
  background-color: #b63f1c;
}

#map.limit,
#map.limit button {
  cursor: default;
}

ol {
  list-style: none;
  padding: 0;
  margin: 16px 0;
  font-size: 14px;
  font-weight: 600;
}

b {
  font:
    bold 14px Georgia,
    serif;
  background: #153944;
  border-radius: 50%;
  width: 23px;
  line-height: 23px;
  text-align: center;
  color: white;
}

footer {
  border-top: 1px solid #ccd0bd;
  padding-top: 12px;
}

p {
  flex: 1;
  margin: 0;
  font-size: 14px;
}

button:disabled {
  background: #dfdfd4;
  color: #63675a;
  cursor: default;
}

@media (max-width: 400px) {
  main {
    padding: 12px;
  }

  li {
    gap: 4px;
  }

  ol {
    font-size: 13px;
  }

  footer button {
    padding: 0 11px;
  }
}
