---
{
  "date": "2026-12-25",
  "track": "be",
  "revision": 1,
  "types": [
    "工程难题"
  ],
  "tags": [
    "Rust",
    "Compaction",
    "Range tombstone",
    "Snapshot"
  ],
  "sources": [
    {
      "title": "feat(engine): carry deletion markers until all older overlapping data is covered",
      "url": "https://github.com/gokselozgur5/blackbox-tsdb/pull/212",
      "date": "2026-12-20",
      "accessed": "2026-12-24",
      "status": "blackbox-tsdb #212 merged December 20 UTC. It filters inclusive time ranges and retains deletion markers while covered data or a pinned generation remains. This exercise models one pending range on two fixed pages in memory."
    }
  ],
  "zh": {
    "title": "清理水位记录时，何时能撤掉删除标记？",
    "summary": "水位站要剔除校准期间的读数。新报表应立即跳过这些记录，已经打开的报表仍按原样读取。请用 Rust 分页清理数据，等原始记录清完且删除前的快照释放后再回收标记。\n第 0 页存第 10、12 分钟的读数，第 1 页存第 11、13 分钟的读数。打开旧报表，删除第 11 到 12 分钟（含两端），依次清理两页，每清完一页就尝试回收，最后关掉旧报表再试一次。\n\n删除后旧报表仍列出 10、11、12、13，新报表只列出 10、13。\n第 0 页清掉 12，第 1 页清掉 11。两次回收都返回 false，旧报表仍能读到全部记录。\n关掉旧报表后回收返回 true，新报表仍只列出 10、13。",
    "focus": "用共享页保留删除前的快照。回收区间标记时独立核对原始页与旧视图的存活状态，避免把过滤后的空结果当成物理清理完成。",
    "result": "第 0、1 页各清掉 1 条，回收依次返回 false、false、true。新报表始终只见 10、13。",
    "reason": "原生 Rust 用分钟编号代表读数，只模拟内存中两页固定数据和一个待清理区间。未测试磁盘文件、并发写入或数据库崩溃恢复。"
  },
  "en": {
    "title": "When can a water gauge archive retire a deletion marker?",
    "summary": "A gauging station needs to exclude readings taken during calibration. New reports must skip them immediately while an open report keeps its original view. Use Rust to clean one page at a time and retire the marker only after the raw entries are gone and the pre-deletion snapshot has been released.\nPage 0 holds readings for minutes 10 and 12, page 1 for 11 and 13. Open a report, delete minutes 11 through 12 inclusive, then clean the pages in order and try to retire the marker after each page. Close the old report and try again.\n\nAfter deletion the old report still lists 10, 11, 12 and 13. A new report lists only 10 and 13.\nPage 0 loses minute 12 and page 1 loses minute 11. Both attempts return false and the old report still has all readings.\nAfter the old report closes, reclamation returns true. New reports still list only 10 and 13.",
    "focus": "Preserve a snapshot with shared pages. Check both the raw pages and the lifetime of the earlier view before retiring a range marker. A filtered scan alone hides outstanding work.",
    "result": "Pages 0 and 1 lose 1 reading each. Reclamation returns false, false, then true. New reports see only 10 and 13 throughout.",
    "reason": "Native Rust represents readings by their minute numbers on two fixed pages in memory with one pending range. Disk files, concurrent writes and database crash recovery are outside the tests."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "old [10, 11, 12, 13] live [10, 13]\npage 0 removed 1 reclaim false live [10, 13]\npage 1 removed 1 reclaim false live [10, 13]\nold [10, 11, 12, 13]\nreleased reclaim true live [10, 13]",
  "excerpts": {
    "src/lib.rs:1-104": "f3058064dbcd1f0d",
    "src/main.rs:1-26": "9bafb5df3b0c6352",
    "tests/archive.rs:1-53": "a09e647fa971546c"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:1-104}}
{{code:src/main.rs:1-26}}
{{code:tests/archive.rs:1-53}}

@@ en solution
### Code
{{code:src/lib.rs:1-104}}
{{code:src/main.rs:1-26}}
{{code:tests/archive.rs:1-53}}

@@ file src/lib.rs rust
use std::ops::RangeInclusive;
use std::sync::{Arc, Weak};

#[derive(Clone)]
pub struct Snapshot(Arc<View>);

#[derive(Clone)]
struct View {
    pages: [Arc<Vec<u16>>; 2],
    hidden: Option<RangeInclusive<u16>>,
}

impl Snapshot {
    pub fn minutes(&self) -> Vec<u16> {
        let mut times: Vec<_> = self
            .0
            .pages
            .iter()
            .flat_map(|page| page.iter().copied())
            .filter(|time| {
                !self
                    .0
                    .hidden
                    .as_ref()
                    .is_some_and(|range| range.contains(time))
            })
            .collect();
        times.sort_unstable();
        times
    }
}

#[derive(Debug, PartialEq, Eq)]
pub enum DeleteError {
    Reversed,
    Pending,
}

pub struct Archive {
    current: Arc<View>,
    previous: Weak<View>,
}

impl Archive {
    pub fn new(pages: [Vec<u16>; 2]) -> Self {
        Self {
            current: Arc::new(View {
                pages: pages.map(Arc::new),
                hidden: None,
            }),
            previous: Weak::new(),
        }
    }

    pub fn snapshot(&self) -> Snapshot {
        Snapshot(Arc::clone(&self.current))
    }

    pub fn delete(&mut self, start: u16, end: u16) -> Result<(), DeleteError> {
        if start > end {
            return Err(DeleteError::Reversed);
        }
        // [zh] 固定档案一次只处理一个删除区间，不能用新范围盖掉尚未回收的标记。
        // [en] This fixed archive processes one deletion at a time. Never overwrite a pending range.
        if self.current.hidden.is_some() {
            return Err(DeleteError::Pending);
        }
        self.previous = Arc::downgrade(&self.current);
        self.current = Arc::new(View {
            pages: self.current.pages.clone(),
            hidden: Some(start..=end),
        });
        Ok(())
    }

    pub fn compact(&mut self, page: usize) -> Option<usize> {
        let range = self.current.hidden.clone()?;
        // [zh] 先分离视图，再分离本次要改的页。旧报表仍引用原页，另一页无需复制。
        // [en] Detach the view, then just the page being rewritten. Old reports keep their pages and the other page stays shared.
        let pages = &mut Arc::make_mut(&mut self.current).pages;
        let data = Arc::make_mut(pages.get_mut(page)?);
        let before = data.len();
        data.retain(|time| !range.contains(time));
        Some(before - data.len())
    }

    pub fn reclaim(&mut self) -> bool {
        let Some(range) = &self.current.hidden else {
            return false;
        };
        // [zh] 只查过滤后的读数会误以为已经清完。逐页查原始数据，并等删除前的视图释放。
        // [en] Filtered reads always look clean. Check the raw pages and wait for the pre-delete view to be released.
        let remaining = self
            .current
            .pages
            .iter()
            .any(|page| page.iter().any(|time| range.contains(time)));
        if remaining || self.previous.upgrade().is_some() {
            return false;
        }
        Arc::make_mut(&mut self.current).hidden = None;
        true
    }
}

@@ file src/main.rs rust
use gauge_archive::Archive;
fn main() {
    let mut archive = Archive::new([vec![10, 12], vec![11, 13]]);
    let report = archive.snapshot();
    archive.delete(11, 12).unwrap();
    println!(
        "old {:?} live {:?}",
        report.minutes(),
        archive.snapshot().minutes()
    );
    for page in 0..2 {
        let removed = archive.compact(page).unwrap();
        let reclaimed = archive.reclaim();
        println!(
            "page {page} removed {removed} reclaim {reclaimed} live {:?}",
            archive.snapshot().minutes()
        );
    }
    println!("old {:?}", report.minutes());
    drop(report);
    println!(
        "released reclaim {} live {:?}",
        archive.reclaim(),
        archive.snapshot().minutes()
    );
}

@@ file tests/archive.rs rust
use gauge_archive::{Archive, DeleteError};

fn fixture() -> Archive {
    Archive::new([vec![10, 12], vec![11, 13]])
}

#[test]
fn report_keeps_both_endpoints() {
    let mut store = fixture();
    let old = store.snapshot();
    store.delete(11, 12).unwrap();
    let reader = store.snapshot();
    assert_eq!(reader.minutes(), [10, 13]);
    for page in 0..2 {
        assert_eq!(store.compact(page), Some(1));
        assert!(!store.reclaim());
        assert_eq!(store.snapshot().minutes(), [10, 13]);
        assert_eq!(old.minutes(), [10, 11, 12, 13]);
    }
    drop(old);
    assert!(store.reclaim());
    assert!(!store.reclaim());
    assert_eq!(reader.minutes(), [10, 13]);
    assert_eq!(store.snapshot().minutes(), [10, 13]);
}

#[test]
fn releasing_the_reader_is_not_enough() {
    let mut store = fixture();
    store.delete(11, 12).unwrap();
    assert_eq!(store.compact(0), Some(1));
    assert_eq!(store.compact(0), Some(0));
    // [zh] 没有旧读者时，单靠另一页里的 11 就必须阻止回收。
    // [en] With no old readers, minute 11 on the other page must block reclamation on its own.
    assert!(!store.reclaim());
    assert_eq!(store.snapshot().minutes(), [10, 13]);
    assert_eq!(store.compact(1), Some(1));
    assert!(store.reclaim());
}

#[test]
fn rejected_ranges_leave_the_view_intact() {
    let mut store = fixture();
    assert_eq!(store.delete(12, 11), Err(DeleteError::Reversed));
    assert_eq!(store.snapshot().minutes(), [10, 11, 12, 13]);
    store.delete(11, 11).unwrap();
    assert_eq!(store.delete(10, 13), Err(DeleteError::Pending));
    assert_eq!(store.snapshot().minutes(), [10, 12, 13]);
    assert_eq!(store.compact(1), Some(1));
    assert!(store.reclaim());
    store.delete(10, 13).unwrap();
    assert!(store.snapshot().minutes().is_empty());
}
