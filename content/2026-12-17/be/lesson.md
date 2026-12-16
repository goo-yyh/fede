---
{
  "date": "2026-12-17",
  "track": "be",
  "revision": 1,
  "types": [
    "源码解析",
    "底层原理",
    "工程难题"
  ],
  "tags": [
    "Rust",
    "Tokio",
    "MutexGuard"
  ],
  "sources": [
    {
      "title": "Tokio · 1.54.2 release",
      "url": "https://github.com/tokio-rs/tokio/releases/tag/tokio-1.54.2",
      "date": "2026-12-11",
      "accessed": "2026-12-17",
      "status": "Fixed (unstable)",
      "version": "1.54.2"
    },
    {
      "title": "Tokio · PR #8785",
      "url": "https://github.com/tokio-rs/tokio/pull/8785",
      "date": "2026-11-19",
      "accessed": "2026-12-17",
      "status": "Merged",
      "version": "9ed48b81"
    },
    {
      "title": "Tokio · Handle::cancel_op",
      "url": "https://github.com/tokio-rs/tokio/blob/tokio-1.54.2/tokio/src/runtime/io/driver/uring.rs#L313-L346",
      "date": "2026-12-11",
      "accessed": "2026-12-17",
      "status": "Source",
      "version": "1.54.2"
    },
    {
      "title": "Rust Reference · Temporary scopes",
      "url": "https://doc.rust-lang.org/reference/destructors.html#temporary-scopes",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "Reference"
    },
    {
      "title": "Rust Edition Guide · if let temporary scope",
      "url": "https://doc.rust-lang.org/edition-guide/rust-2024/temporary-if-let-scope.html",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "Rust 2024"
    },
    {
      "title": "Rust standard library · Mutex::lock",
      "url": "https://doc.rust-lang.org/std/sync/struct.Mutex.html#method.lock",
      "date": "living",
      "accessed": "2026-12-17",
      "status": "Stable"
    }
  ],
  "zh": {
    "title": "Rust 已经取走了值，为什么析构时还握着锁？",
    "summary": "从 Tokio 的一次取消操作追到 Rust 临时值的作用域。四种写法都会清空槽位，只有两种能在析构时重新拿到锁。",
    "focus": "沿着所有权的转移找到真正的解锁点，检查析构代码能否安全地回到同一个临界区。",
    "result": "Inline 与 IfLet 在持锁时销毁资源，观测为 WouldBlock。Split 与 Scoped 先解锁，析构时看到空槽位。",
    "reason": "依赖原生 std::sync::Mutex 的行为。以下为本机标准库模型的输出，未在 Linux 上运行 Tokio 的 io_uring 驱动。"
  },
  "en": {
    "title": "The value is out. Why is the Rust mutex still locked?",
    "summary": "Follow a Tokio cancellation into the lifetime of Rust temporaries. Four variants empty the slot. Only two let the destructor acquire its lock.",
    "focus": "Trace ownership to the actual unlock point and check whether disposal can safely revisit the same critical section.",
    "result": "Inline and IfLet destroy the resource while locked and report WouldBlock. Split and Scoped release the lock first. The destructor sees an empty slot.",
    "reason": "This experiment requires a native std::sync::Mutex. The output comes from a local standard-library model. We did not run the Linux io_uring driver in Tokio."
  },
  "mode": "documented",
  "entry": "src/main.rs",
  "environment": "Rust 1.96.0 · edition 2024 · macOS arm64",
  "checks": [],
  "output": "Inline -> WouldBlock\nIfLet -> WouldBlock\nSplit -> Empty\nScoped -> Empty",
  "excerpts": {
    "src/lib.rs:16-23": "00545809b5dbf823",
    "src/lib.rs:24-34": "1a2cfa92f089b344",
    "src/observation.rs:18-32": "84fffd0b69fbe9ac",
    "src/observation.rs:34-46": "92cee012b8058f95",
    "tests/boundaries.rs:14-26": "c684a94e8cb73ae1"
  }
}
---

@@ zh cancellation
### 一次取消，怎么又回到原来的锁？

一个线程、一把互斥锁、两个尚未清理的 I/O 操作。线程取消 A，把它从等待状态移出。就在释放旧状态的过程中，执行流回到同一套取消逻辑，试图取消 B。此时 A 仍握着锁。整条路径没有一次 `.await`，也不需要线程抢占。

[Tokio 1.54.2 的发布记录](https://github.com/tokio-rs/tokio/releases/tag/tokio-1.54.2)在 12 月 11 日的 `Fixed (unstable)` 中列出了一处 `io_uring` 修复。这次值得追的是调用链中看不见的那一跳。谁在取消 B？

[PR #8785 的回归测试](https://github.com/tokio-rs/tokio/pull/8785/files)给一个 `Waker` 安排了特殊的所有者。这个所有者还持有另一个进行中的文件操作。当等待队列释放最后一个这样的唤醒器时，所有者跟着析构，它持有的另一个操作也会被销毁，进而触发取消。

因此，检查临界区内有没有调用用户传入的函数还不够。**一次覆盖赋值、一次移除、一份引用计数归零，都可能让外部代码在锁内开始执行。**

@@ zh source
### 在补丁里找两个不同的释放条件

打开 [1.54.2 的 `Handle::cancel_op`](https://github.com/tokio-rs/tokio/blob/tokio-1.54.2/tokio/src/runtime/io/driver/uring.rs#L313-L346)。函数获取环上的锁，找到操作记录，用 `mem::replace` 写入已取消状态并接住旧值。接下来有两条关键路径。

- 操作还在等待。旧状态里可能带着 `Waker`。代码把旧状态绑定到 `previous`，显式释放 `guard`，再销毁 `previous`。内核仍可能读取的数据继续留在操作表里，直到操作完成。
- 驱动已收到完成通知，结果还没被取走。函数移除表项，把移出的记录交给 `cancelled`，再释放守卫。写缓冲区背后的所有者可能在析构时触发其他取消，因此这份记录要跨过解锁点。

这两条路径揭示了两个独立约束。第一个是**资源何时有资格销毁**，它取决于内核是否仍在使用数据。第二个是**销毁时允许握着哪把锁**，它取决于清理过程中可能触发的调用。已经发出取消请求，不能推出所有数据都可以立即释放。

下面只验证第二个约束。把驱动缩成一个共享槽位，预先假定资源已经可以释放。这样能把干扰项从实验里拿掉，也限定了实验结论的范围。

@@ zh observation
### 让资源自己报告析构的那一刻

槽位的类型是 `Arc<Mutex<Option<Item>>>`。外层调用者在整个实验中保留强引用。资源通过 `Weak` 回访槽位，避免形成强引用环。每次运行都新建槽位，只有当前线程访问它。

最直接的复现是让析构函数再调用一次 `lock()`。但[标准库对同线程重复加锁的说明](https://doc.rust-lang.org/std/sync/struct.Mutex.html#method.lock)允许死锁或 panic。拿一个超时当作实验结果，很难区分是锁没有释放，还是环境运行太慢。

我们可以直接问一个更窄的问题。**当 `Drop::drop` 开始执行时，这把锁能否立即取得？**

{{code:src/observation.rs:18-32}}

`try_lock()` 成功后仍要读槽位。`Empty` 表示拿到了锁，且槽位已空。`WouldBlock` 表示当下拿不到锁。由于没有其他竞争线程，可以把原因定位到外层守卫。若把这个判断搬到有竞争的生产环境，`WouldBlock` 本身不能告诉我们持锁者是谁。

获取到的内部守卫在匹配表达式结束时释放，随后才通过通道发送观测。锁中毒、槽位已被填回、所属对象已销毁都有不同结果，避免把所有异常解释为锁竞争。

@@ zh variants
### 四种写法，两个解锁点

先看最容易在评审中被放过的两种写法。

{{code:src/lib.rs:16-23}}

**Inline** 用 [`Option::take`](https://doc.rust-lang.org/std/option/enum.Option.html#method.take) 把原值移到返回的 `Option<T>` 中，原地留下 `None`。临时的 `MutexGuard` 一直存活到整条语句结束。为了完成这条语句，程序必须先调用 `drop` 销毁返回值。此时资源已经离开槽位，锁仍然存在。

**IfLet** 把释放动作挪进了花括号。临时守卫却是在被匹配的表达式中创建的，匹配成功时会覆盖整个成功分支。[Rust 2024 的作用域调整](https://doc.rust-lang.org/edition-guide/rust-2024/temporary-if-let-scope.html)会在匹配失败、进入 `else` 之前释放这类临时值，对这里的成功路径没有帮助。

把同一段操作拆开，观察哪个值跨过了语句边界。

{{code:src/lib.rs:24-34}}

**Split** 把拥有所有权的 `Option<T>` 交给 `removed`。创建临时守卫的语句在第一个分号结束，资源在下一条语句销毁。这里依赖 `take()` 返回的是拥有所有权的值。如果拿到的是受保护数据的借用，就不能据此把借用带出临界区。[临时值作用域规则](https://doc.rust-lang.org/reference/destructors.html#temporary-scopes)

**Scoped** 将守卫命名并放进内层块。块把资源送出去，守卫在离开块时释放。还要修改队列索引或计数时，这种写法尤其清楚，读代码就能看出哪些修改必须一起完成。

还有一种看似相同的改法。把命名守卫放到函数开头，然后调用 `drop(guard.take())`。最后一次借用已经结束，命名守卫本身仍然活着。要提前解锁，可以缩小守卫的作用域，或在拿到资源后显式 `drop(guard)`。

@@ zh proof
### 最后槽位为空，能证明解锁顺序吗？

调用端在移除操作返回后立即读取通道，确认只收到一次观测，检查发送端已断开，再检查外层锁可获取且槽位为空。

{{code:src/observation.rs:34-46}}

四个版本都能通过最后的空槽位检查。区别藏在消息内容里。用 Rust 1.96.0、edition 2024 在 macOS arm64 上运行 `cargo run --release --locked`，`Inline` 与 `IfLet` 都得到 `WouldBlock`，`Split` 与 `Scoped` 都得到 `Empty`。

再看两项不同的回归测试。

{{code:tests/boundaries.rs:14-26}}

`cargo test --locked` 与 `cargo test --release --locked` 各通过 4 项集成测试。临时把 `Scoped` 的分支体换成 `Inline`，核对释放顺序的测试收到 `WouldBlock`，期望为 `Empty`。其余 3 项仍然通过，包括重复移除空槽位的检查。**一个测试关心操作过程中什么时候解锁，另一个只关心操作结束后的状态。**

@@ zh tradeoff
### 解锁后清理，谁能重用这个槽位？

假设资源代表一台独占设备。旧值刚取走，另一个线程看见空槽位，立刻装入新资源。此时旧资源的析构可能还在关闭同一台设备。把清理移到锁外，解决了本例的重入问题，也让清理与下一次占用有机会重叠。

若业务允许重叠，取出再释放已经足够。若必须等设备关闭，可以在锁内把状态改为 `Closing(generation)`，解锁后清理，再次持锁时核对代次，最后发布 `Vacant`。清理失败时还要有明确的失败或重试状态。这是另一种业务约束下的设计推演，本例只验证了单槽位的析构顺序。

评审时可以把问题缩成一句话。**这行代码会不会让某个值的最后一个所有者消失？** 追到那一行，再去找真正的解锁点。

@@ en cancellation
### How does one cancellation come back to the same lock?

One thread, one mutex and two outstanding I/O operations. The thread cancels A and moves it out of the waiting state. While disposing of the old state, control re-enters the cancellation path to cancel B. A still holds the mutex. There is no `.await` along this path and no preemption is necessary.

The December 11 [Tokio 1.54.2 release](https://github.com/tokio-rs/tokio/releases/tag/tokio-1.54.2) lists an `io_uring` fix under `Fixed (unstable)`. The interesting part is the invisible edge in this call graph. Who cancelled B?

The [regression test in PR #8785](https://github.com/tokio-rs/tokio/pull/8785/files) gives a `Waker` an unusual owner. The owner holds another pending file operation. When the waiting entry releases the last such waker, the owner is destroyed. That drops the other operation and triggers its cancellation.

A review confined to explicit calls into user functions would miss this. **An overwrite, a removal or a reference count falling to zero can start running external code inside a critical section.**

@@ en source
### Find two separate release conditions in the patch

Open [`Handle::cancel_op` in 1.54.2](https://github.com/tokio-rs/tokio/blob/tokio-1.54.2/tokio/src/runtime/io/driver/uring.rs#L313-L346). It acquires the ring mutex, locates the operation and uses `mem::replace` to install the cancelled state while retaining the old value. Two cases matter.

- The operation is still waiting. Its previous state may contain a `Waker`. The code binds that state to `previous`, explicitly drops `guard` and then destroys `previous`. Data the kernel may still read remains in the operation table until completion.
- The driver has received a completion but the result has yet to be polled. The function removes the entry into `cancelled` before dropping the guard. The owner behind a write buffer may cancel another operation in its destructor, so the removed record must survive across the unlock point.

These paths expose two independent constraints. **When is disposal legal?** That depends on whether the kernel still needs the data. **Which lock may be held during disposal?** That depends on what the cleanup can call. Requesting cancellation alone gives no immediate license to release every buffer.

The experiment below isolates the second constraint. Reduce the driver to a shared slot and assume its item is already safe to release. That removes a source of noise and limits what our results can establish.

@@ en observation
### Let the resource report the instant of destruction

The slot has type `Arc<Mutex<Option<Item>>>`. The caller holds a strong reference throughout. The item uses a `Weak` link to reach the slot without introducing a strong ownership cycle. Every run gets a fresh slot visited by just one thread.

An obvious reproduction calls `lock()` again from the destructor. The [standard library's contract for recursive locking](https://doc.rust-lang.org/std/sync/struct.Mutex.html#method.lock) allows either a deadlock or a panic. A timeout alone would leave us guessing whether the mutex stayed locked or the environment simply ran slowly.

We can ask a narrower question directly. **Can `Drop::drop` acquire this mutex immediately?**

{{code:src/observation.rs:18-32}}

Even when `try_lock()` succeeds, read the slot. `Empty` means the destructor acquired the lock and found the resource gone. `WouldBlock` means it could not acquire the lock immediately. No other thread competes here, so that implicates the outer guard. In a concurrent production process, `WouldBlock` alone cannot identify the thread holding the lock.

Any inner guard expires when the match finishes, before the observation goes over the channel. Separate outcomes cover a poisoned mutex, a refilled slot and an owner that has disappeared. Conflating these failures would obscure the evidence.

@@ en variants
### Four spellings, two unlock points

Start with the two variants that can slip past a review.

{{code:src/lib.rs:16-23}}

**Inline** uses [`Option::take`](https://doc.rust-lang.org/std/option/enum.Option.html#method.take) to transfer the previous contents into a returned `Option<T>`, leaving `None` in the slot. The temporary `MutexGuard` lives to the end of the entire statement. To complete that statement the program must first call `drop` on the returned value. The resource has left the slot, and the lock is still held.

**IfLet** moves disposal into braces. The temporary guard originates in the expression being matched and survives throughout the successful branch. [Rust 2024 changes the drop scope](https://doc.rust-lang.org/edition-guide/rust-2024/temporary-if-let-scope.html) before entering `else` on a failed match. That rule cannot help our successful path.

Now split the same operation and watch which value crosses the statement boundary.

{{code:src/lib.rs:24-34}}

**Split** gives `removed` an owned `Option<T>`. The statement creating the temporary guard ends at the first semicolon. The next statement destroys the item. This depends on `take()` returning an owned value. If we had borrowed protected data, the same reasoning would give us no way to carry that borrow out of the critical section. [Temporary scope rules](https://doc.rust-lang.org/reference/destructors.html#temporary-scopes)

**Scoped** names the guard inside an inner block. The block returns the resource and releases its guard on exit. This is particularly readable when queue indexes or counters also need updating. Anyone reviewing the code can see which changes belong together.

One tempting edit places a named guard at the top of the function and calls `drop(guard.take())`. The final borrow may have ended, yet the guard itself remains alive. Narrow its scope or explicitly call `drop(guard)` after extracting the resource.

@@ en proof
### Can a final empty slot prove unlock order?

Immediately after removal the caller reads the channel, checks that exactly one message arrived and the sender disconnected, and verifies that the outer mutex is accessible and its slot empty.

{{code:src/observation.rs:34-46}}

Every variant passes that final empty-slot check. The distinction lies in the message. Running `cargo run --release --locked` on macOS arm64 with Rust 1.96.0, edition 2024 produced `WouldBlock` for Inline and IfLet, and `Empty` for Split and Scoped.

Compare these two regression tests.

{{code:tests/boundaries.rs:14-26}}

Both `cargo test --locked` and `cargo test --release --locked` passed all 4 integration tests. Temporarily replacing the Scoped body with Inline made the unlock-order test observe `WouldBlock` where it expected `Empty`. The other 3 tests still passed, including repeated removal from an empty slot. **One test checks an instant during the operation. The other checks the state left behind.**

@@ en tradeoff
### Who can reuse the slot during cleanup?

Suppose the resource owns an exclusive device. Another thread sees the newly empty slot and installs a replacement while the previous destructor is still closing that device. Moving cleanup outside the lock resolves this reentrancy hazard and opens a window for cleanup and reuse to overlap.

If overlap is legal, extraction followed by disposal suffices. If the device must close first, transition to `Closing(generation)` under the mutex. Unlock, finish cleanup, reacquire the lock and check the generation before publishing `Vacant`. Define a failure or retry state as well. This is a design extension for a different constraint. The experiment establishes only single-slot destruction order.

One question can focus a review. **Could this line release the last owner of a value?** Trace that line, then locate the actual unlock point.

@@ file src/lib.rs rust
mod observation;
pub use observation::{Observation, observe};

use std::sync::Mutex;

#[derive(Debug, Copy, Clone)]
pub enum Case {
    Inline,
    IfLet,
    Split,
    Scoped,
}

pub fn remove<T>(slot: &Mutex<Option<T>>, case: Case) {
    match case {
        Case::Inline => {
            drop(slot.lock().unwrap().take());
        }
        Case::IfLet => {
            if let Some(value) = slot.lock().unwrap().take() {
                drop(value);
            }
        }
        Case::Split => {
            let removed = slot.lock().unwrap().take();
            drop(removed);
        }
        Case::Scoped => {
            let removed = {
                let mut guard = slot.lock().unwrap();
                guard.take()
            };
            drop(removed);
        }
    }
}

@@ file src/observation.rs rust
use crate::{Case, remove};
use std::sync::{Arc, Mutex, TryLockError, Weak, mpsc};

#[derive(Debug, PartialEq, Eq)]
pub enum Observation {
    WouldBlock,
    Empty,
    Occupied,
    Poisoned,
    OwnerGone,
}

struct Item {
    slot: Weak<Mutex<Option<Item>>>,
    tx: mpsc::Sender<Observation>,
}

impl Drop for Item {
    fn drop(&mut self) {
        use Observation::*;
        let seen = match self.slot.upgrade() {
            None => OwnerGone,
            Some(slot) => match slot.try_lock() {
                Ok(guard) if guard.is_none() => Empty,
                Ok(_) => Occupied,
                Err(TryLockError::WouldBlock) => WouldBlock,
                Err(TryLockError::Poisoned(_)) => Poisoned,
            },
        };
        let _ = self.tx.send(seen);
    }
}

pub fn observe(case: Case) -> Observation {
    let slot = Arc::new(Mutex::new(None));
    let (tx, rx) = mpsc::channel();
    *slot.lock().unwrap() = Some(Item {
        slot: Arc::downgrade(&slot),
        tx,
    });
    remove(&slot, case);
    let seen = rx.try_recv().expect("missing drop observation");
    assert_eq!(rx.try_recv(), Err(mpsc::TryRecvError::Disconnected));
    assert!(slot.try_lock().expect("guard still alive").is_none());
    seen
}

@@ file src/main.rs rust
use drop_order::{Case::*, observe};

fn main() {
    for case in [Inline, IfLet, Split, Scoped] {
        println!("{case:?} -> {:?}", observe(case));
    }
}

@@ file tests/boundaries.rs rust
use drop_order::{Case::*, Observation::*, observe, remove};
use std::sync::Mutex;

#[test]
fn inline_drops_before_unlock() {
    assert_eq!(observe(Inline), WouldBlock);
}

#[test]
fn successful_if_let_keeps_the_guard() {
    assert_eq!(observe(IfLet), WouldBlock);
}

#[test]
fn split_and_scoped_release_first() {
    assert_eq!(observe(Split), Empty);
    assert_eq!(observe(Scoped), Empty);
}

#[test]
fn second_removal_is_harmless() {
    let slot = Mutex::new(Some(String::from("job")));
    remove(&slot, Scoped);
    remove(&slot, Scoped);
    assert!(slot.try_lock().unwrap().is_none());
}
