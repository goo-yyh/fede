---
{
  "date": "2026-12-30",
  "track": "be",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Rust",
    "CSV",
    "State machine",
    "Batch import"
  ],
  "sources": [
    {
      "title": "allmeta #945 · Keep quoted multi-line abstracts together",
      "url": "https://github.com/mahmood726-cyber/allmeta/pull/945",
      "date": "2026-12-27",
      "accessed": "2026-12-29",
      "status": "Merged Dec 27 UTC. The importer keeps line breaks inside quoted abstracts. Unlike its recovery fallback, this local dispatch example rejects an unfinished quote and keeps the old manifest. No upstream release assumed."
    },
    {
      "title": "RFC 4180 §2 · Common Format and MIME Type for CSV Files",
      "url": "https://www.rfc-editor.org/rfc/rfc4180.txt",
      "date": "2005-10-04",
      "accessed": "2026-12-29",
      "status": "Informational RFC dated Oct 4 in the IETF document history. Section 2 covers quoted commas, line breaks and doubled quotes. This two-column example also accepts LF and normalizes CRLF to LF."
    }
  ],
  "zh": {
    "title": "送货备注换了行，别多派一单",
    "summary": "调度员用无表头的两列 CSV 替换司机的派送单，每条记录依次是单号和备注。用 Rust 保留引号内的换行，整批读完才能换单。\n旧单只有「X,Depot」。依次输入三行「A,\"Gate, 2」、「Ring \"\"B\"\"\"」和「B,\"Desk」，行间用换行符连接。第一次导入后，在文件末尾补一个双引号再导入。\n\n第一次返回 Err(Unclosed(3))，指出从第 3 行开始的记录缺少结束引号。司机仍只看到「X,Depot」。\n补齐后返回 Ok(2)，旧单被 A、B 两单按顺序替换。\nA 的备注有两行，第一行是 Gate, 2，第二行是 Ring \"B\"。B 的备注只有 Desk。",
    "focus": "用字段起点、普通内容、引号内和引号后四种状态区分换行与记录边界。记录起始行独立于已读订单数，整批解析成功才替换派送单。",
    "result": "首轮定位到第 3 行，X 保留。补齐后得到 2 单，A 的逗号、换行和双引号均保留。",
    "reason": "原生 Rust 在内存中替换派送单。只处理无表头的两列 UTF-8 文本，接受 LF 和 CRLF，统一为 LF。未接入数据库或司机终端。"
  },
  "en": {
    "title": "Keep a line break in a delivery note from creating another stop",
    "summary": "Dispatch replaces a driver's manifest with a headerless CSV of order IDs and notes. Use Rust to preserve quoted line breaks and replace the manifest only after the whole batch parses.\nStart with just ‘X,Depot’. Import these three lines separated by line breaks in order — ‘A,\"Gate, 2’ then ‘Ring \"\"B\"\"\"’ then ‘B,\"Desk’. Append one double quote at the end of the file and import again.\n\nThe first import returns Err(Unclosed(3)) for a missing closing quote in the record starting on line 3. The driver still sees only ‘X,Depot’.\nThe corrected import returns Ok(2). A and B replace the old manifest in that order.\nA's note has two lines, Gate, 2 followed by Ring \"B\". B's note is just Desk.",
    "focus": "Track field start, bare text, quoted text and the position after a quote separately. Count physical lines independently of orders and replace the manifest only on complete success.",
    "result": "The first import reports line 3 and keeps X. The retry produces 2 stops and preserves the comma, line break and quotes in A's note.",
    "reason": "Native Rust replaces an in-memory manifest. Input is headerless UTF-8 with two columns. LF and CRLF are normalized to LF. No database or driver device is involved."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "Err(Unclosed(3))\nX -> \"Depot\"\nOk(2)\nA -> \"Gate, 2\\nRing \\\"B\\\"\"\nB -> \"Desk\"",
  "excerpts": {
    "src/lib.rs:1-105": "791c1d33fa081451",
    "src/main.rs:1-12": "37fd59cf058adc2d",
    "tests/dispatch.rs:1-38": "018f12d6eafb71d3"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:1-105}}
{{code:src/main.rs:1-12}}
{{code:tests/dispatch.rs:1-38}}

@@ en solution
### Code
{{code:src/lib.rs:1-105}}
{{code:src/main.rs:1-12}}
{{code:tests/dispatch.rs:1-38}}

@@ file src/lib.rs rust
use State::*;

enum State {
    Start,
    Bare,
    Quoted,
    AfterQuote,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Error {
    Unclosed(usize),
    BadQuote(usize),
    Columns(usize),
    MissingId(usize),
    BareCr(usize),
    Empty,
}

pub type Manifest = Vec<[String; 2]>;

fn parse(text: &str) -> Result<Manifest, Error> {
    let mut rows = Vec::new();
    let mut fields = Vec::new();
    let mut field = String::new();
    let mut state = Start;
    let (mut line, mut first) = (1, 1);
    let mut chars = text.chars();

    loop {
        let mut next = chars.next();
        if next == Some('\r') {
            if chars.next() != Some('\n') {
                return Err(Error::BareCr(line));
            }
            next = Some('\n');
        }
        let end = next.is_none();
        // [zh] 末尾的换行已经交付了上一条，文件结束时别再造一条空记录。
        // [en] A final newline already closed the row. Avoid a phantom row at EOF.
        if end && fields.is_empty() && matches!(state, Start) {
            break;
        }
        match (&state, next) {
            (Quoted, None) => return Err(Error::Unclosed(first)),
            (Quoted, Some('"')) => state = AfterQuote,
            (Quoted, Some(c)) => {
                field.push(c);
                if c == '\n' {
                    line += 1;
                }
            }
            // [zh] 引号后再遇到引号才写入一个字面引号，仍在同一字段内。
            // [en] A second quote emits one literal quote and resumes the same field.
            (AfterQuote, Some('"')) => {
                field.push('"');
                state = Quoted;
            }
            (Start, Some('"')) => state = Quoted,
            (_, Some(',') | Some('\n') | None) => {
                fields.push(std::mem::take(&mut field));
                state = Start;
                if next == Some(',') {
                    continue;
                }
                let row: [String; 2] = std::mem::take(&mut fields)
                    .try_into()
                    .map_err(|_| Error::Columns(first))?;
                if row[0].is_empty() {
                    return Err(Error::MissingId(first));
                }
                rows.push(row);
                if end {
                    break;
                }
                // [zh] 一张单可能占多行。下一条的起点取决于刚读完的物理行。
                // [en] One order can span lines. Start the next record after the last physical line.
                line += 1;
                first = line;
            }
            (AfterQuote, _) | (Bare, Some('"')) => return Err(Error::BadQuote(line)),
            (_, Some(c)) => {
                field.push(c);
                state = Bare;
            }
        }
    }
    if rows.is_empty() {
        return Err(Error::Empty);
    }
    Ok(rows)
}

pub fn replace(current: &mut Manifest, text: &str) -> Result<usize, Error> {
    // [zh] 解析失败就提前返回，司机不会看到一张只有前几单的新清单。
    // [en] A parse error returns before the driver can see a partial manifest.
    *current = parse(text)?;
    Ok(current.len())
}

pub const BATCH: &str = "A,\"Gate, 2\nRing \"\"B\"\"\"\nB,\"Desk";

pub fn initial() -> Manifest {
    vec![["X".into(), "Depot".into()]]
}

@@ file src/main.rs rust
use route_notes::{BATCH, initial, replace};

fn main() {
    let mut current = initial();
    let fixed = format!("{BATCH}\"");
    for text in [BATCH, &fixed] {
        println!("{:?}", replace(&mut current, text));
        for [id, note] in &current {
            println!("{id} -> {note:?}");
        }
    }
}

@@ file tests/dispatch.rs rust
use route_notes::{BATCH, Error::*, initial, replace};

#[test]
fn repair_only_the_last_quote() {
    let mut current = initial();
    assert_eq!(replace(&mut current, BATCH), Err(Unclosed(3)));
    assert_eq!(current, [["X", "Depot"]]);
    let fixed = format!("{BATCH}\"");
    for text in [fixed.clone(), format!("{fixed}\n").replace('\n', "\r\n")] {
        assert_eq!(replace(&mut current, &text), Ok(2));
        assert_eq!(current, [["A", "Gate, 2\nRing \"B\""], ["B", "Desk"]]);
    }
}

#[test]
fn empty_notes_and_spaces_survive() {
    let mut current = initial();
    assert_eq!(replace(&mut current, "\"A\",\" \"\nB,\"\"\nC,"), Ok(3));
    assert_eq!(current, [["A", " "], ["B", ""], ["C", ""]]);
}

#[test]
fn reject_damaged_records_without_publishing_a_prefix() {
    let mut current = initial();
    for (text, error) in [
        ("", Empty),
        ("A,ok\nB", Columns(2)),
        ("A,ok\nB,x,y", Columns(2)),
        ("A,ok\n,Desk", MissingId(2)),
        ("A,ok\nB,De\"sk", BadQuote(2)),
        ("A,ok\nB,\"Desk\"x", BadQuote(2)),
        ("A,ok\nB,\"one\ntwo", Unclosed(2)),
        ("A,ok\rB,x", BareCr(1)),
    ] {
        assert_eq!(replace(&mut current, text), Err(error));
        assert_eq!(current, [["X", "Depot"]]);
    }
}
