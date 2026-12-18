---
{
  "date": "2026-12-19",
  "track": "be",
  "revision": 1,
  "types": [
    "工程实现",
    "工程难题"
  ],
  "tags": [
    "Rust",
    "Redis",
    "SCAN",
    "Pagination"
  ],
  "sources": [
    {
      "title": "DBX · Batch Redis key search results",
      "url": "https://github.com/t8y2/dbx/releases/tag/v0.6.84-beta.20261217.1",
      "date": "2026-12-17",
      "accessed": "2026-12-18",
      "status": "Beta release",
      "version": "v0.6.84-beta.20261217.1"
    },
    {
      "title": "DBX PR #17348 · 加快模糊搜索并逐批展示匹配的 Key",
      "url": "https://github.com/t8y2/dbx/pull/17348",
      "date": "2026-12-17",
      "accessed": "2026-12-18",
      "status": "Merged. DBX accumulates new matches across scans. The hard page size and scripted batches are specific to this exercise."
    },
    {
      "title": "Redis · SCAN iteration guarantees and the COUNT option",
      "url": "https://redis.io/docs/latest/commands/scan/",
      "date": "living",
      "accessed": "2026-12-18",
      "status": "Command reference. A batch can be empty, repeat keys or exceed the COUNT hint."
    }
  ],
  "zh": {
    "title": "分页列出 Redis 键，避免重复和遗漏",
    "summary": "运维同事逐页核对订单缓存，重复的键会让总数偏高，漏掉的键则无人检查。请用 Rust 将 Redis 的扫描结果按键首次出现的顺序分页，每页最多显示 2 个键，最多扫描 2 批。\n从游标 0 开始，模拟 Redis 依次返回空列表、[A, A] 和 [A, B, C, D]。这三批返回的游标依次是 7、3、0，其中 0 表示扫描结束。\n\n第一页只列出 A，已用完 2 次扫描，下一页从游标 3 继续。\n第二页列出 B 和 C。虽然扫描已经结束，清单还有下一页。\n第三页只列出 D，清单到此结束。再次请求返回空列表，这两次请求都无需扫描。",
    "focus": "分开记录扫描是否结束和剩余键是否已经交付。跨批次去重，按页限制扫描次数，保留超出页长的结果。",
    "result": "共扫描 3 批，依次得到 [A]、[B, C]、[D] 三页。再次请求得到空列表，没有重启扫描。",
    "reason": "需要原生 Rust。用预设的批次模拟 Redis SCAN 对文本键的响应，页长和每页扫描次数由本题设定。去重记录仅保存在本次查询的内存中。未连接真实 Redis，未模拟数据库在扫描期间发生变化。"
  },
  "en": {
    "title": "Page through Redis keys without duplicates or gaps",
    "summary": "When an operator reviews order cache keys page by page, duplicates inflate the count and missing keys go unchecked. In Rust, paginate Redis scan results in the order keys first appear, with at most 2 keys and 2 scans per page.\nStart at cursor 0 and simulate Redis returning an empty list, [A, A] and [A, B, C, D] in sequence. The next cursors are 7, 3 and 0, where a returned 0 ends the scan.\n\nThe first page lists only A after 2 scans. Resume at cursor 3 on the next page.\nThe second page lists B and C. The scan has ended, but another page is available.\nThe third page lists only D and completes the list. A further request returns an empty list. Neither request needs a scan.",
    "focus": "Track scan completion separately from delivery of buffered keys. Deduplicate across batches, cap scans per page and carry excess results forward.",
    "result": "A total of 3 scans yields pages [A], [B, C] and [D]. A further request returns an empty list without restarting the scan.",
    "reason": "Requires native Rust. Scripted batches simulate Redis SCAN replies for text keys. The page size and scan budget are example settings. Deduplication state lives in memory for this search only. Tests do not connect to Redis or simulate changes during the scan."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "scan 0 -> 7 []\nscan 7 -> 3 [\"A\", \"A\"]\npage 1 -> [\"A\"] done=false\nscan 3 -> 0 [\"A\", \"B\", \"C\", \"D\"]\npage 2 -> [\"B\", \"C\"] done=false\npage 3 -> [\"D\"] done=true\npage 4 -> [] done=true",
  "excerpts": {
    "src/lib.rs:43-76": "e86c87669a9982de",
    "src/main.rs:4-27": "b1b8029a1818fa28",
    "tests/pages.rs:17-37": "bba0e99bb71eb805",
    "tests/pages.rs:55-72": "380dcdf56207df40"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:43-76}}
{{code:src/main.rs:4-27}}
{{code:tests/pages.rs:17-37}}
{{code:tests/pages.rs:55-72}}

@@ en solution
### Code
{{code:src/lib.rs:43-76}}
{{code:src/main.rs:4-27}}
{{code:tests/pages.rs:17-37}}
{{code:tests/pages.rs:55-72}}

@@ file src/lib.rs rust
use std::collections::{HashSet, VecDeque};
use std::io;
use std::num::NonZeroUsize;
use std::sync::Arc;

pub struct Batch {
    pub next: u64,
    pub keys: Vec<String>,
}

#[derive(Debug)]
pub struct Page {
    pub keys: Vec<Arc<str>>,
    pub done: bool,
}

pub struct Search<F> {
    scan: F,
    size: NonZeroUsize,
    budget: NonZeroUsize,
    cursor: Option<u64>,
    seen: HashSet<Arc<str>>,
    pending: VecDeque<Arc<str>>,
}

impl<F> Search<F>
where
    F: FnMut(u64) -> io::Result<Batch>,
{
    pub fn new(scan: F, size: usize, budget: usize) -> Option<Self> {
        Some(Self {
            scan,
            size: NonZeroUsize::new(size)?,
            budget: NonZeroUsize::new(budget)?,
            // [zh] Some(0) 只用于发起第一次扫描。服务端返回 0 后改用 None。
            // [en] Some(0) starts the first scan. A returned zero changes the cursor to None.
            cursor: Some(0),
            seen: HashSet::new(),
            pending: VecDeque::new(),
        })
    }

    pub fn next_page(&mut self) -> io::Result<Page> {
        let size = self.size.get();
        for _ in 0..self.budget.get() {
            if self.pending.len() >= size {
                break;
            }
            let Some(cursor) = self.cursor else {
                break;
            };

            // [zh] 空批也会消耗一次扫描。只有成功拿到响应才推进游标。
            // [en] An empty batch costs one scan. Advance the cursor only after success.
            let batch = (self.scan)(cursor)?;
            self.cursor = (batch.next != 0).then_some(batch.next);

            // [zh] 游标已指向下一批，必须接收这一批的所有新键。页外的键留待下次交付。
            // [en] The cursor has advanced. Keep every new key, even those beyond this page.
            for text in batch.keys {
                let key: Arc<str> = text.into();
                if self.seen.insert(Arc::clone(&key)) {
                    self.pending.push_back(key);
                }
            }
        }

        // [zh] 到这里才移走这一页。扫描出错时，先前攒下的键还在队列里。
        // [en] Drain only now so earlier matches survive a scan error.
        let take = size.min(self.pending.len());
        let keys = self.pending.drain(..take).collect();
        Ok(Page {
            keys,
            done: self.cursor.is_none() && self.pending.is_empty(),
        })
    }
}

@@ file src/main.rs rust
use key_pages::{Batch, Search};
use std::io;

fn scan(cursor: u64) -> io::Result<Batch> {
    // [zh] 用固定响应模拟相同查询的三次扫描，游标由上一次响应给出。
    // [en] Replay three replies for one query, following the previous reply's cursor.
    let (next, keys): (u64, &[&str]) = match cursor {
        0 => (7, &[]),
        7 => (3, &["A", "A"]),
        3 => (0, &["A", "B", "C", "D"]),
        _ => return Err(io::ErrorKind::InvalidInput.into()),
    };
    println!("scan {cursor} -> {next} {keys:?}");
    Ok(Batch {
        next,
        keys: keys.iter().map(|s| String::from(*s)).collect(),
    })
}

fn main() -> io::Result<()> {
    let mut search = Search::new(scan, 2, 2).unwrap();
    for i in 1..=4 {
        let page = search.next_page()?;
        println!("page {i} -> {:?} done={}", page.keys, page.done);
    }
    Ok(())
}

@@ file tests/pages.rs rust
use key_pages::{Batch, Page, Search};
use std::io::{self, ErrorKind};

fn batch(next: u64, keys: &[&str]) -> Batch {
    Batch {
        next,
        keys: keys.iter().map(|s| String::from(*s)).collect(),
    }
}

fn check(page: Page, expected: &[&str], done: bool) {
    let keys: Vec<&str> = page.keys.iter().map(AsRef::as_ref).collect();
    assert_eq!(keys, expected);
    assert_eq!(page.done, done);
}

#[test]
fn the_last_batch_spans_two_pages() -> io::Result<()> {
    let mut replies = [
        (0, batch(7, &[])),
        (7, batch(3, &["A", "A"])),
        (3, batch(0, &["A", "B", "C", "D"])),
    ]
    .into_iter();
    let scan = |cursor| {
        let (expected, result) = replies.next().expect("unexpected scan");
        assert_eq!(cursor, expected);
        Ok(result)
    };

    let mut search = Search::new(scan, 2, 2).unwrap();
    check(search.next_page()?, &["A"], false);
    check(search.next_page()?, &["B", "C"], false);
    check(search.next_page()?, &["D"], true);
    check(search.next_page()?, &[], true);
    Ok(())
}

#[test]
fn an_empty_page_can_have_a_successor() -> io::Result<()> {
    let scan = |cursor| match cursor {
        0 => Ok(batch(9, &[])),
        9 => Ok(batch(2, &["Z", "A", "C", "B"])),
        2 => Ok(batch(0, &["C", "A"])),
        _ => panic!("wrong cursor"),
    };
    let mut search = Search::new(scan, 2, 1).unwrap();
    check(search.next_page()?, &[], false);
    check(search.next_page()?, &["Z", "A"], false);
    check(search.next_page()?, &["C", "B"], false);
    check(search.next_page()?, &[], true);
    Ok(())
}

#[test]
fn retry_the_failed_cursor_without_losing_the_partial_page() -> io::Result<()> {
    let mut calls = Vec::new();
    let scan = |cursor| {
        calls.push(cursor);
        match calls.len() {
            1 => Ok(batch(8, &["A"])),
            2 => Err(ErrorKind::TimedOut.into()),
            3 => Ok(batch(0, &["B"])),
            _ => panic!("unexpected scan"),
        }
    };
    let mut search = Search::new(scan, 2, 2).unwrap();
    assert_eq!(search.next_page().unwrap_err().kind(), ErrorKind::TimedOut);
    check(search.next_page()?, &["A", "B"], true);
    assert_eq!(calls, [0, 8, 8]);
    Ok(())
}

#[test]
fn reject_settings_that_cannot_make_progress() {
    assert!(Search::new(|_| unreachable!(), 0, 2).is_none());
    assert!(Search::new(|_| unreachable!(), 2, 0).is_none());
}
