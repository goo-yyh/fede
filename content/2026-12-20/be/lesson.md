---
{
  "date": "2026-12-20",
  "track": "be",
  "revision": 1,
  "types": [
    "工程难题",
    "工程实现"
  ],
  "tags": [
    "Rust",
    "Cache invalidation",
    "Arc",
    "Mutex"
  ],
  "sources": [
    {
      "title": "CourtHive competition-factory-server PR #1401 · Prevent stale fills after a tournament mutation",
      "url": "https://github.com/CourtHive/competition-factory-server/pull/1401",
      "date": "2026-12-13",
      "accessed": "2026-12-19",
      "status": "Merged. Readers capture a shared generation before loading. Mutations rotate affected generations so earlier fills can only reach old addresses. This exercise instead rejects late writes within one process. Scores and reply names are local examples."
    },
    {
      "title": "Rust · Arc::ptr_eq",
      "url": "https://doc.rust-lang.org/std/sync/struct.Arc.html#method.ptr_eq",
      "date": "living",
      "accessed": "2026-12-19",
      "status": "Compares allocation identity. A reader holds a strong reference to its original generation."
    }
  ],
  "zh": {
    "title": "比分更正后，别让慢查询把旧比分写回缓存",
    "summary": "裁判刚更正了比分，观众刷新记分牌却又看到了旧比分。请用 Rust 保护比分缓存，让更正前发出的慢查询无法撤销这次更新。\n缓存里只有 B 场的 2–2。一个请求查到 A 场是 1–0，暂缓写入。裁判把 A 场改为 1–1 并清除该场缓存，等新请求写入更正后的比分，再放行旧请求。\n\n新请求返回 Stored，A 场缓存变成 1–1。\n旧请求返回 Superseded，表示查询期间比分已更正，读到的 1–0 被丢弃。\n再次查询 A 场和 B 场都返回 Hit，比分分别是 1–1 和 2–2，无需回查数据源。",
    "focus": "在锁外读取比分，回写时在同一临界区核对该场缓存条目的身份并写入。删除再创建同名条目也不能让旧查询通过。",
    "result": "新请求写入 1–1，旧请求返回 Superseded。随后两次命中分别读到 1–1 和 2–2。",
    "reason": "需要原生 Rust 线程。用固定比分模拟数据源，用通道控制返回顺序。只验证单进程内存缓存，假定每次更正都在新请求开始前完成失效操作，未连接共享缓存或数据库。"
  },
  "en": {
    "title": "Keep a slow lookup from reversing a score correction",
    "summary": "A referee corrects a score, but fans refresh the scoreboard and see the old score again. Protect a Rust cache against late writes from lookups started before the correction.\nOnly match B is cached at 2–2. A request reads 1–0 for A and pauses before writing. The referee corrects A to 1–1 and clears its cache entry. Let a new request store the correction before releasing the old one.\n\nThe new request returns Stored and A is cached at 1–1.\nThe old request returns Superseded because the score changed during the lookup. Its 1–0 result is discarded.\nLooking up A and B again returns Hit for both, with 1–1 and 2–2 respectively, without consulting the source.",
    "focus": "Load outside the lock. Check the identity of the match entry and store the score in one critical section so recreating the same key cannot admit an old lookup.",
    "result": "The new request stores 1–1 and the old one returns Superseded. The next two hits yield 1–1 and 2–2.",
    "reason": "Requires native Rust threads. Fixed scores simulate the source and channels control completion order. Tests cover an in-memory cache in one process and assume invalidation completes before a new request starts after each correction. No shared cache or database is involved."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "B seed Stored(2, 2)\nA paused (1, 0)\nA corrected (1, 1)\nA new Stored(1, 1)\nA old Superseded\nA Hit(1, 1)\nB Hit(2, 2)",
  "excerpts": {
    "src/lib.rs:25-61": "ef4d437a6aaf3dec",
    "src/main.rs:4-36": "c32f023905fea163",
    "tests/late.rs:4-28": "81749b89d46c44b7",
    "tests/late.rs:71-97": "352972a9bbd9dfc3"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:25-61}}
{{code:src/main.rs:4-36}}
{{code:tests/late.rs:4-28}}
{{code:tests/late.rs:71-97}}

@@ en solution
### Code
{{code:src/lib.rs:25-61}}
{{code:src/main.rs:4-36}}
{{code:tests/late.rs:4-28}}
{{code:tests/late.rs:71-97}}

@@ file src/lib.rs rust
use std::collections::HashMap;
use std::sync::{Arc, Mutex};

pub type Score = (u8, u8);

#[derive(Debug, PartialEq, Eq)]
pub enum Reply {
    Hit(u8, u8),
    Stored(u8, u8),
    Superseded,
}

#[derive(Default)]
struct Entry {
    generation: Arc<()>,
    score: Option<Score>,
}

#[derive(Default)]
pub struct Board {
    entries: Mutex<HashMap<char, Entry>>,
}

impl Board {
    pub fn invalidate(&self, game: char) {
        // [zh] 即使还没有比分，正在读取的请求也可能持有这一代的凭据。
        // [en] Even an empty entry can have readers holding its generation.
        self.entries.lock().unwrap().remove(&game);
    }

    pub fn lookup(&self, game: char, load: impl FnOnce() -> Score) -> Reply {
        let ticket = {
            let mut entries = self.entries.lock().unwrap();
            let entry = entries.entry(game).or_default();
            if let Some((home, away)) = entry.score {
                return Reply::Hit(home, away);
            }
            Arc::clone(&entry.generation)
        };

        // [zh] 等待数据源时释放锁，允许裁判清除这一场，也允许其他场次继续查询。
        // [en] Load without the lock so a correction or another match lookup can proceed.
        let (home, away) = load();

        let mut entries = self.entries.lock().unwrap();
        let Some(entry) = entries.get_mut(&game) else {
            return Reply::Superseded;
        };
        // [zh] 同名条目可能已经重建。旧引用仍存活，比较分配地址可以区分两代。
        // [en] The key may have been recreated. The old allocation stays alive through the ticket.
        if !Arc::ptr_eq(&ticket, &entry.generation) {
            return Reply::Superseded;
        }
        // [zh] 在同一把锁内完成核对和写入。同一代已有结果时复用先到的比分。
        // [en] Check and write under one lock. Within a generation reuse the first result.
        if let Some((first, second)) = entry.score {
            return Reply::Hit(first, second);
        }
        entry.score = Some((home, away));
        Reply::Stored(home, away)
    }
}

@@ file src/main.rs rust
use score_cache::Board;
use std::{sync::mpsc, thread};

fn main() {
    let board = Board::default();
    println!("B seed {:?}", board.lookup('B', || (2, 2)));

    thread::scope(|scope| {
        let (ready, paused) = mpsc::channel();
        let (release, resume) = mpsc::channel();
        let cache = &board;
        let old = scope.spawn(move || {
            cache.lookup('A', || {
                let score = (1, 0);
                ready.send(score).unwrap();
                resume.recv().unwrap();
                score
            })
        });

        // [zh] 收到旧比分才更正，等新查询写完再让旧查询返回。
        // [en] Wait for the old score, correct it, then let the new lookup finish before the old one.
        println!("A paused {:?}", paused.recv().unwrap());
        let corrected = (1, 1);
        board.invalidate('A');
        println!("A corrected {corrected:?}");
        println!("A new {:?}", board.lookup('A', || corrected));
        release.send(()).unwrap();
        println!("A old {:?}", old.join().unwrap());
    });

    for game in ['A', 'B'] {
        let reply = board.lookup(game, || panic!("unexpected load"));
        println!("{game} {reply:?}");
    }
}

@@ file tests/late.rs rust
use score_cache::{Board, Reply::*};
use std::{sync::mpsc, thread};

#[test]
fn correction_survives_a_late_write() {
    let board = Board::default();
    assert_eq!(board.lookup('B', || (2, 2)), Stored(2, 2));
    thread::scope(|scope| {
        let (ready, paused) = mpsc::channel();
        let (release, resume) = mpsc::channel();
        let cache = &board;
        let old = scope.spawn(move || {
            cache.lookup('A', || {
                let score = (1, 0);
                ready.send(score).unwrap();
                resume.recv().unwrap();
                score
            })
        });
        assert_eq!(paused.recv().unwrap(), (1, 0));
        board.invalidate('A');
        assert_eq!(board.lookup('A', || (1, 1)), Stored(1, 1));
        release.send(()).unwrap();
        assert_eq!(old.join().unwrap(), Superseded);
    });
    assert_eq!(board.lookup('A', || unreachable!()), Hit(1, 1));
    assert_eq!(board.lookup('B', || unreachable!()), Hit(2, 2));
}

#[test]
fn invalidated_before_any_replacement() {
    let board = Board::default();
    let old = board.lookup('A', || {
        board.invalidate('A');
        (1, 0)
    });
    assert_eq!(old, Superseded);
    assert_eq!(board.lookup('A', || (1, 1)), Stored(1, 1));
    board.invalidate('A');
    assert_eq!(board.lookup('A', || (2, 1)), Stored(2, 1));
}

#[test]
fn two_corrections_retire_both_older_readers() {
    let board = Board::default();
    let result = board.lookup('A', || {
        board.invalidate('A');
        let newer = board.lookup('A', || {
            board.invalidate('A');
            assert_eq!(board.lookup('A', || (2, 1)), Stored(2, 1));
            (1, 1)
        });
        assert_eq!(newer, Superseded);
        (1, 0)
    });
    assert_eq!(result, Superseded);
    assert_eq!(board.lookup('A', || unreachable!()), Hit(2, 1));
}

#[test]
fn overlapping_reads_without_a_correction_share_the_first_fill() {
    let board = Board::default();
    let result = board.lookup('A', || {
        board.invalidate('B');
        assert_eq!(board.lookup('A', || (1, 0)), Stored(1, 0));
        (1, 0)
    });
    assert_eq!(result, Hit(1, 0));
}

#[test]
fn an_old_result_cannot_fill_the_new_empty_slot() {
    let board = Board::default();
    thread::scope(|scope| {
        let (ready, paused) = mpsc::channel();
        let (release, resume) = mpsc::channel();
        let cache = &board;
        let old = scope.spawn(move || {
            cache.lookup('A', || {
                ready.send(()).unwrap();
                resume.recv().unwrap();
                (1, 0)
            })
        });
        paused.recv().unwrap();
        board.invalidate('A');
        let new = board.lookup('A', || {
            // [zh] 新查询已经重建条目，但还没写入。让旧比分先到，检验空位是否会被抢占。
            // [en] The new entry exists but is empty. Let the old score arrive first to test who can fill it.
            release.send(()).unwrap();
            assert_eq!(old.join().unwrap(), Superseded);
            (1, 1)
        });
        assert_eq!(new, Stored(1, 1));
        assert_eq!(board.lookup('A', || unreachable!()), Hit(1, 1));
    });
}
