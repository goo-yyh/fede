---
{
  "date": "2026-12-17",
  "track": "be",
  "revision": 5,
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
    "title": "跨块解码 UTF-8 字节流",
    "summary": "当“界”的 UTF-8 字节分两次到达时，单独解码每块会把一个完整的字变成多个替换字符。用 Rust 实现增量解码器，逐块接收数据，在流结束时输出字符串。\n\n“界”的字节分两次到达时，仍能解码出完整的“界”。\n样例中的非法字节和未收齐的末尾字符各产生 1 个替换字符。\n对同一组 8 字节的全部 128 种分块方式，输出都与整段有损解码一致。",
    "focus": "区分非法字节与未收齐的尾部。",
    "result": "128 种分块方式均与整段解码一致。",
    "reason": "仅在原生 Rust 工具链中运行。"
  },
  "en": {
    "title": "Decoding UTF-8 across chunk boundaries",
    "summary": "When the UTF-8 bytes of “界” arrive in two chunks, decoding each chunk separately turns a valid character into several replacement characters. Implement a Rust decoder that processes each chunk as it arrives and returns the text when the stream ends.\n\nWhen the bytes of “界” arrive in two chunks, the decoder returns “界” intact.\nThe sample’s invalid byte and truncated final character each produce 1 replacement character.\nAll 128 partitions of the same 8 bytes match lossy decoding of the whole buffer.",
    "focus": "Distinguish invalid bytes from an incomplete suffix.",
    "result": "All 128 partitions match whole-buffer decoding.",
    "reason": "Requires a native Rust toolchain."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0",
  "checks": [],
  "output": "replacements=3 stream=界",
  "excerpts": {
    "src/lib.rs:19-28": "9b9c770db7948a3f",
    "src/lib.rs:36-43": "34f4745f4488b493"
  }
}
---
@@ zh solution
### 代码
{{code:src/lib.rs:19-28}}
{{code:src/lib.rs:36-43}}

@@ en solution
### Code
{{code:src/lib.rs:19-28}}
{{code:src/lib.rs:36-43}}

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
                    // [zh] 长度缺失时，先保留可能跨块的尾部。
                    // [en] None leaves the suffix for the next chunk.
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
        // [zh] 流已结束，残缺尾部只替换一次。
        // [en] At EOF, replace the truncated suffix once.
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
