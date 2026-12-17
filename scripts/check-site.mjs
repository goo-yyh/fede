import { assertPreview } from './assert-preview.mjs';
import { deployed } from './deployed.mjs';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { join, extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { readSitemap } from './indexnow.mjs';
import { buildPreview } from '../packages/preview.mjs';
import { localizedSource } from '../packages/localized-source.mjs';
import { questionParts } from '../packages/question.mjs';

const live = process.argv.includes('--live');
const scratch = mkdtempSync(join(tmpdir(), 'fede-ui-'));
const dist = join(scratch, 'site');
let web, browser;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
  '.json': 'application/json',
  '.xml': 'application/xml',
};
function serve(req, res) {
  const path = new URL(req.url, 'http://localhost').pathname;
  const file = resolve(dist, '.' + path, path.endsWith('/') ? 'index.html' : '');
  try {
    if (!file.startsWith(dist + sep)) throw new Error();
    const body = readFileSync(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}
function parse(version) {
  const input = execFileSync(
    'cargo',
    ['run', '-q', '--locked', '-p', 'febe', '--', 'export', '--strict', 'content'],
    { maxBuffer: 128 * 1024 * 1024 },
  );
  assert.equal(createHash('sha256').update(input).digest('hex'), version.content, 'Content mismatch');
  return JSON.parse(input);
}
const noOverflow = async (page) =>
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    'Overflow: ' + page.url(),
  );

const questionPath = 'question.md';
const questionName = (lang) => (lang === 'zh' ? '题目.md' : 'Question.md');
const solutionFile = (lesson, lang) =>
  lesson.sections[lang][0].body.match(/^\{\{code:([^:]+):/m)?.[1] ?? lesson.entry;
const activeFile = (root) => root.locator('.file-body [data-file]:visible').getAttribute('data-file');
const ready = (page) => page.locator('html.interactive').waitFor({ state: 'attached' });

// Check the language choice independently of the source projected by the build.
function checkComments(lesson, lang, sourceFor) {
  for (const file of lesson.files) {
    const source = sourceFor(file.path);
    for (const line of file.content.split('\n')) {
      const comment = line.match(/^\s*(?:\/\/|\/\*|<!--)\s+\[(zh|en)\] /);
      if (!comment) continue;
      assert.ok(!source.includes(line), 'Language marker leaked into ' + file.path);
      assert.equal(
        source.includes(line.replace(/\[(zh|en)\] /, '')),
        comment[1] === lang,
        lang + ' · ' + file.path + ' · ' + line,
      );
    }
  }
}

async function checkSource(root, lesson, lang) {
  const rendered = await root.locator('.file').evaluateAll((els) =>
    els.map((el) => ({
      path: el.dataset.file,
      content: [...el.querySelectorAll('.line')].map((line) => line.textContent).join('\n') + '\n',
    })),
  );
  const expected = lesson.files.map((file) => ({
    path: file.path,
    content: localizedSource(file, lang).content,
  }));
  const byPath = (a, b) => a.path.localeCompare(b.path);
  assert.deepEqual(rendered.sort(byPath), expected.sort(byPath));
  checkComments(lesson, lang, (path) => rendered.find((file) => file.path === path).content);
  const paths = await root
    .locator('.tree .file-link')
    .evaluateAll((els) => els.map((el) => el.dataset.path));
  assert.equal(paths[0], questionPath, 'The question is the first file in the tree');
  assert.equal(paths[1], solutionFile(lesson, lang), 'The main solution is the first source file');
  assert.deepEqual(paths.slice(1).sort(), lesson.files.map((file) => file.path).sort());
  assert.equal(
    (await root.locator('.tree .file-link').first().textContent()).trim(),
    questionName(lang),
  );
}

async function checkQuestion(root, lesson, lang) {
  assert.equal(await root.locator('.question').count(), 1);
  assert.ok(await root.locator('.file-body section.question[data-file="question.md"]').isVisible());
  const heading = root.locator('.question h2');
  const labels = root.locator('.question dt');
  const blocks = root.locator('.question dd');
  assert.equal((await heading.textContent()).trim(), lesson[lang].title);
  assert.deepEqual(
    await labels.allTextContents(),
    lang === 'zh' ? ['描述', '预期效果'] : ['Description', 'Expected outcome'],
  );
  const [prompt, ...outcomes] = questionParts(lesson[lang].summary, lang, { legacy: true });
  assert.equal(await blocks.first().textContent(), prompt);
  const items = blocks.last().locator('ol > li');
  assert.deepEqual(await items.allTextContents(), outcomes);
  assert.ok(await items.first().evaluate((el) => getComputedStyle(el).listStyleType === 'decimal'));
  for (const item of await items.all()) assert.ok(await item.isVisible());
  assert.equal(
    await root.locator('.question :is(a, button, [role=link]), .prose, .focus, .sources').count(),
    0,
  );
  for (const i of [0, 1]) {
    assert.ok(await labels.nth(i).isVisible());
    assert.ok(await blocks.nth(i).isVisible());
    assert.ok(await blocks.nth(i).evaluate((el) => parseFloat(getComputedStyle(el).fontSize) <= 18));
  }
  const description = await blocks.first().boundingBox();
  const expected = await blocks.last().boundingBox();
  assert.ok(expected.y >= description.y + description.height - 1, 'Outcome follows the description');
}

async function checkWorkspace(root, lesson, lang) {
  await checkQuestion(root, lesson, lang);
  assert.equal(await activeFile(root), questionPath);
  assert.equal(await root.locator('.file:visible').count(), 0);
  assert.equal(await root.locator('.wrap').isVisible(), false);
  assert.equal(
    (await root.locator('#' + lesson.track + '-path').textContent()).trim(),
    questionName(lang),
  );
  assert.ok(await root.locator('.tree').isVisible(), 'Show project files on first render');
  assert.equal(
    await root.locator('.file-link[aria-current="true"]').getAttribute('data-path'),
    questionPath,
  );
  await checkSource(root, lesson, lang);
}

async function checkCodeViewport(root) {
  assert.equal(
    await root.locator('.question').isVisible(),
    false,
    'Hide the question while reading a source file',
  );
  assert.ok(await root.locator('.wrap').isVisible());
  assert.equal(await root.locator('.file:visible').count(), 1);
  const viewport = await root.locator('.file:visible pre').boundingBox();
  const screen = root.page().viewportSize();
  assert.ok(
    viewport.height > 200 &&
      viewport.y + 200 < screen.height &&
      (screen.width < 840 || viewport.y < 420),
    'Show the code without an empty first screen',
  );
}

async function switchFile(root, target) {
  const link = root
    .locator(
      target
        ? `.file-link[data-path="${target}"]`
        : '.file-link:visible:not([data-path="question.md"]):not([aria-current="true"])',
    )
    .first();
  assert.ok(await link.isVisible(), 'Expected another selectable file');
  const path = await link.getAttribute('data-path');
  await link.click();
  assert.equal(await activeFile(root), path);
  assert.equal(await root.locator('.file-link[aria-current="true"]').getAttribute('data-path'), path);
  const key = await root.getAttribute('data-panel');
  const params = new URL(root.page().url()).searchParams;
  assert.equal(params.get(key + '-file'), path);
  assert.ok(!params.has(key + '-lines'));
  if (path !== questionPath) {
    assert.equal((await root.locator('#' + key + '-path').textContent()).trim(), path);
    await checkCodeViewport(root);
    assert.equal(await root.locator('.file:visible .hot').count(), 0);
  }
  return path;
}

function questionMarkdown(lesson, lang) {
  const { title, summary } = lesson[lang];
  const [description, ...outcomes] = questionParts(summary, lang, { legacy: true });
  return (
    [
      '# ' + title,
      lang === 'zh' ? '## 描述' : '## Description',
      description,
      lang === 'zh' ? '## 预期效果' : '## Expected outcome',
      outcomes.map((line, i) => i + 1 + '. ' + line).join('\n'),
    ].join('\n\n') + '\n'
  );
}

async function checkCopy(root, lesson, lang) {
  const file = await activeFile(root);
  await root.page().evaluate(() => {
    window.copiedSource = null;
  });
  await root.locator('#' + lesson.track + '-copy').click();
  assert.equal(
    await root.page().evaluate(() => window.copiedSource),
    file === questionPath
      ? questionMarkdown(lesson, lang)
      : localizedSource(
          lesson.files.find((f) => f.path === file),
          lang,
        ).content,
  );
}

async function checkResult(root, lesson, lang) {
  const file = await activeFile(root);
  const button = (name) => root.locator('#' + lesson.track + '-' + name);
  if (lesson.mode === 'browser') {
    console.log('browser checks', root.page().url(), root.page().viewportSize().width);
    await button('run').click();
    const frame = button('stage').locator('iframe');
    await frame.waitFor();
    assert.ok((await frame.boundingBox()).height > 100);
    assert.equal(await frame.getAttribute('sandbox'), 'allow-scripts');
    const srcdoc = await frame.getAttribute('srcdoc');
    checkComments(lesson, lang, () => srcdoc);
    await assertPreview(frame.contentFrame(), lesson.checks);
    await button('restart').click();
    await frame.contentFrame().locator('body').waitFor({ state: 'attached' });
  } else {
    assert.equal(await button('run').isVisible(), false);
    await root.locator('.show-result').click();
    assert.ok(await button('output').isVisible());
    if (lesson.track === 'be') assert.equal(await button('output').textContent(), lesson.output);
  }
  assert.equal(await root.locator('.question').isVisible(), false);
  await button('stop').click();
  assert.equal(await root.locator('iframe').count(), 0);
  assert.equal(await activeFile(root), file);
}

async function checkHighlight(root, path, lines) {
  assert.equal(await activeFile(root), path);
  await checkCodeViewport(root);
  const rows = root.locator('.file:visible .hot');
  assert.deepEqual(await rows.evaluateAll((els) => els.map((el) => Number(el.dataset.n))), lines);
  assert.ok(
    await rows.first().evaluate((row) => {
      const pre = row.closest('pre').getBoundingClientRect();
      const box = row.getBoundingClientRect();
      return box.top >= pre.top - 1 && box.top < pre.bottom;
    }),
    'First highlighted line must be within the code viewport',
  );
}
try {
  let origin = 'https://fede.day';
  if (!live) {
    execFileSync(process.execPath, ['scripts/build.mjs', '--production'], {
      env: { ...process.env, FEDE_OUT_DIR: dist },
    });
    web = createServer(serve);
    web.listen(0, '127.0.0.1');
    await once(web, 'listening');
    origin = 'http://127.0.0.1:' + web.address().port;
  }
  const get = async (path) => {
    const r = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
    assert.equal(r.status, 200, path + ' returned ' + r.status);
    return r.text();
  };
  const version = JSON.parse(await get('/version.json'));
  if (live) {
    const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    assert.ok(deployed(version.sha, head), 'Stale deployment: ' + version.sha);
  }
  const lessons = parse(version);
  const sitemap = readSitemap(await get('/sitemap.xml'));
  const langs = ['zh', 'en'];
  const dates = [...new Set(lessons.map((lesson) => lesson.date))].sort().reverse();
  assert.equal(lessons.length, 2 * dates.length);
  const canonicalPaths = langs.flatMap((lang) => [
    '/' + lang + '/',
    ...dates.map((date) => '/' + lang + '/archive/' + date + '/'),
  ]);
  assert.deepEqual(sitemap.map((href) => new URL(href).pathname).sort(), canonicalPaths.sort());
  const llms = await get('/llms-full.txt');
  for (const file of [
    '/zh/feed.xml',
    '/en/feed.xml',
    '/robots.txt',
    '/llms.txt',
    '/mark.svg',
    '/social.png',
  ])
    assert.ok((await get(file)).length > 20, file);
  assert.equal((await fetch(origin + '/missing-route-for-check/', { redirect: 'manual' })).status, 404);
  const channel = process.env.FEBE_BROWSER || 'chrome';
  browser = await chromium.launch({ channel: channel === 'chromium' ? undefined : channel });
  const page = await browser.newPage({ viewport: { width: 1350, height: 810 } });
  page.setDefaultTimeout(7000);
  const errors = [];
  // Exercise the copy button without changing the developer's system clipboard.
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.copiedSource = text;
        },
      },
    }),
  );
  page.on('pageerror', (e) => errors.push(e.message));
  if (live)
    await page.route('**/_vercel/insights/**', (r) =>
      r.fulfill({ body: '', contentType: 'text/javascript' }),
    );
  await page.goto(origin + '/');
  await page.waitForURL(origin + '/zh/');
  for (const full of sitemap) {
    const path = new URL(full).pathname;
    const html = await get(path);
    assert(html.includes('rel="canonical" href="' + full + '"'), path);
    assert.equal((html.match(/hreflang="/g) ?? []).length, 3, path);
    assert.ok(!html.includes('{{code:') && !html.includes('noindex'), path);
    assert.doesNotMatch(html, /href="\/(zh|en)\/\d{4}-\d{2}-\d{2}\/(fe|be)\//);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    assert(graph['@graph'].some((x) => x.url === full));
  }
  async function revealNav() {
    await page.mouse.move(105, 3);
    await page.waitForFunction(
      () =>
        document.querySelector('#mast-toggle').ariaExpanded === 'true' &&
        document.querySelector('.mast').getBoundingClientRect().top >= -1,
    );
  }
  const primary = lessons.filter((lesson) => lesson.date === dates[0]);
  const front = primary.find((lesson) => lesson.track === 'fe');
  const back = primary.find((lesson) => lesson.track === 'be');
  const fe = page.locator('#panel-fe');
  const be = page.locator('#panel-be');
  const desktop = { width: 1350, height: 810 };
  const mobile = { width: 375, height: 790 };

  for (const lang of langs) {
    const home = origin + '/' + lang + '/';
    const history = home + 'archive/' + front.date + '/';
    const other = lang === 'zh' ? 'en' : 'zh';
    await page.goto(home);
    await ready(page);
    await noOverflow(page);
    assert.equal(await page.locator('[data-panel]:visible').count(), 2);
    assert.ok((await fe.boundingBox()).x < (await be.boundingBox()).x);
    assert.ok((await page.locator('.mast').boundingBox()).y < -30);
    assert.ok(
      await page.evaluate(() => {
        const ids = Array.from(document.querySelectorAll('[id]'), (e) => e.id);
        return new Set(ids).size === ids.length;
      }),
      'Duplicate ID across readers',
    );
    for (const lesson of primary) {
      const column = page.locator('#panel-' + lesson.track);
      await checkWorkspace(column, lesson, lang);
      await checkCopy(column, lesson, lang);
      await checkResult(column, lesson, lang);
      assert.ok(llms.includes(lesson[lang].title));
      const old = home + lesson.date + '/' + lesson.track + '/';
      const legacy = await fetch(old, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
      if (live) {
        assert.equal(legacy.status, 308, old);
        assert.equal(new URL(legacy.headers.get('location'), old).href, history);
      } else {
        assert.equal(legacy.status, 404, 'No separate detail page');
      }
    }
    const initialBack = await activeFile(be);
    const chosenFront = await switchFile(fe);
    assert.equal(await activeFile(be), initialBack);
    const wrap = fe.locator('.wrap');
    assert.equal(await wrap.getAttribute('aria-pressed'), 'true');
    await wrap.click();
    assert.equal(await wrap.getAttribute('aria-pressed'), 'false');
    await checkCopy(fe, front, lang);
    await wrap.click();
    assert.equal(await wrap.getAttribute('aria-pressed'), 'true');
    await fe.locator('.toggle-tree').click();
    assert.equal(await fe.locator('.tree').isVisible(), false);
    assert.ok(await be.locator('.tree').isVisible());
    await fe.locator('.toggle-tree').click();
    assert.ok(await fe.locator('.tree').isVisible());
    await be.locator('.collapse').click();
    assert.equal(await be.isVisible(), false);
    assert.ok((await fe.boundingBox()).width >= desktop.width - 1);
    assert.equal(await activeFile(fe), chosenFront);
    await checkResult(fe, front, lang);
    await fe.locator('.restore').click();
    await fe.locator('.collapse').click();
    assert.equal(await fe.isVisible(), false);
    assert.ok((await be.boundingBox()).width >= desktop.width - 1);
    const chosenBack = await switchFile(be);
    await checkResult(be, back, lang);
    await be.locator('.restore').click();
    assert.equal(await activeFile(fe), chosenFront);
    assert.equal(await activeFile(be), chosenBack);
    await revealNav();
    await page.mouse.move(150, 220);
    await page.waitForFunction(
      () => document.querySelector('.mast').getBoundingClientRect().bottom <= 1,
    );
    await revealNav();
    const historyLink = page.locator('#site-nav nav a[href*="archive"]');
    assert.equal((await historyLink.textContent()).trim(), lang === 'zh' ? '历史' : 'History');
    await historyLink.click();
    await page.locator('#date-picker').waitFor();
    await ready(page);
    assert.equal(page.url(), history);
    assert.equal(await page.inputValue('#date-picker select[name=date]'), front.date);
    await checkWorkspace(fe, front, lang);
    await checkWorkspace(be, back, lang);
    // Both directions must return to the prompt without leaving a pinned copy above the tree.
    for (const [column, lesson] of [
      [fe, front],
      [be, back],
    ]) {
      await switchFile(column);
      await switchFile(column, questionPath);
      await checkWorkspace(column, lesson, lang);
    }
    const tags = page.locator('#date-picker select[name=tag]');
    await tags.selectOption(back.tags[0]);
    await fe.locator('.collapse').click();
    await page.reload();
    await be.locator('.restore').waitFor();
    assert.equal(await fe.isVisible(), false);
    assert.equal(await tags.inputValue(), back.tags[0]);
    await tags.selectOption('');
    await be.locator('.restore').click();
    await page.setViewportSize(mobile);
    await page.locator('[data-panel]:visible [data-show=be]').click();
    await noOverflow(page);
    await checkWorkspace(be, back, lang);
    await checkCopy(be, back, lang);
    await switchFile(be);
    await checkCopy(be, back, lang);
    await be.locator('[data-show=fe]').click();
    await checkWorkspace(fe, front, lang);
    await checkCopy(fe, front, lang);
    await switchFile(fe);
    await checkResult(fe, front, lang);
    if (front.mode === 'browser') {
      await page.click('#fe-run');
      await fe.locator('iframe').waitFor();
      await fe.locator('[data-show=be]').click();
      assert.equal(await page.locator('iframe').count(), 0);
    }
    await noOverflow(page);
    await page.setViewportSize(desktop);
    // Both panels share a single history URL. A locale change must preserve
    // each selected file and range, even when a comment changes language.
    const query = new URLSearchParams();
    const selections = primary.map((lesson) => {
      const { track, files } = lesson;
      const source = files.find((file) => file.content.includes('[zh] ')) ?? files[0];
      const count = localizedSource(source, lang).content.trimEnd().split('\n').length;
      const lines = count > 1 ? [count - 1, count] : [1];
      query.set(track + '-file', source.path);
      query.set(track + '-lines', lines[0] + '-' + count);
      return { root: page.locator('#panel-' + track), lesson, file: source.path, lines };
    });
    await page.goto(history + '?' + query);
    await ready(page);
    await noOverflow(page);
    for (const { root, file, lines } of selections) await checkHighlight(root, file, lines);
    await revealNav();
    await page.click('#locale');
    await ready(page);
    const translated = new URL(page.url());
    assert.equal(translated.pathname, '/' + other + '/archive/' + front.date + '/');
    for (const [key, value] of query) assert.equal(translated.searchParams.get(key), value);
    for (const { root, lesson, file, lines } of selections) {
      await checkHighlight(root, file, lines);
      await checkSource(root, lesson, other);
      await checkCopy(root, lesson, other);
    }

    await page.setViewportSize(mobile);
    await noOverflow(page);
    assert.ok(await fe.locator('.tree').isVisible());
    await switchFile(fe, questionPath);
    await checkWorkspace(fe, front, other);
    assert.equal(new URL(page.url()).searchParams.get('be-lines'), query.get('be-lines'));
    const selectedFront = await switchFile(fe);
    await fe.locator('[data-show=be]').click();
    const selectedBack = await switchFile(be);
    await page.click('#mast-toggle');
    await page.click('#locale');
    await ready(page);
    assert.equal(new URL(page.url()).pathname, new URL(history).pathname);
    assert.equal(new URL(page.url()).searchParams.get('track'), 'be');
    for (const [root, lesson, selected] of [
      [be, back, selectedBack],
      [fe, front, selectedFront],
    ]) {
      if (lesson.track === 'fe') await be.locator('[data-show=fe]').click();
      assert.equal(await activeFile(root), selected);
      assert.equal(await root.locator('.file:visible .hot').count(), 0);
      await checkCopy(root, lesson, lang);
      await noOverflow(page);
      await checkResult(root, lesson, lang);
    }
    // The URL stores a stable question path even when its visible filename changes.
    await switchFile(fe, questionPath);
    await page.click('#mast-toggle');
    await page.click('#locale');
    await ready(page);
    const mixed = new URL(page.url());
    assert.equal(mixed.pathname, translated.pathname);
    assert.equal(mixed.searchParams.get('fe-file'), questionPath);
    assert.equal(mixed.searchParams.get('be-file'), selectedBack);
    await checkWorkspace(fe, front, other);
    await checkCopy(fe, front, other);
    await fe.locator('[data-show=be]').click();
    assert.equal(await activeFile(be), selectedBack);
    await page.setViewportSize(desktop);
  }
  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: mobile });
  for (const lang of langs) {
    await plain.goto(origin + '/' + lang + '/');
    await noOverflow(plain);
    for (const lesson of primary) {
      const root = plain.locator('#panel-' + lesson.track);
      await checkQuestion(root, lesson, lang);
      await checkSource(root, lesson, lang);
      assert.equal(await root.locator('.file:visible').count(), lesson.files.length);
    }
  }
  await plain.close();
  for (const api of ['MediaSource', 'Temporal']) {
    if (front.mode !== 'browser' || !front.tags.includes(api)) continue;
    await page.addInitScript((name) => Object.defineProperty(window, name, { value: undefined }), api);
    await page.goto(origin + '/zh/');
    await ready(page);
    assert.equal(await fe.locator('#fe-run').isVisible(), false);
    assert.ok(await fe.locator('.show-result').isVisible());
    await fe.locator('.show-result').click();
    assert.equal(await fe.locator('#fe-output').textContent(), front.zh.result);
    assert.ok(await fe.locator('#fe-output').isVisible());
    assert.equal(await fe.locator('iframe').count(), 0);
  }
  if (!live) {
    for (const [runtime, content] of [
      [
        'react',
        "ReactDOM.createRoot(document.querySelector('#app')).render(React.createElement('span',null,'React ready'))",
      ],
      ['vue', "Vue.createApp({render:()=>Vue.h('span','Vue ready')}).mount('#app')"],
    ]) {
      const doc = buildPreview(
        [
          { path: 'index.html', language: 'html', content: '<div id="app"></div>' },
          { path: 'main.js', language: 'javascript', content },
        ],
        'test',
        await get('/runtimes/' + runtime + '.js'),
      );
      await page.evaluate((doc) => {
        const frame = document.createElement('iframe');
        frame.sandbox.add('allow-scripts');
        frame.srcdoc = doc;
        document.body.replaceChildren(frame);
      }, doc);
      await page
        .frameLocator('iframe')
        .getByText(/ready$/)
        .waitFor();
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    `${origin} · ${version.sha} · ${sitemap.length} canonical URLs · desktop / mobile / source fidelity / runtime / i18n / fallbacks passed`,
  );
} finally {
  try {
    await browser?.close();
  } finally {
    web?.close();
    web?.closeAllConnections();
    rmSync(scratch, { recursive: true, force: true });
  }
}
