---
{
  "date": "2026-12-30",
  "track": "fe",
  "revision": 2,
  "types": [
    "工程实现"
  ],
  "tags": [
    "React",
    "Combobox",
    "aria-activedescendant",
    "Keyboard navigation"
  ],
  "sources": [
    {
      "title": "Cuttle UI #16 · Add a combobox",
      "url": "https://github.com/jjwtay/cuttle-ui/pull/16",
      "date": "2026-12-29",
      "accessed": "2026-12-29",
      "status": "Merged Dec 29 UTC. Cuttle UI added accent-insensitive filtering and keeps focus in the text field using ariaActiveDescendantElement. This independent React pickup selector uses ID references, local data, three visible rows and manual confirmation. No release or assistive technology testing implied."
    },
    {
      "title": "WAI-ARIA APG · Combobox Pattern",
      "url": "https://www.w3.org/WAI/ARIA/apg/patterns/combobox/",
      "date": "living",
      "accessed": "2026-12-29",
      "status": "Describes editable combobox navigation, Enter, Escape and retaining DOM focus on the input while referencing the active option."
    }
  ],
  "zh": {
    "title": "用方向键找取餐门店，接着打字也不用点回搜索框",
    "summary": "你想给咖啡订单换一家取餐门店。用方向键看候选时要能随时接着输入，确认前取餐单仍显示原店。\n当前门店是 Moss。在搜索框输入 cafe，连按 4 次 ↓，再直接输入一个空格和小写 l。按 ↓ 后按 Enter 确认。\n\n列表找到 4 家带 Café 的门店。第 4 次按 ↓ 后，Café Sol 整行滚入视野并高亮，光标仍在搜索框，取餐单仍是 Moss。\n输入框变成 cafe l，只剩 Café Lune。旧高亮消失，取餐单不变。\n按 ↓ 高亮 Café Lune，按 Enter 后列表收起，取餐单换成 Café Lune。再次点搜索框，按 ↓ 再按 Esc，列表收起，门店仍是 Café Lune。",
    "focus": "把文本输入焦点、列表活动项和已提交门店分开。方向键只更新活动项，布局后在列表内部滚动，继续输入即清除旧引用，取消不提交。",
    "result": "输入 cafe 可找到 4 家门店。按 ↓ 浏览到 Café Sol 后可继续输入，确认才改为 Café Lune，Esc 保留已确认的门店。",
    "reason": ""
  },
  "en": {
    "title": "Keep typing while browsing pickup locations with the arrow keys",
    "summary": "You want to change where you pick up your coffee. Browsing suggestions should let you keep typing while the ticket shows the last confirmed shop.\nStart at Moss. Type cafe in the search box, press ↓ 4 times, then type a space and a lowercase l without clicking. Press ↓ and then Enter to confirm.\n\nThe list finds 4 shops with Café in their name. On the fourth ↓, the entire Café Sol row scrolls into view and is highlighted. The caret stays in the search box and the ticket still says Moss.\nThe search box now reads cafe l. Only Café Lune remains, the old highlight clears and the ticket stays unchanged.\nPress ↓ to highlight Café Lune. Enter closes the list and changes the ticket to Café Lune. Click the search box again, press ↓ and then Esc. The list closes and the ticket keeps Café Lune.",
    "focus": "Separate input focus, the active option and the confirmed shop. Arrow keys change the active reference, layout updates scroll just the list, editing clears the reference and cancellation leaves the ticket alone.",
    "result": "Typing cafe finds 4 shops. Continue typing after browsing to Café Sol, confirm Café Lune and keep it on Esc.",
    "reason": ""
  },
  "mode": "browser",
  "runtime": "react",
  "entry": "index.html",
  "environment": "Chrome 159 · React 18.3.1 · macOS arm64",
  "checks": [
    {
      "selector": "output",
      "text": "Moss"
    },
    {
      "selector": "input[aria-expanded=false]",
      "count": 1
    },
    {
      "selector": "[role=option]",
      "count": 0
    },
    {
      "selector": "input",
      "click": true
    },
    {
      "selector": "input:focus[aria-expanded=true]:not([aria-activedescendant])",
      "count": 1
    },
    {
      "selector": "[role=option]:visible",
      "count": 5
    },
    {
      "selector": "#atlas",
      "click": true
    },
    {
      "selector": "output",
      "text": "Café Atlas"
    },
    {
      "selector": "input:focus[aria-expanded=false]",
      "count": 1
    },
    {
      "selector": "[role=option]",
      "count": 0
    },
    {
      "selector": "input",
      "click": true
    },
    {
      "selector": "#atlas .mark",
      "count": 1
    },
    {
      "selector": "#moss",
      "click": true
    },
    {
      "selector": "output",
      "text": "Moss"
    },
    {
      "selector": "input:focus:not([aria-activedescendant])",
      "count": 1
    },
    {
      "selector": "[role=option]",
      "count": 0
    }
  ],
  "output": "",
  "excerpts": {
    "main.tsx:1-109": "ebb740d47bbb6357",
    "pickup.css:1-150": "5038d1746fcf0501",
    "shops.ts:1-11": "b44d7043ba7d955e",
    "usePicker.ts:1-76": "7ac507042475e69e",
    "useReveal.ts:1-31": "7abfb049364861b2"
  }
}
---

@@ zh solution
### 代码
{{code:useReveal.ts:1-31}}
{{code:usePicker.ts:1-76}}
{{code:shops.ts:1-11}}
{{code:main.tsx:1-109}}
{{code:pickup.css:1-150}}

@@ en solution
### Code
{{code:useReveal.ts:1-31}}
{{code:usePicker.ts:1-76}}
{{code:shops.ts:1-11}}
{{code:main.tsx:1-109}}
{{code:pickup.css:1-150}}

@@ file useReveal.ts typescript
import { useLayoutEffect, useRef } from 'react';

export function useReveal(active: string, query: string, open: boolean) {
  const list = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const box = list.current;
    if (!box) {
      return;
    }
    // [zh] 焦点留在输入框，浏览器不会替我们滚动候选项。
    // [en] Focus stays in the input, so reveal the option ourselves.
    const item = box.querySelector('[aria-selected=true]');
    if (!item) {
      box.scrollTop = 0;
      return;
    }
    // [zh] 只移动列表，刚好露出被遮住的一端。
    // [en] Scroll only the list by the amount clipped at either edge.
    const row = item.getBoundingClientRect();
    const view = box.getBoundingClientRect();
    if (row.bottom > view.bottom) {
      const clipped = row.bottom - view.bottom;
      box.scrollTop += clipped;
    } else if (row.top < view.top) {
      box.scrollTop += row.top - view.top;
    }
  }, [active, query, open]);

  return list;
}

@@ file usePicker.ts typescript
import { useState } from 'react';
import { useReveal } from './useReveal.ts';
import type { KeyboardEvent } from 'react';

import { shops, fold } from './shops.ts';

const first = shops[0];
type Shop = typeof first;

export function usePicker() {
  const [ticket, setTicket] = useState(first);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState('');
  const list = useReveal(active, query, open);
  const matches = shops.filter((shop) => fold(shop.name).includes(fold(query)));
  const current = matches.find((shop) => shop.id === active);

  function edit(value: string) {
    // [zh] 结果变了，旧高亮不能替用户确认新列表的同一行。
    // [en] An old highlight must not commit the same row in new results.
    setActive('');
    setQuery(value);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    setActive('');
    setQuery('');
  }

  function choose(shop: Shop) {
    setTicket(shop);
    close();
  }

  function navigate(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) {
      return;
    }
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      close();
    } else if (e.key === 'Enter' && current) {
      e.preventDefault();
      choose(current);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      if (!matches.length) {
        return;
      }
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const start = step === 1 ? 0 : matches.length - 1;
      const index = current ? matches.indexOf(current) : -1;
      const next = index < 0 ? start : index + step;
      if (matches[next]) {
        setActive(matches[next].id);
      }
    }
  }
  return {
    ticket,
    open,
    query,
    current,
    matches,
    list,
    edit,
    close,
    choose,
    navigate,
    setOpen,
  };
}

@@ file shops.ts typescript
export const shops = [
  { id: 'moss', name: 'Moss', metres: 120 },
  { id: 'atlas', name: 'Café Atlas', metres: 230 },
  { id: 'iris', name: 'Café Iris', metres: 310 },
  { id: 'lune', name: 'Café Lune', metres: 460 },
  { id: 'sol', name: 'Café Sol', metres: 510 },
];

export function fold(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

@@ file main.tsx tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import { usePicker } from './usePicker.ts';

const t = (zh: string, en: string) =>
  document.documentElement.lang === 'zh' ? zh : en;

function App() {
  const {
    ticket,
    open,
    query,
    current,
    matches,
    list,
    edit,
    close,
    choose,
    navigate,
    setOpen,
  } = usePicker();
  return (
    <main>
      <header>
        <svg viewBox="0 0 96 84" aria-hidden="true">
          <circle cx="45" cy="42" r="40" fill="#ffbd73" />
          <path
            d="M64 34h9a9 9 0 0 1 0 18H61"
            fill="none"
            stroke="#fff6d9"
            strokeWidth="6"
          />
          <path d="M18 32h51v10a25.5 24 0 0 1-51 0Z" fill="#fff6d9" />
          <ellipse cx="43.5" cy="32" rx="25.5" ry="7" fill="#fff6d9" />
          <ellipse cx="43.5" cy="33" rx="21" ry="4" fill="#69362b" />
          <path
            d="M34 22q-5-5 0-10m11 10q-5-5 0-14m11 14q-5-5 0-10M14 67h59"
            stroke="#5c3124"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
        <div>
          <small>{t('取餐单', 'Pickup ticket')} · 084</small>
          <output>{ticket.name}</output>
        </div>
        <strong>{t('拿铁', 'Latte')} × 1</strong>
      </header>
      <section>
        <label htmlFor="find">{t('更换取餐门店', 'Change pickup shop')}</label>
        <input
          id="find"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? 'shops' : undefined}
          aria-activedescendant={current?.id}
          aria-describedby="hint"
          placeholder={t('输入店名，如 cafe', 'Search by name, e.g. cafe')}
          value={query}
          onChange={(e) => edit(e.target.value)}
          onKeyDown={navigate}
          onClick={() => setOpen(true)}
          onBlur={close}
        />
        {open && (
          <>
            <ul
              id="shops"
              role="listbox"
              aria-label={t('附近门店', 'Nearby shops')}
              ref={list}
            >
              {matches.map((shop) => (
                <li
                  key={shop.id}
                  id={shop.id}
                  role="option"
                  aria-selected={current === shop}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(shop)}
                >
                  {shop.name}
                  {shop === ticket && (
                    <span className="mark">{t('当前', 'On ticket')}</span>
                  )}
                  <span className="distance">{shop.metres} m</span>
                </li>
              ))}
            </ul>
            {!matches.length && (
              <p role="status">{t('没有匹配的门店', 'No matching shops')}</p>
            )}
          </>
        )}
        <p id="hint">
          {t(
            '↑ ↓ 浏览，Enter 确认，Esc 取消',
            '↑ ↓ Browse · Enter to confirm · Esc to cancel',
          )}
        </p>
      </section>
    </main>
  );
}

createRoot(document.getElementById('app')!).render(<App />);

@@ file pickup.css css
body {
  margin: 0;
  background: #f1ede4;
  color: #203d34;
}

main {
  padding: 18px 14px;
  max-width: 530px;
  margin: auto;
}

header {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 18px;
  color: #fffaea;
  background: #164638;
  border-radius: 16px 16px 0 0;
  border-bottom: 2px dashed #d4cbaf;
}

svg {
  width: 86px;
  flex: none;
}

small {
  color: #f6d3a1;
  font-weight: 650;
  letter-spacing: 0.06em;
}

output {
  display: block;
  font:
    bold 31px/1.25 Georgia,
    serif;
}

strong {
  margin-left: auto;
  white-space: nowrap;
  font-size: 14px;
}

section {
  padding: 18px 20px;
  background: #fffdf7;
  border-radius: 0 0 16px 16px;
}

label {
  display: block;
  font-weight: 650;
  margin-bottom: 8px;
}

input {
  font: inherit;
  padding: 11px 14px;
  color: inherit;
  width: 100%;
  border: 1px solid #8d9a90;
  border-radius: 8px;
  background: #fff;
}

input:focus {
  outline: 3px solid #237357;
  outline-offset: 1px;
}

ul {
  margin: 10px 0 0;
  list-style: none;
  padding: 0;
  max-height: 144px;
  overflow: auto;
  overscroll-behavior: contain;
  border-radius: 6px;
  box-shadow: 0 0 0 1px #dedbcd;
}

ul:empty {
  display: none;
}

li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 12px;
  min-height: 48px;
  font-weight: 600;
  cursor: pointer;
  background: #fff;
}

li:hover {
  background: #f6efdd;
}

li[aria-selected='true'] {
  background: #ffe0ab;
  box-shadow: inset 5px 0 #9b460b;
  color: #582608;
}

.distance {
  margin-left: auto;
  font:
    14px ui-monospace,
    monospace;
}

.mark {
  font-size: 12px;
  border-bottom: 1px solid;
}

p {
  margin: 14px 0 0;
  font-size: 13px;
  color: #506559;
}

@media (max-width: 430px) {
  header {
    gap: 10px;
    padding: 15px 12px;
  }

  section {
    padding: 16px;
  }

  svg {
    width: 58px;
  }

  output {
    font-size: 24px;
  }

  strong {
    font-size: 13px;
  }
}

@@ file index.html html
<div id="app"></div>
