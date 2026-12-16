---
{
  "date": "2026-12-17",
  "track": "be",
  "revision": 1,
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
    "title": "一次 write_vectored 只写了半帧，重试从哪里开始？",
    "summary": "报头和正文分开存放时，字节计数可能停在第二个切片中间。保留剩余切片的位置，避免重试重复发送。",
    "focus": "把确认写入的字节数转为可继续使用的切片视图，区分零进度和可重试中断。",
    "result": "限制每次最多写入 3 字节时，第一次已经进入正文，第二次写完余下的 2 字节。输出恰好是 3:abc。",
    "reason": "以原生 Rust 的 Write 契约和受控写端验证边界，网页中没有同一执行器。"
  },
  "en": {
    "title": "How do you resume a partial vectored write?",
    "summary": "A short write can land inside the payload after consuming a separate header. Preserve the remaining view across retries.",
    "focus": "Convert the acknowledged byte count into a slice cursor and distinguish zero progress from an interruption.",
    "result": "With writes capped at 3 bytes the first call reaches the body. The next one writes the final 2 bytes. The output is exactly 3:abc.",
    "reason": "The native Rust Write contract is exercised with a controlled sink. The page cannot run that test harness."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0",
  "checks": [],
  "output": "3:abc",
  "excerpts": {
    "src/lib.rs:3-14": "a2b1508e6ec9ee3f",
    "src/lib.rs:31-40": "16c250bc1aca247e",
    "src/lib.rs:52-60": "06898d8cfdf87e2d",
    "src/main.rs:3-8": "435b96e8ee1f4358"
  }
}
---
@@ zh intro
### 五个字节的帧

Rust 1.98 引入了整数到缓冲区的格式化接口。把长度字段写进小缓冲区、正文继续借用原来的字节，接下来的问题是怎样可靠地发出这两段。这里把报头固定为 `3:`，将格式化逻辑排除在实验之外，所有发送代码都在 Rust 1.96.0 上运行。

{{code:src/main.rs:3-8}}

正文是 `abc`。把两个 `IoSlice` 交给一次 `write_vectored`，允许对方先接受 3 个字节。现在对方已经知道长度，也已经收到正文开头的 a。若遇到暂时无法继续写入的情况，重试时必须恰好从 b 开始。

@@ zh mechanism
### 哪个状态要跨过一次函数返回

实现者容易保存一个“下一段编号”。它只能描述报头与正文之间的边界，表示不了正文已经发送了多少。也可以保存总偏移，但每次重试都需要重新定位。这里让标准库调整切片视图，保持一条不变量，调用者持有的视图始终指向尚未被接收的字节。

最里面的 `IoSlice` 描述一段借用数据。`&mut [IoSlice]` 允许缩短首个部分发送的描述符。再包一层可变引用，发送函数才能更新调用者持有的视图起点。对底层正文没有写操作。

@@ zh implementation
### 把成功、中断和无进展分开

{{code:src/lib.rs:3-14}}

先前进 0 字节，可以跳过开头的空切片。只剩空切片时直接成功。如果仍有字节，写端却返回 `Ok(0)`，继续原样重试可能空转。此时返回 `WriteZero`。

当一次调用报告写入 n 字节，马上收缩视图。遇到 `Interrupted` 只重试当前视图，其他错误交回调用者。这里把 `WouldBlock` 也交回去，让拥有事件循环的一层决定什么时候再试。生产实现还应考虑连续中断时的截止时间。

@@ zh proof
### 为何测试里要插一段空切片

{{code:src/lib.rs:31-40}}

这个写端先最多接受 3 字节，下一个调用返回 `WouldBlock`，然后恢复。夹在报头和正文之间的空切片确保游标既能跨段，又能跳过空段。普通的向量写入往往一次成功，未必能覆盖这种路径。

{{code:src/lib.rs:52-60}}

在 `cargo test --locked --offline` 中，第一次函数返回时单独检查已经输出的 `3:a` 和仍然持有的 `bc`。第二次从保留的视图恢复，最终输出 `3:abc`，视图为空。还有一项测试对比全空输入与有输入但写端容量为零的情况。

@@ zh limits
### 写端接收和对端处理之间还有距离

这段代码保证的是按 `Write` 契约推进。直接运行 `cargo run --locked --offline` 只检查正常的内存写入路径。无论标准库如何组织底层写操作，写端接受字节都不能证明远端处理了业务消息。连接中断后的重放还需要消息标识或协议级确认。

@@ en intro
### A five-byte frame

Rust 1.98 introduced buffered integer formatting. After placing a length in a small buffer while borrowing an existing payload, the next concern is how to write both reliably. Fix the header to `3:` here to isolate the sending logic. All code runs on Rust 1.96.0.

{{code:src/main.rs:3-8}}

The payload is `abc`. A single `write_vectored` with two `IoSlice` values may accept just 3 bytes. The sink now has the length and the first body byte, a. If progress pauses, the next write must start precisely at b.

@@ en mechanism
### What survives a return?

A next-slice index represents the header boundary but cannot describe partial progress in the body. A total offset works at the cost of locating the active segment again. Let the standard library adjust a view over the slices instead. Keep one invariant. The caller's view always names the bytes still waiting to be accepted.

An `IoSlice` describes borrowed data. A `&mut [IoSlice]` lets the function shorten a partially written descriptor. The outer mutable reference lets it move the start of the caller's view. The payload itself remains unchanged.

@@ en implementation
### Progress, interruption and a zero return

{{code:src/lib.rs:3-14}}

Advancing by 0 first skips leading empty slices. If only empty slices remain, the operation succeeds immediately. With pending data, retrying `Ok(0)` forever could spin. Report `WriteZero` in that case.

When a call reports n bytes accepted, shrink the view immediately. Retry the current view on `Interrupted`. Return other errors to the caller, including `WouldBlock`, so the layer owning the event loop decides when to resume. A production policy can also impose a deadline for repeated interruptions.

@@ en proof
### Why include an empty slice in the test?

{{code:src/lib.rs:31-40}}

The sink accepts at most 3 bytes, returns `WouldBlock` on the next call and then recovers. An empty segment between header and body checks both crossing a boundary and skipping empty descriptors. A plain vector sink might accept everything in a single write and miss this path.

{{code:src/lib.rs:52-60}}

In `cargo test --locked --offline`, check the accepted prefix `3:a` and the remaining `bc` separately after the first return. Resume from that view. The final output must be `3:abc` and the view must be empty. Another test distinguishes all-empty input from pending input offered to a zero-capacity writer.

@@ en limits
### Sink acceptance and remote processing

This code tracks progress under the `Write` contract. Running `cargo run --locked --offline` only checks the ordinary in-memory path. However the standard library organizes its system calls, acceptance by a writer cannot establish that a remote peer processed a message. Replay across a broken connection still needs a message identity or protocol-level acknowledgement.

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
    IoSlice::advance_slices(parts, 0);
    while !parts.is_empty() {
        match out.write_vectored(parts) {
            Ok(0) => return Err(ErrorKind::WriteZero.into()),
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
