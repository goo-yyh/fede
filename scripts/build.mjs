import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, writeFileSync, existsSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { shanghaiDate } from '../packages/edition-date.mjs';
import { publicationDays } from './editions.mjs';

const release = process.argv.includes('--production');
const site = process.env.FEDE_OUT_DIR || resolve('dist');
const job = mkdtempSync(join(tmpdir(), 'fede-build-'));

function render(directory, lessons, day, scheduled = false) {
  // Freeze the date before Astro starts so that all pages and feeds use the same cutoff.
  const visible = lessons.filter((entry) => entry.date <= day);
  const input = join(job, day + '.json');
  writeFileSync(input, JSON.stringify(visible), { mode: 0o600 });
  // Astro caches loaded route modules within a process. Each snapshot needs
  // its own instance, including the sitemap and both language feeds.
  execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', directory], {
    env: { ...process.env, FEDE_INPUT: input, FEDE_EDITION_DAY: day },
    stdio: 'inherit',
  });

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
    if (!existsSync(join(directory, path))) throw Error('Missing production file: ' + path);
  }
  const urls = Array.from(
    readFileSync(join(directory, 'sitemap.xml'), 'utf8').matchAll(
      /<loc>https:\/\/fede\.day(\/[^<]+)<\/loc>/g,
    ),
    (m) => m[1],
  );
  const dates = [...new Set(visible.map((entry) => entry.date))].sort();
  const expected = 2 * (1 + dates.length);
  if (release && (urls.length !== expected || new Set(urls).size !== urls.length))
    throw Error('Incomplete sitemap');
  for (const path of urls) {
    const page = readFileSync(join(directory, path, 'index.html'), 'utf8');
    if (!page.includes(`rel="canonical" href="https://fede.day${path}"`) || page.includes('{{code:'))
      throw Error('Bad public page: ' + path);
  }
  const sha = process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || 'local';
  // Keep the Rust export's trailing newline in the published digest.
  const content = createHash('sha256')
    .update(JSON.stringify(visible) + '\n')
    .digest('hex');
  const version = { sha, content, latest: dates.at(-1), scheduled };
  writeFileSync(join(directory, 'version.json'), JSON.stringify(version));
}

try {
  if (release && process.env.VERCEL === '1' && process.env.VERCEL_GIT_COMMIT_REF !== 'main')
    throw Error('Only main may deploy.');
  const input = execFileSync(
    'cargo',
    ['run', '--locked', '--quiet', '-p', 'febe', '--', 'export', '--strict', 'content'],
    { maxBuffer: 128 * 1024 * 1024 },
  );
  const lessons = JSON.parse(input);
  const today = shanghaiDate();
  const [, tomorrow] = release ? publicationDays(lessons, today) : [];
  // Plain static hosts have no date gate. Only the middleware-backed deployment
  // and its local acceptance server need the second set of documents.
  const scheduled = Boolean(tomorrow && process.argv.includes('--rollover'));
  render(site, lessons, today, scheduled);
  if (scheduled) {
    const staged = join(job, 'tomorrow');
    render(staged, lessons, tomorrow);
    for (const path of [
      'zh',
      'en',
      '404.html',
      'sitemap.xml',
      'llms.txt',
      'llms-full.txt',
      'version.json',
    ])
      cpSync(join(staged, path), join(site, '_scheduled', path), { recursive: true });
    cpSync(join(staged, '_astro'), join(site, '_astro'), { recursive: true, force: false });
  }
} finally {
  rmSync(job, { recursive: true, force: true });
}
