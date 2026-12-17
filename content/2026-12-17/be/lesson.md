---
{
  "date": "2026-12-17",
  "track": "be",
  "revision": 3,
  "types": [
    "源码解析",
    "底层原理",
    "工程难题"
  ],
  "tags": [
    "Rust",
    "Tokio",
    "MutexGuard"
  ],
  "sources": [
    {
      "title": "Tokio · 1.54.2 release",
      "url": "https://github.com/tokio-rs/tokio/releases/tag/tokio-1.54.2",
      "date": "2026-12-11",
      "accessed": "2026-12-17",
      "status": "Fixed (unstable)",
      "version": "1.54.2"
    },
    {
      "title": "Tokio · PR #8785",
      "url": "https://github.com/tokio-rs/tokio/pull/8785",
      "date": "2026-11-19",
      "accessed": "2026-12-17",
      "status": "Merged",
      "version": "9ed48b81"
    },
    {
      "title": "Tokio · Handle::cancel_op",
      "url": "https://github.com/tokio-rs/tokio/blob/tokio-1.54.2/tokio/src/runtime/io/driver/uring.rs#L313-L346",
      "date": "2026-12-11",
      "accessed": "2026-12-17",
      "status": "Source",
      "version": "1.54.2"
    },
    {
      "title": "Rust Reference · Temporary scopes",
      "url": "https://doc.rust-lang.org/reference/destructors.html#temporary-scopes",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "Reference"
    },
    {
      "title": "Rust Edition Guide · if let temporary scope",
      "url": "https://doc.rust-lang.org/edition-guide/rust-2024/temporary-if-let-scope.html",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "Rust 2024"
    },
    {
      "title": "Rust standard library · Mutex::lock",
      "url": "https://doc.rust-lang.org/std/sync/struct.Mutex.html#method.lock",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "Stable"
    }
  ],
  "zh": {
    "title": "让 Rust 在解锁后再析构对象",
    "summary": "一个对象保存在 Mutex<Option<T>> 中，析构时还需要访问同一把锁。请比较四种取出对象的写法，在 Drop 中用 try_lock() 检查哪些写法会返回 WouldBlock。正确的实现应能在析构时拿到锁并读到 None，重复清理也不会再次析构。",
    "focus": "MutexGuard 的释放时机。",
    "result": "Inline 与 IfLet 析构时仍持锁，Split 与 Scoped 已解锁。",
    "reason": "需原生 Rust。仅验证标准库模型，未运行 Tokio 的 io_uring 驱动。"
  },
  "en": {
    "title": "Drop a Rust value after releasing its lock",
    "summary": "An object held in a Mutex<Option<T>> needs the same lock during destruction. Compare four ways to remove it. Call try_lock() inside Drop to see which return WouldBlock. A correct version must see None under the lock and never drop the object twice, even if called again.",
    "focus": "When the MutexGuard is dropped.",
    "result": "Inline and IfLet hold the lock during drop. Split and Scoped release it first.",
    "reason": "Requires native Rust. Only the standard library model was tested. The Tokio io_uring driver was not run."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "Inline -> WouldBlock\nIfLet -> WouldBlock\nSplit -> Empty\nScoped -> Empty",
  "excerpts": {
    "src/lib.rs:14-44": "2ae6e132ba79650a",
    "src/observation.rs:18-34": "4a18cca2fc9a0a3f",
    "src/observation.rs:36-48": "92cee012b8058f95",
    "tests/boundaries.rs:4-26": "905b2014933af8fc"
  }
}
---

@@ zh solution
### 实现
{{code:src/lib.rs:14-44}}
{{code:src/observation.rs:18-34}}
{{code:src/observation.rs:36-48}}
{{code:tests/boundaries.rs:4-26}}

@@ en solution
### Implementation
{{code:src/lib.rs:14-44}}
{{code:src/observation.rs:18-34}}
{{code:src/observation.rs:36-48}}
{{code:tests/boundaries.rs:4-26}}

@@ file src/lib.rs rust
mod observation;
pub use observation::{Observation, observe};

use std::sync::Mutex;

#[derive(Debug, Copy, Clone)]
pub enum Case {
    Inline,
    IfLet,
    Split,
    Scoped,
}

pub fn remove<T>(slot: &Mutex<Option<T>>, case: Case) {
    match case {
        Case::Inline => {
            // [zh] take 移走值，临时守卫活到语句末尾。
            // [en] The guard outlives the call to drop.
            drop(slot.lock().unwrap().take());
        }
        Case::IfLet => {
            // [zh] 匹配成功时，守卫覆盖整个分支。
            // [en] A match keeps the guard through this branch.
            if let Some(value) = slot.lock().unwrap().take() {
                drop(value);
            }
        }
        Case::Split => {
            // [zh] 这条语句结束时释放临时守卫。
            // [en] The temporary guard drops at the semicolon.
            let removed = slot.lock().unwrap().take();
            drop(removed);
        }
        Case::Scoped => {
            // [zh] 只有取出的值离开内层作用域。
            // [en] Only the value leaves the block.
            let removed = {
                let mut guard = slot.lock().unwrap();
                guard.take()
            };
            drop(removed);
        }
    }
}

@@ file src/observation.rs rust
use crate::{Case, remove};
use std::sync::{Arc, Mutex, TryLockError, Weak, mpsc};

#[derive(Debug, PartialEq, Eq)]
pub enum Observation {
    WouldBlock,
    Empty,
    Occupied,
    Poisoned,
    OwnerGone,
}

struct Item {
    slot: Weak<Mutex<Option<Item>>>,
    tx: mpsc::Sender<Observation>,
}

impl Drop for Item {
    fn drop(&mut self) {
        use Observation::*;
        // [zh] 用 try_lock 探测重入，避免等待自己持有的锁。
        // [en] Probe without waiting on our own lock.
        let seen = match self.slot.upgrade() {
            None => OwnerGone,
            Some(slot) => match slot.try_lock() {
                Ok(guard) if guard.is_none() => Empty,
                Ok(_) => Occupied,
                Err(TryLockError::WouldBlock) => WouldBlock,
                Err(TryLockError::Poisoned(_)) => Poisoned,
            },
        };
        let _ = self.tx.send(seen);
    }
}

pub fn observe(case: Case) -> Observation {
    let slot = Arc::new(Mutex::new(None));
    let (tx, rx) = mpsc::channel();
    *slot.lock().unwrap() = Some(Item {
        slot: Arc::downgrade(&slot),
        tx,
    });
    remove(&slot, case);
    let seen = rx.try_recv().expect("missing drop observation");
    assert_eq!(rx.try_recv(), Err(mpsc::TryRecvError::Disconnected));
    assert!(slot.try_lock().expect("guard still alive").is_none());
    seen
}

@@ file src/main.rs rust
use drop_order::{Case::*, observe};

fn main() {
    for case in [Inline, IfLet, Split, Scoped] {
        println!("{case:?} -> {:?}", observe(case));
    }
}

@@ file tests/boundaries.rs rust
use drop_order::{Case::*, Observation::*, observe, remove};
use std::sync::Mutex;

#[test]
fn inline_drops_before_unlock() {
    assert_eq!(observe(Inline), WouldBlock);
}

#[test]
fn successful_if_let_keeps_the_guard() {
    assert_eq!(observe(IfLet), WouldBlock);
}

#[test]
fn split_and_scoped_release_first() {
    assert_eq!(observe(Split), Empty);
    assert_eq!(observe(Scoped), Empty);
}

#[test]
fn second_removal_is_harmless() {
    let slot = Mutex::new(Some(String::from("job")));
    remove(&slot, Scoped);
    remove(&slot, Scoped);
    assert!(slot.try_lock().unwrap().is_none());
}
