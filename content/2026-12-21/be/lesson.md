---
{
  "date": "2026-12-21",
  "track": "be",
  "revision": 1,
  "types": [
    "工程实现",
    "底层原理"
  ],
  "tags": [
    "Rust",
    "BTreeMap",
    "Scheduling",
    "Intervals"
  ],
  "sources": [
    {
      "title": "SmartCampus PR #15 · Prevent overlapping approved bookings",
      "url": "https://github.com/ibrahimrahmani555/SmartCampus/pull/15",
      "date": "2026-12-17",
      "accessed": "2026-12-20",
      "status": "Merged on December 17 UTC. Checks approved bookings for the same room using strict interval comparisons and optional ID exclusion. Approval uses a database transaction. This exercise models a single room in memory and adds its own rescheduling operation, ordered indexes and example times."
    },
    {
      "title": "Rust · BTreeMap::range",
      "url": "https://doc.rust-lang.org/std/collections/struct.BTreeMap.html#method.range",
      "date": "living",
      "accessed": "2026-12-20",
      "status": "A double-ended iterator over a key range supports scanning backward from an exclusive upper bound."
    }
  ],
  "zh": {
    "title": "会议改期失败，原来的时段还得留着",
    "summary": "同事按会议室门口的日程表安排会议。如果改期时先取消旧预约，一旦新时间冲突，别人就可能订走原时段。请用 Rust 处理预约和改期，让两场会议可以首尾相接。\n同一间会议室已订给 A（09:00–10:00）和 B（10:30–11:30）。B 先申请改到 09:50–11:00，接着 C 申请 11:00–11:30。然后 B 改到 10:00–11:00，C 再试一次。\n\nB 与 A 重叠 10 分钟，返回 Taken(A)。日程表仍列出原来的两场会议。\nC 收到 Taken(B)，因为 B 仍占用到 11:30。日程表上没有 C。\nB 改期和 C 重试都返回 Confirmed。日程表依次为 A 09:00–10:00、B 10:00–11:00、C 11:00–11:30。",
    "focus": "在互不重叠的已确认时段中，从新结束时间向前找最近的其他预约。排除自身后再判断交叠，通过后一起更新编号和起点索引。",
    "result": "两次拒绝保留 B 的 10:30–11:30。改期后 B 在 11:00 结束，C 在 11:00 开始。",
    "reason": "原生 Rust 示例只处理单间会议室一天内按分钟给出的串行请求。用内存日程模拟门口的显示内容，未连接数据库，也未验证并发审批。"
  },
  "en": {
    "title": "Keep the original room booking when a move fails",
    "summary": "Staff plan meetings from the schedule outside a room. Cancelling a booking before checking a new slot lets someone else claim the old time if the move fails. Handle bookings and moves in Rust, allowing back-to-back meetings.\nA has booked 09:00–10:00 and B has booked 10:30–11:30 in the same room. B requests a move to 09:50–11:00, then C asks for 11:00–11:30. B next requests 10:00–11:00 and C tries again.\n\nB overlaps A by 10 minutes and receives Taken(A). Both original bookings remain on the schedule.\nC receives Taken(B) because B still holds the room until 11:30. C stays off the schedule.\nBoth the move for B and the retry for C return Confirmed. The schedule reads A 09:00–10:00, B 10:00–11:00 and C 11:00–11:30.",
    "focus": "Among disjoint reservations, search backward from the proposed end for the latest other booking. Exclude the current ID, check overlap and only then update both indexes.",
    "result": "Both rejections preserve B at 10:30–11:30. After the move B ends at 11:00 and C starts at 11:00.",
    "reason": "Native Rust handles sequential requests in minutes for one room on one day. An in-memory schedule models the door display. No database or concurrent approvals were tested."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "B 09:50-11:00 Taken(A) -> A 09:00-10:00 | B 10:30-11:30\nC 11:00-11:30 Taken(B) -> A 09:00-10:00 | B 10:30-11:30\nB 10:00-11:00 Confirmed -> A 09:00-10:00 | B 10:00-11:00\nC 11:00-11:30 Confirmed -> A 09:00-10:00 | B 10:00-11:00 | C 11:00-11:30",
  "excerpts": {
    "src/lib.rs:17-44": "38e150be98687c83",
    "src/main.rs:7-34": "71131666035325be",
    "tests/room.rs:3-20": "ca88dda248772165",
    "tests/room.rs:32-63": "6644ce1d4392bb16"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:17-44}}
{{code:src/main.rs:7-34}}
{{code:tests/room.rs:3-20}}
{{code:tests/room.rs:32-63}}

@@ en solution
### Code
{{code:src/lib.rs:17-44}}
{{code:src/main.rs:7-34}}
{{code:tests/room.rs:3-20}}
{{code:tests/room.rs:32-63}}

@@ file src/lib.rs rust
use std::collections::BTreeMap;
use std::ops::Range;

#[derive(Debug, PartialEq, Eq)]
pub enum Error {
    InvalidTime,
    Taken(char),
}

#[derive(Default)]
pub struct Room {
    by_start: BTreeMap<u16, (char, u16)>,
    by_id: BTreeMap<char, u16>,
}

impl Room {
    pub fn reserve(&mut self, id: char, time: Range<u16>) -> Result<(), Error> {
        if time.start >= time.end || time.end > 24 * 60 {
            return Err(Error::InvalidTime);
        }

        // [zh] 已确认的预约互不重叠。在新时段结束前开始的其他预约中，只查开始最晚的那场。
        // [en] Existing bookings are disjoint. Of the others starting before our end, only the last needs checking.
        let neighbor = self
            .by_start
            .range(..time.end)
            .rev()
            .find(|(_, (other, _))| *other != id);
        // [zh] 跳过自己的原预约。上一场结束时，下一场就可以开始。
        // [en] Look past our own slot. Equality at the boundary permits a back-to-back booking.
        if let Some((_, &(other, end))) = neighbor
            && end > time.start
        {
            return Err(Error::Taken(other));
        }

        // [zh] 到这里才移动旧预约。拒绝改期时，门口的日程表仍显示原时段。
        // [en] Move the booking only after validation so a rejected change leaves the original on display.
        if let Some(old) = self.by_id.insert(id, time.start) {
            self.by_start.remove(&old);
        }
        self.by_start.insert(time.start, (id, time.end));
        Ok(())
    }

    pub fn schedule(&self) -> Vec<(char, Range<u16>)> {
        self.by_start
            .iter()
            .map(|(&start, &(id, end))| (id, start..end))
            .collect()
    }
}

@@ file src/main.rs rust
use room_book::{Error, Room};

fn clock(minute: u16) -> String {
    format!("{:02}:{:02}", minute / 60, minute % 60)
}

fn main() {
    let mut room = Room::default();
    room.reserve('A', 540..600).unwrap();
    room.reserve('B', 630..690).unwrap();
    for (id, slot) in [
        ('B', 590..660),
        ('C', 660..690),
        ('B', 600..660),
        ('C', 660..690),
    ] {
        let status = match room.reserve(id, slot.clone()) {
            Ok(()) => "Confirmed".to_owned(),
            Err(Error::Taken(other)) => format!("Taken({other})"),
            Err(Error::InvalidTime) => "InvalidTime".to_owned(),
        };
        let board = room
            .schedule()
            .iter()
            .map(|(key, time)| format!("{key} {}-{}", clock(time.start), clock(time.end)))
            .collect::<Vec<_>>()
            .join(" | ");
        println!(
            "{id} {}-{} {status} -> {board}",
            clock(slot.start),
            clock(slot.end)
        );
    }
}

@@ file tests/room.rs rust
use room_book::{Error::*, Room};

#[test]
fn failed_move_keeps_the_original_slot() {
    let mut room = Room::default();
    room.reserve('A', 540..600).unwrap();
    room.reserve('B', 630..690).unwrap();
    let original = vec![('A', 540..600), ('B', 630..690)];
    assert_eq!(room.reserve('B', 590..660), Err(Taken('A')));
    assert_eq!(room.schedule(), original);
    assert_eq!(room.reserve('C', 660..690), Err(Taken('B')));
    assert_eq!(room.schedule(), original);
    assert_eq!(room.reserve('B', 600..660), Ok(()));
    assert_eq!(room.schedule(), vec![('A', 540..600), ('B', 600..660)]);
    assert_eq!(room.reserve('C', 660..690), Ok(()));
    assert_eq!(
        room.schedule(),
        vec![('A', 540..600), ('B', 600..660), ('C', 660..690)]
    );
}

#[test]
fn a_bad_edit_does_not_release_the_room() {
    let mut room = Room::default();
    room.reserve('A', 1380..1440).unwrap();
    for slot in [10..10, 1400..1441, u16::MAX..u16::MAX] {
        assert_eq!(room.reserve('A', slot), Err(InvalidTime));
        assert_eq!(room.schedule(), vec![('A', 1380..1440)]);
    }
}

#[test]
fn compare_every_short_slot_with_a_full_scan() {
    // [zh] 用逐场比较作对照，同时覆盖新订、原地续订、完全包住另一场和跨过原时段。
    // [en] Compare with a full scan for new bookings, renewals, containment and moves across the old slot.
    let initial = [('A', 1..3), ('B', 4..6), ('C', 6..7)];
    for id in ['A', 'B', 'C', 'D'] {
        for start in 0..8 {
            for end in start + 1..=8 {
                let mut room = Room::default();
                for (key, slot) in initial.clone() {
                    room.reserve(key, slot).unwrap();
                }
                let conflict = initial
                    .iter()
                    .rev()
                    .find(|(key, slot)| *key != id && slot.start < end && start < slot.end);
                let result = room.reserve(id, start..end);
                if let Some((key, _)) = conflict {
                    assert_eq!(result, Err(Taken(*key)));
                    assert_eq!(room.schedule(), initial);
                } else {
                    assert_eq!(result, Ok(()));
                    let mut expected = initial.to_vec();
                    expected.retain(|(key, _)| *key != id);
                    expected.push((id, start..end));
                    expected.sort_by_key(|(_, slot)| slot.start);
                    assert_eq!(room.schedule(), expected);
                }
            }
        }
    }
}
