---
{
  "date": "2026-12-17",
  "track": "fe",
  "revision": 9,
  "types": [
    "最新技术",
    "底层原理"
  ],
  "tags": [
    "CSS",
    "Typed OM",
    "Layout",
    "React"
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
    "title": "测量缩放前后的元素宽度",
    "summary": "子元素宽度设为父容器的 50%，水平放大到原来的 1.5 倍后，看起来却比布局占用的空间更宽。用按钮切换父容器宽度，分别显示子元素的 CSS 计算值、布局宽度和视觉宽度。\n\n父容器初始宽度为 200px，依次显示 50%、100px 和 150px。\n点击按钮将父容器缩至 160px，依次显示 50%、80px 和 120px。\n再次点击恢复到 200px，读数回到 50%、100px 和 150px。",
    "focus": "区分布局尺寸与变换后的视觉边界。",
    "result": "父宽从 200px 降到 160px 后，三项读数为 50%、80px 和 120px。",
    "reason": ""
  },
  "en": {
    "title": "Measuring an element before and after scaling",
    "summary": "A child set to 50% of its parent’s width looks wider than its layout box after horizontal scaling by a factor of 1.5. Add a button to toggle the parent’s width and display the child’s computed CSS width, layout width and visual width.\n\nWith the parent initially 200px wide, show 50%, 100px and 150px in order.\nClick to shrink the parent to 160px and show 50%, 80px and 120px.\nClick again to restore the parent to 200px and the readings to 50%, 100px and 150px.",
    "focus": "Separate layout size from the transformed bounds.",
    "result": "After resizing the parent from 200px to 160px, the readings are 50%, 80px and 120px.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "react",
  "entry": "index.html",
  "environment": "Chrome 159 · React 18.3.1",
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
    "demo.css:23-38": "403c005e47d31c74",
    "main.tsx:4-31": "e1160f677a16b1de"
  }
}
---
@@ zh solution
### 代码
{{code:main.tsx:4-31}}
{{code:demo.css:23-38}}

@@ en solution
### Code
{{code:main.tsx:4-31}}
{{code:demo.css:23-38}}

@@ file index.html html
<div id="app"></div>

@@ file demo.css css
body {
  font: 1rem/1.5 system-ui;
  margin: 1rem;
  color: #18222e;
  background: white;
}

button {
  padding: 0.45rem 0.8rem;
  border: 1px solid #8798b3;
  border-radius: 0.5rem;
  background: #f7faff;
  cursor: pointer;
}

output {
  display: block;
  margin: 0.8rem 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

#track {
  width: 200px;
  background: #e0e8ee;
}

#track.narrow {
  width: 160px;
}

#meter {
  width: 50%;
  height: 32px;
  background: #03675d;
  transform-origin: left;
  transform: scaleX(1.5);
}

@@ file main.tsx tsx
import React from 'react';
import { createRoot } from 'react-dom/client';

function measure(meter: HTMLDivElement) {
  // [zh] 在这里，Typed OM 保留百分比，布局宽度已解析为像素。
  // [en] Typed OM preserves the percentage. Layout resolves it to pixels.
  const width = meter.computedStyleMap().get('width');
  const layout = getComputedStyle(meter).width;

  // [zh] 只有边界矩形计入 scaleX。
  // [en] Only the bounding rectangle includes scaleX.
  const rect = meter.getBoundingClientRect().width;
  return [width, layout, rect + 'px'].join(' / ');
}

function WidthMeter() {
  const meter = React.useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = React.useState(false);
  const [result, setResult] = React.useState('');

  React.useEffect(() => {
    const element = meter.current;
    if (!element) {
      return;
    }
    // [zh] 等布局完成再读尺寸，避免预览刚挂载时读到零宽度。
    // [en] Wait for layout to avoid reading a zero width as the preview mounts.
    const observer = new ResizeObserver(() => setResult(measure(element)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <main>
      <div id="track" className={narrow ? 'narrow' : ''}>
        <div id="meter" ref={meter} />
      </div>
      <output id="result" aria-live="polite">
        {result}
      </output>
      <button id="resize" onClick={() => setNarrow((value) => !value)}>
        {document.documentElement.lang === 'zh'
          ? '切换父容器宽度'
          : 'Resize parent'}
      </button>
    </main>
  );
}

createRoot(document.getElementById('app')!).render(<WidthMeter />);
