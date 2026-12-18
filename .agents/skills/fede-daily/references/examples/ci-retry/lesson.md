---
{
  "date": "2026-12-17",
  "track": "be",
  "revision": 8,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Rust",
    "CI",
    "DAG"
  ],
  "sources": [
    {
      "title": "Vite+ 1.11.0 · vp run --no-bail",
      "url": "https://github.com/voidzero-dev/vite-plus/releases/tag/v1.11.0",
      "date": "2026-12-16",
      "accessed": "2026-12-17",
      "status": "Released",
      "version": "1.11.0"
    },
    {
      "title": "Vite Task PR #898 · Keep running independent tasks after a failure",
      "url": "https://github.com/voidzero-dev/vite-task/pull/898",
      "date": "2026-12-11",
      "accessed": "2026-12-17",
      "status": "Merged",
      "version": "1e28c75"
    }
  ],
  "zh": {
    "title": "为 CI 流水线实现失败隔离与选择性重试",
    "summary": "提交代码后，构建一失败，整条 CI 流水线就停了，开发者得等构建修好才知道文档链接有没有问题。用 Rust 实现一个按依赖顺序逐项执行任务的调度器，让不受影响的任务继续运行。\n例如，构建完成后才能测试，文档生成后才能检查链接，两边都通过后才能打包。模拟第一次构建返回退出码 7，重试时构建成功。\n\n首轮跳过测试和打包。\n文档生成和链接检查照常完成，首轮报告仍保留构建的退出码 7。\n输入不变时自动重试一次，只运行构建、测试和打包，全部通过后以 0 退出。",
    "focus": "按依赖图阻塞失败任务的所有下游，保留独立分支的成功记录供同一份输入重试。",
    "result": "首轮构建失败，文档和链接检查完成，本轮状态码为 7。重试只启动构建、测试和打包，最终退出码为 0。",
    "reason": "需原生 Rust。无参数示例模拟任务退出码。串行调度、阻塞报告和一次自动重试由本题设定，成功记录只保存在进程内。"
  },
  "en": {
    "title": "Isolate CI failures and retry only unfinished tasks",
    "summary": "A failed build stops the entire CI pipeline, so developers must fix the build before they can find broken links in the docs. Write a Rust runner that executes tasks one at a time in dependency order and lets independent tasks continue.\nTests need a build, link checks need generated docs, and both must pass before packaging. Simulate a build that exits with code 7 on the first try and succeeds on retry.\n\nSkip tests and packaging on the first attempt.\nGenerate the docs and check their links. The first report keeps the build’s exit code of 7.\nWith inputs unchanged, retry only the build, tests and packaging once. Exit with 0 on success.",
    "focus": "Block all descendants of a failed task and reuse successes from independent branches on retry with the same inputs.",
    "result": "The build fails but the docs and link check finish, leaving the first attempt with code 7. Only the build, tests and packaging run on retry, and the process exits with 0.",
    "reason": "Requires native Rust. The default example simulates task exit codes. This runner uses serial execution, reports blocked tasks and retries once, keeping successes in memory for this process only."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "build Failed(7)\ndocs Passed\ntest Blocked\nlinks Passed\npack Blocked\nattempt 1 -> 7\nbuild Passed\ndocs Cached\ntest Passed\nlinks Cached\npack Passed\nattempt 2 -> 0",
  "excerpts": {
    "src/lib.rs:33-63": "237f27d90528101e",
    "src/main.rs:18-48": "90a038155971b9f8",
    "src/plan.rs:12-41": "1b38a17e2beedff5",
    "tests/pipeline.rs:13-38": "7f9da885f564e175"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:33-63}}
{{code:src/plan.rs:12-41}}
{{code:src/main.rs:18-48}}
{{code:tests/pipeline.rs:13-38}}

@@ en solution
### Code
{{code:src/lib.rs:33-63}}
{{code:src/plan.rs:12-41}}
{{code:src/main.rs:18-48}}
{{code:tests/pipeline.rs:13-38}}

@@ file src/lib.rs rust
mod plan;

use std::collections::BTreeSet;

pub type Task<'a> = (&'a str, &'a [&'a str]);

pub struct Pipeline<'a> {
    tasks: Vec<Task<'a>>,
    passed: BTreeSet<&'a str>,
}

#[derive(Debug, PartialEq)]
pub enum State {
    Passed,
    Failed(u8),
    Blocked,
    Cached,
}

pub struct Report<'a> {
    pub rows: Vec<(&'a str, State)>,
    pub code: u8,
}

impl<'a> Pipeline<'a> {
    pub fn new(tasks: &[Task<'a>]) -> Result<Self, &'static str> {
        Ok(Self {
            tasks: plan::order(tasks)?,
            passed: BTreeSet::new(),
        })
    }

    pub fn run(&mut self, mut execute: impl FnMut(&'a str) -> u8) -> Report<'a> {
        let mut rows = Vec::new();
        let mut code = 0;

        for &(name, needs) in &self.tasks {
            // [zh] 同一份输入重试时复用成功结果。输入改变后要新建流水线。
            // [en] Reuse successes on retry. Create a new pipeline if any input changes.
            let state = if self.passed.contains(name) {
                State::Cached
            } else if needs.iter().any(|dep| !self.passed.contains(dep)) {
                // [zh] 前置任务都已处理。缺少成功记录，说明有任务失败或被阻塞。
                // [en] Any prerequisite missing here has failed or was blocked.
                State::Blocked
            } else {
                match execute(name) {
                    0 => {
                        self.passed.insert(name);
                        State::Passed
                    }
                    error => {
                        // [zh] 一项失败保留原退出码，多项失败返回 1。独立任务照常执行。
                        // [en] Keep one failure code or report 1 for several. Continue with independent tasks.
                        code = if code == 0 { error } else { 1 };
                        State::Failed(error)
                    }
                }
            };
            rows.push((name, state));
        }
        Report { rows, code }
    }
}

@@ file src/plan.rs rust
use crate::Task;
use std::collections::{BTreeMap, VecDeque};

pub fn order<'a>(tasks: &[Task<'a>]) -> Result<Vec<Task<'a>>, &'static str> {
    let mut index = BTreeMap::new();
    for (i, &(name, _)) in tasks.iter().enumerate() {
        if index.insert(name, i).is_some() {
            return Err("duplicate task");
        }
    }

    // [zh] 先排好整张图，再启动任务，避免发现环时已执行了部分构建。
    // [en] Order the whole graph up front to catch cycles before starting any builds.
    let mut ready = VecDeque::new();
    let mut pending = Vec::new();
    let mut next = vec![Vec::new(); tasks.len()];
    for (i, &(_, needs)) in tasks.iter().enumerate() {
        pending.push(needs.len());
        if needs.is_empty() {
            ready.push_back(i);
        }
        for dep in needs {
            let &parent = index.get(dep).ok_or("unknown dependency")?;
            next[parent].push(i);
        }
    }

    let mut ordered = Vec::new();
    while let Some(i) = ready.pop_front() {
        ordered.push(tasks[i]);
        for &child in &next[i] {
            pending[child] -= 1;
            if pending[child] == 0 {
                ready.push_back(child);
            }
        }
    }
    if ordered.len() != tasks.len() {
        return Err("dependency cycle");
    }
    Ok(ordered)
}

@@ file src/main.rs rust
use ci_retry::Pipeline;
use std::ffi::OsStr;
use std::process::{Command, ExitCode};

fn invoke(driver: &OsStr, name: &str) -> u8 {
    match Command::new(driver).arg(name).status() {
        Ok(status) => status
            .code()
            .and_then(|n| u8::try_from(n).ok())
            .unwrap_or(1),
        Err(error) => {
            eprintln!("{name} {error}");
            1
        }
    }
}

fn main() -> ExitCode {
    let mut pipeline = Pipeline::new(&[
        ("pack", &["test", "links"]),
        ("test", &["build"]),
        ("links", &["docs"]),
        ("build", &[]),
        ("docs", &[]),
    ])
    .unwrap();

    // [zh] cargo run -- ./ci 把任务名传给 ./ci。无参数时模拟首次构建失败。
    // [en] cargo run -- ./ci passes task names to ./ci. Omit it to simulate the first build failing.
    let driver = std::env::args_os().nth(1);
    let mut code = 0;
    for attempt in 1..=2 {
        let report = pipeline.run(|name| match &driver {
            Some(program) => invoke(program, name),
            None if attempt == 1 && name == "build" => 7,
            None => 0,
        });
        for (name, state) in report.rows {
            println!("{name} {state:?}");
        }
        code = report.code;
        println!("attempt {attempt} -> {code}");
        if code == 0 {
            break;
        }
    }
    ExitCode::from(code)
}

@@ file tests/pipeline.rs rust
use ci_retry::{Pipeline, State::*};

#[test]
fn retry_only_the_unfinished_branch() {
    let mut ci = Pipeline::new(&[
        ("pack", &["test", "docs"]),
        ("test", &["build"]),
        ("build", &[]),
        ("docs", &[]),
    ])
    .unwrap();

    let mut started = Vec::new();
    let first = ci.run(|name| {
        started.push(name);
        if name == "build" { 7 } else { 0 }
    });
    assert_eq!(started, ["build", "docs"]);
    assert_eq!(first.code, 7);
    assert_eq!(
        first.rows,
        [
            ("build", Failed(7)),
            ("docs", Passed),
            ("test", Blocked),
            ("pack", Blocked)
        ]
    );

    started.clear();
    let retry = ci.run(|name| {
        started.push(name);
        0
    });
    assert_eq!(started, ["build", "test", "pack"]);
    assert_eq!(retry.code, 0);
    assert_eq!(retry.rows[1], ("docs", Cached));
}

#[test]
fn several_failures_keep_their_individual_codes() {
    let mut ci = Pipeline::new(&[("build", &[]), ("lint", &[])]).unwrap();
    let report = ci.run(|name| if name == "build" { 7 } else { 9 });
    assert_eq!(report.code, 1);
    assert_eq!(report.rows, [("build", Failed(7)), ("lint", Failed(9))]);
}

#[test]
fn reject_invalid_plans_before_any_work() {
    assert!(Pipeline::new(&[("a", &["x"])]).is_err());
    assert!(Pipeline::new(&[("a", &[]), ("a", &[])]).is_err());
    assert!(Pipeline::new(&[("ok", &[]), ("a", &["b"]), ("b", &["a"])]).is_err());
}
