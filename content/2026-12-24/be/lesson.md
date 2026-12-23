---
{
  "date": "2026-12-24",
  "track": "be",
  "revision": 1,
  "types": [
    "工程难题"
  ],
  "tags": [
    "Rust",
    "VecDeque",
    "Round robin",
    "Starvation"
  ],
  "sources": [
    {
      "title": "Tokio 1.55.0 release notes · prevent starvation in the sharded blocking queue",
      "url": "https://github.com/tokio-rs/tokio/releases/tag/tokio-1.55.0",
      "date": "2026-12-20",
      "accessed": "2026-12-23",
      "status": "Published December 20 UTC. The runtime section lists the sharded blocking queue fix from #8532.",
      "version": "1.55.0"
    },
    {
      "title": "Tokio #8532 · Prevent shard starvation in sharded blocking queue",
      "url": "https://github.com/tokio-rs/tokio/pull/8532",
      "date": "2026-11-09",
      "accessed": "2026-12-23",
      "status": "Merged November 9 UTC. The patch keeps a per-worker cursor over a shuffled order with a budget of eight tasks per shard. The independent printer example fixes the order, uses one consumer and sets a two-job budget."
    }
  ],
  "zh": {
    "title": "前台一直补单，别让其他柜台的打印任务空等",
    "summary": "三个柜台共用一台打印机。前台 A 不断补单，请用 Rust 让打印机从 A 开始按 A、B、C 循环取件，每队按提交顺序连续取至多 2 件，遇到空队就跳过。\n起初 A 有 A1、A2，B 为空，C 有 C1。每取出一件 A 的任务，立刻给 A 追加下一张新单，从 A3 起依次编号。取出 A3 后，除了补单，再给 B 加入 B1。\n\n先取 A1、A2，依次补入 A3、A4。虽然 A 还有单，第三件仍是 C1。\n接着取 A3，补入 A5 和 B1。A 这一轮还有一次机会，所以 A4 会先于 B1 取出，并补入 A6。\n第六件是 B1。停止补单后，队里只剩 A5、A6，按此顺序取完后再取就没有任务了。",
    "focus": "每次只交出一件，跨调用保存轮转起点和本轮已取数。跳过空队并重置次数，防止繁忙队列靠不断追加占住打印机。",
    "result": "前 6 件依次为 A1、A2、C1、A3、A4、B1。随后继续取出 A5、A6，再取返回 None。",
    "reason": "原生 Rust 在内存里模拟单台打印机逐件取单。只验证取件顺序和空队状态，未连接打印设备，也未运行 Tokio 多线程调度器。"
  },
  "en": {
    "title": "Give other desks a turn while reception keeps sending print jobs",
    "summary": "Three desks share a printer. Reception at A keeps adding jobs. Use Rust to cycle through A, B and C starting at A, taking up to 2 jobs per turn in arrival order and skipping empty lines.\nA starts with A1 and A2, B is empty and C has C1. Immediately after each job from A, append a new one to A, numbering them from A3 onward. After taking A3, also add B1 to B.\n\nTake A1 and A2, adding A3 and A4 in turn. Even with work left at A, the third job is C1.\nTake A3 and add A5 and B1. A has one slot left this turn, so take A4 before B1 and add A6.\nThe sixth job is B1. Stop adding jobs. Only A5 and A6 remain, in that order. The next request after those two finds no work.",
    "focus": "Return one job per call while retaining the cursor and turn count. Skip empty lines and reset their allowance so a replenished line cannot monopolize the printer.",
    "result": "The first 6 jobs are A1, A2, C1, A3, A4 and B1. The printer drains A5 and A6, then gets None.",
    "reason": "Native Rust models one printer taking jobs from memory. Only dispatch order and empty queues are tested. No printer hardware or multithreaded Tokio scheduler is involved."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "A1 +A3\nA2 +A4\nC1\nA3 +A5 +B1\nA4 +A6\nB1\nA5\nA6\nNone",
  "excerpts": {
    "src/lib.rs:1-57": "0eade1cbedac488a",
    "src/main.rs:1-31": "a9c740e064066be1",
    "tests/rotation.rs:1-54": "d2a40844ecb0ae7b"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:1-57}}
{{code:src/main.rs:1-31}}
{{code:tests/rotation.rs:1-54}}

@@ en solution
### Code
{{code:src/lib.rs:1-57}}
{{code:src/main.rs:1-31}}
{{code:tests/rotation.rs:1-54}}

@@ file src/lib.rs rust
use std::collections::VecDeque;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Desk {
    A,
    B,
    C,
}

impl Desk {
    const ORDER: [Self; 3] = [Self::A, Self::B, Self::C];
}

#[derive(Debug, PartialEq, Eq)]
pub struct Job {
    pub desk: Desk,
    pub ticket: u32,
}

#[derive(Default)]
pub struct Printer {
    lines: [VecDeque<u32>; 3],
    cursor: usize,
    taken: usize,
}

impl Printer {
    const BURST: usize = 2;

    pub fn submit(&mut self, desk: Desk, ticket: u32) {
        self.lines[desk as usize].push_back(ticket);
    }

    fn advance(&mut self) {
        self.cursor = (self.cursor + 1) % self.lines.len();
        self.taken = 0;
    }

    pub fn next_job(&mut self) -> Option<Job> {
        // [zh] 一次最多找一圈。遇到空队列就结束这一轮，剩余次数不转给下一队。
        // [en] Scan at most one full circle. An empty line ends its turn without passing unused slots to the next desk.
        for _ in 0..self.lines.len() {
            let desk = Desk::ORDER[self.cursor];
            if let Some(ticket) = self.lines[self.cursor].pop_front() {
                // [zh] 只在真正取到作业后计数。先保存下一次的起点，再交给打印机，补单也不能延长本轮。
                // [en] Count only successful pops. Save the next starting point before handing off the job so arrivals cannot extend this turn.
                self.taken += 1;
                if self.taken == Self::BURST {
                    self.advance();
                }
                return Some(Job { desk, ticket });
            }
            self.advance();
        }
        None
    }
}

@@ file src/main.rs rust
use print_turn::{
    Desk::{A, B, C},
    Printer,
};

fn main() {
    let mut printer = Printer::default();
    printer.submit(A, 1);
    printer.submit(A, 2);
    printer.submit(C, 1);

    for _ in 0..6 {
        let job = printer.next_job().unwrap();
        print!("{:?}{}", job.desk, job.ticket);
        if job.desk == A {
            let next = job.ticket + 2;
            printer.submit(A, next);
            print!(" +A{next}");
            if job.ticket == 3 {
                printer.submit(B, 1);
                print!(" +B1");
            }
        }
        println!();
    }

    while let Some(job) = printer.next_job() {
        println!("{:?}{}", job.desk, job.ticket);
    }
    println!("None");
}

@@ file tests/rotation.rs rust
use print_turn::{
    Desk::{A, B, C},
    Job, Printer,
};

#[test]
fn arrivals_do_not_restart_a_turn() {
    let mut p = Printer::default();
    p.submit(A, 1);
    p.submit(A, 2);
    p.submit(C, 1);
    for (desk, ticket) in [(A, 1), (A, 2), (C, 1), (A, 3), (A, 4), (B, 1)] {
        assert_eq!(p.next_job(), Some(Job { desk, ticket }));
        if desk == A {
            p.submit(A, ticket + 2);
            if ticket == 3 {
                p.submit(B, 1);
            }
        }
    }
    for ticket in [5, 6] {
        assert_eq!(p.next_job(), Some(Job { desk: A, ticket }));
    }
    assert_eq!(p.next_job(), None);
}

#[test]
fn skip_empty_lines_and_start_a_fresh_turn_after_idle() {
    let mut p = Printer::default();
    assert_eq!(p.next_job(), None);
    p.submit(C, 8);
    assert_eq!(p.next_job(), Some(Job { desk: C, ticket: 8 }));
    assert_eq!(p.next_job(), None);
    // [zh] 空转一圈后仍从 C 开始，但上一轮用掉的次数已经清零。票号大小不决定顺序。
    // [en] An idle lap returns to C with a fresh allowance. Ticket numbers do not determine the order.
    p.submit(C, 9);
    p.submit(C, 3);
    p.submit(A, 7);
    for (desk, ticket) in [(C, 9), (C, 3), (A, 7)] {
        assert_eq!(p.next_job(), Some(Job { desk, ticket }));
    }
}

#[test]
fn a_single_busy_desk_can_wrap_until_drained() {
    let mut p = Printer::default();
    for ticket in 0..7 {
        p.submit(B, ticket);
    }
    for ticket in 0..7 {
        assert_eq!(p.next_job(), Some(Job { desk: B, ticket }));
    }
    assert_eq!(p.next_job(), None);
}
