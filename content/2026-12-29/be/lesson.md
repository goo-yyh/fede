---
{
  "date": "2026-12-29",
  "track": "be",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Rust",
    "Path",
    "Build paths",
    "Crash grouping"
  ],
  "sources": [
    {
      "title": "Announcing Rust 1.101.0",
      "url": "https://blog.rust-lang.org/2026/12/24/Rust-1.101.0/",
      "date": "2026-12-24",
      "accessed": "2026-12-28",
      "status": "Released Dec 24. Cargo stabilized the trim-paths profile setting for paths in build outputs. This exercise instead groups incoming frames with local roots and rejection rules. It uses no Cargo path trimming.",
      "version": "1.101.0"
    },
    {
      "title": "Profiles — The Cargo Book",
      "url": "https://doc.rust-lang.org/cargo/reference/profiles.html",
      "date": "living",
      "accessed": "2026-12-28",
      "status": "Documents the scope of trim-paths in build outputs. The report format and mappings are local."
    }
  ],
  "zh": {
    "title": "两台构建机报出同一行崩溃，怎样合并计数？",
    "summary": "两台构建机从不同目录编译同一版程序，值班人员要看按源码位置汇总的崩溃次数。用 Rust 把 /ci/a/app 和 /ci/b/app 下的文件归到 app，两处根目录下的 vendor 子目录单独归到 deps，报告里只留相对位置。\n依次上报 /ci/a/app/src/io.rs、/ci/b/app/src/io.rs、/ci/a/app/vendor/src/io.rs 和 /ci/a/apple/src/io.rs 的第 7 行，最后再上报第二个文件的第 8 行。\n\n前两条合到 app/src/io.rs:7，次数从 1 增到 2。\n第三条单列为 deps/src/io.rs:7，计 1 次。第四条的 apple 不属于 app，返回 Err(UnknownRoot)，已有计数不变。\n最后一条仍能入账。报告共 3 项，新增的 app/src/io.rs:8 计 1 次，第 7 行的两项仍分别是 2 次和 1 次。",
    "focus": "按路径组件匹配最深的登记目录，再用映射后的文件和行号分组。区分嵌套依赖、前缀相似的兄弟目录和同一文件的相邻行。",
    "result": "5 条记录中 4 条归入 3 个位置。app/src/io.rs:7 计 2 次，另两项各 1 次，未知根目录不入账。",
    "reason": "原生 Rust 在内存中处理同一版本的 UTF-8 Unix 路径和行号。只做词法匹配，不访问文件系统，不解析符号链接，也不调用 Cargo 的路径裁剪功能。"
  },
  "en": {
    "title": "Count crashes at the same source line across two build machines",
    "summary": "Two machines build the same revision in different directories. The on-call team needs crash counts by source location. In Rust, map files under /ci/a/app and /ci/b/app to app, map the vendor directory under each root separately to deps and keep only relative locations in the report.\nReport line 7 of /ci/a/app/src/io.rs, /ci/b/app/src/io.rs, /ci/a/app/vendor/src/io.rs and /ci/a/apple/src/io.rs in that order, then line 8 of the second file.\n\nThe first two reports share app/src/io.rs:7, taking its count from 1 to 2.\nThe third gets its own entry, deps/src/io.rs:7, with count 1. The fourth returns Err(UnknownRoot) because apple is outside app. Both counts stay unchanged.\nThe last report still goes through. There are 3 entries, with 1 for the new app/src/io.rs:8 and counts of 2 and 1 for the two line 7 entries.",
    "focus": "Match the deepest registered root by path components, then group by mapped file and line. Distinguish nested dependencies, similarly named siblings and adjacent lines in one file.",
    "result": "Of 5 frames, 4 map to 3 locations. app/src/io.rs:7 has count 2 and the other two have 1 each. An unknown root adds no entry.",
    "reason": "Native Rust processes UTF-8 Unix paths and line numbers for one revision in memory. Matching is lexical. It does not access the filesystem, resolve symlinks or run Cargo path trimming."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "1 -> Ok(1)\n2 -> Ok(2)\n3 -> Ok(1)\n4 -> Err(UnknownRoot)\n5 -> Ok(1)\napp/src/io.rs:7 x2\napp/src/io.rs:8 x1\ndeps/src/io.rs:7 x1",
  "excerpts": {
    "src/lib.rs:1-70": "08402bc11229f294",
    "src/main.rs:1-11": "6b323e2d276a51bb",
    "tests/report.rs:1-51": "69806551f4b87aab"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:1-70}}
{{code:src/main.rs:1-11}}
{{code:tests/report.rs:1-51}}

@@ en solution
### Code
{{code:src/lib.rs:1-70}}
{{code:src/main.rs:1-11}}
{{code:tests/report.rs:1-51}}

@@ file src/lib.rs rust
use std::collections::BTreeMap;
use std::path::{Component, Path};

const ROOTS: [(&str, &str); 4] = [
    ("/ci/a/app", "app"),
    ("/ci/b/app", "app"),
    ("/ci/a/app/vendor", "deps"),
    ("/ci/b/app/vendor", "deps"),
];

#[derive(Debug, Eq, PartialEq)]
pub enum Reject {
    InvalidPath,
    UnknownRoot,
}

fn map_file(raw: &str) -> Result<String, Reject> {
    let path = Path::new(raw);
    // [zh] 先拒绝回退段，不能把它当成项目内的普通文件名写进报告。
    // [en] Reject parent steps before they can appear as ordinary names in the report.
    if !path.is_absolute()
        || raw.ends_with('/')
        || raw.ends_with("/.")
        || path.components().any(|part| part == Component::ParentDir)
    {
        return Err(Reject::InvalidPath);
    }

    // [zh] 按完整目录名匹配。先选最深的根，再检查剩余路径，避免把依赖根本身当成应用文件。
    // [en] Match whole components. Choose the deepest root before checking the tail so the dependency root itself cannot become an app file.
    let (_, label, tail) = ROOTS
        .iter()
        .filter_map(|&(root, label)| {
            let base = Path::new(root);
            let tail = path.strip_prefix(base).ok()?;
            Some((base.components().count(), label, tail))
        })
        .max_by_key(|&(depth, _, _)| depth)
        .ok_or(Reject::UnknownRoot)?;

    let parts: Vec<_> = tail.iter().map(|part| part.to_string_lossy()).collect();
    if parts.is_empty() {
        return Err(Reject::InvalidPath);
    }
    Ok(format!("{label}/{}", parts.join("/")))
}

#[derive(Default, Debug, Eq, PartialEq, Clone)]
pub struct Report {
    pub counts: BTreeMap<(String, u32), usize>,
}

impl Report {
    pub fn record(&mut self, raw: &str, line: u32) -> Result<usize, Reject> {
        // [zh] 只在映射成功后按文件和行号计数。未知路径不共用一个虚构的故障点。
        // [en] Count by file and line only after mapping succeeds. Unknown paths must not share a made-up location.
        let file = map_file(raw)?;
        let count = self.counts.entry((file, line)).or_default();
        *count += 1;
        Ok(*count)
    }
}

pub const FRAMES: [(&str, u32); 5] = [
    ("/ci/a/app/src/io.rs", 7),
    ("/ci/b/app/src/io.rs", 7),
    ("/ci/a/app/vendor/src/io.rs", 7),
    ("/ci/a/apple/src/io.rs", 7),
    ("/ci/b/app/src/io.rs", 8),
];

@@ file src/main.rs rust
use frame_report::{FRAMES, Report};

fn main() {
    let mut report = Report::default();
    for (index, (file, line)) in FRAMES.into_iter().enumerate() {
        println!("{} -> {:?}", index + 1, report.record(file, line));
    }
    for ((file, line), count) in report.counts {
        println!("{file}:{line} x{count}");
    }
}

@@ file tests/report.rs rust
use frame_report::{FRAMES, Reject, Report};

#[test]
fn one_build_two_workers() {
    let mut report = Report::default();
    let expected = [Ok(1), Ok(2), Ok(1), Err(Reject::UnknownRoot), Ok(1)];
    for ((path, line), result) in FRAMES.into_iter().zip(expected) {
        let before = report.clone();
        assert_eq!(report.record(path, line), result);
        if result.is_err() {
            assert_eq!(report, before);
        }
    }
    assert_eq!(
        report.counts,
        [
            (("app/src/io.rs".into(), 7), 2),
            (("deps/src/io.rs".into(), 7), 1),
            (("app/src/io.rs".into(), 8), 1),
        ]
        .into()
    );
}

#[test]
fn match_directories_and_normalize_equivalent_spellings() {
    let mut report = Report::default();
    assert_eq!(report.record("/ci/b/app/vendor//src/./io.rs", 7), Ok(1));
    assert_eq!(report.record("/ci/a/app/vendor/src/io.rs", 7), Ok(2));
    assert_eq!(report.record("/ci/a/app/vendor2/src/io.rs", 7), Ok(1));
    assert_eq!(report.counts[&("deps/src/io.rs".into(), 7)], 2);
    assert_eq!(report.counts[&("app/vendor2/src/io.rs".into(), 7)], 1);
}

#[test]
fn invalid_frames_leave_existing_counts_intact() {
    let mut report = Report::default();
    report.record("/ci/a/app/src/io.rs", 7).unwrap();
    let before = report.clone();
    for raw in [
        "src/io.rs",
        "/ci/a/app",
        "/ci/a/app/vendor",
        "/ci/b/app/src/",
        "/ci/b/app/src/.",
        "/ci/a/app/../private.rs",
    ] {
        assert_eq!(report.record(raw, 7), Err(Reject::InvalidPath));
        assert_eq!(report, before);
    }
}
