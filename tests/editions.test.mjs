import test from 'node:test';
import assert from 'node:assert/strict';
import { shanghaiDate, shiftDate } from '../packages/edition-date.mjs';
import { routeEdition } from '../packages/edition-routing.mjs';
import { publicationDays } from '../scripts/editions.mjs';

const pair = (date) => ['fe', 'be'].map((track) => ({ date, track }));

test('publication follows the Shanghai calendar regardless of local timezone', () => {
  const today = shanghaiDate(new Date('2026-12-31T15:59:59.999Z'));
  const next = shanghaiDate(new Date('2026-12-31T16:00:00Z'));
  assert.equal(today, '2026-12-31');
  assert.equal(next, '2027-01-01');
  assert.equal(shiftDate(today, 1), next);
  const lessons = [...pair(today), ...pair(next)];
  assert.deepEqual(publicationDays(lessons, today), [today, next]);
  assert.deepEqual(publicationDays(lessons, next), [next]);
  assert.deepEqual(publicationDays(pair(today), next), [next]);
});

test('a scheduled release cannot hide missing or duplicate tracks, or stage more than one day ahead', () => {
  const date = '2028-02-28';
  const current = pair(date);
  const tomorrow = pair('2028-02-29');
  assert.throws(() => publicationDays(tomorrow, date), /published/);
  assert.throws(() => publicationDays([...pair('2028-02-27'), ...tomorrow], date), /Complete today/);
  assert.throws(() => publicationDays([...current, tomorrow[0]], date), /complete/);
  assert.throws(() => publicationDays([...current, ...tomorrow, tomorrow[1]], date), /Duplicate/);
  assert.throws(() => publicationDays([...current, ...pair('2028-03-01')], date), /Beyond/);
});

test('the same deployment serves only public documents until midnight and keeps query strings', () => {
  const version = { latest: '2026-12-31', scheduled: true };
  const before = new Date('2026-12-31T15:59:59.999Z');
  const after = new Date('2026-12-31T16:00:00Z');
  const publicSite = 'https://fede.day';
  function request(path, time, build = version) {
    return routeEdition(
      new Request(publicSite + path, { headers: { Date: after.toUTCString() } }),
      build,
      time,
    );
  }
  for (const path of [
    '/en/',
    '/zh/index.html',
    '/zh/archive/',
    '/en/archive/2026-12-31/?track=be&be-lines=12-16',
    '/zh/archive/2026-12-31/index.html',
    '/sitemap.xml',
    '/version.json',
    '/en/feed.xml',
    '/zh/feed.xml',
    '/llms.txt',
    '/llms-full.txt',
  ]) {
    assert.equal(request(path, before).headers.get('x-middleware-next'), '1', path);
    assert.equal(request(path, before).headers.get('cache-control'), 'no-store');
    assert.equal(
      request(path, after).headers.get('x-middleware-rewrite'),
      publicSite + '/_scheduled' + path,
    );
    assert.equal(
      request(path, after, { ...version, scheduled: false }).headers.get('x-middleware-next'),
      '1',
    );
  }
  for (const path of [
    '/_scheduled/zh/',
    '/%5fscheduled/en/',
    '/_scheduled/llms-full.txt',
    '/_scheduled/version.json',
  ]) {
    for (const instant of [before, after]) assert.equal(request(path, instant).status, 404, path);
  }
  for (const path of [
    '/zh/archive/2027-01-01/?track=fe&date=2027-02-03',
    '/en/archive/2027-01-01/index.html',
  ]) {
    assert.equal(request(path, before).status, 404);
    assert.equal(
      request(path, after).headers.get('x-middleware-rewrite'),
      publicSite + '/_scheduled' + path,
    );
  }
  assert.equal(request('/en/archive/2027-01-02/', after).status, 404);
  assert.equal(request('/_astro/bundle.js', after).headers.get('x-middleware-next'), '1');
});
