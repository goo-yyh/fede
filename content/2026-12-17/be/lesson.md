---
{
  "date": "2026-12-17",
  "track": "be",
  "revision": 6,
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
    "summary": "订单系统的定时备份和手动备份都用同一个文件名 orders.bak，恢复程序一看到这个文件就会开始读取。请用 Rust 实现本地备份，既要防止同名任务互相覆盖，也不能让恢复程序读到只写了一半的数据。\n例如，备份目录起初为空，用 ABCD 模拟一份 4 字节的订单快照。定时任务刚占用备份名，值班同事就点了「立即备份」。随后，定时任务只读到 AB，输入就提前结束了。\n\n手动任务因备份名正在使用而收到 AlreadyExists。此时目录里只有临时文件 orders.part，还没有 orders.bak。\n定时任务只写入了 2 字节，少于预期的 4 字节。它返回 InvalidData 并删除 orders.part，目录重新变空。\n重试时写入完整的 ABCD，目录里只剩 orders.bak。再点「立即备份」也会收到 AlreadyExists，因为已有完整备份。文件内容仍是 ABCD。",
    "focus": "独占备份名，在写入完成后发布，防止其他程序在占名后新建的文件被覆盖。",
    "result": "同名请求返回 AlreadyExists。仅收到 2 个字节时未生成备份，重试后 4 字节的 ABCD 保持不变。",
    "reason": "需要原生 Rust 和支持硬链接的本地文件系统。在受控目录中验证了同名冲突、输入提前结束、重试成功和目标文件被其他任务抢先创建的情况。未模拟磁盘写入故障、断电、进程强杀或对象存储。"
  },
  "en": {
    "title": "Prevent backup name collisions",
    "summary": "Scheduled and manual order backups both use the name orders.bak, and the restore tool starts reading as soon as that file appears. Write a local backup tool in Rust that prevents jobs from overwriting each other or exposing partial data to the restore tool.\nFor example, start with an empty backup directory and use the 4 bytes ABCD as a sample order snapshot. Just after the scheduled job claims the backup name, an operator clicks “Back up now.” The scheduled job then reads AB and reaches the end of the input early.\n\nThe scheduled job has claimed the name, so the manual job gets AlreadyExists. The directory contains only the temporary file orders.part. There is no orders.bak yet.\nThe scheduled job wrote only 2 of the expected 4 bytes. It returns InvalidData and removes orders.part, leaving the directory empty again.\nThe retry writes all of ABCD, leaving only orders.bak. Clicking “Back up now” again returns AlreadyExists, this time because the completed backup exists. Its contents remain ABCD.",
    "focus": "Claim a backup name exclusively and publish the completed file without overwriting a target created after the claim.",
    "result": "The rival gets AlreadyExists. A 2-byte input leaves no backup. The 4 bytes ABCD survive later attempts after the retry.",
    "reason": "Requires native Rust and a local filesystem with hard links. Tests cover competing claims, early end of input, a successful retry and another task creating the target first. Disk write failures, power loss, forced termination and object storage are outside this example."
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
