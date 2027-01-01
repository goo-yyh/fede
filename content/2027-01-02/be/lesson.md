---
{
  "date": "2027-01-02",
  "track": "be",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Rust",
    "HTTP Accept",
    "Content negotiation",
    "Media ranges"
  ],
  "sources": [
    {
      "title": "go-odata #1026 · Fix content negotiation for metadata and service documents",
      "url": "https://github.com/NLstn/go-odata/pull/1026",
      "date": "2026-12-26",
      "accessed": "2027-01-01",
      "status": "Merged into main Dec 26 UTC. Document negotiation distinguishes resource formats and preserves explicit exclusions against wildcards. No release inferred. This independent Rust exercise uses CSV and JSON, restricted names, local tie and error policies and simulated report requests."
    },
    {
      "title": "RFC 9110 §§12.4.2 and 12.5.1 · Quality values and Accept",
      "url": "https://www.rfc-editor.org/rfc/rfc9110.html#section-12.5.1",
      "date": "2022-06-06",
      "accessed": "2027-01-01",
      "status": "Published June 6, 2022. Specificity sets each representation’s quality. Zero means unacceptable. The sample implements a subset and chooses to return 406 when neither format qualifies."
    }
  ],
  "zh": {
    "title": "客户端拒收 CSV，通配符还能让它下载到 CSV 吗？",
    "summary": "售票处的报表接口提供 text/csv 和 application/json。用 Rust 按请求头 Accept 选择格式，每种格式以最具体的匹配为准，权重 q 默认为 1，0 表示拒收。优先选权重高的格式，同分且可用时选 CSV。\n对账程序先发来 */*, text/csv;q=0, application/json;q=0.6，第二次只把 JSON 的 q 改为 0，第三次改发 */*;q=0.5, text/*;q=0.8。\n\n第一次返回 200 application/json，通配符不能抵消对 CSV 的拒绝。\n第二次两种格式都被拒绝，返回 406，不发送报表。\n第三次 CSV 的权重为 0.8，JSON 为 0.5，返回 200 text/csv。",
    "focus": "每种表示先按媒体范围的具体程度确定权重，保留零权重对通配符的覆盖，再跨格式比较。区别请求头缺失、空列表和明确拒收。",
    "result": "三次依次得到 200 application/json、406 no report 和 200 text/csv。",
    "reason": "原生 Rust 只模拟报表格式和状态码，不启动 HTTP 服务或生成文件。仅处理 ASCII 字母数字及 + . - 组成的名称、通配范围和单个 q 参数。重复范围取最大权重，超出本例语法返回 400。"
  },
  "en": {
    "title": "Can a wildcard bring back a CSV report the client rejected?",
    "summary": "A box office serves reports as text/csv or application/json. In Rust, use the most specific Accept match for each format. Weight q defaults to 1 and 0 means unacceptable. Prefer the higher weight and favor CSV on a positive tie.\nThe reconciliation client sends */*, text/csv;q=0, application/json;q=0.6, then changes only the JSON weight to 0. Its third request sends */*;q=0.5, text/*;q=0.8.\n\nReturn 200 application/json first. The wildcard cannot override the CSV exclusion.\nBoth formats are excluded on the second request. Return 406 without a report.\nOn the third request CSV scores 0.8 and JSON scores 0.5. Return 200 text/csv.",
    "focus": "Assign weights by media range specificity within each representation, keeping zero as an override before comparing formats. Distinguish missing, empty and explicitly excluded choices.",
    "result": "The responses are 200 application/json, 406 no report and 200 text/csv in order.",
    "reason": "Native Rust simulates format and status selection without a server or files. Names use ASCII letters, digits and + . - only. Wildcard ranges and a single q parameter are supported. Duplicate ranges use the highest weight. Unsupported syntax returns 400."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "200 application/json\n406 no report\n200 text/csv",
  "excerpts": {
    "src/accept.rs:1-56": "94dd5e60c4624526",
    "src/lib.rs:1-42": "dae8b780e55d3997",
    "src/main.rs:1-15": "ec9e5667ebacab0e",
    "tests/reports.rs:1-47": "7689c65cfc7d5690"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:1-42}}
{{code:src/accept.rs:1-56}}
{{code:src/main.rs:1-15}}
{{code:tests/reports.rs:1-47}}

@@ en solution
### Code
{{code:src/lib.rs:1-42}}
{{code:src/accept.rs:1-56}}
{{code:src/main.rs:1-15}}
{{code:tests/reports.rs:1-47}}

@@ file src/lib.rs rust
mod accept;
use accept::Rule;

#[derive(Debug, PartialEq, Eq)]
pub enum Error {
    BadHeader,
    NotAcceptable,
}

fn weight(rules: &[Rule<'_>], kind: &str, sub: &str) -> u16 {
    // [zh] 先比范围的具体程度。同一范围重复时，本服务取较高权重。
    // [en] Rank by specificity, breaking duplicate ties by weight.
    rules
        .iter()
        .filter_map(|rule| {
            let rank = match (rule.kind, rule.sub) {
                ("*", "*") => 0,
                (k, "*") if k == kind => 1,
                (k, s) if k == kind && s == sub => 2,
                _ => return None,
            };
            // [zh] 零也要参与比较，否则通配符会让被拒绝的格式重新入选。
            // [en] Keep zero here or a wildcard can undo a veto.
            Some((rank, rule.q))
        })
        .max()
        .map_or(0, |(_, q)| q)
}

pub fn choose(header: Option<&str>) -> Result<&'static str, Error> {
    let lower = header.unwrap_or("*/*").to_ascii_lowercase();
    let rules = accept::parse(&lower)?;
    let csv = weight(&rules, "text", "csv");
    let json = weight(&rules, "application", "json");
    // [zh] 先排除两种格式都不可用的情况，再按服务约定同分优先 CSV。
    // [en] Reject two zeros before applying the CSV tie break.
    match (csv, json) {
        (0, 0) => Err(Error::NotAcceptable),
        (a, b) if a >= b => Ok("text/csv"),
        _ => Ok("application/json"),
    }
}

@@ file src/accept.rs rust
use crate::Error::{self, BadHeader};

pub struct Rule<'a> {
    pub kind: &'a str,
    pub sub: &'a str,
    pub q: u16,
}

fn quality(s: &str) -> Result<u16, Error> {
    let (whole, frac) = s.split_once('.').unwrap_or((s, ""));
    if frac.len() > 3 || !frac.bytes().all(|b| b.is_ascii_digit()) {
        return Err(BadHeader);
    }
    // [zh] 右侧补零，0.7 和 0.700 都记作 700。
    // [en] Pad on the right so 0.7 and 0.700 both mean 700.
    let mut value = 0;
    for (d, unit) in frac.bytes().zip([100, 10, 1]) {
        value += u16::from(d - b'0') * unit;
    }
    match whole {
        "0" => Ok(value),
        "1" if value == 0 => Ok(1000),
        _ => Err(BadHeader),
    }
}

fn name(s: &str) -> bool {
    !s.is_empty()
        && s.bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"+.-".contains(&b))
}

fn parse_one(item: &str) -> Result<Rule<'_>, Error> {
    let (media, q) = match item.split_once(';') {
        None => (item, 1000),
        Some((m, param)) => {
            let v = param.trim().strip_prefix("q=").ok_or(BadHeader)?;
            (m, quality(v)?)
        }
    };
    let (kind, sub) = media.trim().split_once('/').ok_or(BadHeader)?;
    if kind == "*" && sub == "*" || name(kind) && (sub == "*" || name(sub)) {
        Ok(Rule { kind, sub, q })
    } else {
        Err(BadHeader)
    }
}

pub fn parse(header: &str) -> Result<Vec<Rule<'_>>, Error> {
    header
        .split(',')
        .map(str::trim)
        .filter(|item| !item.is_empty())
        .map(parse_one)
        .collect()
}

@@ file src/main.rs rust
use report_format::{Error, choose};

fn main() {
    for accept in [
        "*/*, text/csv;q=0, application/json;q=0.6",
        "*/*, text/csv;q=0, application/json;q=0",
        "*/*;q=0.5, text/*;q=0.8",
    ] {
        match choose(Some(accept)) {
            Ok(media) => println!("200 {media}"),
            Err(Error::NotAcceptable) => println!("406 no report"),
            Err(Error::BadHeader) => println!("400 bad header"),
        }
    }
}

@@ file tests/reports.rs rust
use report_format::{Error::*, choose};

#[test]
fn three_downloads() {
    let first = "*/*, text/csv;q=0, application/json;q=0.6";
    let second = "*/*, text/csv;q=0, application/json;q=0";
    let third = "*/*;q=0.5, text/*;q=0.8";
    assert_eq!(choose(Some(first)), Ok("application/json"));
    assert_eq!(choose(Some(second)), Err(NotAcceptable));
    assert_eq!(choose(Some(third)), Ok("text/csv"));
}

#[test]
fn specific_downgrade_beats_wildcards_in_either_order() {
    let a = "text/*, text/csv;q=0.2, */*;q=0.201";
    let b = "*/*;q=0.201, TEXT/CSV;Q=0.2, text/*";
    for s in [a, b] {
        assert_eq!(choose(Some(s)), Ok("application/json"));
    }
    let block = "application/*;q=0, */*, text/*;q=0";
    assert_eq!(choose(Some(block)), Err(NotAcceptable));
}

#[test]
fn missing_empty_and_unsupported() {
    assert_eq!(choose(None), Ok("text/csv"));
    for header in ["", " , ", "image/png", "*/*;q=0"] {
        assert_eq!(choose(Some(header)), Err(NotAcceptable));
    }
}

#[test]
fn duplicate_ranges_and_ties() {
    let a = "text/*;q=0.7, text/*;q=0, */*;q=0.700";
    let b = "text/*;q=0, text/*;q=0.7, */*;q=0.700";
    for header in [a, b] {
        assert_eq!(choose(Some(header)), Ok("text/csv"));
    }
}

#[test]
fn reject_bad_weights_even_after_a_match() {
    for v in [".4", "1.001", "0.0001", "-1", "", "0.6;q=1"] {
        let header = format!("*/*, text/csv;q={v}");
        assert_eq!(choose(Some(&header)), Err(BadHeader));
    }
}
