import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
export const langs = ['zh', 'en'] as const;
export type Lang = (typeof langs)[number];
export interface SourceFile {
  path: string;
  language: string;
  content: string;
}
export type Entry = Record<
  Lang,
  { title: string; summary: string; focus: string; result: string; reason: string }
> & {
  date: string;
  track: 'fe' | 'be';
  tags: string[];
  types: string[];
  sources: { title: string; url: string; date: string; status: string; version?: string }[];
  entry: string;
  runtime?: 'dom' | 'vue' | 'react';
  mode: 'browser' | 'documented';
  environment: string;
  output: string;
  files: SourceFile[];
  sections: Record<Lang, { id: string; body: string }[]>;
};
export const base = 'https://fede.day';
export const url = (entry: Entry, l: Lang) => `/${l}/${entry.date}/${entry.track}/`;
export const trackName = (e: Entry, l: Lang) =>
  e.track === 'fe' ? (l === 'zh' ? '前端' : 'Frontend') : l === 'zh' ? '后端' : 'Backend';
export const dateText = (date: string, l: Lang) =>
  new Intl.DateTimeFormat(l === 'zh' ? 'zh-CN' : 'en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(date),
  );
export const latestAllowed = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(
  new Date(),
);
function load() {
  const src = process.env.FEDE_INPUT
    ? readFileSync(process.env.FEDE_INPUT, 'utf8')
    : execFileSync('cargo', ['run', '--locked', '--quiet', '-p', 'febe', '--', 'export', 'content'], {
        encoding: 'utf8',
        maxBuffer: 128 * 1024 * 1024,
      });
  const data = JSON.parse(src) as Entry[];
  const dates = new Map<string, Entry[]>();
  for (const entry of data) {
    if (entry.date > latestAllowed) continue;
    const daily = dates.get(entry.date) ?? [];
    if (daily.some((item) => item.track === entry.track))
      throw new Error('Duplicate edition ' + entry.date);
    daily.push(entry);
    dates.set(entry.date, daily);
  }
  const days = [...dates].sort(([a], [b]) => b.localeCompare(a));
  return days
    .filter(([, items]) => items.length === 2)
    .map(([, items]) => items.sort((a, b) => b.track.localeCompare(a.track)));
}
export const editions = load();
export const entries = editions.flat();
export const latest = editions[0] ?? [];
export const archivePages = Math.max(1, editions.length);
export const archiveUrl = (l: Lang, i: number) => `/${l}/archive/${i === 1 ? '' : i + '/'}`;
export const urls = langs.flatMap((l) => [
  '/' + l + '/',
  ...Array.from({ length: archivePages }, (_, i) => archiveUrl(l, i + 1)),
  ...entries.map((e) => url(e, l)),
]);
export const localSummary = (l: Lang) =>
  l === 'zh'
    ? '每天两篇技术精读，前端与 Rust 后端各 15 分钟。从真实技术变化出发，阅读分文件实现、运行结果和工程取舍。'
    : 'Two independent 15-minute reads on frontend engineering and Rust. Explore working code, verified results and design trade-offs in Chinese or English.';
export const absolute = (path: string) => new URL(path, base).href;
export const escapeXml = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
