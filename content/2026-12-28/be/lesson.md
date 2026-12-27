---
{
  "date": "2026-12-28",
  "track": "be",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Rust",
    "Top K",
    "Partial selection",
    "Tie breaking"
  ],
  "sources": [
    {
      "title": "perf(sampling): a leading top-k sorts only the candidates it keeps",
      "url": "https://github.com/antonellof/frink/pull/1000",
      "date": "2026-12-26",
      "accessed": "2026-12-27",
      "status": "Merged Dec 26 UTC. Frink selects before sorting only when top-k leads the active sampling steps. It orders equal logits by token ID. This in-memory race uses integer lap times, best laps, bibs and exclusions defined for the exercise."
    }
  ],
  "zh": {
    "title": "排位赛只取前两名，末位同秒谁晋级？",
    "summary": "计时台把每圈成绩发给排位服务，裁判要按每人最快一圈发放两个晋级名额。用 Rust 只对入选者排序，用时相同就让车号小的排前面。\n按「车号/秒数」依次收到 17/62、17/61、42/64、8/64、17/65。随后收到 42/60，裁判又取消了 42 号的资格，最后才收到迟到的 42/59。\n\n首批晋级的是 17/61 和 8/64。17 号只占一席，8 号在同秒时胜过 42 号。\n收到 42/60 后，名单变为 42/60、17/61。\n取消资格后，8 号递补。迟到的 42/59 返回 Err(Disqualified)，名单仍是 17/61、8/64。",
    "focus": "先按车号归并最快圈，再用时间和车号构成的全序划分入选区，只排序入选者。截断前就要处理同分，并保留候补成绩供取消资格后重算。",
    "result": "首轮 17、8 晋级，42 跑出 60 秒后升至第一。取消 42 的资格后，59 秒的迟报被拒，17 和 8 保留席位。",
    "reason": "用原生 Rust 在内存中顺序处理整数秒计时，取消资格后本场不再接收该车成绩。未接入计时设备，未测试并发写入或性能。"
  },
  "en": {
    "title": "Who takes the last qualifying spot when lap times tie?",
    "summary": "The timing desk sends each lap time to a qualifying service. Officials award two places by each driver’s fastest lap. Use Rust to sort only the qualifiers, giving the lower bib priority on a tie.\nThe first five laps arrive as 17/62, 17/61, 42/64, 8/64 and 17/65 (bib/seconds). Then 42/60 arrives, officials disqualify 42 and a late 42/59 comes in.\n\nThe first qualifiers are 17/61 and 8/64. Bib 17 takes just one spot and 8 beats 42 on the tie.\nAfter 42/60 the list reads 42/60, 17/61.\nDisqualification brings 8 back. The late 42/59 returns Err(Disqualified) and the list stays at 17/61, 8/64.",
    "focus": "Reduce laps to personal bests, partition by the total order of time and bib, then sort only the qualifiers. Resolve ties before truncation and retain reserves for recalculation after an exclusion.",
    "result": "Bibs 17 and 8 qualify first. Bib 42 leads with 60 seconds. After excluding 42, the late 59 is rejected and 17 and 8 keep their places.",
    "reason": "Native Rust processes whole-second laps sequentially in memory. Exclusion bars further laps for the rest of this race. No timing hardware, concurrent writes or performance tests were involved."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "first: [(17, 61), (8, 64)]\n42 improved: [(42, 60), (17, 61)]\n42 excluded: [(17, 61), (8, 64)]\nlate lap: Err(Disqualified)\nfinal: [(17, 61), (8, 64)]",
  "excerpts": {
    "src/lib.rs:1-63": "783ba4892221f81b",
    "src/main.rs:1-12": "7f0b61acea02f216",
    "tests/qualifying.rs:1-44": "28c04fc7ffbcb55c"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:1-63}}
{{code:src/main.rs:1-12}}
{{code:tests/qualifying.rs:1-44}}

@@ en solution
### Code
{{code:src/lib.rs:1-63}}
{{code:src/main.rs:1-12}}
{{code:tests/qualifying.rs:1-44}}

@@ file src/lib.rs rust
use std::collections::{HashMap, HashSet};

pub type Bib = u16;
pub type Seconds = u32;

#[derive(Debug, Default)]
pub struct Qualifying {
    best: HashMap<Bib, Seconds>,
    excluded: HashSet<Bib>,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Error {
    Disqualified,
}

impl Qualifying {
    pub fn lap(&mut self, bib: Bib, seconds: Seconds) -> Result<(), Error> {
        if self.excluded.contains(&bib) {
            return Err(Error::Disqualified);
        }
        // [zh] 先把多圈合成每人一条成绩，否则同一车手可能占满晋级名额。
        // [en] Reduce laps to one time per driver first or one driver can take every place.
        self.best
            .entry(bib)
            .and_modify(|best| *best = (*best).min(seconds))
            .or_insert(seconds);
        Ok(())
    }

    pub fn disqualify(&mut self, bib: Bib) {
        self.excluded.insert(bib);
        self.best.remove(&bib);
    }

    pub fn shortlist(&self, places: usize) -> Vec<(Bib, Seconds)> {
        if places == 0 {
            return Vec::new();
        }
        let mut rows: Vec<_> = self.best.iter().map(|(&bib, &time)| (bib, time)).collect();
        // [zh] 划分和排序必须用同一套名次规则。等截断后再比较车号，较小的车号可能已经出局。
        // [en] Partition and sort by the same rank. Breaking ties after truncation cannot recover a discarded lower bib.
        let rank = |&(bib, time): &(Bib, Seconds)| (time, bib);
        if places < rows.len() {
            // [zh] 下标从零开始，枢轴是首个落选者。只截断副本，下一轮可能需要候补。
            // [en] The zero-based pivot is the first to miss out. Trim only the copy so reserves can move up later.
            rows.select_nth_unstable_by_key(places, rank);
            rows.truncate(places);
        }
        rows.sort_unstable_by_key(rank);
        rows
    }
}

pub const LAPS: [(Bib, Seconds); 5] = [(17, 62), (17, 61), (42, 64), (8, 64), (17, 65)];

pub fn example() -> Qualifying {
    let mut race = Qualifying::default();
    for (bib, time) in LAPS {
        race.lap(bib, time).unwrap();
    }
    race
}

@@ file src/main.rs rust
use lap_cut::example;

fn main() {
    let mut race = example();
    println!("first: {:?}", race.shortlist(2));
    race.lap(42, 60).unwrap();
    println!("42 improved: {:?}", race.shortlist(2));
    race.disqualify(42);
    println!("42 excluded: {:?}", race.shortlist(2));
    println!("late lap: {:?}", race.lap(42, 59));
    println!("final: {:?}", race.shortlist(2));
}

@@ file tests/qualifying.rs rust
use lap_cut::{Error, LAPS, Qualifying, example};

#[test]
fn reserves_survive_the_cut() {
    let mut race = example();
    let first = [(17, 61), (8, 64)];
    assert_eq!(race.shortlist(2), first);
    assert_eq!(race.shortlist(3), [(17, 61), (8, 64), (42, 64)]);
    race.lap(42, 60).unwrap();
    assert_eq!(race.shortlist(2), [(42, 60), (17, 61)]);
    race.disqualify(42);
    assert_eq!(race.shortlist(2), first);
    assert_eq!(race.lap(42, 59), Err(Error::Disqualified));
    assert_eq!(race.shortlist(usize::MAX), first);
}

#[test]
fn input_order_does_not_decide_ties() {
    for shift in 0..LAPS.len() {
        let mut laps = LAPS;
        laps.rotate_left(shift);
        let mut race = Qualifying::default();
        for (bib, time) in laps {
            race.lap(bib, time).unwrap();
        }
        assert_eq!(race.shortlist(2), [(17, 61), (8, 64)]);
    }
}

#[test]
fn every_cut_matches_a_full_sort() {
    let mut race = Qualifying::default();
    assert!(race.shortlist(1).is_empty());
    let mut expected = Vec::new();
    for bib in (1..=64).rev() {
        let time = 60 + u32::from(bib % 3);
        race.lap(bib, time).unwrap();
        expected.push((bib, time));
    }
    expected.sort_by_key(|&(bib, time)| (time, bib));
    for k in 0..=65 {
        assert_eq!(race.shortlist(k), expected[..k.min(expected.len())]);
    }
}
