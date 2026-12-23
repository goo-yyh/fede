use crate::{model::Lesson, workspace::Workspace};
use anyhow::{Context, Result, bail, ensure};
use sha2::{Digest, Sha256};
use signal_hook::{
    consts::{SIGHUP, SIGINT, SIGTERM},
    flag,
};
use std::{
    env,
    fs::{self, File},
    io::Read,
    os::unix::process::CommandExt,
    path::{Path, PathBuf},
    process::{Child, Command, Stdio},
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
    },
    thread,
    time::{Duration, Instant},
};

const TOOLCHAIN: &str = "1.96.0";
const SUPERVISOR: &str = "FEBE_VERIFY_PARENT";

fn signals() -> Result<Arc<AtomicBool>> {
    let stopped = Arc::new(AtomicBool::new(false));
    for sig in [SIGINT, SIGTERM, SIGHUP] {
        flag::register(sig, stopped.clone())?;
    }
    Ok(stopped)
}

/// A worker owns all temporary state. If the coordinator gets SIGKILL the
/// worker detects reparenting, terminates its process group and cleans up.
pub fn supervise() -> Result<bool> {
    if env::var_os(SUPERVISOR).is_some() {
        return Ok(false);
    }
    let stop = signals()?;
    let mut child = Command::new(env::current_exe()?)
        .args(env::args_os().skip(1))
        .env(SUPERVISOR, std::process::id().to_string())
        .stdin(Stdio::null())
        .spawn()?;
    loop {
        if let Some(status) = child.try_wait()? {
            if !status.success() {
                std::process::exit(status.code().unwrap_or(1));
            }
            return Ok(true);
        }
        if stop.swap(false, Ordering::Relaxed) {
            // SAFETY: child is still owned and has not been reaped.
            unsafe {
                libc::kill(child.id() as i32, SIGTERM);
            }
        }
        thread::sleep(Duration::from_millis(35));
    }
}

pub struct Runner {
    parent: i32,
    stopped: Arc<AtomicBool>,
    limit: Duration,
}

impl Runner {
    pub fn new() -> Result<Self> {
        let seconds = env::var("FEBE_VERIFY_TIMEOUT")
            .unwrap_or_else(|_| "60".to_owned())
            .parse::<u64>()?;
        ensure!(
            (1..=300).contains(&seconds),
            "FEBE_VERIFY_TIMEOUT must be 1..300 seconds"
        );
        Ok(Self {
            parent: env::var(SUPERVISOR)?.parse()?,
            stopped: signals()?,
            limit: Duration::from_secs(seconds),
        })
    }

    fn cancelled(&self) -> bool {
        // SAFETY: getppid has no preconditions.
        self.stopped.load(Ordering::Relaxed) || unsafe { libc::getppid() } != self.parent
    }

    pub fn verify(&self, lesson: &Lesson) -> Result<String> {
        ensure!(!self.cancelled(), "verification cancelled");
        let work = Workspace::new(&lesson.meta.date, &lesson.meta.track)?;
        let result = self.execute(lesson, work.path());
        // Explicit cleanup is part of the verdict, including error paths.
        work.finish()?;
        let (tool, hash) = result?;
        ensure!(!self.cancelled(), "verification cancelled");
        Ok(format!(
            "verified {} {} · {} · {} · cleaned",
            lesson.meta.date,
            lesson.meta.track,
            tool,
            &hash[..16]
        ))
    }

    fn execute(&self, lesson: &Lesson, work: &Path) -> Result<(String, String)> {
        let mut digest = Sha256::new();
        digest.update(serde_json::to_vec(lesson)?);
        let tool = if lesson.meta.track == "fe" {
            let script = env::current_dir()?.join("scripts/browser-check.mjs");
            digest.update(fs::read(&script)?);
            digest.update(fs::read("packages/preview.mjs")?);
            if matches!(lesson.meta.runtime.as_deref(), Some("react" | "vue")) {
                digest.update(fs::read("packages/runtime-node.mjs")?);
                digest.update(fs::read("packages/components-node.mjs")?);
                digest.update(fs::read("package-lock.json")?);
            }
            fs::write(work.join("project/plan.json"), serde_json::to_vec(lesson)?)?;
            let mut node = Command::new("node");
            node.arg(script);
            let version = self.run(work, node, None, "browser checks")?;
            format!("Chrome {version}")
        } else {
            for file in &lesson.files {
                let p = work.join("project").join(&file.path);
                fs::create_dir_all(p.parent().unwrap())?;
                fs::write(p, &file.content)?;
            }
            let cargo = toolchain()?;
            let bin = cargo.parent().context("cargo bin missing")?;
            let run = |args: &[&str]| {
                let mut cmd = native(&cargo, work)?;
                cmd.args(args);
                self.run(work, cmd, Some(bin), &format!("cargo {}", args.join(" ")))
            };
            run(&["fmt", "--check"])?;
            run(&[
                "clippy",
                "--all-targets",
                "--frozen",
                "--",
                "-D",
                "warnings",
            ])?;
            for flags in [
                &["test", "--frozen"][..],
                &["test", "--frozen", "--release"][..],
            ] {
                let output = run(flags)?;
                ensure!(
                    output
                        .lines()
                        .filter_map(|l| l.strip_prefix("test result: ok. "))
                        .any(|line| line
                            .split_whitespace()
                            .next()
                            .and_then(|n| n.parse::<usize>().ok())
                            .unwrap_or(0)
                            > 0),
                    "no active Rust tests"
                );
            }
            let output = run(&["run", "--quiet", "--release", "--frozen"])?;
            ensure!(
                output.strip_suffix('\n').unwrap_or(&output) == lesson.meta.output,
                "native stdout differs from the declared output"
            );
            format!("Rust {TOOLCHAIN}")
        };
        digest.update(tool.as_bytes());
        digest.update(include_bytes!("runner.rs"));
        Ok((tool, format!("{:x}", digest.finalize())))
    }

    fn run(
        &self,
        work: &Path,
        mut command: Command,
        bin: Option<&Path>,
        stage: &str,
    ) -> Result<String> {
        ensure!(!self.cancelled(), "cancelled before {stage}");
        let stdout = work.join("stdout");
        let stderr = work.join("stderr");
        let path = env::var_os("PATH").context("PATH is unset")?;
        command
            .current_dir(work.join("project"))
            .env_clear()
            .env(
                "PATH",
                env::join_paths(
                    bin.into_iter()
                        .map(Path::to_owned)
                        .chain(env::split_paths(&path)),
                )?,
            )
            .env("HOME", work.join("home"))
            .env("LANG", "en_US.UTF-8")
            .env("TMPDIR", work.join("tmp"))
            .env("TMP", work.join("tmp"))
            .env("TEMP", work.join("tmp"))
            .env("XDG_CONFIG_HOME", work.join("config"))
            .env("XDG_CACHE_HOME", work.join("cache"))
            .env("NPM_CONFIG_CACHE", work.join("npm"))
            .env("CARGO_HOME", work.join("cargo"))
            .env("CARGO_TARGET_DIR", work.join("target"))
            .env("CARGO_NET_OFFLINE", "true")
            .env("CARGO_BUILD_JOBS", "2")
            .stdin(Stdio::null())
            .stdout(File::create(&stdout)?)
            .stderr(File::create(&stderr)?)
            .process_group(0);
        if bin.is_none() {
            for key in ["FEBE_BROWSER", "PLAYWRIGHT_BROWSERS_PATH"] {
                if let Some(value) = env::var_os(key) {
                    command.env(key, value);
                }
            }
            if env::var_os("PLAYWRIGHT_BROWSERS_PATH").is_none() {
                let cache = if cfg!(target_os = "macos") {
                    "Library/Caches/ms-playwright"
                } else {
                    ".cache/ms-playwright"
                };
                command.env(
                    "PLAYWRIGHT_BROWSERS_PATH",
                    PathBuf::from(env::var_os("HOME").context("HOME is unset")?).join(cache),
                );
            }
        }
        // SAFETY: after fork and before exec only async-signal-safe syscalls run.
        unsafe {
            command.pre_exec(|| {
                let limit = libc::rlimit {
                    rlim_cur: 128 << 20,
                    rlim_max: 128 << 20,
                };
                if libc::setrlimit(libc::RLIMIT_FSIZE, &limit) != 0 {
                    return Err(std::io::Error::last_os_error());
                }
                Ok(())
            });
        }
        let mut child = command
            .spawn()
            .with_context(|| format!("could not start {stage}"))?;
        let start = Instant::now();
        let status = loop {
            if let Some(status) = child.try_wait()? {
                break status;
            }
            if self.cancelled() || start.elapsed() >= self.limit {
                stop(&mut child)?;
                bail!(
                    "{stage} {}",
                    if self.cancelled() {
                        "cancelled"
                    } else {
                        "timed out"
                    }
                );
            }
            thread::sleep(Duration::from_millis(25));
        };
        // A detached task in the same group must not outlive the run.
        terminate_group(&child, libc::SIGKILL);
        let output = read(&stdout)?;
        if !status.success() {
            let detail = read(&stderr)?;
            bail!("{stage} ({status}): {}", diagnostic(&detail, &output));
        }
        Ok(output)
    }
}

// Rust sometimes emits unrelated linker cache notes before a test fails.
// Node prints the source line containing "throw new Error" before the message.
// Prefer the actionable finding and discard the rest of the runner's log.
fn diagnostic(stderr: &str, stdout: &str) -> String {
    let finding = stdout
        .lines()
        .find(|s| s.starts_with("test ") && s.ends_with(" ... FAILED"))
        .or_else(|| {
            stderr.lines().find(|s| {
                s.starts_with("Error: ")
                    || s.starts_with("error: ")
                    || s.starts_with("error[")
                    || s.starts_with("TimeoutError: ")
                    || s.contains(": Timeout ")
            })
        })
        .or_else(|| stdout.lines().find(|s| s.starts_with("Diff in ")))
        .or_else(|| stderr.lines().find(|s| !s.trim().is_empty()))
        .unwrap_or("check failed");
    let location = stderr
        .lines()
        .map(str::trim)
        .find_map(|line| line.strip_prefix("--> "));
    let short = location.map_or_else(|| finding.to_string(), |loc| format!("{loc} {finding}"));
    short
        .chars()
        .filter(|c| !c.is_control())
        .take(200)
        .collect()
}

fn read(path: &Path) -> Result<String> {
    ensure!(
        path.metadata()?.len() <= 2_000_000,
        "verifier output too large"
    );
    let mut data = String::new();
    File::open(path)?.read_to_string(&mut data)?;
    Ok(data)
}

fn terminate_group(child: &Child, signal: i32) {
    // SAFETY: child was started in a dedicated process group using its PID.
    unsafe {
        libc::killpg(child.id() as i32, signal);
    }
}

fn stop(child: &mut Child) -> Result<()> {
    terminate_group(child, libc::SIGTERM);
    for _ in 0..40 {
        if child.try_wait()?.is_some() {
            break;
        }
        thread::sleep(Duration::from_millis(50));
    }
    terminate_group(child, libc::SIGKILL);
    child.wait()?;
    Ok(())
}

fn toolchain() -> Result<PathBuf> {
    let output = Command::new("rustup")
        .args(["which", "--toolchain", TOOLCHAIN, "cargo"])
        .output()?;
    ensure!(
        output.status.success(),
        "install Rust {TOOLCHAIN} with rustfmt and clippy"
    );
    Ok(PathBuf::from(String::from_utf8(output.stdout)?.trim()))
}

#[cfg(target_os = "macos")]
fn native(cargo: &Path, work: &Path) -> Result<Command> {
    let mut cmd = Command::new("/usr/bin/sandbox-exec");
    let home = env::var("HOME").unwrap_or_else(|_| "/Users".to_owned());
    let toolchain = cargo
        .parent()
        .and_then(Path::parent)
        .expect("rustup cargo path");
    cmd.arg("-D")
        .arg(format!("WORK={}", work.display()))
        .arg("-D")
        .arg(format!("PROJECT={}", work.join("project").display()))
        .arg("-D")
        .arg(format!("PRIVATE={home}"))
        .arg("-D")
        .arg(format!("TOOLCHAIN={}", toolchain.display()))
        .arg("-p")
        .arg(
            r#"
        (version 1)
        (allow default)
        (deny network*)
        (deny file-read-data (subpath (param "PRIVATE")))
        (allow file-read-data (subpath (param "TOOLCHAIN")) (subpath (param "WORK")))
        (deny file-write*)
        (allow file-write* (subpath (param "WORK")) (literal "/dev/null"))
        (deny file-write* (subpath (param "PROJECT")))
    "#,
        )
        .arg(cargo);
    Ok(cmd)
}

#[cfg(not(target_os = "macos"))]
fn native(cargo: &Path, work: &Path) -> Result<Command> {
    // CI explicitly requests bubblewrap. Never retry without it on a setup error.
    let Some(profile) = env::var_os("FEBE_NATIVE_SANDBOX") else {
        return Ok(Command::new(cargo));
    };
    ensure!(profile == "bubblewrap", "unsupported FEBE_NATIVE_SANDBOX");
    let mut cmd = Command::new("bwrap");
    cmd.args([
        "--die-with-parent",
        "--unshare-all",
        "--dev",
        "/dev",
        "--proc",
        "/proc",
        "--tmpfs",
        "/tmp",
    ]);
    let tools = cargo
        .parent()
        .and_then(Path::parent)
        .context("rustup cargo path")?;
    // No checkout, SSH credentials, host home directory, or network namespace.
    // Ubuntu's merged /usr tree contains the system compiler and dynamic linker.
    for path in [Path::new("/usr"), Path::new("/etc"), tools, work] {
        cmd.arg("--ro-bind").arg(path).arg(path);
    }
    for alias in ["bin", "sbin", "lib", "lib64"] {
        cmd.arg("--symlink")
            .arg(format!("usr/{alias}"))
            .arg(format!("/{alias}"));
    }
    for path in ["target", "tmp", "home", "cargo", "cache", "config"] {
        let dir = work.join(path);
        fs::create_dir_all(&dir)?;
        cmd.arg("--bind").arg(&dir).arg(&dir);
    }
    cmd.arg("--chdir")
        .arg(work.join("project"))
        .arg("--")
        .arg(cargo);
    Ok(cmd)
}
