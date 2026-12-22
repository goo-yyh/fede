---
{
  "date": "2026-12-23",
  "track": "be",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Rust",
    "HTTP Range",
    "Byte slices",
    "Content-Range"
  ],
  "sources": [
    {
      "title": "RustFS #10723 · fix(swift): return 416 for unsatisfiable Range requests",
      "url": "https://github.com/rustfs/rustfs/pull/10723",
      "date": "2026-12-20",
      "accessed": "2026-12-22",
      "status": "Merged December 20 UTC. The final Swift GET patch distinguishes ignored, unsatisfiable and satisfied ranges. This independent single-range model uses a byte slice, decimal string ordering and sample audio bytes. It ignores multi-range and malformed input and chooses 416 for any valid single range on an empty slice."
    },
    {
      "title": "RFC 9110 · Byte ranges and Range",
      "url": "https://www.rfc-editor.org/rfc/rfc9110.html#section-14.1.2",
      "date": "2022-06-06",
      "accessed": "2026-12-22",
      "status": "Byte offsets start at zero and include the last position. Large decimal offsets must be handled without conversion overflow. Published June 2022."
    }
  ],
  "zh": {
    "title": "续传从文件末尾开始，还要发整份录音吗？",
    "summary": "播放器续传录音时会把收到的片段接在本地文件后面。请用 Rust 处理下载请求，让播放器能分清还有一段、已经读完和服务器返回整份录音这三种情况。\n用 ABCDEFGHIJ 模拟一份 10 字节的录音，位置从 0 开始，结束位置也算在内。依次发送四个独立请求，Range 分别为 bytes=10-、bytes=7-99、items=7- 和 bytes=-3。\n\n起点 10 已到文件末尾，返回 416 和 Content-Range 值 bytes */10，正文为空。\n从 7 读到 99 时，返回 206 和 bytes 7-9/10，正文只有 HIJ。\n不支持 items 单位，忽略该请求头，返回 200 和完整的 ABCDEFGHIJ，不带 Content-Range。最后请求末尾 3 字节，仍返回 206、bytes 7-9/10 和 HIJ。",
    "focus": "区分忽略范围与合法范围无交集。用十进制串判断倒序，把闭区间和后缀统一为可借用的半开切片。",
    "result": "四次响应依次为 416、206、200、206，正文长度依次为 0、3、10、3 字节。",
    "reason": "本机原生 Rust 只模拟内存中单个范围的响应，输出状态、范围、正文长度和内容。未启动网络服务，未测试真实音频、条件请求或多段传输。"
  },
  "en": {
    "title": "Should a resume request at EOF return the whole recording?",
    "summary": "A player appends downloaded fragments to its local recording. Use Rust to help it distinguish a new fragment, the end of the file and a complete replacement.\nUse ABCDEFGHIJ as a 10-byte recording with zero-based positions and inclusive ends. Send four independent requests with Range values bytes=10-, bytes=7-99, items=7- and bytes=-3 in order.\n\nStarting at 10 reaches the end of the file. Return 416 with a Content-Range of bytes */10 and an empty body.\nReading from 7 through 99 returns 206 with bytes 7-9/10 and just HIJ.\nIgnore the unsupported items unit and return 200 with all of ABCDEFGHIJ and no Content-Range. Asking for the last 3 bytes again gives 206, bytes 7-9/10 and HIJ.",
    "focus": "Separate ignored ranges from valid ranges with no overlap. Check reversed decimal endpoints before mapping inclusive and suffix ranges to borrowed half-open slices.",
    "result": "The four statuses are 416, 206, 200 and 206. The corresponding bodies contain 0, 3, 10 and 3 bytes.",
    "reason": "Native Rust models a single range in memory and prints status, range, body length and content. No network server, real audio, conditional requests or multipart transfers were tested."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "bytes=10- -> 416 | bytes */10 | 0 | \"\"\nbytes=7-99 -> 206 | bytes 7-9/10 | 3 | \"HIJ\"\nitems=7- -> 200 | - | 10 | \"ABCDEFGHIJ\"\nbytes=-3 -> 206 | bytes 7-9/10 | 3 | \"HIJ\"",
  "excerpts": {
    "src/lib.rs:1-91": "dbf7b532007faf0b",
    "src/main.rs:1-15": "5378bbf94dc9cd71",
    "tests/download.rs:1-59": "01c7809650158413"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:1-91}}
{{code:src/main.rs:1-15}}
{{code:tests/download.rs:1-59}}

@@ en solution
### Code
{{code:src/lib.rs:1-91}}
{{code:src/main.rs:1-15}}
{{code:tests/download.rs:1-59}}

@@ file src/lib.rs rust
use std::ops::Range;

enum Selection {
    Full,
    Missing,
    Part(Range<usize>),
}

fn digits(value: &str) -> Option<&str> {
    if value.is_empty() || !value.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    let trimmed = value.trim_start_matches('0');
    Some(if trimmed.is_empty() { "0" } else { trimmed })
}

// [zh] 输入已是十进制数字。超出机器字长的值一定大于切片长度，先封顶再裁剪。
// [en] Only decimal digits reach here. Values too large for usize exceed any slice length, so saturate before clipping.
fn bounded(number: &str) -> usize {
    number.parse().unwrap_or(usize::MAX)
}

fn select(header: &str, len: usize) -> Option<Selection> {
    let (unit, spec) = header.trim().split_once('=')?;
    if !unit.eq_ignore_ascii_case("bytes") || spec.contains(',') {
        return None;
    }
    let (first, last) = spec.split_once('-')?;
    if first.is_empty() {
        let count = bounded(digits(last)?);
        return Some(if count == 0 || len == 0 {
            Selection::Missing
        } else {
            Selection::Part(len.saturating_sub(count)..len)
        });
    }

    let start = digits(first)?;
    let stop = if last.is_empty() {
        len
    } else {
        let end = digits(last)?;
        // [zh] 先用去掉前导零的十进制串判断倒序。两个越界的大数截断后可能看上去相等。
        // [en] Check order on normalized decimal strings first. Two huge offsets may look equal after saturation.
        if (end.len(), end) < (start.len(), start) {
            return None;
        }
        // [zh] 请求包含末字节，切片不含右端点。先限制末位，再加一。
        // [en] The request includes its last byte, the slice excludes its end. Cap the last position before adding one.
        bounded(end).min(len.saturating_sub(1)) + 1
    };
    let start = bounded(start);
    Some(if start >= len {
        Selection::Missing
    } else {
        Selection::Part(start..stop)
    })
}

#[derive(Debug, PartialEq, Eq)]
pub struct Reply<'a> {
    pub status: u16,
    pub content_range: Option<String>,
    pub body: &'a [u8],
}

pub fn get<'a>(data: &'a [u8], header: Option<&str>) -> Reply<'a> {
    let len = data.len();
    // [zh] 请求头缺失或被忽略时回整份。合法范围没有交集时，下载器需要长度来校正进度。
    // [en] Fall back to the full file only for absent or ignored headers. A valid range with no match needs the size for recovery.
    match header
        .and_then(|s| select(s, len))
        .unwrap_or(Selection::Full)
    {
        Selection::Full => Reply {
            status: 200,
            content_range: None,
            body: data,
        },
        Selection::Missing => Reply {
            status: 416,
            content_range: Some(format!("bytes */{len}")),
            body: &[],
        },
        Selection::Part(span) => Reply {
            status: 206,
            content_range: Some(format!("bytes {}-{}/{len}", span.start, span.end - 1)),
            body: &data[span],
        },
    }
}

@@ file src/main.rs rust
use clip_range::get;

fn main() {
    let audio = b"ABCDEFGHIJ";
    for header in ["bytes=10-", "bytes=7-99", "items=7-", "bytes=-3"] {
        let reply = get(audio, Some(header));
        println!(
            "{header} -> {} | {} | {} | {:?}",
            reply.status,
            reply.content_range.as_deref().unwrap_or("-"),
            reply.body.len(),
            std::str::from_utf8(reply.body).unwrap()
        );
    }
}

@@ file tests/download.rs rust
use clip_range::get;

const AUDIO: &[u8] = b"ABCDEFGHIJ";

fn check(header: &str, status: u16, range: Option<&str>, body: &[u8]) {
    let reply = get(AUDIO, Some(header));
    assert_eq!(
        (reply.status, reply.content_range.as_deref(), reply.body),
        (status, range, body),
        "{header}"
    );
}

#[test]
fn resume_then_read_tail() {
    check("bytes=10-", 416, Some("bytes */10"), b"");
    check("bytes=7-99", 206, Some("bytes 7-9/10"), b"HIJ");
    check("items=7-", 200, None, AUDIO);
    check("bytes=-3", 206, Some("bytes 7-9/10"), b"HIJ");
}

#[test]
fn ignore_only_unsupported_or_invalid_specs() {
    assert_eq!(get(AUDIO, None).body, AUDIO);
    for header in [
        "bytes=7-2",
        "bytes=0-2,5-7",
        "bytes=-",
        "bytes=+1-4",
        "bytes=11-x",
        "bytes=999999999999999999999-888888888888888888888",
    ] {
        check(header, 200, None, AUDIO);
    }
    for header in ["bytes=-0", "bytes=11-20", "bytes=999999999999999999999-"] {
        check(header, 416, Some("bytes */10"), b"");
    }
    assert_eq!(get(&[], Some("bytes=0-")).status, 416);
}

#[test]
fn clip_without_wrapping() {
    check("Bytes=009-0009", 206, Some("bytes 9-9/10"), b"J");
    check(
        "bytes=7-999999999999999999999",
        206,
        Some("bytes 7-9/10"),
        b"HIJ",
    );
    check(
        "bytes=-999999999999999999999",
        206,
        Some("bytes 0-9/10"),
        AUDIO,
    );
    check("bytes=8-", 206, Some("bytes 8-9/10"), b"IJ");
    check("bytes=1-2", 206, Some("bytes 1-2/10"), b"BC");
    check("bytes=1-3", 206, Some("bytes 1-3/10"), b"BCD");
}
