use anyhow::{Result, ensure};
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::sync::LazyLock;

#[derive(Serialize)]
pub struct Lesson {
    #[serde(flatten)]
    pub meta: Meta,
    pub sections: BTreeMap<String, Vec<Section>>,
    pub files: Vec<SourceFile>,
}

#[derive(Serialize)]
pub struct Section {
    pub id: String,
    pub body: String,
}

#[derive(Serialize)]
pub struct SourceFile {
    pub path: String,
    pub language: String,
    pub content: String,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Meta {
    pub date: String,
    pub track: String,
    pub revision: u32,
    pub types: Vec<String>,
    pub tags: Vec<String>,
    pub sources: Vec<Source>,
    pub zh: Local,
    pub en: Local,
    pub mode: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub runtime: Option<String>,
    pub entry: String,
    pub environment: String,
    pub checks: Vec<Check>,
    pub output: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub excerpts: Option<BTreeMap<String, String>>,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Source {
    title: String,
    url: String,
    date: String,
    accessed: String,
    status: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    version: Option<String>,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Local {
    title: String,
    summary: String,
    focus: String,
    result: String,
    reason: String,
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Check {
    selector: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    click: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    text: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    count: Option<u32>,
}

pub fn valid_date(s: &str) -> bool {
    let p = s.as_bytes();
    if p.len() != 10 || p[4] != b'-' || p[7] != b'-' || !s.is_ascii() {
        return false;
    }
    let y = s[..4].parse::<u32>().unwrap_or_default();
    let m = s[5..7].parse::<u32>().unwrap_or_default();
    let d = s[8..].parse::<u32>().unwrap_or_default();
    let days = match m {
        2 if y.is_multiple_of(400) || y.is_multiple_of(4) && !y.is_multiple_of(100) => 29,
        2 => 28,
        4 | 6 | 9 | 11 => 30,
        _ => 31,
    };
    (1000..=9999).contains(&y)
        && (1..=12).contains(&m)
        && (1..=days).contains(&d)
        && s == format!("{y:04}-{m:02}-{d:02}")
}

// When both translations quote numeric facts, preserve them across languages.
// Prose can spell out numbers ("once" vs "1 次"), so this does not replace review.
fn numbers(text: &str) -> Vec<&str> {
    static NUMBER: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"[0-9]+(?:\.[0-9]+)*").unwrap());
    let mut values = NUMBER
        .find_iter(text)
        .map(|m| m.as_str())
        .collect::<Vec<_>>();
    values.sort_unstable();
    values
}

impl Meta {
    pub fn validate(&self) -> Result<()> {
        ensure!(
            valid_date(&self.date) && self.revision > 0,
            "invalid date/revision"
        );
        let types = ["最新技术", "底层原理", "工程实现", "源码解析", "工程难题"];
        ensure!(
            !self.types.is_empty() && self.types.iter().all(|t| types.contains(&t.as_str())),
            "invalid types"
        );
        ensure!(
            !self.tags.is_empty() && self.tags.iter().all(|s| !s.trim().is_empty()),
            "missing tags"
        );
        ensure!(
            !self.sources.is_empty(),
            "at least one primary source required"
        );
        for source in &self.sources {
            ensure!(
                source.url.strip_prefix("https://").is_some_and(|url| url
                    .split('/')
                    .next()
                    .is_some_and(|host| host.contains('.') && !host.contains('@')))
                    && !source.url.contains(char::is_whitespace)
                    && !source.status.trim().is_empty()
                    && !source.title.trim().is_empty(),
                "invalid source: {}",
                source.title
            );
            ensure!(
                valid_date(&source.accessed)
                    && (source.date == "living"
                        || (valid_date(&source.date) && source.date <= source.accessed)),
                "invalid dates for {}",
                source.title
            );
        }
        for (lang, data) in [("zh", &self.zh), ("en", &self.en)] {
            ensure!(
                [&data.title, &data.summary, &data.focus, &data.result]
                    .into_iter()
                    .all(|s| !s.trim().is_empty()),
                "{lang}: missing title, summary, focus or result"
            );
            if self.mode == "documented" {
                ensure!(
                    !data.reason.trim().is_empty(),
                    "{lang}: missing native execution explanation"
                );
            }
        }
        ensure!(self.zh.title != self.en.title, "translation missing");
        let (zh, en) = (numbers(&self.zh.result), numbers(&self.en.result));
        ensure!(
            zh.is_empty() || en.is_empty() || zh == en,
            "zh/en numeric results differ"
        );
        ensure!(!self.environment.trim().is_empty(), "missing environment");
        match self.track.as_str() {
            "fe" => {
                ensure!(
                    matches!(self.mode.as_str(), "browser" | "documented")
                        && self.entry == "index.html",
                    "fe: expected browser or documented with index.html"
                );
                ensure!(
                    matches!(
                        self.runtime.as_deref(),
                        None | Some("react" | "vue" | "dom")
                    ),
                    "unsupported browser runtime"
                );
                ensure!(
                    !self.checks.is_empty() && self.checks.len() <= 64 && self.output.is_empty(),
                    "fe: supply browser checks, no stdout"
                );
                let mut asserted = false;
                for check in &self.checks {
                    let actions = [
                        check.click == Some(true),
                        check.text.is_some(),
                        check.count.is_some(),
                    ];
                    ensure!(
                        !check.selector.trim().is_empty()
                            && actions.into_iter().filter(|a| *a).count() == 1
                            && check.click != Some(false)
                            && check.text.as_deref() != Some(""),
                        "one explicit check per selector: {}",
                        check.selector
                    );
                    asserted |= check.click.is_none();
                }
                ensure!(asserted, "fe: expected at least one browser assertion");
            }
            "be" => {
                ensure!(
                    self.mode == "documented"
                        && self.entry == "src/main.rs"
                        && self.runtime.is_none(),
                    "be: expected documented / src/main.rs"
                );
                ensure!(
                    self.checks.is_empty() && !self.output.trim().is_empty(),
                    "be: expected exact stdout"
                );
            }
            _ => anyhow::bail!("unknown track: {}", self.track),
        }
        Ok(())
    }
}
