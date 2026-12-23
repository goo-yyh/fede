import { assertPreview } from './assert-preview.mjs';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { buildPreview } from '../packages/preview.mjs';
import { compileComponents } from '../packages/components-node.mjs';

// This helper only consumes the verifier's in-memory plan. It never imports lesson JS.
const { files, checks, runtime = 'dom' } = JSON.parse(await readFile('plan.json', 'utf8'));
const compiled = await compileComponents(files, runtime);
const libraries =
  runtime === 'dom' ? '' : (await import('../packages/runtime-node.mjs')).readRuntime(runtime);
const channel = process.env.FEBE_BROWSER || 'chrome';
const browser = await chromium.launch({
  channel: channel === 'chromium' ? undefined : channel,
  args: ['--disable-breakpad', '--disable-crash-reporter'],
});
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // A real page origin is important for sandboxed srcdoc, even when entirely offline.
  const root = 'http://localhost:48717/';
  await page.route('**/*', (route) =>
    route.request().url() === root
      ? route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
      : route.abort(),
  );
  await page.goto(root);
  await page.evaluate(
    (doc) => {
      const frame = document.createElement('iframe');
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.width = '640';
      frame.height = '420';
      window.preview = { ready: false, errors: [] };
      window.addEventListener('message', ({ source, data }) => {
        if (source !== frame.contentWindow || data?.session !== 'verify') return;
        if (data.type === 'ready') window.preview.ready = true;
        if (data.type === 'error') window.preview.errors.push(data.message);
      });
      frame.srcdoc = doc;
      document.body.append(frame);
    },
    buildPreview(files, 'verify', libraries, 'en', compiled),
  );
  await page.waitForFunction(() => window.preview.ready, null, { timeout: 5000 });
  const frame = page.frameLocator('iframe');
  await assertPreview(frame, checks);
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
  errors.push(...(await page.evaluate(() => window.preview.errors)));
  if (errors.length) throw new Error(errors[0]);
  process.stdout.write(browser.version());
} finally {
  await browser.close();
}
