---
{
  "date": "2026-12-18",
  "track": "be",
  "revision": 1,
  "types": [
    "工程实现",
    "工程难题"
  ],
  "tags": [
    "Rust",
    "Rate limiting",
    "Mutex"
  ],
  "sources": [
    {
      "title": "BullMQ 6.7.15 · Prefer the global rate limit duration",
      "url": "https://github.com/taskforcesh/bullmq/releases/tag/v6.7.15",
      "date": "2026-12-16",
      "accessed": "2026-12-18",
      "status": "Released",
      "version": "6.7.15"
    },
    {
      "title": "BullMQ PR #5330 · Use global duration over worker limiter",
      "url": "https://github.com/taskforcesh/bullmq/pull/5330",
      "date": "2026-12-16",
      "accessed": "2026-12-18",
      "status": "Merged. Both the job count and window duration come from the queue when a global limit is set."
    },
    {
      "title": "BullMQ · Global Rate Limit",
      "url": "https://docs.bullmq.io/guide/queues/global-rate-limit",
      "date": "living",
      "accessed": "2026-12-18",
      "status": "Queue configuration guide"
    }
  ],
  "zh": {
    "title": "让两个发送线程共用一份短信额度",
    "summary": "发货短信由两个线程从同一队列领取，各自计数会让运营商拒收超额短信。请用 Rust 实现按顺序领取短信的功能，队列统一规定从首条短信出队起，每 1000 毫秒最多领取 2 条。\n短信 A、B、C 依次入队，两个线程的默认额度都是每 100 毫秒 5 条。线程 X 在第 0 毫秒领取，Y 在第 50 毫秒领取，随后 X 在第 100 和第 1000 毫秒各领取一次。\n\nX 取到 A，Y 取到 B，共用的 2 个名额都已用完。\n第 100 毫秒，X 收到 Wait(900)，还要等 900 毫秒。C 仍在队首。\n第 1000 毫秒，X 取到 C，队列变空。",
    "focus": "队列额度的条数和时长一起覆盖线程默认值。在同一把锁内检查时间、扣减额度并取出队首任务。",
    "result": "第 0 和第 50 毫秒分别取出 A 和 B。第 100 毫秒返回 Wait(900)，第 1000 毫秒取出 C。",
    "reason": "需要原生 Rust。示例在单个进程中按设定的毫秒数模拟领任务的顺序，另用两个线程争抢最后一个名额。队列、时间和额度均由本题设定，未连接 Redis 或短信服务，也未验证跨进程限流。"
  },
  "en": {
    "title": "Share one SMS quota across two sending threads",
    "summary": "Two threads pull shipping alerts from the same queue, and separate counters can cause the carrier to reject excess messages. Write a Rust queue that serves messages in order and limits both threads together to 2 claims per 1000 ms window, starting with the first claim.\nQueue A, B and C in order, with both threads configured for 5 messages per 100 ms by default. Thread X requests a message at 0 ms, Y at 50 ms, then X at 100 and 1000 ms.\n\nX gets A and Y gets B, using up the 2 shared slots.\nAt 100 ms, X receives Wait(900) and must wait another 900 ms. C stays at the front of the queue.\nAt 1000 ms, X gets C, leaving the queue empty.",
    "focus": "Use the queue’s count and duration together in place of the worker defaults. Check time, charge the quota and remove the next job under one lock.",
    "result": "A and B leave the queue at 0 and 50 ms. The attempt at 100 ms returns Wait(900). C leaves at 1000 ms.",
    "reason": "Requires native Rust. The demo uses a simulated clock to order claims in a single process. A separate test has two threads compete for the last slot. The queue, timings and limits are example settings. Tests use no Redis instance or SMS provider and do not cover cross-process limits."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "0 ms X -> Claimed('A') | pending ['B', 'C']\n50 ms Y -> Claimed('B') | pending ['C']\n100 ms X -> Wait(900) | pending ['C']\n1000 ms X -> Claimed('C') | pending []",
  "excerpts": {
    "src/lib.rs:60-89": "00779c16033678e1",
    "src/main.rs:4-22": "a908da834dff2c09",
    "tests/quota.rs:57-77": "56e4adbdb36a2f40",
    "tests/quota.rs:6-26": "c4a66eea76a1f103"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:60-89}}
{{code:src/main.rs:4-22}}
{{code:tests/quota.rs:6-26}}
{{code:tests/quota.rs:57-77}}

@@ en solution
### Code
{{code:src/lib.rs:60-89}}
{{code:src/main.rs:4-22}}
{{code:tests/quota.rs:6-26}}
{{code:tests/quota.rs:57-77}}

@@ file src/lib.rs rust
use std::collections::VecDeque;
use std::num::{NonZeroU32, NonZeroU64};
use std::sync::Mutex;

#[derive(Clone, Copy)]
pub struct Limit {
    count: NonZeroU32,
    millis: NonZeroU64,
}

impl Limit {
    pub fn new(count: u32, millis: u64) -> Option<Self> {
        Some(Self {
            count: NonZeroU32::new(count)?,
            millis: NonZeroU64::new(millis)?,
        })
    }
}

struct Window {
    start: u64,
    duration: u64,
    left: u32,
}

struct State<T> {
    pending: VecDeque<T>,
    active: Option<Window>,
}

pub struct Queue<T, Clock> {
    global: Option<Limit>,
    now_ms: Clock,
    state: Mutex<State<T>>,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Claim<T> {
    Claimed(T),
    Wait(u64),
    Empty,
}

impl<T, Clock: Fn() -> u64> Queue<T, Clock> {
    pub fn new(global: Option<Limit>, now_ms: Clock) -> Self {
        Self {
            global,
            now_ms,
            state: Mutex::new(State {
                pending: VecDeque::new(),
                active: None,
            }),
        }
    }

    pub fn push(&self, job: T) {
        self.state.lock().unwrap().pending.push_back(job);
    }

    pub fn claim(&self, fallback: Limit) -> Claim<T> {
        // [zh] 在锁内读取单调时钟，扣减额度和出队也在同一把锁内完成。
        // [en] Read the monotonic clock, charge the quota and pop under one lock.
        let mut state = self.state.lock().unwrap();
        if state.pending.is_empty() {
            return Claim::Empty;
        }
        let now = (self.now_ms)();

        if let Some(window) = &mut state.active
            && now.saturating_sub(window.start) < window.duration
        {
            if window.left == 0 {
                // [zh] 被限流的请求保留队首，也不推迟当前窗口的结束时间。
                // [en] Refusal keeps the front job and the original deadline.
                return Claim::Wait(window.duration - now.saturating_sub(window.start));
            }
            window.left -= 1;
        } else {
            // [zh] 条数和时长共用一套配置。混用较短的线程时长会提前补满额度。
            // [en] Keep the two fields together. A shorter worker window refills too soon.
            let limit = self.global.unwrap_or(fallback);
            state.active = Some(Window {
                start: now,
                duration: limit.millis.get(),
                left: limit.count.get() - 1,
            });
        }
        Claim::Claimed(state.pending.pop_front().unwrap())
    }

    pub fn pending(&self) -> Vec<T>
    where
        T: Clone,
    {
        self.state.lock().unwrap().pending.iter().cloned().collect()
    }
}

@@ file src/main.rs rust
use sms_quota::{Limit, Queue};
use std::cell::Cell;

fn main() {
    // [zh] 手动推进时钟，按固定顺序重放两个线程的请求，无需真实等待。
    // [en] Replay the two threads’ requests on a test clock without sleeping.
    let now = Cell::new(0);
    let queue = Queue::new(Some(Limit::new(2, 1000).unwrap()), || now.get());
    let worker = Limit::new(5, 100).unwrap();
    for sms in ['A', 'B', 'C'] {
        queue.push(sms);
    }

    for (ms, name) in [(0, "X"), (50, "Y"), (100, "X"), (1000, "X")] {
        now.set(ms);
        let result = queue.claim(worker);
        println!(
            "{ms} ms {name} -> {result:?} | pending {:?}",
            queue.pending()
        );
    }
}

@@ file tests/quota.rs rust
use sms_quota::{Claim::*, Limit, Queue};
use std::cell::Cell;
use std::sync::Barrier;
use std::thread;

#[test]
fn a_short_worker_window_cannot_refill_the_queue() {
    let now = Cell::new(0);
    let queue = Queue::new(Some(Limit::new(2, 1000).unwrap()), || now.get());
    let worker = Limit::new(5, 100).unwrap();
    for job in ['A', 'B', 'C'] {
        queue.push(job);
    }

    assert_eq!(queue.claim(worker), Claimed('A'));
    now.set(50);
    assert_eq!(queue.claim(worker), Claimed('B'));
    now.set(100);
    assert_eq!(queue.claim(worker), Wait(900));
    assert_eq!(queue.pending(), ['C']);
    now.set(999);
    assert_eq!(queue.claim(worker), Wait(1));
    now.set(1000);
    assert_eq!(queue.claim(worker), Claimed('C'));
    assert_eq!(queue.claim(worker), Empty);
}

#[test]
fn a_long_worker_window_cannot_extend_the_queue_window() {
    let now = Cell::new(0);
    let queue = Queue::new(Some(Limit::new(1, 100).unwrap()), || now.get());
    let worker = Limit::new(1, 5000).unwrap();
    assert_eq!(queue.claim(worker), Empty);

    now.set(75);
    queue.push('A');
    assert_eq!(queue.claim(worker), Claimed('A'));
    queue.push('B');
    now.set(100);
    assert_eq!(queue.claim(worker), Wait(75));
    now.set(175);
    assert_eq!(queue.claim(worker), Claimed('B'));
}

#[test]
fn the_default_applies_without_a_global_limit() {
    assert!(Limit::new(0, 50).is_none());
    assert!(Limit::new(1, 0).is_none());
    let queue = Queue::new(None, || u64::MAX - 1);
    let worker = Limit::new(1, 100).unwrap();
    queue.push('A');
    queue.push('B');
    assert_eq!(queue.claim(worker), Claimed('A'));
    assert_eq!(queue.claim(worker), Wait(100));
}

#[test]
fn only_one_thread_gets_the_last_slot() {
    let queue = Queue::new(Some(Limit::new(1, 1000).unwrap()), || 0);
    let worker = Limit::new(5, 100).unwrap();
    queue.push('A');
    queue.push('B');

    let ready = Barrier::new(2);
    let take = || {
        ready.wait();
        queue.claim(worker)
    };
    let results = thread::scope(|scope| {
        let x = scope.spawn(take);
        let y = scope.spawn(take);
        [x.join().unwrap(), y.join().unwrap()]
    });
    assert!(results.contains(&Claimed('A')));
    assert!(results.contains(&Wait(1000)));
    assert_eq!(queue.pending(), ['B']);
}
