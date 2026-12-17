---
{
  "date": "2026-12-17",
  "track": "be",
  "revision": 5,
  "types": [
    "工程难题",
    "工程实现"
  ],
  "tags": [
    "Rust",
    "IoSlice",
    "I/O"
  ],
  "sources": [
    {
      "title": "Rust 1.98.0",
      "url": "https://blog.rust-lang.org/2026/08/20/Rust-1.98.0/",
      "date": "2026-08-20",
      "accessed": "2026-12-17",
      "status": "stable"
    },
    {
      "title": "Write::write_vectored",
      "url": "https://doc.rust-lang.org/std/io/trait.Write.html#method.write_vectored",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "stable"
    },
    {
      "title": "IoSlice::advance_slices",
      "url": "https://doc.rust-lang.org/std/io/struct.IoSlice.html#method.advance_slices",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "stable"
    }
  ],
  "zh": {
    "title": "分片写入受阻后如何续传",
    "summary": "连接只写入了部分数据就阻塞，从头重发会让接收方收到重复字节。用 Rust 实现可重试的 send，依次发送报头“3:”、空切片和正文“abc”。\n\n写端接收 3 个字节后返回 WouldBlock，此时只写入了“3:a”。\n重试前，待写数据只剩“bc”。\n重试后，接收方恰好收到“3:abc”，待写数据为空。",
    "focus": "写入游标跨切片推进。",
    "result": "首次写入 3:a，续写后得到 3:abc。",
    "reason": "仅在原生 Rust 工具链中运行。"
  },
  "en": {
    "title": "Resuming a blocked vectored write",
    "summary": "If a connection blocks partway through a write, retrying from the start duplicates bytes. Implement a retryable send in Rust that writes the header “3:”, an empty slice and the body “abc” in order.\n\nThe sink accepts 3 bytes, then returns WouldBlock with only “3:a” written.\nBefore the retry, only “bc” remains to be sent.\nAfter the retry, the receiver has exactly “3:abc” and no bytes remain pending.",
    "focus": "Advance the cursor across slice boundaries.",
    "result": "The first write yields 3:a. Resuming yields 3:abc.",
    "reason": "Requires a native Rust toolchain."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0",
  "checks": [],
  "output": "3:abc",
  "excerpts": {
    "src/lib.rs:4-14": "7af64a1d263756d1"
  }
}
---
@@ zh solution
### 代码
{{code:src/lib.rs:4-14}}

@@ en solution
### Code
{{code:src/lib.rs:4-14}}

@@ file src/main.rs rust
use scatter_write::send;
use std::io::{self, IoSlice};
fn main() -> io::Result<()> {
    let mut frame = [IoSlice::new(b"3:"), IoSlice::new(b"abc")];
    let mut wire = Vec::new();
    send(&mut wire, &mut &mut frame[..])?;
    println!("{}", String::from_utf8(wire).unwrap());
    Ok(())
}

@@ file src/lib.rs rust
use std::io::{self, ErrorKind, IoSlice, Write};

pub fn send(out: &mut impl Write, parts: &mut &mut [IoSlice<'_>]) -> io::Result<()> {
    // [zh] 跳过开头的空切片，避免把空输入当成写入失败。
    // [en] Skip empty slices before checking for a stalled write.
    IoSlice::advance_slices(parts, 0);
    while !parts.is_empty() {
        match out.write_vectored(parts) {
            Ok(0) => return Err(ErrorKind::WriteZero.into()),
            // [zh] 只推进已写字节，重试可能从某个切片中间开始。
            // [en] Advance by bytes written. A retry can start mid-slice.
            Ok(n) => IoSlice::advance_slices(parts, n),
            Err(e) if e.kind() == ErrorKind::Interrupted => continue,
            Err(e) => return Err(e),
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Sink {
        wire: Vec<u8>,
        block: bool,
    }
    impl Write for Sink {
        fn write(&mut self, b: &[u8]) -> io::Result<usize> {
            self.wire.write(b)
        }
        fn flush(&mut self) -> io::Result<()> {
            Ok(())
        }
        fn write_vectored(&mut self, parts: &[IoSlice<'_>]) -> io::Result<usize> {
            if self.block {
                self.block = false;
                return Err(ErrorKind::WouldBlock.into());
            }
            self.block = true;
            let bytes = parts.iter().flat_map(|p| p.iter()).take(3);
            let start = self.wire.len();
            self.wire.extend(bytes);
            Ok(self.wire.len() - start)
        }
    }

    #[test]
    fn resume_after_backpressure() {
        let mut storage = [IoSlice::new(b"3:"), IoSlice::new(b""), IoSlice::new(b"abc")];
        let mut parts = &mut storage[..];
        let mut out = Sink {
            wire: vec![],
            block: false,
        };
        assert_eq!(
            send(&mut out, &mut parts).unwrap_err().kind(),
            ErrorKind::WouldBlock
        );
        assert_eq!(out.wire, b"3:a");
        assert_eq!(&*parts[0], b"bc");
        send(&mut out, &mut parts).unwrap();
        assert_eq!(out.wire, b"3:abc");
        assert!(parts.is_empty());
    }

    #[test]
    fn zero_progress_with_and_without_data() {
        let mut out = &mut [][..];
        let mut empty = [IoSlice::new(b"")];
        send(&mut out, &mut &mut empty[..]).unwrap();
        let mut data = [IoSlice::new(b"x")];
        assert_eq!(
            send(&mut out, &mut &mut data[..]).unwrap_err().kind(),
            ErrorKind::WriteZero
        );
    }
}
