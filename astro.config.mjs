import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://fede.day',
  srcDir: './apps/web/src',
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  build: { format: 'directory' },
  server: { host: '127.0.0.1' },
  vite: { server: { fs: { deny: ['.env', '.env.*', '**/.git/**', '**/.vercel/**'] } } },
});
