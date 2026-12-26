---
{
  "date": "2026-12-27",
  "track": "be",
  "revision": 1,
  "types": [
    "工程实现"
  ],
  "tags": [
    "Rust",
    "Tree",
    "Cycle detection",
    "Batch updates"
  ],
  "sources": [
    {
      "title": "feat(taxonomy): term rename/merge/reassign, cycle check, terms:manage",
      "url": "https://github.com/yogesh-joshi-0333/mayocms/pull/374",
      "date": "2026-12-26",
      "accessed": "2026-12-26",
      "status": "Merged Dec 26 UTC. MayoCMS checks a proposed parent chain on a single term edit and returns 422 PARENT_CYCLE for a loop. The Rust example defines its own batch semantics, errors, IDs and in-memory paths."
    }
  ],
  "zh": {
    "title": "批量移动分类，别让目录绕成环",
    "summary": "编辑批量调整商品分类，顾客靠分类路径返回上一级。如果分类成了自己的祖先，顾客就走不到根。请用 Rust 保证每批修改要么全部生效，要么原样保留。\n起初有两条路径 A/B/C 和 D，左边是根。第一批把 A 移到 D 下、D 移到 C 下。第二批把 A 移到 C 下、C 移到 D 下。\n\n第一批的两项移动单独都合法，合起来却会成环，返回 Err(Cycle)。\n第一批被拒后，C 的路径仍是 A/B/C，D 仍是根。\n第二批返回 Ok(())。B 跟着 A 一起移动，路径变为 D/C/A/B。",
    "focus": "以整批更新后的父链判环，区分当前路径重复与多条路径共享祖先。旧树上单独合法的两条边可能一起成环，临时成环的前缀也可能被后续移动解开。",
    "result": "第一批返回 Err(Cycle)，保留 A/B/C 和 D。第二批返回 Ok(())，B 的路径是 D/C/A/B。",
    "reason": "原生 Rust 在内存中按批替换父节点映射，用单字符标识分类。未连接数据库，未验证并发编辑或崩溃恢复。"
  },
  "en": {
    "title": "Move categories in batches without creating a loop",
    "summary": "Editors rearrange product categories in batches. Shoppers following parent links cannot reach a root if a category becomes its own ancestor. Use Rust to apply each batch in full or leave the catalog unchanged.\nStart with paths A/B/C and D, roots on the left. First move A under D and D under C in one batch. Then move A under C and C under D in a second batch.\n\nEach move in the first batch is valid alone, but together they form a cycle and return Err(Cycle).\nAfter rejection, the path to C is still A/B/C and D is still a root.\nThe second batch returns Ok(()). B moves with A and its path becomes D/C/A/B.",
    "focus": "Check the final parent links as a batch. Distinguish revisiting the current path from sharing ancestors. Individually safe edits can form a cycle together, while a later edit can break a temporary loop.",
    "result": "The first batch returns Err(Cycle), preserving A/B/C and D. The second returns Ok(()) and the path to B becomes D/C/A/B.",
    "reason": "Native Rust replaces an in-memory parent map per batch using single-character category IDs. No database, concurrent editing or crash recovery was tested."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "A->D, D->C -> Err(Cycle)\nA = A\nB = A/B\nC = A/B/C\nD = D\nA->C, C->D -> Ok(())\nA = D/C/A\nB = D/C/A/B\nC = D/C\nD = D",
  "excerpts": {
    "src/lib.rs:1-84": "f967c3788a663062",
    "src/main.rs:1-15": "2f0e37dfaee724bc",
    "tests/moves.rs:1-52": "643afce60971eb2e"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:1-84}}
{{code:src/main.rs:1-15}}
{{code:tests/moves.rs:1-52}}

@@ en solution
### Code
{{code:src/lib.rs:1-84}}
{{code:src/main.rs:1-15}}
{{code:tests/moves.rs:1-52}}

@@ file src/lib.rs rust
use std::collections::{BTreeMap, BTreeSet};

pub type Id = char;
type Parents = BTreeMap<Id, Option<Id>>;

#[derive(Debug, PartialEq, Eq)]
pub enum Error {
    Unknown(Id),
    Repeated(Id),
    Cycle,
}

#[derive(Default, Debug, PartialEq, Eq)]
pub struct Catalog {
    parents: Parents,
}

impl Catalog {
    pub fn roots(ids: impl IntoIterator<Item = Id>) -> Self {
        Self {
            parents: ids.into_iter().map(|id| (id, None)).collect(),
        }
    }

    pub fn apply(&mut self, moves: &[(Id, Option<Id>)]) -> Result<(), Error> {
        let mut proposed = self.parents.clone();
        let mut changed = BTreeSet::new();
        for &(id, parent) in moves {
            if !proposed.contains_key(&id) {
                return Err(Error::Unknown(id));
            }
            if let Some(p) = parent
                && !proposed.contains_key(&p)
            {
                return Err(Error::Unknown(p));
            }
            if !changed.insert(id) {
                return Err(Error::Repeated(id));
            }
            proposed.insert(id, parent);
        }

        // [zh] 旧树无环，新环必经过至少一条改动的边。沿整批修改后的父链检查，不能逐条套用旧树。
        // [en] The old forest is acyclic, so every new cycle uses a changed edge. Walk the final parent links for the entire batch.
        let mut safe = BTreeSet::new();
        for start in changed {
            let mut path = BTreeSet::new();
            let mut cursor = Some(start);
            while let Some(id) = cursor {
                if safe.contains(&id) {
                    break;
                }
                if !path.insert(id) {
                    return Err(Error::Cycle);
                }
                cursor = proposed[&id];
            }
            // [zh] 只有到达根或已验证的路径，才能让后续分支复用这段检查结果。
            // [en] Only mark this path safe after reaching a root or a previously verified path.
            safe.extend(path);
        }
        self.parents = proposed;
        Ok(())
    }

    pub fn path(&self, id: Id) -> Result<String, Error> {
        let mut names = Vec::new();
        let mut cursor = Some(id);
        while let Some(node) = cursor {
            names.push(node.to_string());
            cursor = *self.parents.get(&node).ok_or(Error::Unknown(node))?;
        }
        names.reverse();
        Ok(names.join("/"))
    }
}

pub fn example() -> Catalog {
    let mut catalog = Catalog::roots(['A', 'B', 'C', 'D']);
    catalog
        .apply(&[('B', Some('A')), ('C', Some('B'))])
        .unwrap();
    catalog
}

@@ file src/main.rs rust
use catalog_moves::example;

fn main() {
    let mut catalog = example();
    for (request, moves) in [
        ("A->D, D->C", [('A', Some('D')), ('D', Some('C'))]),
        ("A->C, C->D", [('A', Some('C')), ('C', Some('D'))]),
    ] {
        let result = catalog.apply(&moves);
        println!("{request} -> {result:?}");
        for id in ['A', 'B', 'C', 'D'] {
            println!("{id} = {}", catalog.path(id).unwrap());
        }
    }
}

@@ file tests/moves.rs rust
use catalog_moves::{Catalog, Error::*, example};

fn paths(c: &Catalog) -> [String; 4] {
    ['A', 'B', 'C', 'D'].map(|id| c.path(id).unwrap())
}

#[test]
fn valid_alone_cyclic_together() {
    let first = ('A', Some('D'));
    let second = ('D', Some('C'));
    for single in [first, second] {
        assert_eq!(example().apply(&[single]), Ok(()));
    }
    let mut c = example();
    for batch in [[first, second], [second, first]] {
        assert_eq!(c.apply(&batch), Err(Cycle));
        assert_eq!(c, example());
        assert_eq!(paths(&c), ["A", "A/B", "A/B/C", "D"]);
    }
    let lift = ('C', Some('D'));
    let tuck = ('A', Some('C'));
    assert_eq!(c.apply(&[tuck]), Err(Cycle));
    assert_eq!(c.apply(&[tuck, lift]), Ok(()));
    assert_eq!(paths(&c), ["D/C/A", "D/C/A/B", "D/C", "D"]);
    let mut reverse = example();
    reverse.apply(&[lift, tuck]).unwrap();
    assert_eq!(paths(&reverse), paths(&c));
}

#[test]
fn invalid_edits_never_publish_a_prefix() {
    let mut c = example();
    let original = example();
    for (bad, error) in [
        (('D', Some('D')), Cycle),
        (('B', Some('Z')), Unknown('Z')),
        (('Z', None), Unknown('Z')),
        (('C', Some('B')), Repeated('C')),
    ] {
        assert_eq!(c.apply(&[('C', None), bad]), Err(error));
        assert_eq!(c, original);
    }
}

#[test]
fn shared_parent_paths_and_detaching_a_branch() {
    let mut c = example();
    c.apply(&[('A', Some('D')), ('C', Some('D'))]).unwrap();
    assert_eq!(paths(&c), ["D/A", "D/A/B", "D/C", "D"]);
    c.apply(&[('A', None)]).unwrap();
    assert_eq!(paths(&c), ["A", "A/B", "D/C", "D"]);
}
