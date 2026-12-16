import { execFileSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { deployed } from './deployed.mjs';
const { values } = parseArgs({
  options: { push: { type: 'boolean' }, resume: { type: 'boolean' }, indexnow: { type: 'boolean' } },
});
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const run = (bin, ...args) => execFileSync(bin, args, { stdio: 'inherit' });
const npm = (...args) => run('npm', 'run', ...args);
const current = git('rev-parse', 'HEAD');
const clean = () => {
  if (
    git('branch', '--show-current') !== 'main' ||
    git('status', '--porcelain') ||
    git('rev-parse', 'HEAD') !== current
  )
    throw new Error('Use a clean, committed main branch.');
};
if (values.resume && values.push) throw Error('Choose --push or --resume');
clean();
const scratch = mkdtempSync(join(tmpdir(), 'fede-release-'));
try {
  if (!values.resume) {
    run('cargo', 'fmt', '--all', '--check');
    run('cargo', 'clippy', '--locked', '--all-targets', '--', '-D', 'warnings');
    run('cargo', 'test', '--locked', '--all-targets');
    npm('check');
    npm('test');
    npm('verify', '--', '--strict', 'content', '.agents/skills/fede-daily/references/examples');
    npm('check-site');
    clean();
    if (!values.push) {
      console.log('Release checks passed. No push requested.');
    } else run('git', 'push', '-u', 'origin', 'main');
  }
  if (values.resume || values.push) {
    if (git('ls-remote', 'origin', 'refs/heads/main').split(/\s/)[0] !== current)
      throw new Error('Remote main does not match HEAD');
    let ready = false;
    for (let i = 0; i < 80; i++) {
      try {
        const res = await fetch('https://fede.day/version.json?revision=' + current, {
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok && deployed((await res.json()).sha, current)) {
          ready = true;
          break;
        }
      } catch {}
      if (i % 5 === 0) console.log('Waiting for main deployment', current);
      await wait(10000);
    }
    if (!ready)
      throw Error(
        'Production SHA not confirmed. Inspect Vercel, then use --resume. No second deployment was triggered.',
      );
    npm('check-site', '--', '--live');
    if (values.indexnow) {
      const site = join(scratch, 'site');
      execFileSync(process.execPath, ['scripts/build.mjs', '--production'], {
        env: { ...process.env, FEDE_OUT_DIR: site },
      });
      if (!existsSync(join(site, 'sitemap.xml'))) throw Error('Missing release sitemap');
      execFileSync(process.execPath, ['scripts/indexnow.mjs', '--submit'], {
        env: { ...process.env, FEDE_OUT_DIR: site },
        stdio: 'inherit',
      });
    }
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
