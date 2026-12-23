use crate::model::{Lesson, Meta, Section, SourceFile, valid_date};
use anyhow::{Context, Result, bail, ensure};
use regex::Regex;
use sha2::{Digest, Sha256};
use std::{
    collections::{BTreeMap, HashSet},
    fs,
    io::Write,
    path::{Path, PathBuf},
    sync::LazyLock,
};

#[derive(Default)]
pub struct Options {
    pub strict: bool,
    pub seal: bool,
}

pub fn find(path: &Path, files: &mut Vec<PathBuf>) -> Result<()> {
    let ty = path.symlink_metadata()?.file_type();
    ensure!(!ty.is_symlink(), "symlink refused: {}", path.display());
    if ty.is_file() {
        ensure!(
            path.file_name().is_some_and(|s| s == "lesson.md"),
            "expected lesson.md"
        );
        files.push(path.to_owned());
    } else {
        ensure!(ty.is_dir(), "not a directory");
        let is_content = path.ends_with("content");
        let is_issue = path.parent().is_some_and(|p| p.ends_with("content"));
        for entry in fs::read_dir(path)? {
            let p = entry?.path();
            let ty = p.symlink_metadata()?.file_type();
            let name = p.file_name().and_then(|s| s.to_str()).unwrap_or_default();
            if is_content {
                ensure!(
                    ty.is_dir() && valid_date(name),
                    "unexpected content entry: {}",
                    p.display()
                );
            }
            if is_issue {
                ensure!(
                    ty.is_dir() && matches!(name, "fe" | "be") && p.join("lesson.md").is_file(),
                    "unexpected issue entry: {}",
                    p.display()
                );
            }
            if ty.is_dir() || ty.is_symlink() || p.file_name().is_some_and(|s| s == "lesson.md") {
                find(&p, files)?;
            }
        }
    }
    Ok(())
}

fn read(path: &Path) -> Result<String> {
    let meta = path
        .symlink_metadata()
        .with_context(|| path.display().to_string())?;
    ensure!(
        meta.file_type().is_file() && meta.len() <= 2_000_000,
        "invalid file or size: {}",
        path.display()
    );
    let data = fs::read_to_string(path)?.replace("\r\n", "\n");
    ensure!(!data.contains(['\0', '\r']), "invalid control characters");
    Ok(data)
}

fn check_path(path: &str, language: &str, track: &str) -> Result<()> {
    ensure!(
        path.len() <= 180
            && path.split('/').all(|p| {
                !p.is_empty()
                    && !p.starts_with('.')
                    && !p.ends_with('.')
                    && p.bytes()
                        .all(|b| b.is_ascii_alphanumeric() || b"._-".contains(&b))
            }),
        "unsafe path: {path}"
    );
    let ext = path.rsplit_once('.').map_or("", |(_, ext)| ext);
    let valid = match (track, ext) {
        ("be", "rs") => path.starts_with("src/") || path.starts_with("tests/"),
        ("fe", "html") => path == "index.html",
        ("fe", "js" | "css" | "vue" | "tsx" | "ts") => true,
        _ => false,
    };
    let expected = match ext {
        "rs" => "rust",
        "js" => "javascript",
        "ts" => "typescript",
        _ => ext,
    };
    ensure!(
        valid && expected == language,
        "unsupported file or language for {track}: {path} ({language})"
    );
    Ok(())
}

fn sections(body: &str, meta: Meta) -> Result<Lesson> {
    static ID: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"^[a-z0-9][a-z0-9-]*$").unwrap());
    let mut lesson = Lesson {
        meta,
        sections: BTreeMap::new(),
        files: vec![],
    };
    let mut paths = HashSet::new();
    let (pre, blocks) = body
        .split_once("@@ ")
        .context("missing @@ section markers")?;
    ensure!(pre.trim().is_empty(), "unexpected text before sections");
    for block in blocks.split("\n@@ ") {
        let (marker, raw) = block.split_once('\n').context("empty section/file")?;
        ensure!(!raw.trim().is_empty(), "empty block: {marker}");
        let parts = marker.split_whitespace().collect::<Vec<_>>();
        match parts.as_slice() {
            ["file", path, language] => {
                check_path(path, language, &lesson.meta.track)?;
                ensure!(
                    paths.insert(path.to_ascii_lowercase()),
                    "duplicate file: {path}"
                );
                ensure!(raw.len() <= 256_000, "file too large: {path}");
                lesson.files.push(SourceFile {
                    path: path.to_string(),
                    language: language.to_string(),
                    content: format!("{}\n", raw.trim_end_matches('\n')),
                });
            }
            [lang @ ("zh" | "en"), id] => {
                ensure!(lesson.files.is_empty(), "all prose must precede files");
                ensure!(
                    ID.is_match(id) && raw.trim().starts_with("### "),
                    "invalid section or missing heading: {marker}"
                );
                let sections = lesson.sections.entry(lang.to_string()).or_default();
                ensure!(
                    !sections.iter().any(|s| s.id == *id),
                    "duplicate section {marker}"
                );
                sections.push(Section {
                    id: id.to_string(),
                    body: raw.trim().to_owned(),
                });
            }
            _ => bail!("unknown marker {marker}"),
        }
    }
    ensure!(
        (2..=64).contains(&paths.len())
            && lesson
                .files
                .iter()
                .any(|file| file.path == lesson.meta.entry),
        "need 2..64 files including {}",
        lesson.meta.entry
    );
    for path in &paths {
        ensure!(
            !path
                .match_indices('/')
                .any(|(index, _)| paths.contains(&path[..index])),
            "path is both a file and directory: {path}"
        );
    }
    ensure!(
        lesson.sections.len() == 2
            && lesson.sections["zh"]
                .iter()
                .map(|s| &s.id)
                .eq(lesson.sections["en"].iter().map(|s| &s.id)),
        "zh/en section IDs differ"
    );
    Ok(lesson)
}

fn check_frontend(lesson: &Lesson) -> Result<()> {
    let has = |language: &str| lesson.files.iter().any(|f| f.language == language);
    let vue = has("vue");
    let tsx = has("tsx");
    let modules = vue || tsx || has("typescript");
    // Published editions before the switch keep their original DOM programs.
    if !modules && lesson.meta.date.as_str() < "2026-12-21" {
        return Ok(());
    }
    static INLINE: LazyLock<Regex> = LazyLock::new(|| {
        Regex::new(
            r#"(?i)<script\b|<[a-z][^>]*\s(?:on[a-z]+\s*=|(?:href|src)\s*=\s*["']?\s*javascript:)"#,
        )
        .unwrap()
    });
    ensure!(
        !lesson
            .files
            .iter()
            .any(|f| f.language == "html" && INLINE.is_match(&f.content)),
        "fe: move inline JavaScript to a React or Vue component"
    );
    if !modules && !has("javascript") {
        return Ok(());
    }
    let runtime = lesson.meta.runtime.as_deref();
    ensure!(
        !vue || runtime == Some("vue"),
        "fe: component .vue requires runtime vue"
    );
    ensure!(
        !tsx || runtime == Some("react"),
        "fe: component .tsx requires runtime react"
    );
    let (create, mount, entry) = match runtime {
        Some("react") => ("createRoot", "render", "main.tsx"),
        Some("vue") => ("createApp", "mount", "main.js"),
        _ => bail!("fe: JavaScript requires runtime react or vue"),
    };
    // Helper modules cannot stand in for the entry. Older classic scripts run in file order.
    let use_entry = modules || lesson.meta.date.as_str() >= "2026-12-24";
    if use_entry && runtime == Some("vue") {
        ensure!(
            lesson.files.iter().any(|f| f.path == "App.vue"),
            "fe: component Vue requires App.vue"
        );
    }
    let scripts = || {
        lesson.files.iter().filter(|f| {
            if use_entry {
                f.path == entry
            } else {
                f.language == "javascript"
            }
        })
    };
    ensure!(
        scripts().next().is_some(),
        "fe: component entry {entry} required"
    );
    // Component ownership is reviewed with the preview.
    for method in [create, mount] {
        let call = Regex::new(&format!(r"\b{method}\s*\("))?;
        ensure!(
            scripts().any(|f| call.is_match(&f.content)),
            "fe: missing framework entry call {method}()"
        );
    }
    Ok(())
}

fn dependencies(root: &Path, lesson: &mut Lesson) -> Result<()> {
    let base = root.join("deps");
    ensure!(
        base.symlink_metadata().is_ok_and(|m| m.is_dir()),
        "missing or invalid deps/ directory"
    );
    for item in fs::read_dir(&base)? {
        ensure!(
            matches!(
                item?.file_name().to_str(),
                Some("Cargo.toml" | "Cargo.lock")
            ),
            "only Cargo.toml and Cargo.lock allowed in deps/"
        );
    }
    for path in ["Cargo.toml", "Cargo.lock"] {
        let content = read(&base.join(path))?;
        let data =
            toml::from_str::<toml::Table>(&content).with_context(|| format!("deps/{path}"))?;
        if path == "Cargo.toml" {
            let package = data
                .get("package")
                .and_then(|v| v.as_table())
                .context("missing [package]")?;
            ensure!(
                data.keys().all(|key| key == "package"
                    || (matches!(key.as_str(), "dependencies" | "dev-dependencies")
                        && data[key].as_table().is_some_and(|t| t.is_empty())))
                    && package.keys().all(|k| matches!(
                        k.as_str(),
                        "name"
                            | "edition"
                            | "version"
                            | "publish"
                            | "rust-version"
                            | "description"
                            | "license"
                    ))
                    && package.get("edition").and_then(|v| v.as_str()) == Some("2024"),
                "Cargo.toml: expected std-only edition 2024 package"
            );
        } else {
            ensure!(
                data.get("version").and_then(|v| v.as_integer()) == Some(4)
                    && data
                        .get("package")
                        .and_then(|v| v.as_array())
                        .is_some_and(|a| a.len() == 1),
                "Cargo.lock: expected v4 with one std-only package"
            );
        }
        lesson.files.push(SourceFile {
            path: path.into(),
            language: "toml".into(),
            content,
        });
    }
    let mut test = false;
    let mut assertion = false;
    for file in &lesson.files {
        test |= file.content.contains("#[test]");
        assertion |= ["assert!(", "assert_eq!(", "assert_ne!("]
            .iter()
            .any(|p| file.content.contains(p));
    }
    ensure!(test && assertion, "be: require #[test] and an assertion");
    Ok(())
}

fn excerpts(lesson: &Lesson) -> Result<BTreeMap<String, String>> {
    static REF: LazyLock<Regex> = LazyLock::new(|| {
        Regex::new(r"^\{\{code:([A-Za-z0-9_./-]+):([1-9][0-9]*)-([1-9][0-9]*)\}\}$").unwrap()
    });
    let mut hashes = BTreeMap::new();
    for (zh, en) in lesson.sections["zh"].iter().zip(&lesson.sections["en"]) {
        fn refs(s: &Section) -> Vec<&str> {
            s.body
                .lines()
                .filter(|line| line.contains("{{code"))
                .collect()
        }
        let zh_refs = refs(zh);
        ensure!(
            zh_refs == refs(en),
            "{}: zh/en code references differ",
            zh.id
        );
        for line in zh_refs {
            let caps = REF
                .captures(line)
                .with_context(|| format!("{}: malformed reference {line}", zh.id))?;
            let path = &caps[1];
            let from = caps[2].parse::<usize>()?;
            let to = caps[3].parse::<usize>()?;
            let file = lesson
                .files
                .iter()
                .find(|f| f.path == path)
                .with_context(|| format!("{}: missing {path}", zh.id))?;
            let lines: Vec<_> = file.content.lines().collect();
            ensure!(
                from <= to && to <= lines.len(),
                "{}: {line} out of bounds ({} lines)",
                zh.id,
                lines.len()
            );
            let excerpt = lines[from - 1..to].join("\n");
            let hash = format!("{:x}", Sha256::digest(excerpt.as_bytes()));
            hashes.insert(format!("{path}:{from}-{to}"), hash[..16].to_owned());
        }
    }
    ensure!(!hashes.is_empty(), "no code references");
    Ok(hashes)
}

pub fn load(path: &Path, opts: &Options) -> Result<Lesson> {
    let root = path.parent().context("missing parent directory")?;
    let text = read(path)?;
    let (header, body) = text
        .strip_prefix("---\n")
        .and_then(|t| t.split_once("\n---\n"))
        .context("expected --- JSON --- frontmatter")?;
    let meta: Meta = serde_json::from_str(header)?;
    meta.validate()?;
    if root.components().any(|c| c.as_os_str() == "content") {
        ensure!(
            root.ends_with(Path::new("content").join(&meta.date).join(&meta.track)),
            "date or track does not match path"
        );
        for entry in fs::read_dir(root)? {
            let name = entry?.file_name();
            ensure!(
                name == "lesson.md" || (meta.track == "be" && name == "deps"),
                "extra file in published content: {}",
                name.to_string_lossy()
            );
        }
    }
    let mut lesson = sections(body, meta)?;
    if lesson.meta.track == "be" {
        dependencies(root, &mut lesson)?;
    } else {
        check_frontend(&lesson)?;
    }
    let expected = excerpts(&lesson)?;
    if opts.seal {
        lesson.meta.excerpts = Some(expected);
        let mut temp = tempfile::NamedTempFile::new_in(root)?;
        write!(
            temp,
            "---\n{}\n---\n{}",
            serde_json::to_string_pretty(&lesson.meta)?,
            body
        )?;
        temp.as_file()
            .set_permissions(path.metadata()?.permissions())?;
        temp.persist(path)?;
    } else if let Some(existing) = &lesson.meta.excerpts {
        for key in expected.keys().chain(existing.keys()) {
            ensure!(
                expected.get(key) == existing.get(key),
                "changed excerpt {key}; review the reference before sealing again"
            );
        }
    } else {
        ensure!(!opts.strict, "missing excerpts; review then run seal");
        eprintln!(
            "{}: missing excerpt checksums, run seal before publishing",
            path.display()
        );
    }
    Ok(lesson)
}
