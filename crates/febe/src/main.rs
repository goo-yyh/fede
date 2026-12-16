mod model;
mod parser;
mod runner;
mod workspace;

use anyhow::{Context, Result, ensure};
use std::{env, path::PathBuf};

fn main() -> Result<()> {
    let mut args = env::args().skip(1);
    let usage = "febe export|seal|verify [--strict] [PATH...]";
    let task = args.next().context(usage)?;
    if matches!(task.as_str(), "--help" | "-h" | "help") {
        println!(
            "{usage}\n\nexport  Read and validate the specified lessons. Print a JSON array.\nseal    Rewrite excerpt digests after reviewing every reference.\nverify  Execute and clean each lesson in a private workspace.\n\nThe default path is content/. --strict requires sealed excerpts."
        );
        return Ok(());
    }
    ensure!(
        matches!(task.as_str(), "export" | "seal" | "verify"),
        "{usage}"
    );
    if task == "verify" && runner::supervise()? {
        return Ok(());
    }
    let runner = if task == "verify" {
        Some(runner::Runner::new()?)
    } else {
        None
    };
    let mut opts = parser::Options {
        seal: task == "seal",
        ..Default::default()
    };
    let mut roots = vec![];
    for arg in args {
        if arg == "--strict" {
            opts.strict = true;
        } else {
            roots.push(PathBuf::from(arg));
        }
    }
    if roots.is_empty() {
        roots.push("content".into());
    }
    let mut paths = vec![];
    for root in roots {
        if task == "export" && root == std::path::Path::new("content") && !root.try_exists()? {
            continue;
        }
        parser::find(&root, &mut paths).with_context(|| root.display().to_string())?;
    }
    paths.sort();
    paths.dedup();
    ensure!(task == "export" || !paths.is_empty(), "no lessons found");
    let mut lessons = vec![];
    for path in paths {
        let lesson = parser::load(&path, &opts).with_context(|| path.display().to_string())?;
        match task.as_str() {
            "export" => lessons.push(lesson),
            "seal" => println!("sealed {}", path.display()),
            "verify" => {
                let status = runner
                    .as_ref()
                    .unwrap()
                    .verify(&lesson)
                    .with_context(|| path.display().to_string())?;
                let after =
                    parser::load(&path, &opts).with_context(|| path.display().to_string())?;
                ensure!(
                    serde_json::to_vec(&lesson)? == serde_json::to_vec(&after)?,
                    "{}: input changed during verification",
                    path.display()
                );
                println!("{status}");
            }
            _ => unreachable!(),
        }
    }
    if task == "export" {
        println!("{}", serde_json::to_string(&lessons)?);
    }
    Ok(())
}
