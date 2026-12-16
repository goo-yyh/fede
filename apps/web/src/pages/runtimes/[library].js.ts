import { readRuntime } from '../../../../../packages/runtime-node.mjs';
import type { APIRoute } from 'astro';
export function getStaticPaths() {
  return ['react', 'vue'].map((library) => ({ params: { library } }));
}
export const GET: APIRoute = ({ params }) =>
  new Response(readRuntime(params.library), {
    headers: { 'Content-Type': 'application/javascript; charset=utf-8' },
  });
