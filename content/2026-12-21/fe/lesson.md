---
{
  "date": "2026-12-21",
  "track": "fe",
  "revision": 3,
  "types": [
    "工程实现",
    "工程难题"
  ],
  "tags": [
    "Vue 3",
    "CSS gradients",
    "Pointer Events",
    "Keyboard navigation"
  ],
  "sources": [
    {
      "title": "ameui #355 · Preserve dragged gradient stop identity when stop positions collide",
      "url": "https://github.com/AI-SLOP-BOX/ameui/pull/355",
      "date": "2026-12-17",
      "accessed": "2026-12-21",
      "status": "Merged. The Rust widget tracks the original stop across a sort instead of looking it up by position. This independent browser example uses stable Vue keys for the handles and a sorted copy for CSS. The album, colors, controls and positions are local choices."
    },
    {
      "title": "MDN · Element.setPointerCapture()",
      "url": "https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture",
      "date": "living",
      "accessed": "2026-12-21",
      "status": "The capturing element receives subsequent events for that pointer until capture is released."
    },
    {
      "title": "MDN · linear-gradient()",
      "url": "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/gradient/linear-gradient",
      "date": "living",
      "accessed": "2026-12-21",
      "status": "Two different colors at the same position form a hard transition."
    },
    {
      "title": "MDN · ARIA slider role",
      "url": "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/slider_role",
      "date": "living",
      "accessed": "2026-12-21",
      "status": "Slider value and keyboard controls. This example uses two separately focusable sliders."
    }
  ],
  "zh": {
    "title": "两枚渐变色标重合后，别拖走另一枚",
    "summary": "给《Solstice》唱片封面调色时，两枚色标一旦重合，继续拖动就可能带走另一种颜色。请让抓住的色标始终跟手，封面也跟着变色。\n色带上方的「紫罗兰」在 40%，下方的「珊瑚橙」在 60%。按住橙色色标向左拖，在 40% 处稍停，别松手，继续拖到 30% 再松开。\n\n两枚色标在 40% 处上下对齐，封面上的紫色和橙色之间出现一条清晰的水平分界线。\n继续向左拖时，只有珊瑚橙跟着走。到 30% 时，封面上橙色在紫色上方，紫罗兰仍在 40%。\n松手后直接按一次右方向键，珊瑚橙移到 31%。点「重置」，两枚色标和封面恢复原样。",
    "focus": "Vue 用固定 ID 复用色标手柄，拖动时跟踪按下的色标，保留指针捕获和键盘焦点。只有传给 CSS 的渐变副本按位置排序。",
    "result": "两枚色标在 40% 处形成分界线。珊瑚橙越过紫罗兰到达 30%，右方向键只把珊瑚橙移到 31%。",
    "reason": ""
  },
  "en": {
    "title": "Keep dragging the same gradient stop when two stops meet",
    "summary": "While editing the Solstice record sleeve, you can accidentally pick up the other color when two stops meet. Keep the original stop under your pointer and update the cover as you drag.\nViolet starts above the strip at 40% and Coral below it at 60%. Drag Coral left, pause at 40% without releasing, then continue to 30% and release.\n\nAt 40% the handles line up vertically. A sharp horizontal edge separates violet and coral on the cover.\nOnly Coral moves as you keep dragging left. At 30%, coral appears above violet on the cover. Violet stays at 40%.\nWithout clicking again, press the right arrow once. Coral moves to 31%. Click Reset to restore both stops and the original cover.",
    "focus": "Key Vue handles by stop ID and track the pressed stop to retain pointer capture and keyboard focus. Sort only the copy used for the CSS gradient.",
    "result": "The stops form a hard edge at 40%. Coral crosses Violet to reach 30%, and the right arrow moves only Coral to 31%.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "vue",
  "entry": "index.html",
  "environment": "Vue 3.5.47 · Chrome 159.0.8154.108 · macOS arm64",
  "checks": [
    {
      "selector": "#rail [role=slider]:visible",
      "count": 2
    },
    {
      "selector": "#violet[aria-valuenow=\"40\"][style*=\"left: 40%\"]:visible",
      "count": 1
    },
    {
      "selector": "#coral[aria-valuenow=\"60\"][style*=\"left: 60%\"]:visible",
      "count": 1
    },
    {
      "selector": "main[style*=\"#8864ff 40%, #ff7043 60%\"] .sleeve:visible",
      "count": 1
    },
    {
      "selector": ".row:last-child .less",
      "click": true
    },
    {
      "selector": ".row:last-child .less",
      "click": true
    },
    {
      "selector": "#violet[aria-valuenow=\"40\"][style*=\"left: 40%\"]:visible",
      "count": 1
    },
    {
      "selector": "#coral[aria-valuenow=\"40\"][style*=\"left: 40%\"]:visible",
      "count": 1
    },
    {
      "selector": "main[style*=\"#8864ff 40%, #ff7043 40%\"] .sleeve:visible",
      "count": 1
    },
    {
      "selector": ".row:last-child .less",
      "click": true
    },
    {
      "selector": "#violet[aria-valuenow=\"40\"][style*=\"left: 40%\"]:visible",
      "count": 1
    },
    {
      "selector": "#coral[aria-valuenow=\"30\"][style*=\"left: 30%\"]:visible",
      "count": 1
    },
    {
      "selector": "main[style*=\"#ff7043 30%, #8864ff 40%\"] .sleeve:visible",
      "count": 1
    },
    {
      "selector": ".row:last-child output",
      "text": "30%"
    },
    {
      "selector": ".row:first-child .less",
      "click": true
    },
    {
      "selector": "#violet[aria-valuenow=\"30\"][style*=\"left: 30%\"]:visible",
      "count": 1
    },
    {
      "selector": "#coral[aria-valuenow=\"30\"][style*=\"left: 30%\"]:visible",
      "count": 1
    },
    {
      "selector": "main[style*=\"#8864ff 30%, #ff7043 30%\"] .sleeve:visible",
      "count": 1
    },
    {
      "selector": ".row:first-child .less",
      "click": true
    },
    {
      "selector": "#violet[aria-valuenow=\"20\"][style*=\"left: 20%\"]:visible",
      "count": 1
    },
    {
      "selector": "#coral[aria-valuenow=\"30\"][style*=\"left: 30%\"]:visible",
      "count": 1
    },
    {
      "selector": "main[style*=\"#8864ff 20%, #ff7043 30%\"] .sleeve:visible",
      "count": 1
    },
    {
      "selector": "#reset",
      "click": true
    },
    {
      "selector": "#violet[aria-valuenow=\"40\"][style*=\"left: 40%\"]:visible",
      "count": 1
    },
    {
      "selector": "#coral[aria-valuenow=\"60\"][style*=\"left: 60%\"]:visible",
      "count": 1
    },
    {
      "selector": "main[style*=\"#8864ff 40%, #ff7043 60%\"] .sleeve:visible",
      "count": 1
    }
  ],
  "output": "",
  "excerpts": {
    "editor.css:80-108": "c48ab401190ade2a",
    "editor.js:17-24": "c440d4fd5ada0bae",
    "editor.js:33-61": "7b48a1510b02350e",
    "editor.js:63-87": "79e87d7cbf318c91",
    "panel.js:36-71": "752d90ca999411c7"
  }
}
---

@@ zh solution
### 代码
{{code:editor.js:17-24}}
{{code:editor.js:33-61}}
{{code:panel.js:36-71}}
{{code:editor.js:63-87}}
{{code:editor.css:80-108}}

@@ en solution
### Code
{{code:editor.js:17-24}}
{{code:editor.js:33-61}}
{{code:panel.js:36-71}}
{{code:editor.js:63-87}}
{{code:editor.css:80-108}}

@@ file index.html html
<div id="app"></div>

@@ file editor.js javascript
const { reactive, ref, computed, onMounted, onUnmounted, h } = Vue;
const t = (zh, en) => (document.documentElement.lang === 'zh' ? zh : en);

function useGradient() {
  const stops = reactive(
    [
      {
        id: 'violet',
        name: t('紫罗兰', 'Violet'),
        color: '#8864ff',
        start: 40,
      },
      { id: 'coral', name: t('珊瑚橙', 'Coral'), color: '#ff7043', start: 60 },
    ].map((stop) => ({ ...stop, at: stop.start })),
  );

  // [zh] 只有渐变按位置排序。Vue 用固定的色标 ID 复用手柄，重合时也不交换节点。
  // [en] Sort only the gradient. Stable stop IDs keep Vue from swapping handles when positions tie.
  const ramp = computed(() => {
    const colors = stops
      .toSorted((a, b) => a.at - b.at)
      .map((stop) => stop.color + ' ' + stop.at + '%');
    return ['#181647', ...colors, '#ffea9b'].join(', ');
  });

  const rail = ref(null);
  let drag = null;

  function move(stop, at) {
    stop.at = Math.max(0, Math.min(100, Math.round(at)));
  }

  function start(stop, event) {
    if (drag || event.button !== 0) {
      return;
    }
    event.preventDefault();
    const thumb = event.currentTarget;
    thumb.focus({ preventScroll: true });
    thumb.setPointerCapture(event.pointerId);
    // [zh] 按下时记住色标本身。越过另一枚时，不按百分比或排序后的下标重新查找。
    // [en] Keep the stop picked at pointer down. Never look it up by percentage or sorted index.
    drag = {
      stop,
      thumb,
      id: event.pointerId,
      origin: stop.at,
      x: event.clientX,
    };
  }

  function slide(event) {
    if (drag?.id !== event.pointerId) {
      return;
    }
    // [zh] 用按下后的位移计算，抓住手柄边缘时也不会跳到指针中心。
    // [en] Move by the pointer delta so grabbing the rim never snaps the handle to the pointer.
    const width = rail.value.getBoundingClientRect().width;
    const delta = ((event.clientX - drag.x) / width) * 100;
    move(drag.stop, drag.origin + delta);
  }

  function finish(event) {
    if (drag?.id === event.pointerId) {
      drag = null;
    }
  }

  function cancel() {
    if (!drag) {
      return;
    }
    const { stop, thumb, id, origin } = drag;
    // [zh] 先清空拖动记录，释放捕获时触发的事件就不会再次回滚。
    // [en] Clear the gesture first so losing capture cannot roll back the edit twice.
    drag = null;
    stop.at = origin;
    if (thumb.hasPointerCapture(id)) {
      thumb.releasePointerCapture(id);
    }
  }

  function interrupt(event) {
    if (drag?.id === event.pointerId) {
      cancel();
    }
  }

  function step(stop, amount) {
    if (!drag) {
      move(stop, stop.at + amount);
    }
  }

  function reset() {
    cancel();
    for (const stop of stops) {
      stop.at = stop.start;
    }
  }

  onMounted(() => window.addEventListener('blur', cancel));
  onUnmounted(() => window.removeEventListener('blur', cancel));

  return {
    stops,
    ramp,
    rail,
    start,
    slide,
    finish,
    interrupt,
    cancel,
    step,
    reset,
  };
}

@@ file panel.js javascript
function Cover() {
  return h(
    'figure',
    { 'aria-label': t('Solstice 唱片封面', 'Solstice record sleeve') },
    [
      h('div', { class: 'album', 'aria-hidden': true }, [
        h('div', { class: 'disc' }),
        h('div', { class: 'sleeve' }, [
          h('b', 'Solstice'),
          h('span', 'NOA \u00a0 / \u00a0 FIELD NOTES'),
          h('div', { class: 'sun' }),
          h('footer', [
            h('span', 'ORBIT RECORDS'),
            h('span', 'OR–024 \u00a0 33⅓ RPM'),
          ]),
        ]),
      ]),
    ],
  );
}

const keys = {
  ArrowLeft: -1,
  ArrowDown: -1,
  ArrowRight: 1,
  ArrowUp: 1,
  Home: -100,
  End: 100,
};

Vue.createApp({
  setup() {
    const editor = useGradient();
    const focused = ref(null);

    function handle(stop) {
      const value = stop.at + '%';
      return h(
        'div',
        {
          key: stop.id,
          id: stop.id,
          role: 'slider',
          tabindex: 0,
          'aria-label': stop.name,
          'aria-describedby': 'hint',
          'aria-valuenow': stop.at,
          'aria-valuetext': value,
          class: { 'near-end': stop.at > 75 },
          style: { left: value, '--ink': stop.color },
          onFocus: () => {
            focused.value = stop.id;
          },
          onBlur: () => {
            focused.value = null;
          },
          onPointerdown: (event) => editor.start(stop, event),
          onPointermove: editor.slide,
          onPointerup: editor.finish,
          onPointercancel: editor.interrupt,
          onLostpointercapture: editor.interrupt,
          onKeydown(event) {
            if (Object.hasOwn(keys, event.key)) {
              event.preventDefault();
              editor.step(stop, keys[event.key]);
            }
          },
        },
        [h('span', { 'aria-hidden': true }, value)],
      );
    }

    function button(stop, delta) {
      const less = delta < 0;
      const sign = less ? '−' : '+';
      const label =
        stop.name + ' ' + sign + t('10 个百分点', '10 percentage points');
      return h(
        'button',
        {
          class: less ? 'less' : 'more',
          'aria-label': label,
          title: label,
          disabled: stop.at === (less ? 0 : 100),
          onClick: () => editor.step(stop, delta),
        },
        sign,
      );
    }

    function row(stop) {
      return h(
        'div',
        {
          key: stop.id,
          class: ['row', { active: focused.value === stop.id }],
          style: { '--ink': stop.color },
        },
        [
          h('strong', stop.name),
          button(stop, -10),
          h('output', { 'aria-label': stop.name }, stop.at + '%'),
          button(stop, 10),
        ],
      );
    }

    return () =>
      h(
        'main',
        {
          style: { '--ramp': editor.ramp.value },
          onKeydown(event) {
            if (event.key === 'Escape') {
              editor.cancel();
            }
          },
        },
        [
          h(Cover),
          h('section', [
            h('header', [
              h('h1', t('封面渐变', 'Cover gradient')),
              h(
                'button',
                { id: 'reset', onClick: editor.reset },
                t('重置', 'Reset'),
              ),
            ]),
            h(
              'p',
              { id: 'hint' },
              t(
                '拖动色标，或用方向键微调位置。',
                'Drag a stop. Use arrows to fine-tune.',
              ),
            ),
            h(
              'div',
              { id: 'rail', ref: editor.rail },
              editor.stops.map(handle),
            ),
            h('div', { id: 'controls' }, editor.stops.map(row)),
          ]),
        ],
      );
  },
}).mount('#app');

@@ file cover.css css
figure {
  display: grid;
  place-items: center;
  margin: 0;
  padding: clamp(28px, 5vw, 64px) 0;
  background: linear-gradient(125deg, #f1eee9, #d6d3d0);
}

.album {
  position: relative;
  width: 65%;
  aspect-ratio: 1;
  transform: translateX(-14%);
  container-type: inline-size;
}

.disc {
  position: absolute;
  inset: 2% -28% 2% 32%;
  border-radius: 50%;
  background:
    repeating-radial-gradient(circle, #ffffff0e 0 0.35%, #0003 0.5% 1%),
    repeating-conic-gradient(
      from 15deg,
      #111116 0deg,
      #3f3f46 26deg,
      #101015 50deg,
      #19191e 90deg
    );
  border: 1cqw solid #16151a;
  box-shadow: 0 2cqw 3cqw #20182850;
}

.sleeve {
  position: absolute;
  inset: 0;
  text-align: center;
  color: #fff9e6;
  background: linear-gradient(var(--ramp));
  text-shadow: 0 0.3cqw 1.8cqw #30154033;
  box-shadow:
    0 5cqw 7cqw -2cqw #1b10234d,
    0 0.8cqw 1.2cqw #21112040,
    inset 0 0 0 1px #0001;
}

.sleeve::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    #0002,
    transparent 0.5%,
    #fff2 1%,
    transparent 2.2%
  );
}

.sleeve b {
  display: block;
  margin: 5% 0 2%;
  font:
    italic 22cqw/1 Georgia,
    serif;
  letter-spacing: -1.4cqw;
  padding-right: 2cqw;
}

.sleeve span {
  font:
    600 2.7cqw/1.2 Arial,
    sans-serif;
  letter-spacing: 0.46cqw;
}

.sun {
  position: absolute;
  inset: 41% 28% 15%;
  border-radius: 50%;
  background: linear-gradient(#fffdec, #fff1bd);
  mask-image:
    linear-gradient(black 52%, transparent 52%),
    repeating-linear-gradient(black 0 5%, transparent 5% 8%);
}

footer {
  position: absolute;
  inset: auto 6% 5%;
  display: flex;
  justify-content: space-between;
  color: #302340;
  text-shadow: none;
}

.sleeve footer span {
  font-size: 2.65cqw;
  letter-spacing: 0.2cqw;
}

@@ file editor.css css
body {
  margin: 0;
  background: #f5f4f2;
  min-height: 100svh;
  display: grid;
  place-items: center;
  color: #22222a;
  font:
    14px/1.5 system-ui,
    sans-serif;
}

main {
  display: grid;
  width: min(94%, 940px);
  grid-template-columns: 1.12fr minmax(294px, 1fr);
  background: #fff;
  border-radius: 18px;
  overflow: hidden;
  box-shadow:
    0 12px 42px #33273c0e,
    0 0 0 1px #241c2910;
  margin: 14px 0;
}

section {
  align-self: center;
  padding: clamp(19px, 3.6vw, 46px);
}

header,
.row {
  display: flex;
  align-items: center;
  gap: 10px;
}

h1 {
  margin: 0 auto 0 0;
  font-size: clamp(20px, 2.2vw, 26px);
  letter-spacing: -0.03em;
}

p {
  margin: 6px 0 0;
  color: #656575;
  font-size: 13px;
}

button {
  border: 1px solid #dedee5;
  background: white;
  color: inherit;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  font: 500 20px/1 system-ui;
  touch-action: manipulation;
}

#reset {
  width: auto;
  padding: 0 12px;
  font-size: 13px;
}

button:hover:enabled {
  background: #f4f3f8;
}

button:active:enabled {
  background: #eae8f3;
}

button:disabled {
  opacity: 0.45;
  cursor: default;
}

#rail {
  position: relative;
  height: 42px;
  margin: 54px 4px;
  border-radius: 8px;
  background: linear-gradient(90deg, var(--ramp));
}

/* [zh] 两个拖动区域分列色带上下。即使位置相同，也能分别抓住。 */
/* [en] Keep hit areas on opposite sides of the ramp so coincident stops stay reachable. */
[role='slider'] {
  position: absolute;
  width: 44px;
  height: 44px;
  margin-left: -22px;
  display: grid;
  place-items: center;
  touch-action: none;
  cursor: grab;
  outline: none;
}

#violet {
  bottom: calc(100% - 5px);
}

#coral {
  top: calc(100% - 5px);
}

[role='slider']::before {
  content: '';
  position: absolute;
  height: 38px;
  background: #fff;
  width: 2px;
  box-shadow: 0 0 2px #28103180;
}

#violet::before {
  top: 50%;
}

#coral::before {
  bottom: 50%;
}

[role='slider']::after {
  content: '';
  z-index: 1;
  width: 23px;
  height: 23px;
  border-radius: 50%;
  background: var(--ink);
  border: 3px solid white;
  box-shadow:
    0 1px 5px #20193236,
    0 0 0 1px #18163838;
}

[role='slider']:focus::after {
  outline: 2px solid #241f33;
  outline-offset: 2px;
}

[role='slider']:active {
  cursor: grabbing;
}

[role='slider'] span {
  display: none;
  position: absolute;
  left: 100%;
  white-space: nowrap;
  font: 600 12px/1.5 system-ui;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}

[role='slider']:focus span {
  display: block;
}

[role='slider'].near-end span {
  left: auto;
  right: 100%;
}

[role='slider']:hover::after {
  width: 26px;
  height: 26px;
}

.row {
  border-top: 1px solid #ecebf0;
  padding: 12px 0;
}

.row:last-child {
  padding-bottom: 0;
}

strong {
  margin-right: auto;
  font-weight: 550;
}

strong::before {
  content: '';
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-right: 9px;
  vertical-align: 0;
  background: var(--ink);
  border-radius: 50%;
}

.active strong {
  font-weight: 700;
}

output {
  width: 4ch;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

#app {
  display: contents;
}

@media (max-width: 620px) {
  main {
    grid-template-columns: 1fr;
    width: min(94%, 440px);
  }

  .album {
    width: min(60%, 31svh);
  }

  section {
    padding: 22px;
  }
}
