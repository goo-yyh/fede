# fede.day

[中文阅读](https://fede.day/zh/) · [English](https://fede.day/en/) · [项目设计](specs/0001_febe.day_项目开发设计方案.md) · [创作与补跑](editorial/daily.md)

每天一道前端题、一道 Rust 后端题。「今日」和「历史」均按天展示两题。默认打开项目目录里的「题目.md / Question.md」，显示场景、约束和预期行为。选择源码后即可用整个阅读区查看实现。代码按当前语言显示和复制注释。页面支持运行预览或查看实测输出，Rust CLI 从成稿还原并验证示例。站点采用 Astro 静态构建，无需数据库。

**每天提前备好下一期。** 例如 18 日备齐 18 日和 19 日共四题，19 日只需再备 20 日的两题。两期齐全且通过审核和验证后，明日稿可以提前推送到公开仓库的 `main`。网站预构建两版静态页面，由 Vercel 按请求时的上海日期选择。零点前月历、历史直链、订阅和索引均不提供明日题。零点起访问或刷新首页即可读到新一期，无需重新部署。

## 本地开发

使用 Node 24、npm、rustup 管理的 Rust 1.96.0，安装 Clippy 和 rustfmt。默认调用本机 Chrome。可在 macOS 或 Linux 开发。Linux 可安装 bubblewrap 并设置 `FEBE_NATIVE_SANDBOX=bubblewrap` 隔离原生程序。CI 在 Linux 准备锁定的工具和依赖，再将检出的版本送入无外部网络、无宿主挂载的非特权临时容器中验证。容器退出时整体删除。只执行可信且经过审阅的代码。

```sh
npm ci
rustup toolchain install 1.96.0 --profile minimal --component clippy,rustfmt
export RUSTUP_TOOLCHAIN=1.96.0
npm run dev
```

无本机 Chrome 时，运行 `npx playwright install chromium` 并设置 `FEBE_BROWSER=chromium`。修改 Markdown 后若开发服务器仍显示旧内容，重启开发服务器。正式构建总是重新解析。直接访问 `/zh/` 或 `/en/` 选择语言，根地址记住主动选择。

## 常用入口

| 操作 | 命令 |
|---|---|
| 按上海日期查看今天和明天各缺哪些题、检索范围 | `npm run daily -- --plan` |
| 依次补齐今天和明天，只生成缺少的方向并验证，保留待审文稿 | `npm run daily`，需要可用的 Codex CLI 登录和联网检索 |
| 只检查指定日期 | `npm run daily -- --date YYYY-MM-DD --plan` |
| 导入单日文稿，省略日期时仅导入上海当天的题目 | `npm run daily -- --from <草稿目录> --date YYYY-MM-DD` |
| 从单篇或整个日期还原与验证 | `npm run verify -- --strict content/YYYY-MM-DD` |
| 运行临时站点验收，结束后删除 | `npm run check-site` |
| 运行生产构建 | `npm run build:vercel` |
| 检查线上版本和真实页面 | `npm run check-site -- --live` |

站点代码在 `apps/web/src`，离线工具在 `crates/febe`。用 [`$fede-daily`](.agents/skills/fede-daily/SKILL.md) 正式出题时，默认逐期补缺，审核和验证通过后[直接发布并核验](editorial/daily.md#审核通过后发布)。指定日期只处理该日。仅预览、仅导入或单独运行 `npm run daily` 均不推送。部署和维护见 [AGENTS.md](AGENTS.md)。

## 运行边界

自 2026-12-21 起，含 JavaScript 的前端题统一用 React 或 Vue 组件实现。纯 HTML/CSS 和此前的历史题仍可无框架运行。前端预览只使用题目声明的文件及按需加载的共享库。新题使用 React 18 的 `.tsx` 标签或 Vue 3 的 `.vue` 单文件组件。构建和校验在内存中预编译题内模块，运行时只在沙箱内执行。旧版渲染函数仍可预览。详见[组件文件约定](.agents/skills/fede-daily/references/contract.md#前端组件与预览)。Rust 示例当前限定标准库，原生行为在真实工具链中测试。站点没有接收不受信任的在线执行请求的接口。
