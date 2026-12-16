import {
  absolute,
  entries,
  escapeXml,
  langs,
  localSummary,
  trackName,
  url,
  type Lang,
} from '../../lib/content.ts';

export function getStaticPaths() {
  return langs.map((lang) => ({ params: { lang } }));
}

export function GET({ params }: { params: { lang: Lang } }) {
  const { lang } = params;
  const zh = lang === 'zh';
  const title = zh ? '每日技术精读 · 前端与 Rust 后端' : 'Daily reads in frontend engineering and Rust';
  const items = entries.slice(0, 60).map((entry) => {
    const page = escapeXml(absolute(url(entry, lang)));
    const text = entry[lang];
    const date = new Date(`${entry.date}T00:00:00+08:00`).toUTCString();
    return `    <item>
      <title>${escapeXml(`${trackName(entry, lang)} · ${text.title}`)}</title>
      <link>${page}</link>
      <guid isPermaLink="true">${page}</guid>
      <pubDate>${date}</pubDate>
      <description>${escapeXml(text.summary)}</description>
      ${entry.tags.map((tag) => `<category>${escapeXml(tag)}</category>`).join('\n      ')}
    </item>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>fede.day · ${title}</title>
    <link>${absolute(`/${lang}/`)}</link>
    <atom:link href="${absolute(`/${lang}/feed.xml`)}" rel="self" type="application/rss+xml"/>
    <description>${escapeXml(localSummary(lang))}</description>
    <language>${zh ? 'zh-CN' : 'en'}</language>
${items.join('\n')}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
