import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { changedDates, notify, readSitemap, selectPages } from '../scripts/indexnow.mjs';

const origin = 'https://fede.day';
const editions = ['2026-01-02', '2026-01-01'];
const pages = ['zh', 'en'].flatMap((lang) => [
  `${origin}/${lang}/`,
  ...editions.map((date) => `${origin}/${lang}/archive/${date}/`),
]);
function xml(urls) {
  return `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => '<url><loc>' + u + '</loc></url>').join('')}</urlset>`;
}

test('only home and dated history URLs are canonical', () => {
  assert.deepEqual(readSitemap(xml(pages)), pages);
  for (const invalid of [
    'https://other.test/zh/',
    origin + '/',
    origin + '/zh/?a=b',
    origin + '/zh/#x',
    origin + '/en',
    origin + '/en/feed.xml',
    origin + '/404/',
    origin + '/zh/archive/1/',
    origin + '/zh/archive/2/',
    origin + '/zh/archive/',
    origin + '/en/2026-01-01/be/',
    origin + '/zh/2026-01-01/fe/',
    origin + '/zh/archive/2026-01-01/?track=fe',
    origin + '/zh/../en/',
  ]) {
    assert.throws(() => readSitemap(xml([invalid])), /Noncanonical/);
  }
  assert.throws(() => readSitemap(xml([...pages, pages[0]])), /Duplicate/);
  assert.throws(() => readSitemap('<html>404</html>'), /sitemap/);
});

test('incremental selection uses edition changes and never turns an empty diff into a full sync', () => {
  const prepared = ['content/2026-01-02/be/lesson.md', 'content/2026-01-03/fe/lesson.md'];
  assert.deepEqual(changedDates(prepared, '2026-01-02'), ['2026-01-02']);
  assert.deepEqual(changedDates(prepared, '2026-01-03'), ['2026-01-02', '2026-01-03']);
  const changes = changedDates([
    'content/2026-01-02/fe/lesson.md',
    'content/2026-01-02/be/deps/Cargo.lock',
    '.agents/skills/febe-daily/references/examples/sample/lesson.md',
    'apps/web/src/pages/404.astro',
  ]);
  assert.deepEqual(changes, ['2026-01-02']);
  assert.deepEqual(selectPages(pages, changes), pages);
  assert.deepEqual(
    selectPages(pages, ['2026-01-01']),
    pages.filter((p) => p.includes('archive/')),
  );
  assert.deepEqual(selectPages(pages, []), []);
  assert.deepEqual(selectPages(pages), pages);
  assert.throws(() => selectPages(pages, ['2026-02-05']), /absent/);
  assert.throws(() => selectPages(pages.slice(0, -1), ['2026-01-01']), /absent/);
});

test('post requires the live key and exact live sitemap, and handles HTTP 202 without claiming indexing', async () => {
  const requests = [];
  const fetcher = async (href, opts) => {
    requests.push(href);
    assert.equal(opts.redirect, 'error');
    if (href.endsWith('.txt')) {
      const key = href.slice(origin.length + 1, -4);
      assert.match(key, /^[a-f0-9]{32}$/);
      return new Response(readFileSync(new URL(`../public/${key}.txt`, import.meta.url), 'utf8'));
    }
    if (href.endsWith('sitemap.xml')) return new Response(xml([...pages].reverse()));
    assert.equal(href, 'https://api.indexnow.org/indexnow');
    assert.equal(opts.method, 'POST');
    const payload = JSON.parse(opts.body);
    assert.equal(payload.host, 'fede.day');
    assert.equal(payload.keyLocation, requests[0]);
    assert.equal(payload.keyLocation, `${origin}/${payload.key}.txt`);
    assert.deepEqual(payload.urlList, selectPages(pages, [editions[0]]));
    return new Response(null, { status: 202 });
  };
  assert.deepEqual(await notify(pages, [], fetcher), []);
  assert.equal(requests.length, 0);
  assert.deepEqual(await notify(pages, [editions[0]], fetcher), [
    { status: 202, count: pages.length, offset: 0 },
  ]);
  assert.equal(requests.length, 3);
});

test('production verification rejects a wrong key, stale sitemap or rate limit', async () => {
  const respond = (badKey, stale) => async (href, opts) => {
    if (href.endsWith('.txt'))
      return new Response(badKey ? 'not-a-key' : href.slice(origin.length + 1, -4));
    if (href.endsWith('sitemap.xml')) return new Response(xml(stale ? pages.slice(1) : pages));
    assert.equal(opts.method, 'POST');
    return new Response(null, { status: 429 });
  };
  await assert.rejects(notify(pages, undefined, respond(true, false)), /key mismatch/);
  await assert.rejects(notify(pages, undefined, respond(false, true)), /differs/);
  await assert.rejects(notify(pages, undefined, respond(false, false)), /429/);
});

test('generated endpoints agree on bilingual canonical URLs, escape XML and omit incomplete or future editions', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'fede-endpoint-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const input = join(dir, 'snapshot.json');
  const record = (date, track) => {
    const entry = {
      date,
      track,
      environment: 'Test',
      tags: ['Test & Web'],
      output: '',
      sources: [],
      files: [
        {
          path: 'src.js',
          language: 'javascript',
          content: '// [zh] 中文注释\n// [en] English note\nsource\n',
        },
      ],
      sections: {},
    };
    for (const lang of ['en', 'zh']) {
      entry[lang] = {
        title: lang + ' & <title>',
        summary: lang + ' & <summary>',
        focus: 'focus',
        reason: '',
        result: 'result',
      };
      entry.sections[lang] = [{ body: '### Intro\n\n{{code:src.js:1-1}}', id: 'intro' }];
    }
    return entry;
  };
  writeFileSync(
    input,
    JSON.stringify([
      record('2026-01-03', 'fe'),
      record('2999-01-01', 'fe'),
      record('2999-01-01', 'be'),
      ...editions.flatMap((date) => ['be', 'fe'].map((track) => record(date, track))),
    ]),
  );
  const run = `
 import { GET as rss, getStaticPaths } from './apps/web/src/pages/[lang]/feed.xml.ts';
 import { GET as sitemap } from './apps/web/src/pages/sitemap.xml.ts';
 import { GET as robots } from './apps/web/src/pages/robots.txt.ts';
 import { GET as llms } from './apps/web/src/pages/llms.txt.ts';
 import { GET as full } from './apps/web/src/pages/llms-full.txt.ts';
 import { editions } from './apps/web/src/lib/content.ts';
 const feeds=await Promise.all(getStaticPaths().map(item=>rss(item).text()));
 const data=await Promise.all([sitemap(),robots(),llms(),full()].map(response=>response.text()));
 const pairs=editions.map(pair=>pair.map(({date,track})=>date+'/'+track));
 console.log(JSON.stringify([...data,...feeds,pairs]));
 `;
  const raw = execFileSync(
    process.execPath,
    ['--experimental-strip-types', '--input-type=module', '--eval', run],
    { env: { ...process.env, FEDE_INPUT: input }, encoding: 'utf8' },
  );
  const [sitemap, robots, short, full, zh, en, pairs] = JSON.parse(raw);
  assert.deepEqual(
    pairs,
    editions.map((date) => [date + '/fe', date + '/be']),
  );
  assert.deepEqual(readSitemap(sitemap), pages);
  assert.equal(sitemap.match(/hreflang="zh-Hans"/g)?.length, pages.length);
  assert.equal(sitemap.match(/hreflang="en"/g)?.length, pages.length);
  assert.equal(sitemap.match(/hreflang="x-default"/g)?.length, pages.length);
  assert.ok(robots.includes('Sitemap: ' + origin + '/sitemap.xml'));
  assert.ok(short.startsWith('# fede.day'));
  assert.ok(full.includes('#### `src.js`'));
  assert.doesNotMatch(full, /### 来源|### Intro|### 验证结果|focus|\[(zh|en)\]/);
  const sections = full.split('\n## ').slice(1);
  assert.equal(sections.length, editions.length * 4);
  for (const section of sections) {
    const zh = section.includes('/zh/');
    assert.ok(section.includes((zh ? 'zh' : 'en') + ' & <summary>'));
    assert.equal(section.includes('// 中文注释'), zh);
    assert.equal(section.includes('// English note'), !zh);
  }
  assert.doesNotMatch(raw, /2026-01-03|2999-01-01|@@ file|\{\{code:/);
  for (const [lang, feed] of [
    ['zh', zh],
    ['en', en],
  ]) {
    assert.equal(feed.match(/<item>/g)?.length, 4);
    assert.ok(feed.includes(lang + ' &amp; &lt;title&gt;'));
    assert.ok(feed.includes(lang + ' &amp; &lt;summary&gt;'));
    assert.ok(feed.includes(`href="${origin}/${lang}/feed.xml"`));
    for (const page of pages.filter((p) => p.includes('/' + lang + '/archive/'))) {
      for (const track of ['fe', 'be']) {
        const target = `${page}?track=${track}`;
        assert.ok(feed.includes(`<guid isPermaLink="true">${target}</guid>`));
        assert.ok(feed.includes(`<link>${target}</link>`));
        assert.ok(full.includes(target) && short.includes(target));
      }
    }
  }
});
