import { next, rewrite } from '@vercel/functions/middleware';
import { shanghaiDate } from './edition-date.mjs';

// Keep aliases and direct requests out of the second snapshot. Normal URLs are
// ASCII, so encoded, double-slash and backslash variants are never necessary.
const publicDocument =
  /^\/(?:zh|en)\/(?:feed\.xml|(?:archive\/(?:\d{4}-\d{2}-\d{2}\/)?)?(?:index\.html)?)$|^\/(?:sitemap\.xml|llms(?:-full)?\.txt|version\.json|404\.html)$/;
const headers = { 'Cache-Control': 'no-store' };

export function routeEdition(request, version, now = new Date()) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (path.includes('%') || path.includes('//') || /^\/_scheduled(?:\/|$)/i.test(path))
    return new Response('Not found', { status: 404, headers });
  if (!publicDocument.test(path)) return next();

  const today = shanghaiDate(now);
  const archive = path.match(/\/archive\/(\d{4}-\d{2}-\d{2})\//);
  if (archive && archive[1] > today) return new Response('Not found', { status: 404, headers });
  if (!version.scheduled || today <= version.latest) return next({ headers });

  // The rewritten destination uses a distinct CDN key. Preserve the original
  // language, archive date and reader query (track, selected files and lines).
  url.pathname = '/_scheduled' + path;
  return rewrite(url, { headers });
}
