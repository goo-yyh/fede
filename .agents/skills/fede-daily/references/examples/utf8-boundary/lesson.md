---
{
  "date": "2026-12-17",
  "track": "be",
  "revision": 1,
  "types": [
    "工程难题",
    "底层原理"
  ],
  "tags": [
    "Rust",
    "UTF-8",
    "Streaming"
  ],
  "sources": [
    {
      "title": "Rust 1.99.0",
      "url": "https://blog.rust-lang.org/2026/10/01/Rust-1.99.0/",
      "date": "2026-10-01",
      "accessed": "2026-12-17",
      "status": "stable"
    },
    {
      "title": "Utf8Error::error_len",
      "url": "https://doc.rust-lang.org/std/str/struct.Utf8Error.html#method.error_len",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "stable"
    },
    {
      "title": "Utf8Error::valid_up_to",
      "url": "https://doc.rust-lang.org/std/str/struct.Utf8Error.html#method.valid_up_to",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "stable"
    }
  ],
  "zh": {
    "title": "一个字符拆成两段，为什么日志出现了三个替换符？",
    "summary": "对每个字节块单独做有损转换，可能把完全合法的 UTF-8 也记为错误。让解码器学会等下一块。",
    "focus": "从 Utf8Error 区分已确定的非法序列和仍有机会补全的尾部。",
    "result": "逐块有损转换得到 3 个替换符，保留尾部后正确还原“界”。真正的非法字节和截断的结尾各产生 1 个替换符。",
    "reason": "按原生 Rust 标准库验证流式解码及所有分块组合，页面未提供等价的编译运行环境。"
  },
  "en": {
    "title": "Why did one split character turn into three replacement marks?",
    "summary": "Decoding each chunk independently can damage valid UTF-8. A stateful decoder waits for the next chunk.",
    "focus": "Use Utf8Error to tell a confirmed invalid sequence from a suffix which can still be completed.",
    "result": "Independent decoding produced 3 replacement marks. Carrying the suffix recovered 界. A genuine invalid byte and an incomplete ending each produced 1 replacement.",
    "reason": "The decoder and partition tests were verified with native Rust. An equivalent browser toolchain is unavailable."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0",
  "checks": [],
  "output": "replacements=3 stream=界",
  "excerpts": {
    "src/lib.rs:18-31": "021a720ccfd3a57b",
    "src/lib.rs:34-39": "553bad7a1f3e610d",
    "src/lib.rs:46-61": "88716aef5b204086",
    "src/main.rs:3-13": "60c3fb6ae027f166"
  }
}
---
@@ zh intro
### 把合法字符读坏的最小输入

Rust 1.99 为已有所有权的字节向量增加了有损 UTF-8 转换入口。审查日志接收端时，很容易先考虑能否复用缓冲区。这里更早的决定就会改变结果，一次转换到底接收完整记录，还是一次读取返回的字节块？

本文的兼容实现仅用 Rust 1.96.0 已有的 API。汉字“界”的 UTF-8 编码为 `E7 95 8C`。第一块只有 `E7`，第二块是 `95 8C`。逐块转换时，第一块看起来像不完整的结尾，第二块开头的两个续字节又分别被判定为非法。拼接之后得到三个替换符，原始字节其实完全合法。

{{code:src/main.rs:3-13}}

@@ zh mechanism
### 错误本身带着恢复信息

`valid_up_to()` 给出本次输入中已经能确定有效的前缀长度。把这段文字交付后，仍要检查 `error_len()`。它返回 `Some(n)` 时，有一段已知非法的字节，可以发出一个替换符并前进 n 字节。返回 `None` 时，错误发生在可能被下一块补全的结尾。

把这两种情况压成一个布尔值会产生两种风险。遇到错误就消耗一个字节，可能把同一个无效序列拆成多个错误。遇到错误就等待，则可能在已经确认非法的输入上永远无法前进。

@@ zh implementation
### 一个游标和两个缓冲区

{{code:src/lib.rs:18-31}}

`cursor` 表示本轮已交付或已明确丢弃的字节数。循环对剩余切片调用 `from_utf8`，按成功、确认非法、等待补全三种路径推进。不要把相对当前切片的 `valid_up_to` 当成整个缓冲区的绝对偏移。

循环结束后统一移除已经处理的前缀。这避免了每遇到一个坏字节都移动剩余数据。UTF-8 标量值最多占 4 字节，因此在完整处理一块后，待补全尾部至多 3 字节。该上界描述的是长度，向量之前扩展过的容量仍可能很大。

{{code:src/lib.rs:34-39}}

只有明确收到输入结束的信号时，等待补全才失去意义。`finish` 消费解码器，让这段残留只产生一次替换。一次空块可以出现在传输途中，不能把它当成终止信号。

@@ zh proof
### 对所有切法跑同一条断言

{{code:src/lib.rs:46-61}}

测试向量里同时含有 ASCII、合法的多字节字符、已知非法的 `FF` 和不完整的末尾。8 个字节之间有 7 个间隔。在每个间隔独立决定是否切开，得到 128 种输入。用整段转换作参照，要求所有切法的最终结果都相同。

单测还让一个看似能继续的序列遇到感叹号。错误恢复必须保留这个合法的后继字符。只检查替换符数量，很容易漏掉错误吞字节的实现。执行 `cargo test --locked --offline` 检查这两组条件，`cargo run --locked --offline` 查看最小输入的对照。

@@ zh limits
### 把结论限制在文本展示

有损恢复适合希望尽量显示内容的诊断界面。需要还原原始字节的系统应保留原文和错误偏移。本例为了断言方便，累积了全部输出，也复制了输入块。真正的长连接可以将有效前缀分批交给下游并限制缓冲容量，分块一致性测试仍然适用。

@@ en intro
### A valid character turned into three errors

Rust 1.99 adds lossy UTF-8 conversion for an owned byte vector. A log collector might first look at buffer reuse. An earlier decision affects correctness itself. Does each conversion receive a complete record or a block returned by a single read?

The compatible implementation below uses APIs available in Rust 1.96.0. The UTF-8 encoding of 界 is `E7 95 8C`. Give the first call `E7` and the second `95 8C`. The first appears to end with an incomplete sequence. Each continuation byte at the start of the next call is invalid on its own. Concatenation produces three replacement marks for a perfectly valid character.

{{code:src/main.rs:3-13}}

@@ en mechanism
### Recover information from the error

`valid_up_to()` gives the length of the known valid prefix of this input. Deliver that text, then inspect `error_len()`. With `Some(n)` the decoder knows which bytes are invalid. Emit one replacement and advance by n. With `None` the suffix may still be completed by the next block.

Collapsing these cases into a single flag creates two distinct risks. Consuming a byte on every error can split one malformed unit into multiple errors. Waiting on every error can prevent progress forever on data already known to be invalid.

@@ en implementation
### One cursor and two buffers

{{code:src/lib.rs:18-31}}

The cursor counts bytes already delivered or deliberately discarded in this pass. Run `from_utf8` on the remaining slice. Success, definite failure and an incomplete ending each have their own transition. The offset from `valid_up_to` is relative to this slice, so add it to the cursor.

Remove the consumed prefix once at the end. This avoids moving the remaining data on every invalid byte. A Unicode scalar takes at most 4 UTF-8 bytes. After a block has been processed, an incomplete suffix can therefore hold at most 3 bytes. That bound applies to length. The vector may retain much more capacity from earlier growth.

{{code:src/lib.rs:34-39}}

Only an explicit end signal makes further waiting pointless. Consuming the decoder in `finish` converts a remaining prefix exactly once. Empty blocks may occur midstream and do not imply completion.

@@ en proof
### One assertion for every partition

{{code:src/lib.rs:46-61}}

The test vector combines ASCII, a legal multibyte character, an invalid `FF` byte and a truncated ending. The 8 bytes have 7 gaps. Choosing independently whether to cut at each gap gives 128 partitions. Every final result must match decoding the complete buffer in one call.

Another test follows an incomplete sequence with an exclamation mark. Recovery must preserve that valid successor. Merely counting replacement marks could miss a decoder that swallows a byte. Run `cargo test --locked --offline` for both checks and `cargo run --locked --offline` for the small comparison.

@@ en limits
### Keep this policy at the display boundary

Lossy recovery suits diagnostic text. Systems that require exact reconstruction should retain the bytes and error offsets. This implementation copies each block and accumulates all output for simple assertions. A long-running connection can deliver valid prefixes incrementally and limit retained capacity while keeping the same partition tests.

@@ file src/main.rs rust
use utf8_boundary::Decoder;
fn main() {
    let parts: &[&[u8]] = &[&[0xe7], &[0x95, 0x8c]];
    let naive = parts
        .iter()
        .map(|b| String::from_utf8_lossy(b))
        .collect::<String>();
    let mut decoder = Decoder::default();
    for part in parts {
        decoder.push(part);
    }
    let errors = naive.matches('\u{fffd}').count();
    println!("replacements={errors} stream={}", decoder.finish());
}

@@ file src/lib.rs rust
#[derive(Default)]
pub struct Decoder {
    tail: Vec<u8>,
    text: String,
}

impl Decoder {
    pub fn push(&mut self, block: &[u8]) {
        self.tail.extend_from_slice(block);
        let mut cursor = 0;
        while cursor < self.tail.len() {
            let next = &self.tail[cursor..];
            match std::str::from_utf8(next) {
                Ok(valid) => {
                    self.text.push_str(valid);
                    cursor = self.tail.len();
                }
                Err(err) => {
                    let valid = &next[..err.valid_up_to()];
                    self.text.push_str(std::str::from_utf8(valid).unwrap());
                    cursor += valid.len();
                    let Some(size) = err.error_len() else {
                        break;
                    };
                    self.text.push('\u{fffd}');
                    cursor += size;
                }
            }
        }
        self.tail.drain(..cursor);
        debug_assert!(self.tail.len() <= 3);
    }

    pub fn finish(mut self) -> String {
        if !self.tail.is_empty() {
            self.text.push('\u{fffd}');
        }
        self.text
    }
}

#[cfg(test)]
mod tests {
    use super::Decoder;
    #[test]
    fn every_partition_matches_the_whole_buffer() {
        let bytes = b"A\xe7\x95\x8c\xffB\xf0\x9f";
        let expected = String::from_utf8_lossy(bytes);
        assert_eq!(expected, "A界\u{fffd}B\u{fffd}");
        for mask in 0..(1 << (bytes.len() - 1)) {
            let mut d = Decoder::default();
            let mut start = 0;
            for at in 1..bytes.len() {
                if mask & (1 << (at - 1)) != 0 {
                    d.push(&bytes[start..at]);
                    start = at;
                }
            }
            d.push(&bytes[start..]);
            assert_eq!(d.finish(), expected, "mask={mask}");
        }
    }
    #[test]
    fn malformed_continuation_keeps_the_following_ascii() {
        let mut d = Decoder::default();
        d.push(&[0xf0, 0x9f]);
        d.push(&[]);
        d.push(b"!");
        assert_eq!(d.finish(), "\u{fffd}!");
    }
}
