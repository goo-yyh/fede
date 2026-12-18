import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { shanghaiDate } from '../packages/edition-date.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const origin = 'https://fede.day';
const api = 'https://api.indexnow.org/indexnow';
const key = '6c93313feeed40b19eb87f28e5271524';
const keyLocation = `${origin}/${key}.txt`;
const sitemap = `${origin}/sitemap.xml`;
const pagePattern = /^\/(?:zh|en)\/(?:archive\/(\d{4}-\d{2}-\d{2})\/)?$/;

// Parse only our own flat XML format. A redirect, HTML fallback or unexpected
// route must fail before any indexing request can leave this process.
export function readSitemap(xml) {
  if (!/<urlset\s/.test(xml) || !xml.trimEnd().endsWith('</urlset>')) throw new Error('Invalid sitemap');
  const entries = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(([, href]) => href);
  if (!entries.length || entries.length !== xml.split('<url>').length - 1)
    throw new Error('Missing sitemap locations');
  for (const href of entries) {
    const { pathname } = new URL(href);
    if (href !== origin + pathname || !pagePattern.test(pathname))
      throw new Error(`Noncanonical location: ${href}`);
  }
  if (new Set(entries).size !== entries.length) throw new Error('Duplicate sitemap location');
  return entries;
}

export function changedDates(paths, today = shanghaiDate()) {
  return Array.from(
    new Set(
      paths.flatMap((path) => {
        const match = path.match(
          /^content\/(\d{4}-\d{2}-\d{2})\/(?:fe|be)\/(?:lesson\.md|deps\/[^/]+)$/,
        );
        return match && match[1] <= today ? [match[1]] : [];
      }),
    ),
  );
}

export function selectPages(pages, dates) {
  if (!dates) return pages;
  if (!dates.length) return [];
  const published = new Set(pages);
  for (const date of dates) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !['zh', 'en'].every((lang) => published.has(`${origin}/${lang}/archive/${date}/`))
    )
      throw new Error(`Edition absent from sitemap: ${date}`);
  }
  // Every dated page embeds the date and topic picker. Home only shows the latest pair.
  const history = pages.filter((href) => href.includes('/archive/'));
  const latest = history
    .map((href) => new URL(href).pathname.match(pagePattern)[1])
    .sort()
    .at(-1);
  return dates.includes(latest) ? pages : history;
}

function localPages() {
  if (process.env.FEDE_OUT_DIR)
    return readSitemap(readFileSync(process.env.FEDE_OUT_DIR + '/sitemap.xml', 'utf8'));
  // A previous dist/ may be yesterday's snapshot even without a new commit.
  // Node 22.12 still needs this flag to import Astro's TypeScript data module.
  return readSitemap(
    execFileSync(
      process.execPath,
      [
        '--experimental-strip-types',
        '--input-type=module',
        '--eval',
        "import { GET } from './apps/web/src/pages/sitemap.xml.ts'; process.stdout.write(await GET().text())",
      ],
      { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
    ),
  );
}

async function productionText(fetcher, href) {
  const res = await fetcher(href, {
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
  if (res.status !== 200) throw new Error(`${href} returned ${res.status}`);
  return res.text();
}

export async function notify(pages, dates, fetcher) {
  const selected = selectPages(pages, dates);
  if (!selected.length) return [];
  const remoteKey = await productionText(fetcher, keyLocation);
  if (remoteKey.trim() !== key) throw new Error('Production IndexNow key mismatch');
  const live = new Set(readSitemap(await productionText(fetcher, sitemap)));
  if (live.size !== pages.length || pages.some((href) => !live.has(href)))
    throw new Error('Production sitemap differs from local publication');
  const results = [];
  for (let offset = 0; offset < selected.length; offset += 10000) {
    const urlList = selected.slice(offset, offset + 10000);
    const response = await fetcher(api, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: new URL(origin).host, key, keyLocation, urlList }),
    });
    if (![200, 202].includes(response.status))
      throw new Error(`IndexNow rejected batch at offset ${offset}, HTTP ${response.status}`);
    results.push({ status: response.status, count: urlList.length, offset });
  }
  return results;
}

async function main() {
  const { values } = parseArgs({
    options: {
      'dry-run': { type: 'boolean' },
      submit: { type: 'boolean' },
      date: { type: 'string', multiple: true },
      since: { type: 'string' },
    },
  });
  if (values.submit && values['dry-run']) throw new Error('Choose --dry-run or --submit');
  if (values.since !== undefined && values.date) throw new Error('Choose --since or --date');
  const publicKey = readFileSync(new URL(`../public/${key}.txt`, import.meta.url), 'utf8');
  if (publicKey.trim() !== key) throw new Error('Local IndexNow key mismatch');
  let dates = values.date;
  if (values.since !== undefined) {
    if (!/^(?:[a-f\d]{7,40}|HEAD(?:~\d+)?)$/i.test(values.since))
      throw new Error('Expected a commit SHA or HEAD~n');
    const files = execFileSync(
      'git',
      ['diff', '--name-only', '-z', values.since, 'HEAD', '--', 'content'],
      { cwd: root, encoding: 'utf8' },
    );
    dates = changedDates(files.split('\0'));
  }
  const pages = localPages();
  const selected = selectPages(pages, dates);
  if (!values.submit) {
    console.log(
      JSON.stringify({ dryRun: true, keyLocation, count: selected.length, urlList: selected }, null, 2),
    );
    return;
  }
  const batches = await notify(pages, dates, fetch);
  console.log(JSON.stringify({ submitted: selected.length, batches }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
