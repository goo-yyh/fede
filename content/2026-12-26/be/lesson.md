---
{
  "date": "2026-12-26",
  "track": "be",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Rust",
    "Fragment reassembly",
    "Out-of-order delivery"
  ],
  "sources": [
    {
      "title": "Assemble a single frame out of order",
      "url": "https://github.com/YVL113/velark/pull/52",
      "date": "2026-12-21",
      "accessed": "2026-12-25",
      "status": "Merged Dec 21 UTC. Velark checks frame metadata and stores each part once by index. This independent display model preconfigures one frame, distinguishes conflicting bytes from identical retries, and closes on delivery. Its limits and sample messages are local choices."
    }
  ],
  "zh": {
    "title": "拼齐公告屏的一帧，别把重传当成新分片",
    "summary": "公告屏按帧更新文字，发送端会重传分片。接收端如果只数收到的包，就可能把缺字的公告送上屏。请用 Rust 在一帧收齐时只交付一次。\n第 7 帧有 3 片，编号从 0 开始。按顺序送入 2 号 ET、0 号 SU、2 号 ET、0 号 XX、1 号 NS，再送一次 1 号 NS。\n\n前两包到达后依次还缺 2 片、1 片，屏幕尚未更新。\n重传的 ET 返回 Duplicate，内容冲突的 XX 返回 Conflict。保留 SU，仍等 1 号。\nNS 首次到达时按编号拼出 SUNSET 并交付。再次到达时返回 Closed，屏幕不再刷新。",
    "focus": "每个编号只在首次填入时减少缺片数。区分内容相同和内容冲突的重传，收齐后按编号交付并关闭这一帧。",
    "result": "依次返回 Waiting(2)、Waiting(1)、Duplicate、Conflict、Display SUNSET、Closed。只交付 1 次。",
    "reason": "原生 Rust 在内存中接收预先指定的单帧，限 1 至 64 片，每片 1 至 256 字节。用输出代替显示设备，未测试网络传输、超时或跨帧调度。"
  },
  "en": {
    "title": "Reassemble a sign update without counting retries as new parts",
    "summary": "A sign updates its text one frame at a time. Counting retries as new parts can put an incomplete message on screen. Use Rust to deliver a complete frame exactly once.\nFrame 7 has 3 parts numbered from 0. Send part 2 ET, part 0 SU, part 2 ET, part 0 XX and part 1 NS in that order, then send part 1 NS again.\n\nAfter the first two packets, the missing count falls to 2 and then 1. The sign has yet to update.\nThe repeated ET returns Duplicate and the conflicting XX returns Conflict. Keep SU and wait for part 1.\nThe first NS completes SUNSET in part order and delivers it. The next NS returns Closed without refreshing the sign again.",
    "focus": "Decrease the missing count only when filling an empty slot. Distinguish identical retries from conflicting ones, deliver in index order and close the frame.",
    "result": "The sequence is Waiting(2), Waiting(1), Duplicate, Conflict, Display SUNSET, Closed. There is only 1 delivery.",
    "reason": "Native Rust receives one preconfigured frame in memory with 1 to 64 parts of 1 to 256 bytes each. Output stands in for the sign. Network transport, timeouts and scheduling across frames are untested."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "2 ET -> Waiting(2)\n0 SU -> Waiting(1)\n2 ET -> Duplicate\n0 XX -> Conflict\n1 NS -> Display SUNSET\n1 NS -> Closed",
  "excerpts": {
    "src/lib.rs:1-76": "4ef1f957a0e08769",
    "src/main.rs:1-25": "91449ef408e625ef",
    "tests/sign.rs:1-73": "172198a75fcede76"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:1-76}}
{{code:src/main.rs:1-25}}
{{code:tests/sign.rs:1-73}}

@@ en solution
### Code
{{code:src/lib.rs:1-76}}
{{code:src/main.rs:1-25}}
{{code:tests/sign.rs:1-73}}

@@ file src/lib.rs rust
#[derive(Clone, Copy)]
pub struct Packet<'a> {
    pub frame: u32,
    pub count: usize,
    pub index: usize,
    pub data: &'a [u8],
}

#[derive(Debug, PartialEq, Eq)]
pub enum Event {
    Invalid,
    Duplicate,
    Conflict,
    Waiting(usize),
    Display(Vec<u8>),
    Closed,
}

pub struct Receiver {
    frame: u32,
    parts: Vec<Option<Vec<u8>>>,
    missing: usize,
}

impl Receiver {
    pub fn new(frame: u32, count: usize) -> Option<Self> {
        if !(1..=64).contains(&count) {
            return None;
        }
        Some(Self {
            frame,
            parts: vec![None; count],
            missing: count,
        })
    }

    pub fn accept(&mut self, p: Packet<'_>) -> Event {
        // [zh] 交付后关闭本帧的接收器。即使重传最后一片，也不能再次刷新屏幕。
        // [en] Close this frame's receiver on delivery. A retry of the last part cannot refresh the screen again.
        if self.missing == 0 {
            return Event::Closed;
        }
        if p.frame != self.frame
            || p.count != self.parts.len()
            || !(1..=256).contains(&p.data.len())
        {
            return Event::Invalid;
        }
        let Some(slot) = self.parts.get_mut(p.index) else {
            return Event::Invalid;
        };

        // [zh] 只有空位第一次填入时才减计数。同一位置收到不同内容也要保留原件。
        // [en] Count only the first fill of each slot. Keep the original even if a retry has different bytes.
        if let Some(first) = slot {
            return if first == p.data {
                Event::Duplicate
            } else {
                Event::Conflict
            };
        }
        *slot = Some(p.data.to_vec());
        self.missing -= 1;
        if self.missing != 0 {
            return Event::Waiting(self.missing);
        }

        // [zh] 按槽位顺序交出字节。此时每个槽都恰好填过一次。
        // [en] Deliver bytes in slot order. Every slot has now been filled exactly once.
        let mut frame = Vec::new();
        for slot in self.parts.drain(..) {
            frame.extend(slot.expect("all slots filled"));
        }
        Event::Display(frame)
    }
}

@@ file src/main.rs rust
use sign_frame::{Event, Packet, Receiver};

fn main() {
    let mut screen = Receiver::new(7, 3).unwrap();
    for (index, text) in [
        (2, "ET"),
        (0, "SU"),
        (2, "ET"),
        (0, "XX"),
        (1, "NS"),
        (1, "NS"),
    ] {
        let packet = Packet {
            frame: 7,
            count: 3,
            index,
            data: text.as_bytes(),
        };
        print!("{index} {text} -> ");
        match screen.accept(packet) {
            Event::Display(bytes) => println!("Display {}", String::from_utf8(bytes).unwrap()),
            other => println!("{other:?}"),
        }
    }
}

@@ file tests/sign.rs rust
use sign_frame::{Event::*, Packet, Receiver};

fn part(index: usize, data: &[u8]) -> Packet<'_> {
    Packet {
        frame: 7,
        count: 3,
        index,
        data,
    }
}

#[test]
fn retries_cannot_fill_the_gap_or_replace_a_part() {
    let mut r = Receiver::new(7, 3).unwrap();
    assert_eq!(r.accept(part(2, b"ET")), Waiting(2));
    assert_eq!(r.accept(part(0, b"SU")), Waiting(1));
    assert_eq!(r.accept(part(2, b"ET")), Duplicate);
    assert_eq!(r.accept(part(0, b"XX")), Conflict);
    assert_eq!(r.accept(part(1, b"NS")), Display(b"SUNSET".to_vec()));
    assert_eq!(r.accept(part(1, b"NS")), Closed);
}

#[test]
fn invalid_packets_leave_the_last_slot_open() {
    let mut r = Receiver::new(7, 3).unwrap();
    assert_eq!(r.accept(part(0, b"SU")), Waiting(2));
    assert_eq!(r.accept(part(2, b"ET")), Waiting(1));
    let middle = part(1, b"NS");
    for bad in [
        Packet { frame: 8, ..middle },
        Packet { count: 2, ..middle },
        part(3, b"NS"),
        part(1, b""),
        part(1, &[0; 257]),
    ] {
        assert_eq!(r.accept(bad), Invalid);
    }
    assert_eq!(r.accept(middle), Display(b"SUNSET".to_vec()));
}

#[test]
fn every_order_produces_the_same_frame() {
    let parts = [part(0, b"SU"), part(1, b"NS"), part(2, b"ET")];
    for first in 0..3 {
        for second in 0..3 {
            if first == second {
                continue;
            }
            let mut r = Receiver::new(7, 3).unwrap();
            assert_eq!(r.accept(parts[first]), Waiting(2));
            assert_eq!(r.accept(parts[second]), Waiting(1));
            assert_eq!(
                r.accept(parts[3 - first - second]),
                Display(b"SUNSET".to_vec())
            );
        }
    }
}

#[test]
fn allocation_and_payload_limits() {
    assert!(Receiver::new(7, 0).is_none());
    assert!(Receiver::new(7, 65).is_none());
    assert!(Receiver::new(7, 64).is_some());
    let mut r = Receiver::new(7, 1).unwrap();
    assert_eq!(
        r.accept(Packet {
            count: 1,
            ..part(0, &[255; 256])
        }),
        Display(vec![255; 256])
    );
}
