import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { shanghaiDate } from '../../../../packages/edition-date.mjs';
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
const historyPath = (l: Lang, date: string) => `/${l}/archive/${date}/`;
// Feed items are distinct, but both tracks open the same dated workspace.
export const panelUrl = (entry: Entry, l: Lang) => `${historyPath(l, entry.date)}?track=${entry.track}`;
export const trackName = (e: Entry, l: Lang) =>
  e.track === 'fe' ? (l === 'zh' ? '前端' : 'Frontend') : l === 'zh' ? '后端' : 'Backend';
// An Astro build uses one frozen publication day, including across Shanghai midnight.
export const latestAllowed = (process.env.FEDE_INPUT && process.env.FEDE_EDITION_DAY) || shanghaiDate();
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
export const archiveUrl = (l: Lang, i: number) => {
  const pair = editions[i - 1];
  return pair ? historyPath(l, pair[0].date) : `/${l}/`;
};
export const urls = langs.flatMap((l) => [
  '/' + l + '/',
  ...editions.map((_, i) => archiveUrl(l, i + 1)),
]);
export const localSummary = (l: Lang) =>
  l === 'zh'
    ? '每天一道前端题、一道 Rust 后端题。阅读带中文注释的项目源码，在线预览或查看实测输出。'
    : 'One frontend task and one Rust backend task every day. Browse project files with English comments, run previews and check verified output.';
export const absolute = (path: string) => new URL(path, base).href;
export const escapeXml = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
