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
import { compileComponents } from '../packages/components-node.mjs';
import { readRuntime } from '../packages/runtime-node.mjs';
import { localizedSource } from '../packages/localized-source.mjs';
import { questionParts } from '../packages/question.mjs';
import { routeEdition } from '../packages/edition-routing.mjs';
import { shanghaiDate, shiftDate } from '../packages/edition-date.mjs';

const live = process.argv.includes('--live');
const scratch = mkdtempSync(join(tmpdir(), 'fede-ui-'));
const dist = join(scratch, 'site');
let web, browser, clock, manifest;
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
  const request = new Request(new URL(req.url, 'http://localhost'));
  const route = routeEdition(request, manifest, clock);
  if (route.headers.has('cache-control'))
    res.setHeader('Cache-Control', route.headers.get('cache-control'));
  if (route.status === 404) return res.writeHead(404).end('Not found');
  const path = new URL(route.headers.get('x-middleware-rewrite') || request.url).pathname;
  const file = resolve(dist, '.' + path, path.endsWith('/') ? 'index.html' : '');
  try {
    if (!file.startsWith(dist + sep)) throw new Error();
    const body = readFileSync(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}
function parse(version, today) {
  const input = execFileSync(
    'cargo',
    ['run', '-q', '--locked', '-p', 'febe', '--', 'export', '--strict', 'content'],
    { maxBuffer: 128 * 1024 * 1024 },
  );
  const entries = JSON.parse(input);
  const lessons = entries.filter((lesson) => lesson.date <= today);
  const published = lessons.length === entries.length ? input : JSON.stringify(lessons) + '\n';
  assert.equal(
    createHash('sha256').update(published).digest('hex'),
    version.content,
    'Content mismatch',
  );
  assert.equal(version.scheduled, entries.length > lessons.length, 'Scheduled snapshot mismatch');
  return lessons;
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
      const comment = line.match(/^\s*(?:\/\/|\{?\/\*|<!--)\s+\[(zh|en)\] /);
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

async function checkToolbar(root, view) {
  const page = root.page();
  const track = await root.getAttribute('data-panel');
  const mobile = page.viewportSize().width < 840;
  const split = (await page.locator('[data-panel]:visible').count()) === 2;
  assert.equal(await root.locator('.panel-bar, .file-tools').count(), 1, 'One toolbar per panel');
  const bar = root.locator('.panel-bar.file-tools');
  const required = mobile ? ['[data-show="fe"]', '[data-show="be"]'] : ['.track-name'];
  const archive = new URL(page.url()).pathname.includes('/archive/');
  if (archive) required.push('button.date-toggle');
  if (mobile) {
    assert.equal(await page.locator('.panel-bar:visible').count(), 1);
    assert.equal(await page.locator('.restore:visible, .collapse:visible').count(), 0);
    assert.equal(await bar.locator('.switcher [aria-pressed="true"]').getAttribute('data-show'), track);
  } else if (split) {
    required.push('.collapse');
    assert.equal(await page.locator('.restore:visible').count(), 0);
  }
  if (view === 'preview' || view === 'output') {
    assert.equal(await bar.locator('.toggle-tree').isVisible(), false);
    required.push('#' + track + '-stop');
    if (view === 'preview') required.push('#' + track + '-restart');
  } else {
    if (!mobile && !archive) required.push('.meta');
    required.push('.toggle-tree', '.current-path', '.copy', '.run, .show-result');
    if (view === 'code') required.push('.wrap');
  }
  const { row, controls } = await bar.evaluate((toolbar, selectors) => {
    const row = toolbar.getBoundingClientRect().toJSON();
    const controls = selectors.flatMap((selector) =>
      [...toolbar.querySelectorAll(selector)]
        .filter((node) => node.checkVisibility())
        .map((node) => ({ selector, ...node.getBoundingClientRect().toJSON() })),
    );
    return { row, controls };
  }, required);
  assert.ok(Math.abs(row.top) <= 1, 'The reader toolbar should start at the top of the viewport');
  assert.deepEqual(
    controls.map(({ selector }) => selector),
    required,
    'Visible toolbar controls in ' + view,
  );
  let right = row.left;
  for (const box of controls.sort((a, b) => a.left - b.left)) {
    assert.ok(
      Math.abs(box.y + box.height / 2 - (row.y + row.height / 2)) < 4,
      box.selector + ' must share the toolbar row in ' + view,
    );
    assert.ok(
      box.width > 0 && box.left >= right - 1 && box.right <= row.right + 1,
      box.selector + ' overlaps another control or exceeds the panel width',
    );
    right = box.right;
  }
}

async function restoreSplit(root, edge) {
  const page = root.page();
  const button = root.locator('.restore');
  assert.equal(await page.locator('.restore:visible').count(), 1);
  assert.ok(await button.isEnabled());
  const hint = button.locator('.restore-hint');
  const labels = new URL(page.url()).pathname.startsWith('/zh/')
    ? ['展开前端', '展开后端']
    : ['Show frontend', 'Show backend'];
  const label = labels[edge === 'left' ? 0 : 1];
  assert.equal(await button.getAttribute('aria-label'), label);
  assert.equal(await button.getAttribute('title'), null);
  assert.equal(await hint.getAttribute('aria-hidden'), 'true');
  assert.equal((await hint.textContent()).trim(), label);
  assert.equal(await button.getAttribute('aria-controls'), edge === 'left' ? 'panel-fe' : 'panel-be');
  const arrow = await button.locator('svg').boundingBox();
  assert.ok(arrow && arrow.width <= 24 && arrow.height <= 24, 'Show only a small restore arrow');
  const box = await button.boundingBox();
  assert.ok(box.width <= 32, 'Only a narrow arrow should remain at the edge');
  const offset = edge === 'left' ? box.x : page.viewportSize().width - box.x - box.width;
  assert.ok(Math.abs(offset) <= 8, 'Restore the hidden panel at the ' + edge + ' screen edge');
  const area = await root.locator('.workspace').boundingBox();
  assert.ok(
    Math.abs(box.y + box.height / 2 - (area.y + area.height / 2)) <= area.height * 0.1,
    'Center the arrow vertically along the reading area',
  );
  await button.blur();
  await button.hover();
  await hint.waitFor();
  const tip = await hint.boundingBox();
  assert.ok(edge === 'left' ? tip.x >= box.x + box.width : tip.x + tip.width <= box.x);
  assert.ok(Math.abs(tip.y + tip.height / 2 - (box.y + box.height / 2)) < 3);
  await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2);
  await hint.waitFor({ state: 'hidden' });
  await button.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await hint.waitFor();
  await button.click();
  assert.equal(await page.locator('[data-panel]:visible').count(), 2);
  assert.equal(await page.locator('.restore:visible').count(), 0);
}

async function checkWorkspace(root, lesson, lang) {
  await checkToolbar(root, 'question');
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
  await checkToolbar(root, 'code');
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
    await checkToolbar(root, 'preview');
    assert.ok((await frame.boundingBox()).height > 100);
    assert.equal(await frame.getAttribute('sandbox'), 'allow-scripts');
    const srcdoc = await frame.getAttribute('srcdoc');
    // Bundlers can remove comments. Rebuild the expected iframe from the projected
    // source and compare the whole document, including the actual runtime and CSS.
    const files = lesson.files.map((file) => localizedSource(file, lang));
    const compiled = await compileComponents(files, lesson.runtime);
    if (compiled) {
      const ticket = srcdoc.match(/session:'([a-z0-9-]+)'/)?.[1];
      assert.ok(ticket);
      const expected = buildPreview(files, ticket, readRuntime(lesson.runtime), lang, compiled);
      assert.ok(srcdoc === expected, 'Component preview differs from localized source');
    } else {
      checkComments(lesson, lang, () => srcdoc);
    }
    await assertPreview(frame.contentFrame(), lesson.checks);
    const html = lesson.files.find((f) => f.path === 'index.html').content;
    if (!/<html\b[^>]*\blang\s*=/i.test(html)) {
      assert.equal(await frame.contentFrame().locator('html').getAttribute('lang'), lang);
    }
    await button('restart').click();
    await frame.contentFrame().locator('body').waitFor({ state: 'attached' });
  } else {
    assert.equal(await button('run').isVisible(), false);
    await root.locator('.show-result').click();
    await checkToolbar(root, 'output');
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
async function checkPublication(origin, today) {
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
  const lessons = parse(version, today);
  for (const path of ['/_scheduled/zh/', '/_scheduled/sitemap.xml', '/_scheduled/version.json']) {
    const r = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
    assert.equal(r.status, 404, 'Private snapshot: ' + path);
  }
  const sitemap = readSitemap(await get('/sitemap.xml'));
  const langs = ['zh', 'en'];
  const dates = [...new Set(lessons.map((lesson) => lesson.date))].sort().reverse();
  assert.equal(version.latest, dates[0], 'Expected the newest complete edition through Shanghai today');
  assert.equal(lessons.length, 2 * dates.length);
  for (const lang of langs) {
    const future = '/' + lang + '/archive/' + shiftDate(today, 1) + '/';
    const response = await fetch(origin + future, {
      redirect: 'manual',
      signal: AbortSignal.timeout(20000),
    });
    assert.equal(response.status, 404, 'An unpublished direct link must stay unavailable: ' + future);
  }
  const canonicalPaths = langs.flatMap((lang) => [
    '/' + lang + '/',
    ...dates.map((date) => '/' + lang + '/archive/' + date + '/'),
  ]);
  assert.deepEqual(sitemap.map((href) => new URL(href).pathname).sort(), canonicalPaths.sort());
  const llms = await get('/llms-full.txt');
  for (const text of [
    llms,
    await get('/llms.txt'),
    await get('/zh/feed.xml'),
    await get('/en/feed.xml'),
  ]) {
    assert.ok(text.includes('/archive/' + dates[0] + '/'));
    assert.ok(!text.includes('/archive/' + shiftDate(today, 1) + '/'));
  }
  for (const file of ['/robots.txt', '/mark.svg', '/social.png'])
    assert.ok((await get(file)).length > 20, file);
  assert.equal((await fetch(origin + '/missing-route-for-check/', { redirect: 'manual' })).status, 404);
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
    assert.ok(!html.includes('/archive/' + shiftDate(today, 1) + '/'), path);
    if (path.includes('/archive/')) {
      const calendar = html.match(/data-editions="([^"]+)"/)?.[1];
      assert.ok(calendar, path);
      const dayList = [...calendar.matchAll(/&quot;date&quot;:&quot;(\d{4}-\d{2}-\d{2})&quot;/g)];
      assert.deepEqual(
        dayList.map((match) => match[1]),
        dates,
        path,
      );
    }
    assert(html.includes('rel="canonical" href="' + full + '"'), path);
    assert.equal((html.match(/hreflang="/g) ?? []).length, 3, path);
    assert.ok(!html.includes('{{code:') && !html.includes('noindex'), path);
    assert.doesNotMatch(html, /href="\/(zh|en)\/\d{4}-\d{2}-\d{2}\/(fe|be)\//);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    assert(graph['@graph'].some((x) => x.url === full));
  }
  const menu = page.locator('#mast-toggle');
  const nav = page.locator('#site-nav');
  const picker = page.locator('#date-picker');
  const waitNav = (open) => page.locator(`#mast-toggle[aria-expanded="${open}"]`).waitFor();
  async function checkCorner() {
    await waitNav(false);
    const { width, height } = page.viewportSize();
    const box = await menu.boundingBox();
    assert.ok(
      box.x >= width - 88 &&
        box.y >= height - 88 &&
        box.x + box.width <= width + 1 &&
        box.y + box.height <= height + 1,
      'Keep the navigation button in the lower right corner',
    );
  }
  async function revealNav() {
    await menu.hover();
    await waitNav(true);
    await nav.waitFor();
  }
  async function checkCalendar(lang, track) {
    await picker.waitFor();
    await page.waitForFunction(() => {
      const r = document.querySelector('#date-picker').getBoundingClientRect();
      return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
    });
    const current = dates[0];
    const published = dates.filter((date) => date.startsWith(current.slice(0, 7))).reverse();
    const url = (date) => `${origin}/${lang}/archive/${date}/` + (track ? '?track=' + track : '');
    const days = picker.locator('.days a[data-date]:visible');
    const selected = picker.locator('.days a[aria-current=date]:visible');
    assert.equal(await selected.getAttribute('data-date'), current);
    assert.deepEqual(
      await days.evaluateAll((links) => links.map((link) => [link.dataset.date, link.href])),
      published.map((date) => [date, url(date)]),
      'Only published dates are linked, carrying the active track but no file or line selection',
    );
    assert.equal(await picker.locator('.newer').evaluate((a) => a.href), '');
    assert.equal(await picker.locator('.older').evaluate((a) => a.href), dates[1] ? url(dates[1]) : '');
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
    await checkCorner();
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
    await restoreSplit(fe, 'right');
    await fe.locator('.collapse').click();
    assert.equal(await fe.isVisible(), false);
    assert.ok((await be.boundingBox()).width >= desktop.width - 1);
    const chosenBack = await switchFile(be);
    await checkResult(be, back, lang);
    await restoreSplit(be, 'left');
    assert.equal(await activeFile(fe), chosenFront);
    assert.equal(await activeFile(be), chosenBack);
    // A full-width pane may have a shorter scroll range after its lines reflow.
    const positions = () =>
      page.locator('.file:visible pre').evaluateAll((views) => views.map((view) => view.scrollTop));
    await page.locator('.file:visible pre').evaluateAll((views) => {
      for (const view of views) view.scrollTop = view.scrollHeight;
    });
    const before = await positions();
    await fe.locator('.collapse').click();
    await restoreSplit(be, 'left');
    assert.deepEqual(await positions(), before);
    await be.locator('.collapse').click();
    await restoreSplit(fe, 'right');
    assert.deepEqual(await positions(), before);
    await revealNav();
    await page.mouse.move(150, 220);
    await waitNav(false);
    await menu.focus();
    if ((await menu.getAttribute('aria-expanded')) !== 'true') await page.keyboard.press('Enter');
    await waitNav(true);
    await page.keyboard.press('Tab');
    assert.ok(await nav.evaluate((node) => node.contains(document.activeElement)));
    await page.keyboard.press('Escape');
    await waitNav(false);
    assert.ok(await menu.evaluate((node) => node === document.activeElement));
    await revealNav();
    const historyLink = page.locator('#site-nav nav a[href*="archive"]');
    assert.equal((await historyLink.textContent()).trim(), lang === 'zh' ? '历史' : 'History');
    await historyLink.click();
    await page.waitForURL(history);
    await ready(page);
    await checkCorner();
    assert.equal(await page.locator('select[name=tag], select[name=date]').count(), 0);
    for (const column of [fe, be])
      assert.equal(await column.locator('.date-toggle time').getAttribute('datetime'), front.date);
    await checkCalendar(lang);
    await page.keyboard.press('Escape');
    await picker.waitFor({ state: 'hidden' });
    await checkWorkspace(fe, front, lang);
    await checkWorkspace(be, back, lang);
    await be.locator('.show-result').click();
    await be.locator('.date-toggle').click();
    await picker.waitFor();
    await page.keyboard.press('Escape');
    await picker.waitFor({ state: 'hidden' });
    assert.ok(await be.locator('#be-output').isVisible(), 'Escape should dismiss only the calendar');
    await be.locator('.back').click();
    // Both directions must return to the prompt without leaving a pinned copy above the tree.
    for (const [column, lesson] of [
      [fe, front],
      [be, back],
    ]) {
      await switchFile(column);
      await switchFile(column, questionPath);
      await checkWorkspace(column, lesson, lang);
    }
    await fe.locator('.date-toggle').click();
    await checkCalendar(lang);
    await be.locator('.question h2').click();
    await picker.waitFor({ state: 'hidden' });
    await fe.locator('.collapse').click();
    await be.locator('.date-toggle').click();
    await checkCalendar(lang, 'be');
    await page.reload();
    await be.locator('.restore').waitFor();
    assert.equal(await fe.isVisible(), false);
    assert.equal(await picker.isVisible(), false);
    await restoreSplit(be, 'left');
    await page.setViewportSize(mobile);
    // Wait for the matchMedia listener to finish switching to a single pane.
    await page.locator('[data-panel].solo:visible [data-show=be]').click();
    await noOverflow(page);
    await checkCorner();
    await be.locator('.date-toggle').click();
    await checkCalendar(lang, 'be');
    await page.keyboard.press('Escape');
    await picker.waitFor({ state: 'hidden' });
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
  if (!live) {
    const touch = await browser.newPage({ viewport: mobile, hasTouch: true });
    touch.setDefaultTimeout(7000);
    await touch.goto(origin + '/zh/');
    await ready(touch);
    await touch.tap('#mast-toggle');
    await touch.tap('#site-nav nav a[href*="archive"]');
    await touch.locator('#date-picker').waitFor();
    await touch.touchscreen.tap(50, mobile.height - 50);
    await touch.locator('#date-picker').waitFor({ state: 'hidden' });
    await touch.tap('.date-toggle:visible');
    await touch.locator('#date-picker').waitFor();
    await touch.close();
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
    `${origin} · ${version.sha} · ${dates[0]} · ${sitemap.length} canonical URLs · desktop / mobile / source fidelity / runtime / i18n / fallbacks passed`,
  );
  await page.close();
}

try {
  let origin = 'https://fede.day';
  if (!live) {
    execFileSync(process.execPath, ['scripts/build.mjs', '--production', '--rollover'], {
      env: { ...process.env, FEDE_OUT_DIR: dist },
    });
    manifest = JSON.parse(readFileSync(join(dist, 'version.json'), 'utf8'));
    web = createServer(serve);
    web.listen(0, '127.0.0.1');
    await once(web, 'listening');
    origin = 'http://127.0.0.1:' + web.address().port;
  }
  const channel = process.env.FEBE_BROWSER || 'chrome';
  browser = await chromium.launch({ channel: channel === 'chromium' ? undefined : channel });
  if (manifest?.scheduled) {
    // Test the same build on both sides of midnight. Only this loopback server
    // accepts a simulated clock. Production never reads a client date.
    const midnight = Date.parse(shiftDate(manifest.latest, 1) + 'T00:00:00+08:00');
    for (clock of [new Date(midnight - 1), new Date(midnight)]) {
      await checkPublication(origin, shanghaiDate(clock));
    }
  } else {
    await checkPublication(origin, shanghaiDate());
  }
} finally {
  try {
    await browser?.close();
  } finally {
    web?.close();
    web?.closeAllConnections();
    rmSync(scratch, { recursive: true, force: true });
  }
}
