---
{
  "date": "2026-12-17",
  "track": "be",
  "revision": 4,
  "types": [
    "工程实现",
    "工程难题"
  ],
  "tags": [
    "Rust",
    "I/O",
    "Backup"
  ],
  "sources": [
    {
      "title": "ClickHouse WAL-RUS · Fix backup and WAL handling for 0.8.0",
      "url": "https://github.com/ClickHouse/wal-rus/commit/06e9222c1371dab25294a8a43b58853fdddce227",
      "date": "2026-12-16",
      "accessed": "2026-12-17",
      "status": "Committed to main",
      "version": "0.8.0 (06e9222)"
    },
    {
      "title": "Rust · File::create_new",
      "url": "https://doc.rust-lang.org/std/fs/struct.File.html#method.create_new",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "Stable"
    },
    {
      "title": "Rust · fs::hard_link",
      "url": "https://doc.rust-lang.org/std/fs/fn.hard_link.html",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "Stable"
    }
  ],
  "zh": {
    "title": "防止同名备份互相覆盖",
    "summary": "两个任务同时备份订单，可能互相覆盖。用 Rust 保存本地备份，只有写入的字节数符合预期，目录里才能出现 orders.bak。\n\n首个任务写入期间，同名请求返回 AlreadyExists。\n应收 4 字节却只收到 2 字节时，目录恢复为空。\n重试写入 ABCD 后，后续同名请求无法改写它。",
    "focus": "独占备份名，在写入完成后发布，防止其他程序在占名后新建的文件被覆盖。",
    "result": "同名请求返回 AlreadyExists。仅收到 2 个字节时未生成备份，重试后 4 字节的 ABCD 保持不变。",
    "reason": "需原生 Rust 和支持硬链接的本地文件系统。本题在受控目录内验证正常返回和写入错误，未模拟断电、进程强杀或对象存储。"
  },
  "en": {
    "title": "Prevent backup name collisions",
    "summary": "Two jobs can overwrite the same backup. Use Rust to publish orders.bak only at its expected size.\n\nA rival gets AlreadyExists during the first write.\nReceiving only 2 of 4 bytes leaves the directory empty.\nAfter a retry saves ABCD, later requests cannot overwrite it.",
    "focus": "Claim a backup name exclusively and publish the completed file without overwriting a target created after the claim.",
    "result": "The rival gets AlreadyExists. A 2-byte input leaves no backup. The 4 bytes ABCD survive later attempts after the retry.",
    "reason": "Requires native Rust and a local filesystem with hard links. Tests cover normal returns and write errors in a controlled directory. Power loss, forced termination and object storage are outside the example."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "rival -> AlreadyExists\nshort -> InvalidData\npublished -> false\nlater -> AlreadyExists\nsaved -> ABCD",
  "excerpts": {
    "src/backup.rs:18-43": "78ed5a993eff9a86",
    "src/backup.rs:46-54": "467f5d4be9ec4b8f",
    "src/main.rs:9-36": "96abbef364c7749e",
    "src/tests.rs:36-49": "d15571d7413c53f3"
  }
}
---

@@ zh solution
### 代码
{{code:src/backup.rs:18-43}}
{{code:src/backup.rs:46-54}}
{{code:src/main.rs:9-36}}
{{code:src/tests.rs:36-49}}

@@ en solution
### Code
{{code:src/backup.rs:18-43}}
{{code:src/backup.rs:46-54}}
{{code:src/main.rs:9-36}}
{{code:src/tests.rs:36-49}}

@@ file src/backup.rs rust
use std::fs::{self, File};
use std::io::{self, ErrorKind, Read};
use std::path::{Path, PathBuf};

#[derive(Debug)]
pub struct Backup {
    file: File,
    part: PathBuf,
    target: PathBuf,
}

impl Backup {
    pub fn reserve(dir: &Path, name: &str) -> io::Result<Self> {
        if name.is_empty() || !name.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-') {
            return Err(ErrorKind::InvalidInput.into());
        }

        // [zh] 创建临时文件即占名。只有创建成功的一方才负责清理。
        // [en] Creating the file claims the name. Only its creator may clean it up.
        let part = dir.join(format!("{name}.part"));
        let slot = Self {
            file: File::create_new(&part)?,
            part,
            target: dir.join(format!("{name}.bak")),
        };
        if slot.target.try_exists()? {
            return Err(ErrorKind::AlreadyExists.into());
        }
        Ok(slot)
    }

    pub fn save(mut self, mut input: impl Read, size: u64) -> io::Result<()> {
        // [zh] 提前读到 EOF 也可能复制成功，发布前要核对字节数。
        // [en] A short read ending at EOF can still count as a successful copy.
        if io::copy(&mut input, &mut self.file)? != size {
            return Err(ErrorKind::InvalidData.into());
        }
        self.file.sync_all()?;

        // [zh] 占名后若有其他程序创建了目标文件，硬链接会失败并保留原件。
        // [en] If another program created the target, linking fails and preserves it.
        fs::hard_link(&self.part, &self.target)
    }
}

impl Drop for Backup {
    fn drop(&mut self) {
        // [zh] 出错时释放占用，成功时只移除临时文件名。
        // [en] Release the claim on failure. On success the final link survives.
        if let Err(error) = fs::remove_file(&self.part) {
            eprintln!("{} {error}", self.part.display());
        }
    }
}

@@ file src/main.rs rust
mod backup;
mod scratch;

use backup::Backup;
use std::fs::{self, File};
use std::io;
use std::path::Path;

fn demo(dir: &Path) -> io::Result<()> {
    let first = Backup::reserve(dir, "orders")?;
    let rival = Backup::reserve(dir, "orders").unwrap_err();
    println!("rival -> {:?}", rival.kind());

    let short = first.save(&b"AB"[..], 4).unwrap_err();
    println!("short -> {:?}", short.kind());
    println!("published -> {}", dir.join("orders.bak").try_exists()?);

    Backup::reserve(dir, "orders")?.save(&b"ABCD"[..], 4)?;
    let later = Backup::reserve(dir, "orders").unwrap_err();
    println!("later -> {:?}", later.kind());
    println!("saved -> {}", fs::read_to_string(dir.join("orders.bak"))?);
    Ok(())
}

fn main() -> io::Result<()> {
    let args: Vec<_> = std::env::args().skip(1).collect();
    match args.as_slice() {
        [] => scratch::run("demo", demo),
        [source, dir, name] => {
            let file = File::open(source)?;
            let size = file.metadata()?.len();
            Backup::reserve(Path::new(dir), name)?.save(file, size)
        }
        _ => Err(io::Error::other("usage: backup-slot SOURCE DIR NAME")),
    }
}

#[cfg(test)]
mod tests;

@@ file src/tests.rs rust
use super::*;
use io::ErrorKind::{AlreadyExists, InvalidData, InvalidInput};

#[test]
fn only_the_owner_can_release_a_claim() -> io::Result<()> {
    scratch::run("claim", |dir| {
        let first = Backup::reserve(dir, "orders")?;
        std::thread::scope(|scope| {
            let rival = scope.spawn(|| Backup::reserve(dir, "orders"));
            assert_eq!(rival.join().unwrap().unwrap_err().kind(), AlreadyExists);
        });
        assert!(dir.join("orders.part").try_exists()?);
        assert!(!dir.join("orders.bak").try_exists()?);
        drop(first);
        Backup::reserve(dir, "orders")?;
        Ok(())
    })
}

#[test]
fn a_short_copy_leaves_the_name_free() -> io::Result<()> {
    scratch::run("short", |dir| {
        let slot = Backup::reserve(dir, "orders")?;
        assert_eq!(slot.save(&b"AB"[..], 4).unwrap_err().kind(), InvalidData);
        assert_eq!(fs::read_dir(dir)?.count(), 0);

        Backup::reserve(dir, "orders")?.save(&b"ABCD"[..], 4)?;
        let err = Backup::reserve(dir, "orders").unwrap_err();
        assert_eq!(err.kind(), AlreadyExists);
        assert_eq!(fs::read(dir.join("orders.bak"))?, b"ABCD");
        assert_eq!(fs::read_dir(dir)?.count(), 1);
        Ok(())
    })
}

#[test]
fn a_late_file_must_survive() -> io::Result<()> {
    scratch::run("late", |dir| {
        let slot = Backup::reserve(dir, "orders")?;
        let path = dir.join("orders.bak");
        fs::write(&path, b"original")?;
        assert_eq!(slot.save(&b"new"[..], 3).unwrap_err().kind(), AlreadyExists);
        assert_eq!(fs::read(path)?, b"original");
        assert!(!dir.join("orders.part").try_exists()?);
        let err = Backup::reserve(dir, "../orders").unwrap_err();
        assert_eq!(err.kind(), InvalidInput);
        Ok(())
    })
}

@@ file src/scratch.rs rust
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

struct Scratch(PathBuf);

impl Drop for Scratch {
    fn drop(&mut self) {
        fs::remove_dir_all(&self.0).unwrap();
    }
}

pub fn run(label: &str, f: impl FnOnce(&Path) -> io::Result<()>) -> io::Result<()> {
    let id = std::process::id();
    let path = std::env::temp_dir().join(format!("backup-{id}-{label}"));
    fs::create_dir(&path)?;
    let dir = Scratch(path);
    f(&dir.0)
}
