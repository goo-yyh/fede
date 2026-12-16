import { spawnSync } from 'node:child_process';

// A documentation-only push intentionally leaves the previous site online.
// Accept only an ancestor with no deployable delta, using the same filter as Vercel.
export function deployed(sha, head, cwd = process.cwd()) {
  if (!/^[0-9a-f]{40}$/.test(sha)) return false;
  if (sha === head) return true;
  const opts = { cwd, stdio: 'ignore' };
  if (spawnSync('git', ['merge-base', '--is-ancestor', sha, head], opts).status !== 0) return false;
  return (
    spawnSync('sh', ['scripts/vercel-ignore.sh'], {
      ...opts,
      env: { ...process.env, VERCEL_GIT_COMMIT_REF: 'main', VERCEL_GIT_PREVIOUS_SHA: sha },
    }).status === 0
  );
}
