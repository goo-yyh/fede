import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { daily } from '../scripts/daily.mjs';

const date = '2026-12-17';
const dateArgs = ['--date', date];

function withDescription(lesson, lang, text) {
  const end = lesson.indexOf('\n---\n');
  const meta = JSON.parse(lesson.slice(4, end));
  meta[lang].summary = text;
  return '---\n' + JSON.stringify(meta) + lesson.slice(end);
}

function setup(t) {
  const work = mkdtempSync(join(tmpdir(), 'fede-workflow-test-'));
  const root = join(work, 'checkout');
  const drafts = join(work, 'drafts');
  const temp = join(work, 'temp');
  const destination = join(root, 'content', date);
  const previous = process.env.TMPDIR;
  t.after(() => {
    if (previous === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = previous;
    rmSync(work, { recursive: true, force: true });
  });
  mkdirSync(root);
  mkdirSync(temp);
  process.env.TMPDIR = temp;
  cpSync(join('content', date), drafts, { recursive: true });
  const run = (...args) => daily([...dateArgs, ...args], { root });
  const clean = () => {
    assert.deepEqual(readdirSync(temp), []);
    assert.deepEqual(readdirSync(work).sort(), ['checkout', 'drafts', 'temp']);
  };
  return { root, drafts, destination, run, clean };
}

test('offline plan has per-track time-bounded queries and rejects invalid identities', async (t) => {
  const { run, root, clean } = setup(t);
  const plan = await run('--plan');
  assert.deepEqual(plan.missing, ['fe', 'be']);
  assert.ok(plan.queries.fe.some((q) => q.includes('web.dev')));
  assert.ok(plan.queries.be.some((q) => q.includes('rust-lang.org')));
  assert.ok(plan.queries.be.every((q) => q.includes('before:2026-12-18')));
  assert.deepEqual((await run('--plan', '--track', 'fe')).missing, ['fe']);
  await assert.rejects(daily(['--plan', '--date', '2026-02-29'], { root }), /date/);
  await assert.rejects(run('--track', '../root', '--plan'), /track/);
  assert.deepEqual(readdirSync(root), []);
  clean();
});

test('offline editor double checks the search receipt, repair bound and restricted subprocess', async (t) => {
  const { root, run, clean } = setup(t);
  const bin = join(root, 'bin');
  mkdirSync(bin);
  const file = '.agents/skills/fede-daily/references/examples/stream-break/lesson.md';
  const lesson = readFileSync(file, 'utf8');
  const prose = lesson.replace(/^### .+$/m, '$&\nHere is the detailed explanation.');
  const packedCss = lesson.replace('body {\n  font:', 'body { font:');
  assert.notEqual(packedCss, lesson);
  const missingTranslation = lesson.replace(/^ *\/\/ \[en\] .+$/m, '');
  const shortPrompt = withDescription(lesson, 'en', 'Read the stream.');
  const badRange = lesson.replaceAll(/-\d+}}/g, '-999999}}');
  assert.notEqual(badRange, lesson);
  const previous = process.env.PATH;
  // No model invocation. Limit PATH to the test doubles. Only the npm
  // wrapper restores the real executable path for the local verifier.
  writeFileSync(
    join(bin, 'npm'),
    `#!/bin/sh\nPATH=${JSON.stringify(previous)}; export PATH\nexec npm "$@"\n`,
    { mode: 0o700 },
  );
  function install(search, first = badRange, retry = lesson) {
    const editor = `#!${process.execPath}
const fs = require('node:fs');
const prompt = fs.readFileSync(0,'utf8');
const args=process.argv.slice(2);
const allowed = ['--search','--ephemeral','--ignore-user-config','read-only','shell_tool','--output-schema'];
if (!allowed.every(value=>args.includes(value)) || process.env.FEDE_DUMMY_SECRET ||
 !prompt.includes('单题文件契约') || !prompt.includes('fede-daily') || !prompt.includes('完整题干') ||
 !prompt.includes('// [zh]') || !prompt.includes('// [en]')) process.exit(12);
const answer = prompt.includes('上次候选稿') ? ${JSON.stringify(retry)} : ${JSON.stringify(first)};
fs.writeFileSync('answer.json', JSON.stringify({lesson:answer,cargoToml:'',cargoLock:''}));
console.log(JSON.stringify({type:'item.completed',item:{type:${JSON.stringify(search ? 'web_search' : 'agent_message')}}}));
`;
    writeFileSync(join(bin, 'codex'), editor, { mode: 0o700 });
  }
  const sentinel = process.env.FEDE_DUMMY_SECRET;
  try {
    process.env.PATH = bin;
    process.env.FEDE_DUMMY_SECRET = 'should-not-leak';
    install(false);
    await assert.rejects(run('--track', 'fe'), /No completed live web search/);
    clean();
    install(true, prose, prose);
    await assert.rejects(run('--track', 'fe'), /one code-only section/);
    clean();
    // Distinct second errors confirm each defect sent the editor through one repair attempt.
    install(true, packedCss, missingTranslation);
    await assert.rejects(run('--track', 'fe'), /localized comments/);
    clean();
    install(true, missingTranslation, shortPrompt);
    await assert.rejects(run('--track', 'fe'), /en\.summary/);
    clean();
    install(true, shortPrompt, missingTranslation);
    await assert.rejects(run('--track', 'fe'), /localized comments/);
    clean();
    install(true);
    assert.deepEqual((await run('--track', 'fe')).written, ['fe']);
    clean();
  } finally {
    process.env.PATH = previous;
    if (sentinel === undefined) delete process.env.FEDE_DUMMY_SECRET;
    else process.env.FEDE_DUMMY_SECRET = sentinel;
  }
});

test('manual imports reject vague prompts and incomplete comment pairs before writing', async (t) => {
  const { drafts, root, run, clean } = setup(t);
  const path = join(drafts, 'be', 'lesson.md');
  const lesson = readFileSync(path, 'utf8');
  const invalid = [
    [withDescription(lesson, 'zh', '处理数据。处理数据。'), /zh\.summary/],
    [withDescription(lesson, 'en', 'Unlock the mutex.'), /en\.summary/],
    [withDescription(lesson, 'zh', '释放锁。检查析构顺序。来源：https://example.org'), /zh\.summary/],
    [lesson.replace(/^ *\/\/ \[zh\] .+$/m, ''), /localized comments/],
  ];
  for (const [draft, reason] of invalid) {
    assert.notEqual(draft, lesson);
    writeFileSync(path, draft);
    await assert.rejects(run('--from', drafts, '--track', 'be'), reason);
    assert.equal(readFileSync(path, 'utf8'), draft);
    assert.deepEqual(readdirSync(root), []);
    clean();
  }
});

test('real double import seals the copy, verifies both runtimes and skips completed dates', async (t) => {
  const { drafts, destination, run, clean } = setup(t);
  const file = join(drafts, 'fe', 'lesson.md');
  const original = readFileSync(file, 'utf8');
  const [, raw, body] = original.split(/^---$/m);
  const meta = JSON.parse(raw);
  delete meta.excerpts;
  const unsealed = '---\n' + JSON.stringify(meta) + '\n---' + body;
  writeFileSync(file, unsealed);
  const result = await run('--from', drafts);
  assert.deepEqual(result.written, ['fe', 'be']);
  assert.deepEqual(readdirSync(join(destination, 'be')).sort(), ['deps', 'lesson.md']);
  assert.deepEqual(readdirSync(join(destination, 'be', 'deps')).sort(), ['Cargo.lock', 'Cargo.toml']);
  assert.deepEqual(readdirSync(join(destination, 'fe')), ['lesson.md']);
  assert.match(readFileSync(join(destination, 'fe', 'lesson.md'), 'utf8'), /"excerpts"/);
  assert.equal(readFileSync(file, 'utf8'), unsealed);
  assert.equal((await run()).action, 'skip');
  assert.equal((await run('--from', join(drafts, 'absent'))).action, 'skip');
  clean();
});

test('a one-sided import preserves the other direction and accepts a single bundle', async (t) => {
  const { drafts, destination, run, clean } = setup(t);
  cpSync(join(drafts, 'fe'), join(destination, 'fe'), { recursive: true });
  const keep = readFileSync(join(destination, 'fe', 'lesson.md'));
  assert.deepEqual((await run('--plan')).missing, ['be']);
  const result = await run('--track', 'be', '--from', join(drafts, 'be'));
  assert.deepEqual(result.written, ['be']);
  assert.deepEqual(readFileSync(join(destination, 'fe', 'lesson.md')), keep);
  clean();
});

test('allowlist and identity failures never mutate supplied drafts or the checkout', async (t) => {
  const { root, run, drafts, clean } = setup(t);
  writeFileSync(join(drafts, 'fe', 'run.log'), 'test');
  await assert.rejects(run('--from', drafts), /only lesson/);
  symlinkSync(join(drafts, 'fe', 'lesson.md'), join(drafts, 'be', 'deps', 'link'));
  await assert.rejects(run('--from', drafts, '--track', 'be'), /only lesson/);
  await assert.rejects(run('--from', join(drafts, 'fe'), '--track', 'be'), /only lesson/);
  const other = join(drafts, 'standalone');
  mkdirSync(other);
  symlinkSync(join(drafts, 'fe', 'lesson.md'), join(other, 'lesson.md'));
  await assert.rejects(run('--from', other, '--track', 'fe'), /Invalid or missing/);
  assert.equal(readFileSync(join(drafts, 'fe', 'run.log'), 'utf8'), 'test');
  assert.deepEqual(readdirSync(root), []);
  clean();
});

test('a real failed Rust assertion keeps even a successful FE out of a new edition', async (t) => {
  const { root, run, drafts, clean } = setup(t);
  const file = join(drafts, 'be', 'lesson.md');
  const text = readFileSync(file, 'utf8');
  const i = text.indexOf('\n---\n');
  const header = JSON.parse(text.slice(4, i));
  header.output = 'wrong output';
  writeFileSync(file, '---\n' + JSON.stringify(header) + text.slice(i));
  await assert.rejects(run('--from', drafts), /stdout differs/);
  assert.deepEqual(readdirSync(root), []);
  clean();
});

test('date lock prevents a competing import and interruption releases the lease', async (t) => {
  const { root, run, drafts, clean } = setup(t);
  const stop = new AbortController();
  const running = daily([...dateArgs, '--from', drafts], { root, signal: stop.signal });
  const rejected = assert.rejects(running, /interrupted|aborted/);
  try {
    await assert.rejects(run('--from', drafts), /already running/);
  } finally {
    stop.abort();
    await rejected;
  }
  assert.deepEqual(readdirSync(root), []);
  clean();
});

test('unavailable CLI has a recoverable failure without contacting any provider', async (t) => {
  const { root, run, clean } = setup(t);
  const previous = process.env.PATH;
  try {
    process.env.PATH = root;
    await assert.rejects(run('--track', 'fe'), /codex unavailable/);
  } finally {
    process.env.PATH = previous;
  }
  assert.deepEqual(readdirSync(root), []);
  clean();
});
