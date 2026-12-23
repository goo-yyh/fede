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
import { questionParts } from '../packages/question.mjs';

const date = '2026-12-17';
const dateArgs = ['--date', date];

function withDescription(lesson, lang, text) {
  const end = lesson.indexOf('\n---\n');
  const meta = JSON.parse(lesson.slice(4, end));
  meta[lang].summary = text;
  return '---\n' + JSON.stringify(meta) + lesson.slice(end);
}

function setup(t) {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(date + 'T15:59:59.999Z') });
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
  const examples = '.agents/skills/fede-daily/references/examples';
  cpSync(join(examples, 'stream-break'), join(drafts, 'fe'), { recursive: true });
  cpSync(join(examples, 'scatter-write'), join(drafts, 'be'), { recursive: true });
  const run = (...args) => daily([...dateArgs, ...args], { root });
  const clean = () => {
    assert.deepEqual(readdirSync(temp), []);
    assert.deepEqual(readdirSync(work).sort(), ['checkout', 'drafts', 'temp']);
  };
  return { root, drafts, destination, run, clean };
}

// Only the npm wrapper restores the real PATH to run the verifier.
function editorBin(root) {
  const bin = join(root, 'bin');
  mkdirSync(bin);
  writeFileSync(
    join(bin, 'npm'),
    `#!/bin/sh\nPATH=${JSON.stringify(process.env.PATH)}; export PATH\nexec npm "$@"\n`,
    { mode: 0o700 },
  );
  return bin;
}

test('a blank line sets the outcome boundary independently of sentence counts', () => {
  assert.deepEqual(
    questionParts('回看聊天记录。\n重连后收到两条回复。\n\n原消息不动。\n显示新消息数。', 'zh'),
    ['回看聊天记录。\n重连后收到两条回复。', '原消息不动。', '显示新消息数。'],
  );
  assert.deepEqual(questionParts('画线。\n\n有交点。出现拱桥。\n端点无桥。\n撤销后复原。', 'zh'), [
    '画线。',
    '有交点。出现拱桥。',
    '端点无桥。',
    '撤销后复原。',
  ]);
  assert.deepEqual(questionParts('Draw a line.\n\nIt crosses once. Undo restores the view.', 'en'), [
    'Draw a line.',
    'It crosses once. Undo restores the view.',
  ]);
  assert.deepEqual(questionParts('画线。拖动。\r\n\r\n只出现一个交点。', 'zh'), [
    '画线。拖动。',
    '只出现一个交点。',
  ]);
  assert.deepEqual(
    questionParts('A value is locked. Release it. Drop succeeds.', 'en', { legacy: true }),
    ['A value is locked. Release it.', 'Drop succeeds.'],
  );
});

test('offline plan has per-track time-bounded queries and rejects invalid identities', async (t) => {
  const { run, root, clean } = setup(t);
  const plan = await run('--plan');
  assert.deepEqual(plan.missing, ['fe', 'be']);
  assert.ok(plan.queries.fe.some((q) => q.includes('web.dev')));
  assert.ok(plan.queries.be.some((q) => q.includes('rust-lang.org')));
  for (const track of plan.missing) {
    const queries = plan.queries[track];
    assert.ok(queries.some((q) => q.includes('GitHub Trending')));
    assert.ok(queries.some((q) => q.includes('news.ycombinator.com')));
    assert.ok(queries.some((q) => q.includes('site:github.com inurl:pull')));
    assert.ok(queries.every((q) => q.endsWith('after:2026-12-10 before:2026-12-18')));
  }
  assert.deepEqual((await run('--plan', '--track', 'fe')).missing, ['fe']);
  await assert.rejects(daily(['--plan', '--date', '2026-02-29'], { root }), /date/);
  await assert.rejects(run('--track', '../root', '--plan'), /track/);
  assert.deepEqual(readdirSync(root), []);
  clean();
});

test('default plan fixes both days and the research window at Shanghai startup, even over New Year', async (t) => {
  const { root, run, clean } = setup(t);
  t.mock.timers.setTime(Date.parse('2026-12-31T15:59:59.999Z'));
  const pending = daily(['--plan'], { root });
  t.mock.timers.tick(1);
  const { editions } = await pending;
  assert.deepEqual(
    editions.map((e) => e.date),
    ['2026-12-31', '2027-01-01'],
  );
  for (const edition of editions) {
    assert.equal(edition.action, 'plan');
    assert.deepEqual(edition.missing, ['fe', 'be']);
    for (const track of edition.missing)
      assert.ok(edition.queries[track].every((q) => q.endsWith('after:2026-12-24 before:2027-01-01')));
  }
  const next = await daily(['--plan', '--track', 'be'], { root });
  assert.deepEqual(
    next.editions.map((e) => [e.date, ...e.missing]),
    [
      ['2027-01-01', 'be'],
      ['2027-01-02', 'be'],
    ],
  );
  assert.match(next.editions[1].queries.be[0], /after:2026-12-25 before:2027-01-02$/);
  assert.match((await run('--plan')).queries.fe[0], /after:2026-12-10 before:2026-12-18$/);
  assert.deepEqual(readdirSync(root), []);
  clean();
});

test('rolling generation keeps today on failure, resumes missing tracks, then skips both dates', async (t) => {
  const { root, drafts, destination, clean } = setup(t);
  const bin = editorBin(root);
  const previous = process.env.PATH;
  t.after(() => {
    process.env.PATH = previous;
  });
  process.env.PATH = bin;
  const tomorrow = '2026-12-18';
  const next = join(root, 'content', tomorrow);
  for (const folder of [destination, next]) {
    cpSync(join(drafts, 'be'), join(folder, 'be'), { recursive: true });
  }
  const existing = join(next, 'be', 'lesson.md');
  const keep = readFileSync(existing, 'utf8').replace(date, tomorrow);
  writeFileSync(existing, keep);
  const example = (name, day, source) => {
    const file = '.agents/skills/fede-daily/references/examples/' + name + '/lesson.md';
    const [, raw, body] = readFileSync(file, 'utf8').split(/^---$/m);
    const meta = JSON.parse(raw);
    meta.date = day;
    Object.assign(meta.sources[0], source);
    meta.zh.summary = meta.zh.summary.replace('。', '。\n');
    meta.en.summary = meta.en.summary.replace('. ', '.\n');
    return '---\n' + JSON.stringify(meta) + '\n---' + body;
  };
  const first = example('stream-break', date);
  const topic = date + ' ' + JSON.parse(first.split(/^---$/m)[1]).zh.title;
  function install(answer) {
    writeFileSync(
      join(bin, 'codex'),
      `#!${process.execPath}
const fs = require('node:fs');
const prompt = fs.readFileSync(0, 'utf8');
const today = prompt.includes('生成 ${date} 的一道 fe');
if (!prompt.includes('所有事件日不晚于 ${date}，accessed 记录本次查阅日期 ${date}') ||
    (!today && !prompt.includes(${JSON.stringify(topic)}))) process.exit(12);
const lesson = today ? ${JSON.stringify(first)} : ${JSON.stringify(answer)};
fs.writeFileSync('answer.json', JSON.stringify({lesson,cargoToml:'',cargoLock:''}));
console.log(JSON.stringify({type:'item.completed',item:{type:'web_search'}}));
`,
      { mode: 0o700 },
    );
  }
  for (const bad of [{ date: tomorrow }, { accessed: tomorrow }]) {
    install(example('typed-width', tomorrow, bad));
    await assert.rejects(
      daily([], { root }),
      /2026-12-18: Expected dated evidence available by 2026-12-17/,
    );
    assert.deepEqual(readdirSync(destination).sort(), ['be', 'fe']);
    assert.deepEqual(readdirSync(next), ['be']);
    clean();
  }
  install(example('typed-width', tomorrow));
  const { editions } = await daily([], { root });
  assert.equal(editions[0].action, 'skip');
  assert.deepEqual(editions[1], {
    date: tomorrow,
    action: 'verified',
    written: ['fe'],
    skipped: ['be'],
  });
  assert.equal(readFileSync(existing, 'utf8'), keep);
  assert.deepEqual(
    (await daily([], { root })).editions.map((e) => e.action),
    ['skip', 'skip'],
  );
  t.mock.timers.tick(1);
  const after = await daily(['--plan'], { root });
  assert.deepEqual(
    after.editions.map((e) => [e.date, ...e.missing]),
    [[tomorrow], ['2026-12-19', 'fe', 'be']],
  );
  clean();
});

test('offline editor checks track references, editorial rules, search, repair and isolation', async (t) => {
  const { root, run, clean } = setup(t);
  const bin = editorBin(root);
  const file = '.agents/skills/fede-daily/references/examples/stream-break/lesson.md';
  const legacy = readFileSync(file, 'utf8');
  const zh = '预览读完开头就退出，下一位读者读不到剩余内容。\n依次传入 A 和 B，分别试用两种退出方式。';
  const en =
    'A second reader loses the rest of the stream after a preview.\nQueue A and B and try both modes.';
  const addExample = (lesson, lang, description) => {
    const [, ...outcomes] = questionParts(JSON.parse(legacy.split(/^---$/m)[1])[lang].summary, lang);
    return withDescription(lesson, lang, description + '\n\n' + outcomes.join('\n'));
  };
  const lesson = addExample(addExample(legacy, 'zh', zh), 'en', en);
  const rules = readFileSync('.agents/skills/fede-daily/SKILL.md', 'utf8');
  const frontend = readFileSync('.agents/skills/fede-daily/references/frontend.md', 'utf8').trim();
  assert.ok(frontend.includes('## 按读者操作验收'));
  assert.ok(frontend.includes('## 用组件表达交互'));
  const agents = readFileSync('AGENTS.md', 'utf8').replaceAll('\r\n', '\n');
  const heading = '## 每日选题与出题标准';
  const start = agents.indexOf(heading);
  assert.notEqual(start, -1);
  const standards = agents
    .slice(start)
    .split(/\n##\s/)[0]
    .trim();
  assert.ok(standards.length > heading.length);
  const references = {
    fe: readFileSync('.agents/skills/fede-daily/references/examples/whiteboard-jumps/lesson.md', 'utf8'),
    be: readFileSync('.agents/skills/fede-daily/references/examples/ci-retry/lesson.md', 'utf8'),
  };
  for (const example of Object.values(references)) {
    const meta = JSON.parse(example.split(/^---$/m)[1]);
    for (const lang of ['zh', 'en']) {
      const [description, ...outcomes] = questionParts(meta[lang].summary, lang);
      assert.equal(description.split('\n').length, 2);
      assert.equal(outcomes.length, 3);
    }
  }
  const { queries } = await run('--plan');
  const prose = lesson.replace(/^### .+$/m, '$&\nHere is the detailed explanation.');
  const packedCss = lesson.replace('body {\n  font:', 'body { font:');
  assert.notEqual(packedCss, lesson);
  const missingTranslation = lesson.replace(/^ *\/\/ \[en\] .+$/m, '');
  const shortPrompt = withDescription(lesson, 'en', 'Read the stream.');
  const badRange = lesson.replaceAll(/-\d+}}/g, '-999999}}');
  assert.notEqual(badRange, lesson);
  const previous = process.env.PATH;
  function install(search, first = badRange, retry = lesson, track = 'fe') {
    const editor = `#!${process.execPath}
const fs = require('node:fs');
const prompt = fs.readFileSync(0,'utf8');
const args=process.argv.slice(2);
const allowed = ['--search','--ephemeral','--ignore-user-config','read-only','shell_tool','--output-schema'];
if (!allowed.every(value=>args.includes(value)) || process.env.FEDE_DUMMY_SECRET ||
 args[args.indexOf('--sandbox')+1]!=='read-only' ||
 !['shell_tool','unified_exec'].every(tool=>args[args.indexOf(tool)-1]==='--disable') ||
 !prompt.includes(${JSON.stringify(standards)}) ||
 prompt.includes(${JSON.stringify(frontend)}) !== ${track === 'fe'} ||
 prompt.includes('含 JS 时必须选择 React 或 Vue') !== ${track === 'fe'} ||
 prompt.includes('React 用 main.tsx 和 JSX 标签，Vue 用 App.vue') !== ${track === 'fe'} ||
 prompt.includes('## 内容与生产') || prompt.includes('## 页面与验收') || prompt.includes('## 发布与线上核验') ||
 !prompt.includes(${JSON.stringify(references[track])}) ||
 prompt.includes(${JSON.stringify(references[track === 'fe' ? 'be' : 'fe'])}) ||
 !prompt.includes(${JSON.stringify(rules)}) || !prompt.includes(${JSON.stringify(queries[track].join('\n'))}) ||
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
    for (const track of ['fe', 'be']) {
      install(false, lesson, lesson, track);
      await assert.rejects(run('--track', track), /No completed live web search/);
      clean();
    }
    for (const [lang, text] of [
      ['zh', zh],
      ['en', en],
    ]) {
      const missing = addExample(lesson, lang, text.replace('\n', ' '));
      install(true, missing, missing);
      await assert.rejects(run('--track', 'fe'), new RegExp(lang + '\\.summary: separate the scenario'));
      clean();
    }
    const repeated = addExample(lesson, 'zh', '原消息不动。\n原消息不动。');
    install(true, repeated, repeated);
    await assert.rejects(run('--track', 'fe'), /zh\.summary: expected distinct/);
    clean();
    const undated = lesson.replace('2026-10-02', 'living');
    const future = lesson.replace('2026-10-02', '2026-12-18');
    install(true, undated, future);
    await assert.rejects(run('--track', 'fe'), /Expected dated evidence/);
    clean();
    const copy = references.fe.replace(/"accessed": ".+"/g, `"accessed": "${date}"`);
    const renamed = copy.replace(/"(title|focus)": ".+"/g, '"$1": "Different"');
    install(true, copy, renamed);
    await assert.rejects(run('--track', 'fe'), /Repeated topic/);
    clean();
    const prior = join(root, 'content', '2026-12-16', 'fe');
    mkdirSync(prior, { recursive: true });
    writeFileSync(join(prior, 'lesson.md'), lesson.replace(date, '2026-12-16'));
    install(true, packedCss, packedCss);
    await assert.rejects(run('--track', 'fe'), /Repeated topic/);
    rmSync(prior, { recursive: true });
    clean();
    install(true, prose, prose);
    await assert.rejects(run('--track', 'fe'), /one code-only section/);
    clean();
    // Distinct second errors confirm each defect sent the editor through one repair attempt.
    install(true, lesson.replace("from './App.vue'", "from './missing.vue'"), missingTranslation);
    await assert.rejects(run('--track', 'fe'), /localized comments/);
    clean();
    install(true, lesson.replace('async function readHead(', 'async function @('), missingTranslation);
    await assert.rejects(run('--track', 'fe'), /localized comments/);
    clean();
    install(true, missingTranslation, shortPrompt);
    await assert.rejects(run('--track', 'fe'), /en\.summary/);
    clean();
    install(true, shortPrompt, missingTranslation);
    await assert.rejects(run('--track', 'fe'), /localized comments/);
    clean();
    install(true, badRange, packedCss);
    assert.deepEqual((await run('--track', 'fe')).written, ['fe']);
    const imported = readFileSync(join(root, 'content', date, 'fe', 'lesson.md'), 'utf8');
    assert.match(imported, /body \{\n  font:/);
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
    [withDescription(lesson, 'zh', '释放锁。检查析构顺序。'), /zh\.summary/],
    [withDescription(lesson, 'en', 'Unlock the mutex.\n\nUnlock the mutex.'), /en\.summary/],
    [withDescription(lesson, 'zh', '写入数据。\n\n先写一部分。重试完成。'), /zh\.summary/],
    [withDescription(lesson, 'zh', '写入数据。\n\n1、阻塞。\n2、重试。\n3、完成。'), /zh\.summary/],
    [withDescription(lesson, 'zh', '写入数据。\n\n阻塞。\n重试。\n重试。'), /zh\.summary/],
    [withDescription(lesson, 'en', 'Send bytes.\n\nPause.\nRetry.'), /en\.summary: match/],
    [withDescription(lesson, 'zh', '释放锁。\n\n检查析构顺序。\n\n额外段落。'), /zh\.summary/],
    [
      withDescription(lesson, 'zh', '写入数据。\n\n阻塞。\n重试。\n来源：https://example.org'),
      /zh\.summary/,
    ],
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

test('a new manual FE import cannot drop its framework or mislabel the runtime', async (t) => {
  const { root, drafts, clean } = setup(t);
  const path = join(drafts, 'fe', 'lesson.md');
  const [, raw, body] = readFileSync(path, 'utf8').split(/^---$/m);
  const meta = JSON.parse(raw);
  assert.equal(meta.runtime, 'vue');
  meta.date = '2026-12-21';
  for (const runtime of [undefined, 'react']) {
    const draft = '---\n' + JSON.stringify({ ...meta, runtime }) + '\n---' + body;
    writeFileSync(path, draft);
    await assert.rejects(
      daily(['--date', meta.date, '--track', 'fe', '--from', drafts], { root }),
      /component \.vue requires runtime vue/,
    );
    assert.equal(readFileSync(path, 'utf8'), draft);
    assert.deepEqual(readdirSync(root), []);
    clean();
  }
});

test('undated manual import only reads today, seals the copy and verifies both runtimes', async (t) => {
  const { root, drafts, destination, run, clean } = setup(t);
  const file = join(drafts, 'fe', 'lesson.md');
  const original = readFileSync(file, 'utf8');
  const [, raw, body] = original.split(/^---$/m);
  const meta = JSON.parse(raw);
  delete meta.excerpts;
  const unsealed = '---\n' + JSON.stringify(meta) + '\n---' + body;
  writeFileSync(file, unsealed);
  const result = await daily(['--from', drafts], { root });
  assert.equal(result.date, date);
  assert.deepEqual(readdirSync(join(root, 'content')), [date]);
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
    await assert.rejects(daily([], { root }), /already running/);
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
