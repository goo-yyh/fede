import { absolute, escapeXml, langs, urls } from '../lib/content.ts';

export function GET() {
  const rows = urls.map((path) => {
    const alternate = (lang: (typeof langs)[number]) =>
      escapeXml(absolute(path.replace(/^\/(zh|en)\//, `/${lang}/`)));
    // A revision may change prose without changing the edition date. Omit
    // lastmod until we have an actual modification time for every resource.
    return `  <url>
    <loc>${escapeXml(absolute(path))}</loc>
    <xhtml:link rel="alternate" hreflang="zh-Hans" href="${alternate('zh')}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${alternate('en')}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${alternate('zh')}"/>
  </url>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${rows.join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
