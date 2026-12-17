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

async function runChecks(page, lesson) {
  console.log('browser checks', page.url(), page.viewportSize().width);
  await page.click('#run');
  const sandbox = page.frameLocator('#stage iframe');
  assert.equal(await page.locator('#stage iframe').getAttribute('sandbox'), 'allow-scripts');
  await assertPreview(sandbox, lesson.checks);
  await page.click('#restart');
  await sandbox.locator('body').waitFor({ state: 'attached' });
  await page.click('#stop');
  assert.equal(await page.locator('iframe').count(), 0);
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
  assert.equal(sitemap.length, 2 * (lessons.length + 1 + Math.max(1, lessons.length / 2)));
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
  async function checkCopy(lesson) {
    const file = await page.locator('.file:visible').getAttribute('data-file');
    await page.evaluate(() => {
      window.copiedSource = null;
    });
    await page.click('#copy');
    assert.equal(
      await page.evaluate(() => window.copiedSource),
      lesson.files.find((f) => f.path === file).content,
    );
  }
  async function checkLine() {
    assert.ok(
      await page
        .locator('.file:visible .hot')
        .first()
        .evaluate((row) => {
          const pre = row.closest('pre').getBoundingClientRect();
          const box = row.getBoundingClientRect();
          return box.top >= pre.top - 1 && box.bottom <= pre.bottom + 1;
        }),
      'First highlighted line must be within the code viewport',
    );
  }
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
  const primary = lessons.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2);
  for (const lang of ['zh', 'en']) {
    await page.goto(origin + '/' + lang + '/');
    await noOverflow(page);
    await page.locator('html.interactive').waitFor({ state: 'attached' });
    const fe = page.locator('#panel-fe'),
      be = page.locator('#panel-be');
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
      assert.equal(await column.locator('.question h2').textContent(), lesson[lang].title);
      assert.ok(await column.locator('.prose p').count());
      assert.equal(await column.locator('.file').count(), lesson.files.length);
    }
    await fe.locator('.story').evaluate((el) => (el.scrollTop = 400));
    assert.equal(await be.locator('.story').evaluate((el) => el.scrollTop), 0);
    await fe.locator('.jump').first().click();
    await checkLine();
    const selectedFile = await page.inputValue('#fe-file-picker');
    await be.locator('.collapse').click();
    assert.equal(await be.isVisible(), false);
    assert.ok((await fe.boundingBox()).width >= page.viewportSize().width - 1);
    assert.equal(await page.inputValue('#fe-file-picker'), selectedFile);
    await fe.locator('.restore').click();
    await fe.locator('.code-toggle').click();
    const top = await fe.locator('.story').evaluate((el) => el.scrollTop);
    await fe.locator('.collapse').click();
    assert.equal(await fe.isVisible(), false);
    await be.locator('.code-toggle').click();
    await be.locator('.file-link').last().click();
    assert.equal(await page.inputValue('#fe-file-picker'), selectedFile);
    await be.locator('.restore').click();
    assert.ok(
      Math.abs((await fe.locator('.story').evaluate((el) => el.scrollTop)) - top) <= 2,
      'Restore scroll position',
    );
    await be.locator('.code-toggle').click();
    await revealNav();
    await page.mouse.move(150, 220);
    await page.waitForFunction(
      () => document.querySelector('.mast').getBoundingClientRect().bottom <= 1,
    );
    await revealNav();
    await page.click('nav a[href*="archive"]');
    await page.locator('#date-picker').waitFor();
    assert.equal(await page.inputValue('#date-picker select[name=date]'), primary[0].date);
    assert.equal(await page.locator('[data-panel]:visible').count(), 2);
    await fe.locator('.collapse').click();
    await page.reload();
    await be.locator('.restore').waitFor();
    assert.equal(await fe.isVisible(), false);
    await be.locator('.restore').click();
    await page.setViewportSize({ width: 375, height: 790 });
    await be.locator('.switcher').waitFor();
    await be.locator('[data-show=fe]').click();
    await noOverflow(page);
    await fe.locator('[data-show=be]').click();
    await be.locator('.code-toggle').click();
    await be.locator('.chooser select').waitFor();
    await be.locator('[data-show=fe]').click();
    const front = primary.find((e) => e.track === 'fe');
    if (front.mode === 'browser') {
      await fe.locator('.preview').click();
      await fe.locator('iframe').waitFor();
      assert.ok((await fe.locator('iframe').boundingBox()).height > 100);
      await assertPreview(page.frameLocator('#fe-stage iframe'), front.checks);
      await fe.locator('[data-show=be]').click();
      assert.equal(await page.locator('iframe').count(), 0);
    }
    await noOverflow(page);
    await page.setViewportSize({ width: 1350, height: 810 });
    for (const lesson of primary) {
      const path = '/' + lang + '/' + lesson.date + '/' + lesson.track + '/';
      await page.goto(origin + path);
      await page.locator('html.interactive').waitFor({ state: 'attached' });
      await noOverflow(page);
      assert.equal(await page.locator('h1').innerText(), lesson[lang].title);
      assert.ok(llms.includes(lesson[lang].title));
      const rendered = await page.locator('.file').evaluateAll((els) =>
        els.map((el) => ({
          path: el.dataset.file,
          content: [...el.querySelectorAll('.line')].map((line) => line.textContent).join('\n') + '\n',
        })),
      );
      assert.deepEqual(
        rendered,
        lesson.files.map(({ path, content }) => ({ path, content })),
        path,
      );
      await page.locator('.file-link').last().click();
      assert.equal(await page.locator('.file:visible').count(), 1);
      await checkCopy(lesson);
      const link = page.locator('.jump').last();
      await link.click();
      const src = await link.getAttribute('data-path');
      assert.equal(await page.locator('.file:visible').getAttribute('data-file'), src);
      assert.ok((await page.locator('.file:visible .hot').count()) > 0);
      const chapter = await link.evaluate((el) => {
        const section = el.closest('[data-chapter]');
        section.scrollIntoView();
        return section.id;
      });
      const lines = new URL(page.url()).searchParams.get('lines');
      await revealNav();
      await page.getByRole('link', { name: lang === 'zh' ? 'EN' : '中文', exact: true }).click();
      await page.locator('html.interactive').waitFor({ state: 'attached' });
      assert.equal(new URL(page.url()).hash, '#' + chapter);
      assert.equal(new URL(page.url()).searchParams.get('lines'), lines);
      await page.waitForFunction(() => {
        const y = document.querySelector(':target')?.getBoundingClientRect().top;
        return y >= 63 && y < innerHeight;
      });
      assert.equal(await page.locator('.file:visible').getAttribute('data-file'), src);
      await checkLine();
      if (lesson.mode === 'browser') await runChecks(page, lesson);
      else {
        assert.equal(await page.locator('#run').count(), 0);
        assert.ok(await page.locator('.native').isVisible());
      }
      await page.setViewportSize({ width: 375, height: 790 });
      await noOverflow(page);
      await page.locator('.jump').first().click();
      await page.locator('.expanded').waitFor();
      const selected = await page.inputValue('#file-picker');
      const highlighted = await page.locator('.file:visible .hot').allTextContents();
      assert.ok(highlighted.length);
      await page.click('#mast-toggle');
      await page.click('#locale');
      await page.locator('.expanded').waitFor();
      assert.equal(await page.inputValue('#file-picker'), selected);
      assert.deepEqual(await page.locator('.file:visible .hot').allTextContents(), highlighted);
      await checkLine();
      await checkCopy(lesson);
      await noOverflow(page);
      if (lesson.mode === 'browser') await runChecks(page, lesson);
      await page.click('#exit');
      assert.equal(await page.locator('.workspace:visible').count(), 0);
      await page.setViewportSize({ width: 1350, height: 810 });
    }
  }
  const plain = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 375, height: 800 },
  });
  await plain.goto(origin + '/zh/' + primary[0].date + '/fe/');
  await noOverflow(plain);
  assert.ok((await plain.locator('.file:visible').count()) >= 2);
  await plain.close();
  if (primary.some((e) => e.tags.includes('MediaSource'))) {
    await page.addInitScript(() => Object.defineProperty(window, 'MediaSource', { value: undefined }));
    await page.goto(origin + '/zh/' + primary[0].date + '/fe/');
    await page.locator('html.interactive').waitFor({ state: 'attached' });
    assert.equal(await page.locator('#run').isVisible(), false);
    assert.ok(await page.locator('.native').isVisible());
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
