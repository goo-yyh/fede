import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import {
  mkdtempSync,
  rmSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  symlinkSync,
  mkdirSync,
} from 'node:fs';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

// Deliberately exercise the published CLI binary, never a stub runner or a live site.
execFileSync('cargo', ['build', '--quiet', '--locked', '-p', 'febe']);
const metadata = JSON.parse(execFileSync('cargo', ['metadata', '--format-version', '1', '--no-deps']));
const binary = join(metadata.target_directory, 'debug', 'febe');

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'febe-engine-tests-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, 'lesson.md');
  const header = {
    date: '2026-12-17',
    track: 'fe',
    revision: 1,
    types: ['工程实现'],
    tags: ['DOM'],
    sources: [
      {
        title: 'HTML',
        url: 'https://html.spec.whatwg.org/',
        date: 'living',
        accessed: '2026-12-17',
        status: 'Living Standard',
      },
    ],
    zh: { title: '检查', summary: '测试', focus: '展示', result: '答案为 42', reason: '' },
    en: { title: 'Probe', summary: 'Test', focus: 'Render', result: 'Answer is 42', reason: '' },
    mode: 'browser',
    entry: 'index.html',
    environment: 'Chrome',
    checks: [
      { selector: 'button', click: true },
      { selector: 'output', text: '42' },
    ],
    output: '',
  };
  const lesson =
    [
      '@@ zh test',
      '### 检查',
      '{{code:app.js:1-1}}',
      '@@ en test',
      '### Probe',
      '{{code:app.js:1-1}}',
      '@@ file index.html html',
      '<button>Run</button><output></output>',
      '@@ file app.js javascript',
      'document.querySelector("button").onclick=()=>{document.querySelector("output").textContent="42"};',
    ].join('\n') + '\n';
  const write = (body = lesson) =>
    writeFileSync(path, '---\n' + JSON.stringify(header) + '\n---\n' + body);
  const command = (task, ...args) =>
    execFileSync(binary, [task, path, ...args], {
      encoding: 'utf8',
      stdio: 'pipe',
      env: { ...process.env, TMPDIR: root },
    });
  const launch = (limit) =>
    spawn(binary, ['verify', path, '--strict'], {
      env: { ...process.env, TMPDIR: root, FEBE_VERIFY_TIMEOUT: String(limit) },
    });
  const workspaces = () => readdirSync(root).filter((name) => name.startsWith('febe-verify-v1-'));
  const verifyClean = () => assert.deepEqual(readdirSync(root), ['lesson.md']);
  write();
  return { root, header, lesson, path, write, command, launch, workspaces, verifyClean };
}

test('export and seal guard source paths, translations, stale ranges, and dependencies', (t) => {
  const { root, path, command, lesson, write, header } = fixture(t);
  assert.throws(() => command('export', '--strict'), /missing excerpts/);
  command('seal');
  const [entry] = JSON.parse(command('export', '--strict'));
  assert.equal(entry.files[1].path, 'app.js');
  assert.equal(entry.sections.en[0].id, 'test');
  assert.equal(entry.excerpts['app.js:1-1'].length, 16);
  const sealed = readFileSync(path, 'utf8');
  writeFileSync(path, sealed.replace('textContent="42"', 'textContent="43"'));
  assert.throws(() => command('export'), /changed excerpt/);
  writeFileSync(path, sealed.replace('Answer is 42', 'Answer is 43'));
  assert.throws(() => command('export'), /numeric results differ/);
  for (const [body, error] of [
    [lesson.replace('@@ file app.js', '@@ file ../app.js'), /unsafe path/],
    [lesson.replace('@@ en test', '@@ en hello'), /IDs differ/],
    [lesson.replace('app.js:1-1', 'app.js:1-2'), /references differ/],
    [lesson.replaceAll('app.js:1-1', 'app.js:1-2'), /out of bounds/],
    [lesson + '@@ file App.js javascript\nx\n', /duplicate file/],
  ]) {
    write(body);
    assert.throws(() => command('seal'), error);
  }
  header.date = '2026-02-29';
  write();
  assert.throws(() => command('seal'), /invalid date/);
  header.date = '2026-12-17';
  Object.assign(header, {
    track: 'be',
    mode: 'documented',
    entry: 'src/main.rs',
    checks: [],
    output: '42',
  });
  header.en.reason = header.zh.reason = 'native';
  write(
    lesson
      .replaceAll('app.js', 'src/main.rs')
      .replace('src/main.rs javascript', 'src/main.rs rust')
      .replace('index.html html', 'src/lib.rs rust'),
  );
  assert.throws(() => command('seal'), /deps/);
  mkdirSync(join(root, 'deps'));
  symlinkSync(path, join(root, 'deps', 'Cargo.toml'));
  assert.throws(() => command('seal'), /invalid file/);
});

test('native Rust builds only from the answer and clears artifacts even for incorrect stdout', (t) => {
  const { root, header, write, command } = fixture(t);
  Object.assign(header, {
    track: 'be',
    mode: 'documented',
    entry: 'src/main.rs',
    environment: 'Rust 1.96.0',
    checks: [],
    output: '42',
  });
  header.zh.reason = header.en.reason = 'native';
  const source = [
    '@@ zh demo',
    '### 检查',
    '{{code:src/main.rs:1-3}}',
    '@@ en demo',
    '### Probe',
    '{{code:src/main.rs:1-3}}',
    '@@ file src/main.rs rust',
    'fn main() {',
    '    println!("{}", fixture::sample());',
    '}',
    '@@ file src/lib.rs rust',
    'pub fn sample() -> u32 {',
    '    42',
    '}',
    '',
    '#[test]',
    'fn answer() {',
    '    assert_eq!(sample(), 42);',
    '    std::fs::write(std::env::temp_dir().join("probe.txt"), "ok").unwrap();',
    '}',
    '',
  ].join('\n');
  mkdirSync(join(root, 'deps'));
  writeFileSync(
    join(root, 'deps', 'Cargo.toml'),
    '[package]\nname="fixture"\nversion="0.1.0"\nedition="2024"\n',
  );
  writeFileSync(
    join(root, 'deps', 'Cargo.lock'),
    'version = 4\n\n[[package]]\nname = "fixture"\nversion = "0.1.0"\n',
  );
  write(source);
  command('seal');
  assert.match(command('verify', '--strict'), /Rust 1\.96\.0 .*cleaned/);
  assert.deepEqual(readdirSync(root).sort(), ['deps', 'lesson.md']);
  header.output = '43';
  write(source);
  command('seal');
  assert.throws(() => command('verify', '--strict'), /native stdout differs/);
  assert.deepEqual(readdirSync(root).sort(), ['deps', 'lesson.md']);
  assert.deepEqual(readdirSync(join(root, 'deps')).sort(), ['Cargo.lock', 'Cargo.toml']);
});

test('real browser success, failed check and timeout clean every file', async (t) => {
  const { path, header, write, command, verifyClean, launch } = fixture(t);
  command('seal');
  const initial = readFileSync(path);
  assert.match(command('verify', '--strict'), /cleaned/);
  assert.deepEqual(readFileSync(path), initial);
  verifyClean();
  header.mode = 'documented';
  write();
  assert.throws(() => command('seal'), /execution explanation/);
  header.en.reason = 'Requires a controlled fixture';
  header.zh.reason = '需要受控环境';
  header.runtime = 'unknown';
  write();
  assert.throws(() => command('seal'), /unsupported browser runtime/);
  header.runtime = 'dom';
  header.checks[1].text = 'incorrect result';
  write();
  command('seal');
  assert.throws(() => command('verify', '--strict'), /check 2 failed: output \(incorrect result\)/);
  verifyClean();
  const child = launch(1);
  let diagnostics = '';
  child.stderr.on('data', (chunk) => {
    diagnostics += chunk;
  });
  const [code] = await once(child, 'close');
  assert.notEqual(code, 0);
  assert.match(diagnostics, /timed out/);
  verifyClean();
});

test('frontend JavaScript needs a matching framework from December 21, with CSS and archives intact', (t) => {
  const { header, lesson, write, command, verifyClean } = fixture(t);
  header.date = '2026-12-20';
  write();
  command('seal');
  command('export', '--strict');

  header.date = '2026-12-21';
  write();
  assert.throws(() => command('seal'), /JavaScript requires runtime react or vue/);
  header.runtime = 'dom';
  write();
  assert.throws(() => command('export', '--strict'), /JavaScript requires runtime react or vue/);
  for (const runtime of ['react', 'vue']) {
    header.runtime = runtime;
    write();
    assert.throws(() => command('seal'), /missing framework entry call/);
  }

  delete header.runtime;
  header.checks = [{ selector: 'output', text: '42' }];
  const css = lesson
    .replaceAll('app.js', 'style.css')
    .replace('style.css javascript', 'style.css css')
    .replace(/^document\..+$/m, 'output { color: purple; }')
    .replace('<button>Run</button><output></output>', '<output>42</output>');
  for (const html of ['<script>run()</script>', '<button onClick="run()">Run</button>']) {
    write(css.replace('<output>', html + '<output>'));
    assert.throws(() => command('seal'), /move inline JavaScript/);
  }
  write(css);
  command('seal');
  header.date = '2026-12-24';
  write(css);
  command('seal');
  assert.match(command('verify', '--strict'), /cleaned/);
  verifyClean();
});

test('classic framework entries work through December 23, then require .vue or .tsx', (t) => {
  const { header, lesson, write, command } = fixture(t);
  for (const [runtime, script, error] of [
    ['vue', "Vue.createApp({}).mount('#app');", /requires App\.vue/],
    ['react', 'ReactDOM.createRoot(root).render(app);', /entry main\.tsx required/],
  ]) {
    header.runtime = runtime;
    const body = lesson.replace(/^document\..+$/m, script);
    header.date = '2026-12-23';
    write(body);
    command('seal');
    header.date = '2026-12-24';
    write(body);
    assert.throws(() => command('seal'), error);
  }
});

function componentLesson(runtime) {
  const vue = runtime === 'vue';
  const ref = vue ? '{{code:App.vue:1-1}}' : '{{code:App.tsx:1-1}}';
  const files = vue
    ? [
        '@@ file main.js javascript',
        "import { createApp } from 'vue';",
        "import App from './App.vue';",
        "createApp(App).mount('#app');",
        '@@ file App.vue vue',
        '<script setup>',
        "import { ref } from 'vue';",
        "import Value from './Value.vue';",
        "import { initial } from './initial.ts';",
        'const count = ref(initial);',
        '</script>',
        '<template>',
        '  <button @click="count++">Add</button>',
        '  <Value :count="count" />',
        '</template>',
        '@@ file Value.vue vue',
        '<script setup>defineProps({ count: Number });</script>',
        '<template><output>{{ count }}</output></template>',
      ]
    : [
        '@@ file main.tsx tsx',
        "import React from 'react';",
        "import { createRoot } from 'react-dom/client';",
        "import App from './App.tsx';",
        "createRoot(document.getElementById('app')!).render(<App />);",
        '@@ file App.tsx tsx',
        "import React, { useState } from 'react';",
        "import { initial } from './initial.ts';",
        'export default function App() {',
        '  const [count, setCount] = useState<number>(initial);',
        '  return <><button onClick={() => setCount(count + 1)}>Add</button><output>{count}</output></>;',
        '}',
      ];
  return [
    '@@ zh test',
    '### 检查',
    ref,
    '@@ en test',
    '### Probe',
    ref,
    '@@ file index.html html',
    '<div id="app"></div>',
    ...files,
    '@@ file initial.ts typescript',
    'export const initial: number = 41;',
    '',
  ].join('\n');
}

test('component files require the matching runtime and entry even in an older edition', (t) => {
  const { header, write, command } = fixture(t);
  const vue = componentLesson('vue');
  const react = componentLesson('react');
  for (const [runtime, body, error] of [
    [undefined, vue, /requires runtime vue/],
    ['react', vue, /requires runtime vue/],
    ['vue', react, /requires runtime react/],
    ['dom', react, /requires runtime react/],
    ['vue', vue.replace('App.vue vue', 'Other.vue vue'), /requires App\.vue/],
    ['vue', vue.replace('main.js', 'helper.js'), /entry main\.js required/],
    ['react', react.replace('main.tsx', 'other.tsx'), /entry main\.tsx required/],
    [
      'vue',
      vue.replace('.mount(', '.start(') + '@@ file helper.js javascript\nmount();\n',
      /call mount/,
    ],
    ['react', react.replace('.render(', '.start(') + 'render();\n', /call render/],
    ['vue', vue.replace('App.vue vue', 'App.vue javascript'), /unsupported file or language/],
    ['react', react.replace('initial.ts typescript', 'initial.ts tsx'), /unsupported file or language/],
    ['vue', vue.replace('<div ', '<div onclick="run()" '), /move inline JavaScript/],
    ['react', react.replace('<div ', '<script>run()</script><div '), /move inline JavaScript/],
  ]) {
    header.runtime = runtime;
    write(body);
    assert.throws(() => command('seal'), error);
  }
});

test('Vue and React components render imported state and update on click, with cleanup on failure', (t) => {
  const { header, write, command, verifyClean } = fixture(t);
  header.date = '2026-12-24';
  header.checks.unshift({ selector: 'output', text: '41' });
  for (const runtime of ['vue', 'react']) {
    header.runtime = runtime;
    const body = componentLesson(runtime);
    write(body);
    command('seal');
    assert.match(command('verify', '--strict'), /cleaned/);
    verifyClean();
    write(body.replace('</output>', ''));
    command('seal');
    assert.throws(() => command('verify', '--strict'), /Component preview:/);
    verifyClean();
  }
});

test('shared browser libraries execute the final multi-file answer, even for documented FE', (t) => {
  const { header, write, command, verifyClean } = fixture(t);
  header.date = '2026-12-22';
  const programs = {
    react:
      "ReactDOM.createRoot(document.getElementById('app')).render(React.createElement('output', null, 42))",
    vue: "Vue.createApp({render: () => Vue.h('output', 42)}).mount('#app')",
  };
  for (const [runtime, script] of Object.entries(programs)) {
    header.mode = runtime === 'react' ? 'browser' : 'documented';
    header.runtime = runtime;
    header.zh.reason = '仅在受控环境中验证';
    header.en.reason = 'Checked in a controlled environment';
    header.checks = [{ selector: 'output', text: '42' }];
    write(
      [
        '@@ zh test',
        '### 检查',
        '{{code:app.js:1-1}}',
        '@@ en test',
        '### Check',
        '{{code:app.js:1-1}}',
        '@@ file index.html html',
        '<main id="app"></main>',
        '@@ file app.js javascript',
        script,
        '',
      ].join('\n'),
    );
    command('seal');
    assert.match(command('verify', '--strict'), /cleaned/);
    verifyClean();
  }
});

test('concurrent runs own separate leases and survive coordinator loss without residue', async (t) => {
  const { header, write, command, launch, workspaces, verifyClean } = fixture(t);
  header.checks[1].text = 'deliberately pending';
  write();
  command('seal');
  const a = launch(30);
  const b = launch(30);
  const doneA = once(a, 'close');
  const doneB = once(b, 'close');
  try {
    for (let i = 0; i < 100 && workspaces().length !== 2; i++) await sleep(20);
    assert.equal(workspaces().length, 2);
    a.kill('SIGTERM');
    assert.notEqual((await doneA)[0], 0);
    assert.equal(workspaces().length, 1);
    b.kill('SIGKILL');
    assert.equal((await doneB)[1], 'SIGKILL');
    verifyClean();
  } finally {
    for (const p of [a, b]) if (p.exitCode === null && p.signalCode === null) p.kill('SIGTERM');
    await Promise.all([doneA, doneB]);
  }
});
