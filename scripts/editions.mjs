import { shiftDate } from '../packages/edition-date.mjs';

// Strict builds may include one prepared pair. Public dates are a separate decision.
export function publicationDays(lessons, today) {
  const tomorrow = shiftDate(today, 1);
  const tracks = new Map();
  for (const { date, track } of lessons) {
    if (date > tomorrow) throw Error('Beyond tomorrow: ' + date);
    const pair = tracks.get(date) ?? new Set();
    if (pair.has(track)) throw Error('Duplicate track ' + date + '/' + track);
    pair.add(track);
    tracks.set(date, pair);
  }
  for (const [date, pair] of tracks) {
    if (!pair.has('fe') || !pair.has('be') || pair.size !== 2)
      throw Error('Production requires complete editions: ' + date);
  }
  if (![...tracks.keys()].some((date) => date <= today))
    throw Error('Production requires a published edition');
  if (tracks.has(tomorrow) && !tracks.has(today)) throw Error('Complete today before staging tomorrow');
  return tracks.has(tomorrow) ? [today, tomorrow] : [today];
}
