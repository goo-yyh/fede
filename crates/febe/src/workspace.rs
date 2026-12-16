//! Per-attempt workspace. One owner, no symlinks, independent of ignored Git paths.
use anyhow::{Context, Result, ensure};
use std::{
    env,
    fs::{self, File},
    io::Write,
    os::unix::fs::MetadataExt,
    path::{Path, PathBuf},
};
use tempfile::TempDir;

pub struct Workspace {
    dir: TempDir,
    _lease: File,
}

fn parent() -> Result<PathBuf> {
    let repo = env::current_dir()?.canonicalize()?;
    let mut root = env::temp_dir().canonicalize()?;
    if root.starts_with(&repo) {
        root = Path::new("/tmp").canonicalize()?;
    }
    ensure!(
        !root.starts_with(&repo),
        "verification needs an external TMPDIR"
    );
    Ok(root)
}

fn prefix() -> String {
    // SAFETY: geteuid has no arguments or preconditions.
    format!("febe-verify-v1-{}-", unsafe { libc::geteuid() })
}

fn sweep(parent: &Path) -> Result<()> {
    let prefix = prefix();
    for entry in fs::read_dir(parent)? {
        let entry = entry?;
        let name = entry.file_name();
        if !name.to_string_lossy().starts_with(&prefix) {
            continue;
        }
        let dir = entry.path();
        let lease = dir.join(".febe-lease");
        let Ok(meta) = dir.symlink_metadata() else {
            continue;
        };
        if !meta.is_dir() || meta.uid() != unsafe { libc::geteuid() } || meta.mode() & 0o077 != 0 {
            continue;
        }
        if !lease.symlink_metadata().is_ok_and(|m| m.is_file()) {
            continue;
        }
        let Ok(lock) = File::open(&lease) else {
            continue;
        };
        // A live verifier keeps the lease locked throughout removal, including failures.
        if lock.try_lock().is_ok()
            && fs::read_to_string(&lease).is_ok_and(|s| s == name.to_string_lossy())
        {
            fs::remove_dir_all(&dir)
                .with_context(|| format!("stale verifier cleanup: {}", dir.display()))?;
        }
    }
    Ok(())
}

impl Workspace {
    pub fn new(date: &str, track: &str) -> Result<Self> {
        let parent = parent()?;
        sweep(&parent)?;
        let dir = tempfile::Builder::new()
            .prefix(&format!("{}{date}-{track}-", prefix()))
            .permissions(std::os::unix::fs::PermissionsExt::from_mode(0o700))
            .tempdir_in(parent)?;
        let path = dir.path();
        let mut lease = File::create_new(path.join(".febe-lease"))?;
        lease.lock()?;
        write!(lease, "{}", path.file_name().unwrap().to_string_lossy())?;
        for sub in ["project", "home", "tmp", "cargo"] {
            fs::create_dir(path.join(sub))?;
        }
        Ok(Self { dir, _lease: lease })
    }

    pub fn path(&self) -> &Path {
        self.dir.path()
    }

    pub fn finish(self) -> Result<()> {
        let path = self.path().to_owned();
        self.dir
            .close()
            .with_context(|| format!("cleanup failed: {}", path.display()))?;
        ensure!(
            !path.try_exists()?,
            "temporary workspace remains: {}",
            path.display()
        );
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::os::unix::fs::PermissionsExt;

    #[test]
    fn sweep_requires_private_matching_marker_and_unlocked_lease() -> Result<()> {
        let root = tempfile::tempdir()?;
        let path = root.path().join(format!("{}unit", prefix()));
        fs::create_dir(&path)?;
        fs::set_permissions(&path, fs::Permissions::from_mode(0o700))?;
        let marker = path.join(".febe-lease");
        fs::write(&marker, "not a valid lease")?;
        sweep(root.path())?;
        assert!(path.exists());
        fs::write(&marker, path.file_name().unwrap().as_encoded_bytes())?;
        let lease = File::open(&marker)?;
        lease.lock()?;
        sweep(root.path())?;
        assert!(path.exists());
        drop(lease);
        sweep(root.path())?;
        assert!(!path.exists());
        Ok(())
    }
}
