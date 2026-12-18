---
{
  "date": "2026-12-18",
  "track": "fe",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "JavaScript",
    "SVG",
    "Batch resize"
  ],
  "sources": [
    {
      "title": "craft-libs PR #2186 · Report the edited dimension and link state",
      "url": "https://github.com/storytold/craft-libs/pull/2186",
      "date": "2026-12-14",
      "accessed": "2026-12-18",
      "status": "Merged. Image Size reports which side was edited so a caller can record a proportional resize without fixing both dimensions."
    },
    {
      "title": "craft-libs PR #9219 · Match the link state at entry time",
      "url": "https://github.com/storytold/craft-libs/pull/9219",
      "date": "2026-12-15",
      "accessed": "2026-12-18",
      "status": "Merged. A typed side is reported only if the link state still matches the edit. The browser exercise uses two SVG posters, pixel presets and a local replay check. It does not run PhotoCraft or export images."
    },
    {
      "title": "MDN · preserveAspectRatio",
      "url": "https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/preserveAspectRatio",
      "date": "living",
      "accessed": "2026-12-18",
      "status": "The none value lets SVG content stretch to the new shape."
    }
  ],
  "zh": {
    "title": "批量改海报尺寸，别把竖版的太阳压扁了",
    "summary": "你在横版海报上录制了一个缩放动作，套用到竖版时，圆太阳却变成了椭圆。请做一个批量改尺寸的工具，既能按各自的比例缩放，也能让两张海报用同一组宽高。\n横版 A 是 1200 × 800，竖版 B 是 800 × 1200。保持「锁定比例」勾选，点「宽 600」，再点「批量应用」。\n\nA 的预览和结果都是 600 × 400，B 变成 600 × 900，两个太阳都还是圆的。\n点「重置」，取消「锁定比例」，再点「宽 600」。A 的预览变成 600 × 800，右边两张原稿都不变。\n重新勾选「锁定比例」后点「批量应用」。两张结果都应是预览里的 600 × 800，A 的高度不能变回 400。",
    "focus": "记录尺寸输入时的锁定状态。只有单边缩放能在原图重现当前预览时才复用这一边，否则固定两边。",
    "result": "锁定后改宽，A 和 B 分别缩放为 600 × 400 和 600 × 900。解锁改宽再上锁，批量应用后两张都是 600 × 800。",
    "reason": ""
  },
  "en": {
    "title": "Keep the sun round when resizing a batch of posters",
    "summary": "You record a resize on a landscape poster and apply it to a portrait poster. The sun turns into an oval. Build a batch tool that can preserve each poster’s proportions or set the same dimensions on both.\nLandscape A starts at 1200 × 800 and portrait B at 800 × 1200. Leave “Lock ratio” checked, click “Width 600”, then “Apply to both”.\n\nA measures 600 × 400 in the preview and the result. B becomes 600 × 900. Both suns stay round.\nClick “Reset”, uncheck “Lock ratio” and click “Width 600”. The preview of A becomes 600 × 800. Both originals on the right stay unchanged.\nCheck “Lock ratio” again and click “Apply to both”. Both results match the 600 × 800 preview. The height of A must not revert to 400.",
    "focus": "Capture the lock state when editing a side. Keep a proportional command only if replay on the original reproduces the preview. Otherwise store both dimensions.",
    "result": "Editing the width while locked yields 600 × 400 for A and 600 × 900 for B. Unlocking, editing the width and locking again yields 600 × 800 for both.",
    "reason": ""
  },
  "mode": "browser",
  "entry": "index.html",
  "environment": "Chrome 159.0.8154.108 · macOS arm64",
  "checks": [
    {
      "selector": "#lock:checked",
      "count": 1
    },
    {
      "selector": "#apply:disabled",
      "count": 1
    },
    {
      "selector": "#draft output",
      "text": "1200 × 800"
    },
    {
      "selector": "#a output",
      "text": "1200 × 800"
    },
    {
      "selector": "#b output",
      "text": "800 × 1200"
    },
    {
      "selector": "svg[preserveAspectRatio=\"none\"] circle:visible",
      "count": 3
    },
    {
      "selector": "#width",
      "click": true
    },
    {
      "selector": "#draft output",
      "text": "600 × 400"
    },
    {
      "selector": "#a output",
      "text": "1200 × 800"
    },
    {
      "selector": "#apply",
      "click": true
    },
    {
      "selector": "#step[data-kind=\"fit\"]",
      "count": 1
    },
    {
      "selector": "#a output",
      "text": "600 × 400"
    },
    {
      "selector": "#b output",
      "text": "600 × 900"
    },
    {
      "selector": "#a svg[width=\"100%\"]",
      "count": 1
    },
    {
      "selector": "#b svg[height=\"100%\"]",
      "count": 1
    },
    {
      "selector": "#reset",
      "click": true
    },
    {
      "selector": "#lock:checked",
      "count": 1
    },
    {
      "selector": "#lock",
      "click": true
    },
    {
      "selector": "#lock:not(:checked)",
      "count": 1
    },
    {
      "selector": "#width",
      "click": true
    },
    {
      "selector": "#draft output",
      "text": "600 × 800"
    },
    {
      "selector": "#a output",
      "text": "1200 × 800"
    },
    {
      "selector": "#b output",
      "text": "800 × 1200"
    },
    {
      "selector": "#lock",
      "click": true
    },
    {
      "selector": "#lock:checked",
      "count": 1
    },
    {
      "selector": "#draft output",
      "text": "600 × 800"
    },
    {
      "selector": "#apply",
      "click": true
    },
    {
      "selector": "#step[data-kind=\"fixed\"]",
      "count": 1
    },
    {
      "selector": "#a output",
      "text": "600 × 800"
    },
    {
      "selector": "#b output",
      "text": "600 × 800"
    },
    {
      "selector": "svg[width=\"75%\"][height=\"100%\"]",
      "count": 3
    },
    {
      "selector": "#height",
      "click": true
    },
    {
      "selector": "#draft output",
      "text": "450 × 600"
    },
    {
      "selector": "#a output",
      "text": "600 × 800"
    },
    {
      "selector": "#b output",
      "text": "600 × 800"
    },
    {
      "selector": "#apply",
      "click": true
    },
    {
      "selector": "#step[data-kind=\"fixed\"]",
      "count": 1
    },
    {
      "selector": "#a output",
      "text": "450 × 600"
    },
    {
      "selector": "#b output",
      "text": "450 × 600"
    },
    {
      "selector": "#reset",
      "click": true
    },
    {
      "selector": "#height",
      "click": true
    },
    {
      "selector": "#apply",
      "click": true
    },
    {
      "selector": "#step[data-kind=\"fit\"]",
      "count": 1
    },
    {
      "selector": "#a output",
      "text": "900 × 600"
    },
    {
      "selector": "#b output",
      "text": "400 × 600"
    },
    {
      "selector": "#lock",
      "click": true
    },
    {
      "selector": "#apply",
      "click": true
    },
    {
      "selector": "#step[data-kind=\"fixed\"]",
      "count": 1
    },
    {
      "selector": "#b output",
      "text": "900 × 600"
    },
    {
      "selector": "#lock",
      "click": true
    },
    {
      "selector": "#apply",
      "click": true
    },
    {
      "selector": "#step[data-kind=\"fit\"]",
      "count": 1
    },
    {
      "selector": "#b output",
      "text": "400 × 600"
    },
    {
      "selector": "#apply",
      "click": true
    },
    {
      "selector": "#b output",
      "text": "400 × 600"
    }
  ],
  "output": "",
  "excerpts": {
    "src/resize.js:1-22": "54a84067eee83534",
    "src/resize.js:24-44": "3bf6b37107d095e5",
    "src/studio.js:19-42": "1834e1e0217f2151",
    "src/studio.js:60-81": "71d6660a71c03b29"
  }
}
---

@@ zh solution
### 代码
{{code:src/resize.js:24-44}}
{{code:src/resize.js:1-22}}
{{code:src/studio.js:19-42}}
{{code:src/studio.js:60-81}}

@@ en solution
### Code
{{code:src/resize.js:24-44}}
{{code:src/resize.js:1-22}}
{{code:src/studio.js:19-42}}
{{code:src/studio.js:60-81}}

@@ file index.html html
<main>
  <header>
    <h1></h1>
    <button id="reset"></button>
  </header>
  <section>
    <figure id="draft">
      <figcaption></figcaption>
      <div class="paper">
        <svg viewBox="0 0 120 80" preserveAspectRatio="none" aria-hidden="true">
          <rect width="120" height="80" fill="#ffc184" />
          <circle cx="75" cy="28" r="17" fill="#fff7cc" />
          <path d="M0 49 34 18 80 63 120 26V80H0Z" fill="#e95b39" />
          <path d="M0 61Q33 31 77 57T120 47V80H0Z" fill="#912F2B" />
          <path d="M0 75Q37 60 63 66T120 62V80H0Z" fill="#371F36" />
        </svg>
      </div>
      <output></output>
    </figure>
    <figure id="a">
      <figcaption></figcaption>
      <div class="paper"></div>
      <output></output>
    </figure>
    <figure id="b">
      <figcaption></figcaption>
      <div class="paper">
        <svg viewBox="0 0 80 120" preserveAspectRatio="none" aria-hidden="true">
          <rect width="80" height="120" fill="#9cdcd9" />
          <circle cx="32" cy="34" r="21" fill="#fff7cc" />
          <path d="M0 62H80V120H0Z" fill="#3487a1" />
          <path d="M51 80V30L21 74Z" fill="#fb7544" />
          <path d="M54 80V47L70 80Z" fill="white" />
          <path d="M13 83H74L62 91H26Z" fill="#173953" />
          <path d="M0 93Q28 85 52 94T80 96V120H0Z" fill="#235578" />
        </svg>
      </div>
      <output></output>
    </figure>
  </section>
  <div class="tools">
    <label><input id="lock" type="checkbox" checked /><span></span></label>
    <button id="width"></button>
    <button id="height"></button>
  </div>
  <footer>
    <div id="step" role="status"></div>
    <button id="apply"></button>
  </footer>
</main>

@@ file src/resize.js javascript
function fit(base, side, pixels) {
  const other = side === 'width' ? 'height' : 'width';
  const scaled = (pixels * base[other]) / base[side];
  return { [side]: pixels, [other]: Math.max(1, Math.round(scaled)) };
}

function start(original) {
  return { size: original, basis: original, locked: true, edit: null };
}

function toggle(state) {
  // [zh] 重新上锁时记住当前比例。之后每次都从这里算，避免反复取整。
  // [en] Lock in the current ratio and reuse it to avoid compounding rounding errors.
  return { ...state, locked: !state.locked, basis: state.size };
}

function resize(state, side, pixels) {
  const size = state.locked
    ? fit(state.basis, side, pixels)
    : { ...state.size, [side]: pixels };
  return { ...state, size, edit: { side, pixels, locked: state.locked } };
}

function replay(step, original) {
  if (step.kind === 'fixed') {
    return step.size;
  }
  return fit(original, step.side, step.pixels);
}

function record({ size, edit, locked }, original) {
  // [zh] 事后勾上锁定，不能把之前只改宽度的动作变成等比缩放。
  // [en] Checking the lock later cannot turn a free width edit into a proportional one.
  if (locked && edit?.locked) {
    const step = { kind: 'fit', side: edit.side, pixels: edit.pixels };
    // [zh] 中途可能改过比例。只有原图能重现预览时才按单边录制。
    // [en] The ratio may have changed. Keep one side only if replay matches the preview.
    const test = replay(step, original);
    if (test.width === size.width && test.height === size.height) {
      return step;
    }
  }
  return { kind: 'fixed', size };
}

@@ file src/studio.js javascript
const zh = document.documentElement.lang === 'zh';
const t = (cn, en) => (zh ? cn : en);
const get = (selector) => document.querySelector(selector);
const originals = {
  a: { width: 1200, height: 800 },
  b: { width: 800, height: 1200 },
};
const dimension = ({ width, height }) => width + ' × ' + height;
const sides = { width: t('宽', 'Width'), height: t('高', 'Height') };
let draft = start(originals.a);

get('h1').textContent = t('海报批处理', 'Resize posters');
get('#reset').textContent = t('重置', 'Reset');
get('label span').textContent = t('锁定比例', 'Lock ratio');
get('#apply').textContent = t('批量应用', 'Apply to both');
get('#draft figcaption').textContent = t('预览 A', 'Preview A');
get('#a .paper').append(get('#draft svg').cloneNode(true));

function show(id, size) {
  const svg = get('#' + id + ' svg');
  // [zh] 两边用同一个缩略比例。海报一旦变形，太阳也会变成椭圆。
  // [en] Scale both axes by the same thumbnail factor so distortion shows up in the sun.
  const scale = 100 / Math.max(size.width, size.height);
  svg.setAttribute('width', size.width * scale + '%');
  svg.setAttribute('height', size.height * scale + '%');
  get('#' + id + ' output').textContent = dimension(size);
}

function preview() {
  get('#lock').checked = draft.locked;
  get('#apply').disabled = !draft.edit;
  show('draft', draft.size);
}

function batch(step) {
  // [zh] 每次从两张原稿回放，先前的批处理结果不参与计算。
  // [en] Replay from both originals every time so earlier batches never feed into this one.
  for (const [id, original] of Object.entries(originals)) {
    const label = step ? t('结果 ', 'Result ') : t('原稿 ', 'Original ');
    get('#' + id + ' figcaption').textContent = label + id.toUpperCase();
    show(id, step ? replay(step, original) : original);
  }
  const status = get('#step');
  status.dataset.kind = step?.kind ?? 'empty';
  if (!step) {
    status.textContent = t('先调整 A 的尺寸', 'Resize A to start');
  } else if (step.kind === 'fit') {
    status.textContent =
      t('已应用 · 等比', 'Applied · Fit ') +
      sides[step.side] +
      ' ' +
      step.pixels +
      ' px';
  } else {
    status.textContent =
      t('已应用 · 固定 ', 'Applied · Fixed ') + dimension(step.size);
  }
}

for (const side of Object.keys(sides)) {
  const button = get('#' + side);
  button.textContent = sides[side] + ' 600';
  button.onclick = () => {
    draft = resize(draft, side, 600);
    preview();
  };
}

get('#lock').onchange = () => {
  draft = toggle(draft);
  preview();
};
get('#apply').onclick = () => batch(record(draft, originals.a));
get('#reset').onclick = () => {
  draft = start(originals.a);
  preview();
  batch(null);
};

preview();
batch(null);

@@ file studio.css css
body {
  margin: 0;
  font: 14px/1.45 system-ui;
  color: #23253b;
}

main {
  max-width: 640px;
  margin: auto;
  padding: 14px clamp(8px, 3vw, 20px);
}

header,
footer,
.tools,
label {
  display: flex;
  align-items: center;
  gap: 6px;
}

header,
footer {
  justify-content: space-between;
}

h1 {
  margin: 0;
  font-size: 18px;
  letter-spacing: -0.03em;
}

button {
  border: none;
  padding: 9px clamp(7px, 2vw, 15px);
  color: inherit;
  font: 600 12px/1.5 system-ui;
  border-radius: 7px;
  background: #eeeff7;
}

button:enabled:hover {
  filter: brightness(0.93);
}

#reset {
  color: #565877;
  background: transparent;
}

section {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: clamp(5px, 2vw, 12px);
  margin-block: 12px 16px;
}

figure {
  margin: 0;
  background: #f3f4f8;
  border-radius: 11px;
  padding: 9px 6px;
  text-align: center;
  color: #585d75;
  font-size: 12px;
}

#draft {
  background: #252842;
  color: white;
}

.paper {
  display: grid;
  place-items: center;
  margin: 10px auto;
  width: min(100%, 145px);
  aspect-ratio: 1;
}

svg {
  box-shadow: 0 3px 7px #12193925;
}

output {
  font: 600 clamp(11px, 3.4vw, 14px) system-ui;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.tools {
  flex-wrap: wrap;
}

label {
  margin-right: auto;
  font-size: 13px;
  cursor: pointer;
}

input {
  margin: 0;
  width: 17px;
  height: 17px;
  accent-color: #5140c0;
}

footer {
  border-top: 1px solid #e1e2eb;
  margin-top: 14px;
  padding-top: 12px;
  color: #565877;
  font-size: 13px;
}

#apply {
  background: #5140c0;
  color: white;
  flex: none;
}

button:disabled {
  opacity: 0.55;
  cursor: default;
}
