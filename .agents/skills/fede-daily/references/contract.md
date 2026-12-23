# 单题文件契约

`lesson.md` 首行为 `---`，接多行严格 JSON 头，单独一行 `---` 结束。头使用下列字段，不能加入自定义字段。

| 字段 | 约定 |
|---|---|
| date, track, revision | 上海日期 YYYY-MM-DD，fe 或 be，首版整数 1 |
| tags, types | 非空字符串数组。types 每项必须为五种类型之一 |
| sources | 内部核查用的一手来源数组。每项含 title、完整 https url、date（事件日或 living）、accessed（实际查阅日）、status，可加 version。禁止在题目或代码中罗列来源 |
| zh, en | 各为对象，含 title、summary、focus、result、reason 字符串。title 简短具体。新题 summary 按下文分段。focus 供选题去重。result 单独记录可核验的结果，两语言数值一致。仅 browser 模式 reason 可为空。不得声称验证了测试未覆盖的故障 |
| mode, entry, environment | FE 用 browser 或 documented，入口 index.html。BE 用 documented，入口 src/main.rs。注明真实浏览器或工具链。documented 的 reason 给出为何无法在页面准确复现 |
| checks, output | FE 为按顺序执行的检查数组和空字符串。每步含 selector 及 click:true、text 字符串包含、count 整数三者之一。BE 为空数组和完整 stdout 字符串，省略末尾换行 |
| runtime | 自 2026-12-21 起，前端含脚本必填 `react` 或 `vue`。自 2026-12-24 起按下方组件文件规则校验。纯 HTML/CSS 可省略，旧版原生题兼容省略或 `dom`。后端不填 |
| excerpts | 由 seal 生成的摘录摘要。不要手填 |

两种语言的 `summary` 都只有「描述」和「预期效果」两块。新题按以下顺序写，页面自动加小标题和序号，正文不带标签、编号、项目符号、解法或链接。

1. 描述通常 2–4 句。第一段交代场景、问题和目标。用单个 `\n` 另起第二段，给出可复现的例子。前端写初始画面与实际操作，后端写具体输入和事件顺序。
2. 用 `\n\n` 开始预期效果。沿用示例中的对象和数据，通常 3 条、至少 2 条，每条之间用单个 `\n`。两种语言逐条对应。旧稿只有一段描述时仍可导入。

JSON 头之后只保留一组双语定位标记。每种语言各一个短标题，下面只有行段标记。题目文件由页面根据 `title` 和 `summary` 自动生成，不写入 `@@ file`。首个行段指向目录中优先展示的核心实现，覆盖关键注释及相关代码。根据最终文件调整行号，从 1 开始，含首尾。两种语言的 ID、文件、行段和顺序相同。

```text
@@ zh solution
### 代码
{{code:src/lib.rs:7-14}}

@@ en solution
### Code
{{code:src/lib.rs:7-14}}
```

随后连续定义 2 至 64 个逻辑文件。每个以 `@@ file src/lib.rs rust` 一类标记单独起行，下一行立即开始原始文件内容，不嵌套代码围栏。文件路径为相对路径。

所有题目都按文件语言格式化。HTML、CSS、JavaScript、TypeScript、TSX 和 Vue 单文件组件用项目锁定的 Prettier，缩进两个空格，目标行宽 80。长字符串和预格式化文本要保留原义。

- HTML 按元素层级缩进。检查行内元素之间的空格及 `pre` 中的换行，避免改变可见文本。
- JavaScript 和 TypeScript 用单引号和分号。按职责分组，组间留空行，条件分支和循环体用花括号展开，复杂回调分行写。
- Rust 使用 Rust 1.96.0 的 rustfmt 默认格式（edition 2024），包括模块和测试。`Cargo.toml` 按标准 TOML 分节，每行一项，等号两侧留空格。`Cargo.lock` 保持 Cargo 生成的格式。
- CSS 的左花括号跟在选择器后，每条声明独占一行，右花括号单独成行。相邻规则之间空一行。只有一条声明时也保持这种格式。

```css
video:is(:paused, :playing) + #badge .fallback {
  display: none;
}

#badge span {
  padding: 4px 10px;
  border-radius: 20px;
}
```

每题至少有一处关键判断的简短注释。每处自然语言注释按下表形式独占相邻两行，使用同样的缩进。两条注释内容含义一致。不要在代码末尾或同一行混写两种语言。

| 文件语言 | 第一行 | 紧接的第二行 |
|---|---|---|
| Rust、JS、TS、TSX 代码区及 Vue 脚本 | `// [zh] 只推进已写字节。` | `// [en] Advance by the number of bytes written.` |
| CSS 和 Vue 样式 | `/* [zh] 只让一个标签可见。 */` | `/* [en] Show only one badge. */` |
| JSX 标签内 | `{/* [zh] 保留焦点。 */}` | `{/* [en] Preserve focus. */}` |
| HTML 和 Vue 模板 | `<!-- [zh] 为状态更新预留位置。 -->` | `<!-- [en] Reserve space for status updates. -->` |

行段标记按格式化后的完整源文件计数，一对注释占两行。封存前复核中英文定位，确保起止行仍覆盖目标逻辑。显示和复制时仅保留当前语言的注释，去掉标记。每对注释在两种页面各占一行。其余代码和验证条件共用，不复制第二份实现。

## 前端组件与预览

- 入口保持 `@@ file index.html html`。组件题可只写 `<div id="app"></div>`，不内嵌脚本或原生事件属性。纯 HTML/CSS 题不需要组件。以下约定用于新题和修订稿，旧题的经典脚本仍可运行。
- React 18 声明 `runtime: react`。入口 `@@ file main.tsx tsx` 从 `react-dom/client` 导入 `createRoot`，调用 `createRoot(document.getElementById('app')!).render(<App />)`。函数组件可写在入口或独立的 `@@ file App.tsx tsx`。每个使用 JSX 的文件都写 `import React from 'react';`，用 TSX 标签表达界面。
- Vue 3 声明 `runtime: vue`。在 `@@ file App.vue vue` 中用 `<template>` 写标签，用 `<script setup>` 或 `<script setup lang="ts">` 组织状态和交互，可加普通或 scoped 的 `<style>`。子组件也用 `.vue`。入口 `@@ file main.js javascript` 从 `vue` 导入 `createApp`，从 `./App.vue` 默认导入 `App`，调用 `createApp(App).mount('#app');`。
- 计算和数据可拆成 `@@ file data.ts typescript` 或 `@@ file data.js javascript`。只静态导入上述框架和题内带扩展名的相对路径模块。独立的 `@@ file state.css css` 按出现顺序自动加载，无需导入。禁止外链、网络请求、额外依赖和持久存储。不要用 `h()` 或 `createElement()` 拼界面。详见[前端选题与预览验收](frontend.md#用组件表达交互)。
- 构建和验证从同一份源码预编译，TypeScript 在此步骤转译，不做独立类型检查。预览先设置 `srcdoc` 再插入沙箱 iframe。断言总数不超过 64 条。`text` 检查文本子串，需要检查可见性时在选择器加 `:visible`。需要布局结果时等待布局信号。验证重要状态时同时检查预期内容和互斥状态数量。
- 前端预览通过 `document.documentElement.lang` 获取页面语言。示例有可翻译的控件或状态时，两种语言分别对齐题干与实际界面。共用断言优先选择稳定的元素标识、计数和不随语言变化的读数。

## 后端与参考样例

- BE 依赖目录只写 `deps/Cargo.toml` 和 `deps/Cargo.lock`，使用 edition 2024、标准库、Rust 1.96.0。写 `src/main.rs`、独立的逻辑模块及能检出错误的 `#[test]`。运行校验包括 fmt、Clippy、debug 和 release 测试及精确 stdout。正式答案勿引用临时目录。
- 优先参考[前端白板跨线桥](examples/whiteboard-jumps/lesson.md)和[Rust 流水线失败隔离](examples/ci-retry/lesson.md)。[CSS](examples/typed-width/lesson.md)、[流](examples/stream-break/lesson.md)、[解码](examples/utf8-boundary/lesson.md)、[背压](examples/scatter-write/lesson.md)用于补充验证方法。不要复制样例的主题或文案。
