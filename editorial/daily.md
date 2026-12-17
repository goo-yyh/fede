# 每日选题、验证与导入

在仓库根目录操作。`daily` 只新增本地题目。发布由主分支的独立流程负责。两题均完成后，网站才会展示该日期。

每题的 `title` 用简短标题，`summary` 是页面上紧接标题的完整题干。中英文分别用 2–4 句交代场景、任务、约束和可观察的完成条件。给出具体输入、操作或边界，读者无需看代码就能理解要求。题干下直接展示文件树和源码。首个行段标记指向默认打开的核心文件。来源只留在元数据中供核对，页面不放解题长文或资料清单。

关键取舍只写在对应实现旁。每处自然语言注释独占相邻两行，缩进相同，先 `[zh]` 中文再 `[en]` 英文。写法见 [文件契约](../.agents/skills/fede-daily/references/contract.md)。中文页面只显示和复制中文注释，英文页面只显示和复制英文注释。标记本身不显示。

CSS 每条声明独占一行，每层缩进两个空格，右花括号单独成行，规则之间空一行。先整理源码排版，再按最终行号核对两种语言的行段标记。

## 开始前

- 使用 macOS 或隔离的 Linux 执行环境。准备 Node.js 24、npm、Rust 1.96.0 及其 rustfmt 和 Clippy、Google Chrome。首次运行先安装站点依赖。若使用 Playwright 自带的 Chromium，设置 `FEBE_BROWSER=chromium`。
- 联网出题需要已登录并支持实时搜索的 Codex CLI。以只读方式检查 `codex login status` 和 `codex exec --help`。离线计划与手动导入均不需要 Codex。
- 原生示例会被编译并执行。使用独立的低权限环境，避免挂载发布凭据、私人工作目录或其他项目。尤其在 Linux 上，执行环境需要自行提供隔离。对陌生来源的草稿，先审阅源码。
- 先看 [每日编辑规范](../.agents/skills/fede-daily/SKILL.md)、[文件契约](../.agents/skills/fede-daily/references/contract.md) 和 [十篇试稿的经验](../.agents/skills/fede-daily/references/lessons-learned.md)。

```bash
npm ci
rustup toolchain install 1.96.0 --profile minimal --component rustfmt,clippy
npm run daily -- --plan
```

## 选择执行方式

```bash
# 上海今天，查看缺失方向与建议检索词，不联网也不写入
npm run daily -- --plan

# 上海今天，仅生成缺失的方向
npm run daily

# 指定日期，先检查，再只补 Rust 后端
npm run daily -- --date 2026-12-18 --track both --plan
npm run daily -- --date 2026-12-18 --track be

# 导入两篇已准备的文稿，不调用模型
npm run daily -- --date 2026-12-18 --from /tmp/fede-drafts/2026-12-18

# 仅导入一篇，允许直接传入该篇目录
npm run daily -- --date 2026-12-18 --track fe --from /tmp/fede-drafts/2026-12-18/fe
```

日期取 `YYYY-MM-DD`，方向为 `fe`、`be` 或 `both`，默认 `both`。示例中的日期和路径需换成目标值。正式构建和整站验收要求所有日期均已到达，且每期两篇齐全。`--plan` 按当前文稿列出已完成、缺失与最近一周的建议检索词，实际选题在联网生成时进行。五种类型不设配额。已完成方向跳过，不覆盖正式内容。修订已有文章时直接走内容修订与复验流程。

手动导入可以指向日期的父目录、日期目录，或单方向的题目目录。两题齐全时的目录如下。

```text
2026-12-18/
├── fe/
│   └── lesson.md
└── be/
    ├── lesson.md
    └── deps/
        ├── Cargo.toml
        └── Cargo.lock
```

导入只读取源文件，日期和方向必须与文稿一致。符号链接、额外的工程文件、测试输出和构建目录会被拒绝。脚本只销毁自己创建的工作区。外部原稿由其创建方管理，若为本次临时出题目录，创建方应在流程退出时清理。

## 运行过程与验收

1. 控制器在仓库外按仓库路径和日期加互斥锁。已有同日任务时退出，避免重复生成。重新执行时识别无存活进程的旧锁，仅回收归属明确的私有目录。
2. 联网模式使用 [Codex 的非交互执行](https://developers.openai.com/codex/noninteractive/)，每个方向各自搜索和起草。控制器向模型提供编辑规范、格式、同方向样例及近期标题和核心判断。按 [CLI 参数](https://developers.openai.com/codex/cli/reference/) 启用实时搜索、只读沙箱和临时会话，关闭命令执行、应用、插件、子代理与记忆。模型只能返回约定的结构化候选稿。无完成的搜索事件则退出，不能静默降级为无来源内容。
3. 控制器在每次尝试的独占目录中还原候选稿。自动出题与手动导入都检查两种语言的完整题干和注释配对。旧稿若只有一句题干或混排注释，须先补充题干并按契约标记注释。自动出题还会检查中英文各有一节，只有短标题和行段标记。运行 `npm run seal -- <目录>` 更新行段摘要，再运行 `npm run verify -- --strict <目录>`。前端用真实浏览器，后端检查格式、Clippy、调试及发布构建的测试和精确输出。校验器须明确回报已清理。写回前再次核对文稿没有变动。
4. 对可识别的格式、行段或断言失败，自动模式最多再起草一次。只带回前稿和错误类别，重新搜索与完整复验。手动导入不自动改稿。CLI 不可用、无搜索记录、超时、中断或清理失败时退出，保留最近已完成的内容。
5. 所有待补方向通过后，销毁测试目录，仅把通过验证的白名单文件原子移入 `content`。若两篇都是新稿，第二篇失败不会留下一篇半成品。若原先已有一篇，失败不会改动它。运行中断时终止子进程组并清理。强制终止或断电后的遗留目录在恢复同日任务时复查。
6. 成功后查看 `written` 和 `skipped`。人工核对一手来源和时间，检查题干是否给出具体场景及可验证的要求，两种语言的约束和注释是否与实现一致。执行下面的复验，在今日和历史页面切换语言，检查默认文件、代码定位、复制内容的注释语言、预览和运行结果。

```bash
npm run verify -- --strict content/2026-12-18
npm run check-site
git status --short --untracked-files=all -- content/2026-12-18
```

## 定时执行示例

以下示例适用于主机时区为 `Asia/Shanghai` 的本地 cron，每天 06:17 执行。调整为实际仓库路径和工具路径。执行账号需完成 CLI 登录，具备网络与工具链。主机若为 UTC，改用 `17 22 * * *`，由脚本在运行时计算上海日期。

```text
SHELL=/bin/sh
PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin
17 6 * * * cd "$HOME/fede" && PATH="$HOME/.cargo/bin:$PATH" npm run daily
```

这份示例不会安装计划任务。脚本不执行 Git 提交、推送、站点部署或通知发送。失败后可以对同一日期再次执行，或切换到 `--from` 导入经过审阅的外部草稿。
