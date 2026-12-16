import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { deployed } from '../scripts/deployed.mjs';

test('production must match HEAD or a main ancestor with only ignored changes', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'fede-deploy-test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=Fixture',
        '-c',
        'user.email=fixture@example.invalid',
        '-c',
        'commit.gpgsign=false',
        '-c',
        'core.hooksPath=/dev/null',
        ...args,
      ],
      { cwd, encoding: 'utf8' },
    ).trim();
  const commit = (name) => {
    writeFileSync(join(cwd, name), name);
    git('add', '.');
    git('commit', '-qm', name);
    return git('rev-parse', 'HEAD');
  };
  git('init', '--quiet', '-b', 'main');
  mkdirSync(join(cwd, 'scripts'));
  copyFileSync(
    new URL('../scripts/vercel-ignore.sh', import.meta.url),
    join(cwd, 'scripts/vercel-ignore.sh'),
  );
  const release = commit('site.html');
  assert.ok(deployed(release, release, cwd));
  const docs = commit('README.md');
  assert.ok(deployed(release, docs, cwd));
  assert.ok(!deployed('not-a-sha', docs, cwd));
  assert.ok(!deployed(docs, release, cwd));
  assert.ok(!deployed(release, commit('app.js'), cwd));
});
