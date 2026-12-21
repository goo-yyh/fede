---
{
  "date": "2026-12-22",
  "track": "be",
  "revision": 1,
  "types": [
    "工程实现",
    "底层原理"
  ],
  "tags": [
    "Rust",
    "BinaryHeap",
    "Apportionment",
    "Integer rounding"
  ],
  "sources": [
    {
      "title": "l10n-brazil PR #356 · Split payment apportionment can assign negative shares",
      "url": "https://github.com/akretion/l10n-brazil/pull/356",
      "date": "2026-12-18",
      "accessed": "2026-12-21",
      "status": "Open proposal, checked against the patch. It apportions two taxes in whole cents with a shared installment cap and maturity tie-break. The two shop fees, inputs, priority queue and errors here are independent teaching choices."
    }
  ],
  "zh": {
    "title": "分摊两笔费用，别让某期扣成负数",
    "summary": "商家按每期收款额的比例分摊服务费和配送费。两笔费用各自凑整，可能把同一期的钱扣两遍，让结算单出现负数。请用 Rust 生成逐期明细，供出纳核对实收。\n四期按到期顺序收 1、1、1、3 分。先分 2 分服务费，再按原比例分配送费，每笔先取整数分，余款逐分补给还有余额且离应分金额差得最多的一期，差额相同先补早到期的。配送费依次按 5、3、4 分独立试算。\n\n配送费为 5 分时，两项共 7 分，超过总收款 6 分，返回 OverBudget，不出明细。\n改为 3 分，服务费分成 1、0、0、1 分。第一期已扣完，配送费分成 0、1、1、1 分，只有第四期实收 1 分。\n改为 4 分，服务费不变，配送费分成 0、1、1、2 分，四期实收都为 0 分。",
    "focus": "以原收款额为权重，在两项费用间共享每期额度。用整数分子比较欠额，优先队列逐分补差并跳过已满期次。",
    "result": "配送费为 5 分时拒绝出单，为 3 分时第四期剩 1 分，为 4 分时四期余额均为 0 分。",
    "reason": "本机原生 Rust 只在内存中按到期顺序试算非负整数分，不涉及税务规则、银行文件或实际扣款。"
  },
  "en": {
    "title": "Split two fees without overdrawing an installment",
    "summary": "A shop spreads service and delivery fees in proportion to each installment. Rounding the fees independently can charge the same cent twice. Produce a Rust statement so the cashier can check each net payment.\nIn due date order the payments are 1, 1, 1 and 3 cents. Allocate 2 cents for service first, then use the original weights for delivery. For each fee take whole cents first, then give each spare cent to the payment with room and the largest shortfall from its exact share, breaking ties by earlier due date. Try delivery quotes of 5, 3 and 4 cents independently.\n\nAt 5 cents the fees total 7 against receipts of 6. Return OverBudget with no statement.\nAt 3 cents the service shares are 1, 0, 0 and 1. The first payment is full, so delivery takes 0, 1, 1 and 1. Only the fourth payment nets 1 cent.\nAt 4 cents the service shares stay the same. Delivery takes 0, 1, 1 and 2, leaving 0 cents on every payment.",
    "focus": "Use original payment weights but share capacity across fees. Rank integer shortfall numerators in a priority queue, skipping full installments.",
    "result": "A delivery fee of 5 cents fails. At 3 cents the fourth payment nets 1 cent. At 4 cents all payments net 0 cents.",
    "reason": "Native Rust models nonnegative integer cents in memory in due date order. No tax rules, bank files or actual charges are involved."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "service=2 delivery=5\nOverBudget\nservice=2 delivery=3\n1: 1 + 0 + 0 = 1\n2: 0 + 1 + 0 = 1\n3: 0 + 1 + 0 = 1\n4: 1 + 1 + 1 = 3\nservice=2 delivery=4\n1: 1 + 0 + 0 = 1\n2: 0 + 1 + 0 = 1\n3: 0 + 1 + 0 = 1\n4: 1 + 2 + 0 = 3",
  "excerpts": {
    "src/lib.rs:1-71": "b3d9f2fb969d21e5",
    "src/main.rs:1-23": "ee5cc9d7944442da",
    "tests/test.rs:1-57": "f7c71e70e4a9fcac"
  }
}
---

@@ zh solution
### 代码
{{code:src/lib.rs:1-71}}
{{code:src/main.rs:1-23}}
{{code:tests/test.rs:1-57}}

@@ en solution
### Code
{{code:src/lib.rs:1-71}}
{{code:src/main.rs:1-23}}
{{code:tests/test.rs:1-57}}

@@ file src/lib.rs rust
use std::cmp::Reverse;
use std::collections::BinaryHeap;

#[derive(Debug, PartialEq, Eq)]
pub enum Error {
    NoPayments,
    OverBudget,
}

#[derive(Debug, PartialEq, Eq)]
pub struct Line {
    pub service: u32,
    pub delivery: u32,
    pub net: u32,
}

fn allocate(target: u32, amounts: &[u32], total: i128, room: &mut [u32]) -> Vec<u32> {
    let mut shares = Vec::with_capacity(amounts.len());
    let mut left = target;
    let mut queue = BinaryHeap::new();
    for (i, &amount) in amounts.iter().enumerate() {
        // [zh] 用同一个分母比较余数。两项合计不超预算，第一项即使进一也给第二项留足了整数部分。
        // [en] Compare remainders over one denominator. Even rounding the first fee up leaves room for the second fee's floor.
        let product = i128::from(amount) * i128::from(target);
        let base = (product / total) as u32;
        shares.push(base);
        left -= base;
        room[i] -= base;
        if room[i] > 0 {
            queue.push((product % total, Reverse(i)));
        }
    }

    // [zh] 先补离应得份额差得最多的那期。同分时早到期的优先，已满的期次不再入队。
    // [en] Fill the largest shortfall first. Earlier payments win ties and full payments leave the queue.
    for _ in 0..left {
        let (gap, Reverse(i)) = queue.pop().expect("budget checked");
        shares[i] += 1;
        room[i] -= 1;
        if room[i] > 0 {
            // [zh] 多分一分，差额的分子就减少一个分母。其他期次满额时，这一期还可能继续承接余款。
            // [en] One cent reduces the numerator by a full denominator. This line may take more if others are full.
            queue.push((gap - total, Reverse(i)));
        }
    }
    shares
}

pub fn plan(amounts: &[u32], service: u32, delivery: u32) -> Result<Vec<Line>, Error> {
    let total = amounts.iter().map(|&x| i128::from(x)).sum::<i128>();
    if total == 0 {
        return Err(Error::NoPayments);
    }
    if i128::from(service) + i128::from(delivery) > total {
        return Err(Error::OverBudget);
    }
    // [zh] 两笔费用都按原收款额加权，第二笔只能用第一笔扣完后剩下的额度。
    // [en] Weight both fees by the original payments but charge the second against the remaining capacity.
    let mut room = amounts.to_vec();
    let first = allocate(service, amounts, total, &mut room);
    let second = allocate(delivery, amounts, total, &mut room);
    Ok(room
        .into_iter()
        .enumerate()
        .map(|(i, net)| Line {
            service: first[i],
            delivery: second[i],
            net,
        })
        .collect())
}

@@ file src/main.rs rust
use fee_plan::plan;

fn main() {
    let amounts = [1, 1, 1, 3];
    for delivery in [5, 3, 4] {
        println!("service=2 delivery={delivery}");
        match plan(&amounts, 2, delivery) {
            Err(error) => println!("{error:?}"),
            Ok(lines) => {
                for (i, line) in lines.iter().enumerate() {
                    println!(
                        "{}: {} + {} + {} = {}",
                        i + 1,
                        line.service,
                        line.delivery,
                        line.net,
                        amounts[i]
                    );
                }
            }
        }
    }
}

@@ file tests/test.rs rust
use fee_plan::{Error, plan};

fn rows(amounts: &[u32], a: u32, b: u32) -> Vec<(u32, u32, u32)> {
    plan(amounts, a, b)
        .unwrap()
        .into_iter()
        .map(|x| (x.service, x.delivery, x.net))
        .collect()
}

#[test]
fn same_order_three_quotes() {
    let payments = [1, 1, 1, 3];
    assert_eq!(plan(&payments, 2, 5), Err(Error::OverBudget));
    assert_eq!(
        rows(&payments, 2, 3),
        [(1, 0, 0), (0, 1, 0), (0, 1, 0), (1, 1, 1)]
    );
    assert_eq!(
        rows(&payments, 2, 4),
        [(1, 0, 0), (0, 1, 0), (0, 1, 0), (1, 2, 0)]
    );
}

#[test]
fn boundaries() {
    assert_eq!(plan(&[], 0, 0), Err(Error::NoPayments));
    assert_eq!(plan(&[0, 0], 1, 0), Err(Error::NoPayments));
    assert_eq!(rows(&[0, 2, 5], 0, 2), [(0, 0, 0), (0, 1, 1), (0, 1, 4)]);
    let m = u32::MAX;
    assert_eq!(
        rows(&[m, m], m, m),
        [(m / 2 + 1, m / 2, 0), (m / 2, m / 2 + 1, 0)]
    );
}

#[test]
fn every_cent_is_accounted_for() {
    for a in 0..=5 {
        for b in 0..=5 {
            for c in 1..=5 {
                let sum = a + b + c;
                for x in 0..=sum {
                    for y in 0..=sum - x {
                        let lines = plan(&[a, b, c], x, y).unwrap();
                        assert_eq!(lines.len(), 3);
                        assert_eq!(lines.iter().map(|r| r.service).sum::<u32>(), x);
                        assert_eq!(lines.iter().map(|r| r.delivery).sum::<u32>(), y);
                        for (line, amount) in lines.iter().zip([a, b, c]) {
                            assert_eq!(line.service + line.delivery + line.net, amount);
                        }
                    }
                }
            }
        }
    }
}
