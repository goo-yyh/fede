---
{
  "date": "2026-12-28",
  "track": "fe",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "React",
    "Textarea",
    "Selection",
    "useLayoutEffect"
  ],
  "sources": [
    {
      "title": "fix(video): insert || at cursor in prompt editor",
      "url": "https://github.com/PigHoush/PigHoush-Tela/pull/18",
      "date": "2026-12-21",
      "accessed": "2026-12-27",
      "status": "Merged Dec 21 UTC. The prompt editor inserts a separator at the caret or selection and restores the caret. Wrapping a title, retaining selection direction and the React lineup are local design choices."
    },
    {
      "title": "HTMLTextAreaElement: setSelectionRange()",
      "url": "https://developer.mozilla.org/en-US/docs/Web/API/HTMLTextAreaElement/setSelectionRange",
      "date": "living",
      "accessed": "2026-12-27",
      "status": "API reference for range endpoints, direction and focus."
    },
    {
      "title": "React useLayoutEffect",
      "url": "https://react.dev/reference/react/useLayoutEffect",
      "date": "living",
      "accessed": "2026-12-27",
      "status": "React documents running the effect after commit and before repaint."
    }
  ],
  "zh": {
    "title": "给曲名加上括号，接着就能改名",
    "summary": "编辑在爵士夜节目单里给曲名加方括号，接着要改名。如果工具栏打断了选区，打出的字就会跑到演出时间后面。\n在「🎷 NOVA / 20:30」里选中 NOVA，点「加括号」，直接输入 Echo。再点「复位」，不移动光标，再点「加括号」。\n\n第一次加括号后，输入框和下方节目单都显示 🎷 [NOVA] / 20:30，输入框里只有 NOVA 保持选中。\n输入后两处都变为 🎷 [Echo] / 20:30，括号和时间不变。\n复位后光标回到 NOVA 前。再次加括号得到 🎷 []NOVA / 20:30，光标停在空括号里。",
    "focus": "把文本框选区两端按 UTF-16 偏移同步平移，在 React 写回受控值后一次性恢复焦点、范围和方向。区分包住原选区与在空选区插入一对括号。",
    "result": "选中 NOVA 加括号后可直接改成 [Echo]，20:30 不变。复位再加括号可在 [] 内继续输入。",
    "reason": ""
  },
  "en": {
    "title": "Keep a song title selected after adding brackets",
    "summary": "A jazz night editor wants to rename a song just after putting brackets around its title. Losing the selection to the toolbar can send the new name past the show time.\nSelect NOVA in “🎷 NOVA / 20:30”, click “Wrap in [ ]” and type Echo immediately. Click Reset, leave the caret in place and click “Wrap in [ ]” again.\n\nThe field and the listing below both show 🎷 [NOVA] / 20:30 after the first click. Only NOVA stays selected in the field.\nTyping changes both to 🎷 [Echo] / 20:30, preserving the brackets and time.\nReset places the caret before NOVA. Wrapping again produces 🎷 []NOVA / 20:30 with the caret between the empty brackets.",
    "focus": "Shift both UTF-16 offsets together. Restore focus, range and direction once after React commits the controlled value. Distinguish wrapping a selection from inserting paired brackets at a caret.",
    "result": "Typing Echo after wrapping NOVA gives [Echo] and keeps 20:30. After Reset, wrapping lets you type inside [].",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "react",
  "entry": "index.html",
  "environment": "Chrome 159 · React 18.3.1 · macOS arm64",
  "checks": [
    {
      "selector": "output",
      "text": "🎷 NOVA / 20:30"
    },
    {
      "selector": "#reset",
      "click": true
    },
    {
      "selector": "textarea:focus",
      "count": 1
    },
    {
      "selector": "#wrap",
      "click": true
    },
    {
      "selector": "output",
      "text": "🎷 []NOVA / 20:30"
    },
    {
      "selector": "textarea:focus",
      "count": 1
    },
    {
      "selector": "#wrap",
      "click": true
    },
    {
      "selector": "output",
      "text": "🎷 [[]]NOVA / 20:30"
    },
    {
      "selector": "#reset",
      "click": true
    },
    {
      "selector": "output",
      "text": "🎷 NOVA / 20:30"
    },
    {
      "selector": "textarea:focus",
      "count": 1
    }
  ],
  "output": "",
  "excerpts": {
    "App.tsx:1-105": "6bd5815bc1cedf84",
    "lineup.css:1-129": "cd03b4d79df645dc",
    "main.tsx:1-5": "ae2e23159d759bb6"
  }
}
---

@@ zh solution
### 代码
{{code:App.tsx:1-105}}
{{code:lineup.css:1-129}}
{{code:main.tsx:1-5}}

@@ en solution
### Code
{{code:App.tsx:1-105}}
{{code:lineup.css:1-129}}
{{code:main.tsx:1-5}}

@@ file App.tsx tsx
import React from 'react';
import { useLayoutEffect, useRef, useState } from 'react';

const t = (zh: string, en: string) =>
  document.documentElement.lang === 'zh' ? zh : en;
const initial = '🎷 NOVA / 20:30';

type Range = {
  start: number;
  end: number;
  direction: HTMLTextAreaElement['selectionDirection'];
};

export default function App() {
  const field = useRef<HTMLTextAreaElement>(null);
  const pending = useRef<Range | null>(null);
  const [draft, setDraft] = useState({ text: initial });

  function wrap() {
    const el = field.current!;
    // [zh] 选区和 slice 都按 UTF-16 计数。开头的萨克斯占两个码元。
    // [en] Both the selection and slice count UTF-16 code units. The saxophone takes two.
    const {
      selectionStart: a,
      selectionEnd: b,
      selectionDirection,
      value,
    } = el;
    const text =
      value.slice(0, a) + '[' + value.slice(a, b) + ']' + value.slice(b);
    // [zh] 两端只跨过左括号。空选区会变成括号内的插入点。
    // [en] Shift both ends past only the opening bracket. An empty range becomes a caret inside.
    pending.current = {
      start: a + 1,
      end: b + 1,
      direction: selectionDirection,
    };
    setDraft({ text });
  }

  function reset() {
    // [zh] 即使原文没变，也要提交一次更新，把光标放回曲名前。
    // [en] Commit even if the text matches so the caret returns to the start of the title.
    const start = initial.indexOf('NOVA');
    pending.current = { start, end: start, direction: 'none' };
    setDraft({ text: initial });
  }

  useLayoutEffect(() => {
    const range = pending.current;
    if (!range) {
      return;
    }
    // [zh] 等受控文本写回后再恢复选区，只消费一次，避免下次输入时跳回去。
    // [en] Restore the range once after the controlled value lands so typing never replays it.
    pending.current = null;
    const el = field.current!;
    el.focus({ preventScroll: true });
    el.setSelectionRange(range.start, range.end, range.direction);
  }, [draft]);

  return (
    <main>
      <header>
        <h1>{t('爵士夜节目单', 'Jazz night lineup')}</h1>
        <button id="reset" onClick={reset}>
          {t('复位', 'Reset')}
        </button>
      </header>
      <section>
        <div className="tools">
          <label htmlFor="copy">{t('演出信息', 'Listing')}</label>
          <button
            id="wrap"
            onMouseDown={(e) => e.preventDefault()}
            onClick={wrap}
          >
            {t('加括号', 'Wrap in [ ]')}
          </button>
        </div>
        <textarea
          ref={field}
          id="copy"
          rows={2}
          spellCheck={false}
          value={draft.text}
          onChange={(e) => setDraft({ text: e.currentTarget.value })}
        />
        <p>
          {t(
            '选中曲名再加括号。只放光标，就能在新括号里输入。',
            'Select a title to wrap it, or place the caret to type inside empty brackets.',
          )}
        </p>
      </section>
      <article>
        <div className="record" aria-hidden="true" />
        <div className="print">
          <small>{t('舞台一号  /  现场', 'STAGE 01  /  LIVE')}</small>
          <output htmlFor="copy">{draft.text}</output>
        </div>
      </article>
    </main>
  );
}

@@ file lineup.css css
body {
  margin: 0;
  background: #f6f1e7;
  color: #252039;
  font: 15px system-ui;
}

main {
  max-width: 650px;
  margin: auto;
  padding: 14px 16px;
}

header,
.tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

h1 {
  font-size: clamp(21px, 5vw, 27px);
  margin: 0;
  letter-spacing: -0.5px;
}

button {
  min-height: 44px;
  padding: 0 16px;
  font: 600 15px system-ui;
  border: 1px solid #473d61;
  border-radius: 8px;
  background: transparent;
  color: inherit;
}

#wrap {
  background: #423275;
  color: white;
}

button:hover,
#wrap:hover {
  background: #ddcafa;
  color: #211633;
}

button:focus-visible,
textarea:focus {
  outline: 3px solid #185ec4;
  outline-offset: 2px;
}

section {
  padding: 14px;
  background: #fffefa;
  border: 1px solid #d6cdbc;
  border-radius: 12px;
}

label {
  font-weight: 650;
}

textarea {
  display: block;
  width: 100%;
  resize: vertical;
  min-height: 70px;
  padding: 8px 10px;
  font:
    18px/1.45 ui-monospace,
    monospace;
  border: 1px solid #837994;
  border-radius: 5px;
  color: inherit;
}

textarea::selection {
  background: #ffdb71;
  color: #211633;
}

p {
  margin: 10px 0 0;
  color: #514a60;
  font-size: 14px;
  line-height: 1.45;
}

article {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  margin-top: 14px;
  background: #251c3b;
  color: #fff9ed;
  border-radius: 12px;
}

.record {
  flex: none;
  width: clamp(58px, 15vw, 92px);
  aspect-ratio: 1;
  border-radius: 50%;
  background:
    radial-gradient(circle, #251c3b 4%, #ffb27e 5% 25%, transparent 26%),
    repeating-radial-gradient(circle, #a28fc9 0 1px, #453653 2px 4px);
}

.print {
  min-width: 0;
}

small {
  color: #ffbe91;
  font-weight: bold;
  letter-spacing: 2px;
}

output {
  display: block;
  margin-top: 5px;
  font: bold clamp(18px, 4vw, 26px)/1.35 system-ui;
  white-space: pre-wrap;
}

@@ file main.tsx tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';

createRoot(document.getElementById('app')!).render(<App />);

@@ file index.html html
<div id="app"></div>
