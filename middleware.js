import { routeEdition } from './packages/edition-routing.mjs';
import version from './dist/version.json' with { type: 'json' };

export const config = {
  matcher: ['/((?!_astro/|_vercel/|runtimes/|mark\\.svg|social\\.png|robots\\.txt).*)'],
};

export default function middleware(request) {
  return routeEdition(request, version);
}
