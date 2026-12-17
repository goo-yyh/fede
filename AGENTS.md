# fede.day 项目工作约定

正式站点为 https://fede.day/ ，GitHub 仓库为 goo-yyh/fede。早期方案中的 febe.day 是筹备期名称。Rust 工具保留 `febe` 命令名。产品边界见 [开发设计](specs/0001_febe.day_项目开发设计方案.md)。

## 内容与生产

- 按上海日期每天各出一道独立的前端题和 Rust 后端题，每题约 15 分钟。`title` 是简短标题，`summary` 是紧接标题的可见题干。中英文各用 2–4 句说明场景、任务、约束和可观察的完成条件。思路只写在关键代码旁，独占两行同缩进，`[zh]` 在前，`[en]` 在后。来源留在元数据中供内部核验。读者无需提交答案。保持简洁，不做课程进度、基础能力评估或个性化推荐。
- 维护每日内容前读 [fede-daily](.agents/skills/fede-daily/SKILL.md) 和 [每日生产说明](editorial/daily.md)。联网查一手来源，分清上线日期、事件日期、版本和运行环境。五种类型自由选择，重质量，不追求配额。禁止凭标题猜测、伪造实验结果或拿旧实现冒充新版。
- 正式内容白名单是 `content/YYYY-MM-DD/{fe,be}/lesson.md`，以及必需的 `deps/Cargo.toml` 与 `deps/Cargo.lock`。参考样例留在技能目录，不进历史页、正式索引或发布包。禁止在仓库散落展开后的示例、草稿、用户本地记录、下载或凭据。
- 只从题目里的多文件答案派生代码树、高亮、预览与测试输入。修改代码先审阅所引行段，再显式 `npm run seal -- <路径>`，禁止在校验遇错时直接刷新摘要绕过复核。检查中英文文件引用、事实、数字和术语。CI 和生产必须使用 `--strict`。
- FE 基础运行库支持原生 CSS / HTML / JS、React 和 Vue。预览与校验共用 `packages/preview.mjs`，限定 iframe 仅 `allow-scripts`，按需加载通用库。禁止把预览脚本注入父页面。BE 以原生 Rust 运行并给出确切边界。本机示例未覆盖上游所有系统时须明示。
- 全部代码执行都在仓库外的专用临时目录内。计算成功、失败、重试、超时和取消都要退出子进程、清理本次生成的文件并复查。强杀后检查受控租约。不得扫描后批量删除用户缓存或其他任务文件。禁止保留题目生成的运行日志、打包文件、截图或二进制。`gitignore` 不能代替回收。

## 页面与验收

站点采用 Astro 静态构建，Rust 离线解析，无应用数据库。题干以小字号完整显示，下方直接展开目录和关键源码文件，不显示题解文章、出处或额外的源码入口。页面、复制和预览均只使用当前语言的注释，不露出内部标记。切换语言保留文件及行段。手机单栏，至少检查 375px。默认 SSR 输出可索引 HTML、完整代码。仅可运行且能力满足时提供运行操作。

首页和历史页直接显示当期两道完整题目，不做文章卡片或标题列表。桌面左前端、右后端，各自滚动、查看源码及结果。点任一栏的收起按钮，让另一栏用满可用宽度。恢复双栏时保留两侧各自的阅读位置、文件和行号。手机用方向切换。站点导航默认收在顶边，悬停、触控和键盘均可唤出。导航用「今日 / 历史」和「Today / History」。历史页 `/{lang}/archive/{date}/` 按日期和技术筛选，一页一期。题目和标题均不可点击，不生成单题详情页。

按修改范围运行 `npm run check`、`npm test`、`cargo test --locked`、`cargo fmt --all --check`、`cargo clippy --locked --all-targets -- -D warnings`。内容验证用 `npm run verify -- --strict content`。改动通用运行器时一并验证 `.agents/skills/fede-daily/references/examples`。`npm run check-site` 用临时构建执行桌面、移动端、双语、预览、元数据和源码比对。检查命令退出状态，不能只看输出最后一行。

## 发布与线上核验

- 首日之后，处理新一期时默认只生成并验证，发布需具备明确授权。按日期补齐两题，人工确认技术解释与版本。变更只提交与任务相关的文件。
- 唯一生产入口为 GitHub `main` 的 Vercel 集成。不要同时执行 CLI 生产部署，不为测试分支创建部署。文档和技能单独变更由忽略脚本跳过。GitHub Actions 仅执行只读验证。
- 在干净且已提交的 main 上，`npm run release` 只复验，`npm run release -- --push` 复验后推送并等待同一 SHA 上线，`--resume` 恢复核验而不重复推送。仅有文档等忽略范围内的变动时可沿用线上祖先提交，需用同一份 Vercel 忽略规则核对差异，并比对题目摘要。核实 GitHub Actions、线上 `/version.json`、实际域名和正式页面。
- canonical 使用 https://fede.day 的带尾斜杠目录地址，双语互链并带 x-default。同步核对 sitemap、RSS、robots、llms、JSON-LD、404、Web Analytics、IndexNow 公开验证文件。不得上传站长平台凭据或私有日志。
- `npm run indexnow -- --dry-run` 预检。从站点地图与本次发布版本确认一致后，按需 `npm run indexnow -- --submit --date YYYY-MM-DD`。首次或全量同步可在 release 加 `--indexnow`。接口受理与实际收录分别汇报。校验生产访问时避免制造大量分析事件。
