---
{
  "date": "2026-12-31",
  "track": "be",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Rust",
    "Log processing",
    "Time windows",
    "Streaming aggregation"
  ],
  "sources": [
    {
      "title": "Open Library #15589 · Backfill days with gaps in their logs",
      "url": "https://github.com/internetarchive/openlibrary/pull/15589",
      "date": "2026-12-29",
      "accessed": "2026-12-30",
      "status": "Merged Dec 29 UTC. Pageview backfills log the longest gap instead of rejecting gaps over 30 minutes. Logs must still span both day boundaries. The Rust example invents a two-hour exhibit, sensor events, clipped intervals and ordering errors. No upstream release assumed."
    }
  ],
  "zh": {
    "title": "闸机静默 75 分钟，还能统计本场入场人次吗？",
    "summary": "展馆用闸机日志统计两小时内的入场人次。设备还会发心跳。运营要看到最长的无记录间隔，但日志没覆盖开场或闭场时不能出报告。\n以开场为第 0 分钟，闭场为第 120 分钟。用 Rust 按时间读入日志，开场前 10 分钟和开场后 5 分钟各有一人入场，第 20 分钟收到心跳，第 95、110 分钟又各有一人入场。先用这批日志生成报告，再补上第 120 分钟的入场记录重算。\n\n第一次返回 Err(MissingEnd)，最后一条记录只到第 110 分钟，没有报告。\n补齐后报告为 3 人次，只计第 5、95、110 分钟的入场，闭场那一刻已不算本场。\n第 20 分钟的心跳打断了沉默。报告标出第 20 至 95 分钟的 75 分钟间隔，照常交付。",
    "focus": "原始事件负责证明两端覆盖和计算场内最长间隔，入场筛选只影响人次。将相邻时刻裁到场次内，区分心跳、长空档和缺少闭场证据。",
    "result": "日志未覆盖闭场时返回 MissingEnd。补齐后统计 3 人次，最长间隔从第 20 分钟到第 95 分钟，共 75 分钟。",
    "reason": "原生 Rust 单次扫描内存中的有序事件，按整分钟计算。未接入真实闸机或存储系统，无法根据沉默判定设备是否故障。"
  },
  "en": {
    "title": "Can the gallery report admissions after a 75-minute gap in gate logs?",
    "summary": "The gallery counts entries during a two-hour show. The gate also sends heartbeats. Operations wants the longest silence flagged but needs logs spanning both opening and closing before accepting a report.\nThe show opens at minute 0 and closes at minute 120. In Rust, read entries 10 minutes before opening and 5 minutes after, a heartbeat at 20 and entries at 95 and 110. Request a report, then append an entry at minute 120 and try again.\n\nThe first request returns Err(MissingEnd). The last record is at minute 110, so there is no report.\nThe report now counts 3 entries at minutes 5, 95 and 110. The entry at closing time falls outside this show.\nThe heartbeat at minute 20 breaks the silence. The report flags the 75-minute gap from minute 20 to 95 and is still delivered.",
    "focus": "Use all events for coverage and clip consecutive timestamps to the show window for the longest gap. Filter only the admission count so heartbeats, long gaps and missing end evidence stay distinct.",
    "result": "Without closing evidence the request returns MissingEnd. The completed log yields 3 entries and a 75-minute gap from minute 20 to 95.",
    "reason": "Native Rust scans ordered in-memory events once at minute resolution. No gate or storage system is connected. Silence alone cannot establish a device failure."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "Err(MissingEnd)\nentries=3 gap=20..95 minutes=75",
  "excerpts": {
    "src/lib.rs:1-63": "b3b13464f90bad91",
    "src/main.rs:1-10": "80913227f4034368",
    "src/sample.rs:1-13": "ee63c0bcb3409971",
    "tests/show.rs:1-42": "187c0e642b396094"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:1-63}}
{{code:src/sample.rs:1-13}}
{{code:src/main.rs:1-10}}
{{code:tests/show.rs:1-42}}

@@ en solution
### Code
{{code:src/lib.rs:1-63}}
{{code:src/sample.rs:1-13}}
{{code:src/main.rs:1-10}}
{{code:tests/show.rs:1-42}}

@@ file src/lib.rs rust
pub mod sample;
use std::ops::Range;

#[derive(Clone, Copy)]
pub enum Event {
    Entry,
    Pulse,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Error {
    MissingStart,
    MissingEnd,
    OutOfOrder,
}

#[derive(Debug, PartialEq, Eq)]
pub struct Report {
    pub entries: usize,
    pub gap: Range<i32>,
}

const CLOSE: i32 = 120;

type Record = (i32, Event);

pub fn report(events: impl IntoIterator<Item = Record>) -> Result<Report, Error> {
    let mut prior: Option<i32> = None;
    let mut gap = 0..0;
    let mut entries = 0;

    for (time, event) in events {
        if let Some(last) = prior {
            if time < last {
                return Err(Error::OutOfOrder);
            }
            // [zh] 先裁到场内再相减。相同长度保留较早的一段。
            // [en] Clip before subtracting. Keep the first tie.
            let start = last.clamp(0, CLOSE);
            let end = time.clamp(0, CLOSE);
            if end - start > gap.end - gap.start {
                gap = start..end;
            }
        } else if time > 0 {
            return Err(Error::MissingStart);
        }

        // [zh] 心跳也能结束一段沉默，只有人次需要筛选。
        // [en] A pulse ends a gap too. Filter only the count.
        prior = Some(time);
        if (0..CLOSE).contains(&time) && matches!(event, Event::Entry) {
            entries += 1;
        }
    }

    // [zh] 闭场后的记录能证明覆盖，却不能增加场内人数。
    // [en] Later records prove coverage without adding entries.
    match prior {
        None => Err(Error::MissingStart),
        Some(last) if last < CLOSE => Err(Error::MissingEnd),
        _ => Ok(Report { entries, gap }),
    }
}

@@ file src/sample.rs rust
use crate::Event::{self, Entry, Pulse};

pub const LOG: [(i32, Event); 5] = [
    (-10, Entry),
    (5, Entry),
    (20, Pulse),
    (95, Entry),
    (110, Entry),
];

pub fn complete() -> impl Iterator<Item = (i32, Event)> {
    LOG.into_iter().chain([(120, Entry)])
}

@@ file src/main.rs rust
use gate_log::report;
use gate_log::sample::{LOG, complete};

fn main() {
    println!("{:?}", report(LOG));
    let result = report(complete()).unwrap();
    let gap = result.gap;
    let length = gap.end - gap.start;
    println!("entries={} gap={gap:?} minutes={length}", result.entries);
}

@@ file tests/show.rs rust
use gate_log::sample::{LOG, complete};
use gate_log::{Error::*, Event::*, Report, report};

#[test]
fn a_long_silence_is_still_reportable() {
    assert_eq!(report(LOG), Err(MissingEnd));
    let expected = Report {
        entries: 3,
        gap: 20..95,
    };
    assert_eq!(report(complete()), Ok(expected));
}

#[test]
fn opening_counts_and_simultaneous_entries_are_distinct() {
    let log = [(0, Entry), (0, Entry), (60, Pulse), (120, Entry)];
    let expected = Report {
        entries: 2,
        gap: 0..60,
    };
    assert_eq!(report(log), Ok(expected));
}

#[test]
fn only_the_part_inside_the_show_counts() {
    let log = [(i32::MIN, Pulse), (10, Pulse), (i32::MAX, Pulse)];
    let expected = Report {
        entries: 0,
        gap: 10..120,
    };
    assert_eq!(report(log), Ok(expected));
    let empty_show = [(-1, Entry), (121, Entry)];
    assert_eq!(report(empty_show).unwrap().gap, 0..120);
}

#[test]
fn reject_incomplete_or_unsorted_input() {
    assert_eq!(report([]), Err(MissingStart));
    assert_eq!(report([(1, Pulse), (120, Pulse)]), Err(MissingStart));
    let late = [(0, Pulse), (120, Pulse), (99, Entry)];
    assert_eq!(report(late), Err(OutOfOrder));
}
