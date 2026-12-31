---
{
  "date": "2027-01-01",
  "track": "be",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Rust",
    "Queue prefetch",
    "Visibility timeout",
    "VecDeque"
  ],
  "sources": [
    {
      "title": "Symfony Messenger #70539 · Skip buffered SQS receipts past their visibility timeout",
      "url": "https://github.com/symfony/symfony/pull/70539",
      "date": "2026-12-27",
      "accessed": "2026-12-31",
      "status": "Merged Dec 27 UTC. With a positive configured timeout, Messenger discards stale buffered receipts and polls again. No release assumed. The Rust model uses instant scripted polls, a local clock, a 5-second window, an outage and fictional print jobs. It omits queue defaults and zero timeouts.",
      "version": "7.4 branch"
    }
  ],
  "zh": {
    "title": "批量领取冲印单，等到第三单还能用原回执吗？",
    "summary": "冲印店的打印机一次只接一单。队列一次发回多单，整批回执从领取时起只在 5 秒内有效，过期后订单可能已被别的机器领走。请用 Rust 在交给打印机前检查回执。\n第 0 秒领到 A1、B1、C1，字母代表订单，数字代表领取次数。打印机在第 0、4、5、6 秒各要一单，第 5 秒队列请求失败，第 6 秒队列重新发来 C2。\n\n前两次依次交出 A1、B1，只请求过一次队列。\n第 5 秒整批到期，丢弃 C1。请求队列返回 Err(Offline)，打印机拿不到单，本地缓存为空。\n第 6 秒再次请求，交出 C2。队列请求总计 3 次。",
    "focus": "用整批领取时刻判断每张回执还能否交付。先清空过期尾部再请求，区分重新领取失败和空队列，取走中间一单不能延长剩余回执的期限。",
    "result": "第 0、4 秒交出 A1、B1，第 5 秒返回 Err(Offline) 且缓存为空，第 6 秒交出 C2。共请求队列 3 次。",
    "reason": "原生 Rust 用内存队列模拟即时响应，时钟按整秒推进。只验证交单前的本地判断，未连接真实队列或打印机，不能保证每单只打印一次。"
  },
  "en": {
    "title": "Is the third print job’s receipt still valid?",
    "summary": "A photo printer accepts one job at a time. The queue issues receipts in batches with a shared 5-second window from pickup. Another machine may claim expired jobs, so check each receipt in Rust before handing it over.\nAt second 0 the queue sends A1, B1 and C1, where the letter identifies the job and the digit counts pickups. The printer asks at seconds 0, 4, 5 and 6. The queue request fails at 5 and the queue sends C2 at 6.\n\nHand over A1 and then B1 with just one queue request.\nAt second 5 the batch expires. Discard C1. The poll returns Err(Offline), leaving the printer without a job and the local buffer empty.\nPoll again at second 6 and hand over C2. The queue has received 3 requests in total.",
    "focus": "Check each buffered receipt against the original batch time. Draining one item cannot renew the rest. Invalidate the tail before polling and distinguish failure from an empty response.",
    "result": "Deliver A1 and B1 at seconds 0 and 4. At 5 return Err(Offline) with an empty buffer. At 6 deliver C2. There are 3 polls in total.",
    "reason": "Native Rust simulates instant in-memory polls and whole seconds. It checks only local handoff decisions. No live queue or printer is connected and exactly-once printing is not guaranteed."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "t=0 Ok(Some(\"A1\")) left=2 polls=1\nt=4 Ok(Some(\"B1\")) left=1 polls=1\nt=5 Err(Offline) left=0 polls=2\nt=6 Ok(Some(\"C2\")) left=0 polls=3",
  "excerpts": {
    "src/lib.rs:1-54": "1e20b4ea8deaa431",
    "src/main.rs:1-9": "bda0ac8c5c9fbc05",
    "src/shop.rs:1-35": "8d8b8a238377d1cd",
    "tests/queue.rs:1-48": "a4e774f18980649a"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:1-54}}
{{code:src/shop.rs:1-35}}
{{code:src/main.rs:1-9}}
{{code:tests/queue.rs:1-48}}

@@ en solution
### Code
{{code:src/lib.rs:1-54}}
{{code:src/shop.rs:1-35}}
{{code:src/main.rs:1-9}}
{{code:tests/queue.rs:1-48}}

@@ file src/lib.rs rust
pub mod shop;
use std::collections::VecDeque;

#[derive(Debug, PartialEq, Eq)]
pub enum Error {
    Offline,
    ClockReversed,
}

pub type Receipt = &'static str;
pub type Batch = Result<VecDeque<Receipt>, Error>;

#[derive(Default)]
pub struct Feeder {
    held: VecDeque<Receipt>,
    fetched: u64,
    last_call: u64,
}

const WINDOW: u64 = 5;

impl Feeder {
    pub fn pending(&self) -> usize {
        self.held.len()
    }

    pub fn take(
        &mut self,
        now: u64,
        poll: impl FnOnce() -> Batch,
    ) -> Result<Option<Receipt>, Error> {
        if now < self.last_call {
            return Err(Error::ClockReversed);
        }
        self.last_call = now;

        // [zh] 整批共用领取时刻，取走一单不会给下一单续期。
        // [en] Taking one job never renews its batch.
        if now - self.fetched >= WINDOW {
            // [zh] 先清空，重新领取失败时也不能退回旧回执。
            // [en] Even a failed poll must leave no stale receipt.
            self.held.clear();
        }

        if self.held.is_empty() {
            self.held = poll()?;
            self.fetched = now;
        }

        // [zh] 空批次交给调用方处理，本次不再轮询。
        // [en] Return None on an empty batch. Do not spin.
        Ok(self.held.pop_front())
    }
}

@@ file src/shop.rs rust
use crate::{Batch, Error::Offline, Feeder, Receipt};
use std::collections::VecDeque;

type Handoff = (Result<Option<Receipt>, crate::Error>, usize, usize);

pub const TIMES: [u64; 4] = [0, 4, 5, 6];

pub struct Shop {
    feeder: Feeder,
    replies: VecDeque<Batch>,
    polls: usize,
}

impl Shop {
    pub fn example() -> Self {
        Self {
            feeder: Feeder::default(),
            replies: [
                Ok(["A1", "B1", "C1"].into()),
                Err(Offline),
                Ok(["C2"].into()),
            ]
            .into(),
            polls: 0,
        }
    }

    pub fn request(&mut self, now: u64) -> Handoff {
        let job = self.feeder.take(now, || {
            self.polls += 1;
            self.replies.pop_front().expect("unexpected poll")
        });
        (job, self.feeder.pending(), self.polls)
    }
}

@@ file src/main.rs rust
use print_batch::shop::{Shop, TIMES};

fn main() {
    let mut shop = Shop::example();
    for t in TIMES {
        let (job, left, polls) = shop.request(t);
        println!("t={t} {job:?} left={left} polls={polls}");
    }
}

@@ file tests/queue.rs rust
use print_batch::shop::{Shop, TIMES};
use print_batch::{Error::*, Feeder};

#[test]
fn slow_printer() {
    let mut shop = Shop::example();
    let actual = TIMES.map(|t| shop.request(t));
    assert_eq!(
        actual,
        [
            (Ok(Some("A1")), 2, 1),
            (Ok(Some("B1")), 1, 1),
            (Err(Offline), 0, 2),
            (Ok(Some("C2")), 0, 3),
        ]
    );
}

#[test]
fn discard_the_entire_tail_and_start_a_new_window() {
    let mut f = Feeder::default();
    let first = f.take(8, || Ok(["A1", "B1", "C1"].into()));
    assert_eq!(first, Ok(Some("A1")));
    let next = f.take(14, || Ok(["C2", "D1"].into()));
    assert_eq!(next, Ok(Some("C2")));
    assert_eq!(f.pending(), 1);
    assert_eq!(f.take(18, || panic!()), Ok(Some("D1")));
}

#[test]
fn empty_is_not_offline() {
    let mut f = Feeder::default();
    assert_eq!(f.take(7, || Ok([].into())), Ok(None));
    let next = f.take(7, || Ok(["X1"].into()));
    assert_eq!(next, Ok(Some("X1")));
}

#[test]
fn reversed_time_preserves_the_buffer() {
    let mut f = Feeder::default();
    let batch = || Ok(["A1", "B1", "C1"].into());
    assert_eq!(f.take(u64::MAX - 3, batch), Ok(Some("A1")));
    assert_eq!(f.take(u64::MAX, || panic!()), Ok(Some("B1")));
    let result = f.take(u64::MAX - 1, || panic!());
    assert_eq!(result, Err(ClockReversed));
    assert_eq!(f.pending(), 1);
    assert_eq!(f.take(u64::MAX, || panic!()), Ok(Some("C1")));
}
