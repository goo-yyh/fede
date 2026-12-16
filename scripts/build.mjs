import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, existsSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'astro';
const job = mkdtempSync(join(tmpdir(), 'fede-build-'));
const release = process.argv.includes('--production');
const site = process.env.FEDE_OUT_DIR || resolve('dist');
try {
  if (release && process.env.VERCEL === '1' && process.env.VERCEL_GIT_COMMIT_REF !== 'main')
    throw Error('Only main may deploy.');
  const input = execFileSync(
    'cargo',
    ['run', '--locked', '--quiet', '-p', 'febe', '--', 'export', '--strict', 'content'],
    { maxBuffer: 128 * 1024 * 1024 },
  );
  const lessons = JSON.parse(input);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
  if (release) {
    const days = new Map();
    for (const e of lessons) {
      if (e.date > today) throw Error('Future edition ' + e.date);
      const pair = days.get(e.date) ?? new Set();
      pair.add(e.track);
      days.set(e.date, pair);
    }
    if (!days.size || [...days.values()].some((pair) => pair.size !== 2))
      throw Error('Production requires complete editions');
  }
  process.env.FEDE_INPUT = join(job, 'source.json');
  writeFileSync(process.env.FEDE_INPUT, input, { mode: 0o600 });
  await build({ outDir: site });
  for (const path of [
    'sitemap.xml',
    'robots.txt',
    'llms.txt',
    'llms-full.txt',
    'zh/index.html',
    'en/index.html',
    'mark.svg',
    'social.png',
  ]) {
    if (!existsSync(join(site, path))) throw Error('Missing production file: ' + path);
  }
  const urls = Array.from(
    readFileSync(join(site, 'sitemap.xml'), 'utf8').matchAll(
      /<loc>https:\/\/fede\.day(\/[^<]+)<\/loc>/g,
    ),
    (m) => m[1],
  );
  const expected = 2 * (1 + Math.max(1, Math.ceil(lessons.filter((e) => e.date <= today).length / 20)));
  if (release && (urls.length !== expected + 2 * lessons.length || new Set(urls).size !== urls.length))
    throw Error('Incomplete sitemap');
  for (const path of urls) {
    const page = readFileSync(join(site, path, 'index.html'), 'utf8');
    if (!page.includes(`rel="canonical" href="https://fede.day${path}"`) || page.includes('{{code:'))
      throw Error('Bad public page: ' + path);
  }
  const sha = process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || 'local';
  writeFileSync(
    join(site, 'version.json'),
    JSON.stringify({ sha, content: createHash('sha256').update(input).digest('hex') }),
  );
} finally {
  rmSync(job, { recursive: true, force: true });
}
