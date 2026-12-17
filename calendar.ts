import { calendarDate, dayOrdinal } from "ziran/time/calendar";
function isoShape(text: string): boolean {
  if (text.length !== 10) return false;
  for (let i = 0; i < 10; i++) {
    const code = text.charCodeAt(i);
    if (i === 4 || i === 7 ? code !== 45 : code < 48 || code > 57) return false;
  }
  return true;
}
export function parseDate(text: string): number | undefined {
  if (!isoShape(text)) return undefined;
  const date =
    Number(text.slice(0, 4)) * 10000 +
    Number(text.slice(5, 7)) * 100 +
    Number(text.slice(8, 10));
  return date >= 10101 &&
    date <= 99991231 &&
    calendarDate(dayOrdinal(date)) === date
    ? date
    : undefined;
}
export function isoDate(date: number): string {
  const text = String(100000000 + date).slice(1);
  return text.slice(0, 4) + "-" + text.slice(4, 6) + "-" + text.slice(6);
}
export function dateRange(start: string, end: string): number[] | undefined {
  const a = parseDate(start),
    b = parseDate(end);
  if (a === undefined || b === undefined) return undefined;
  const first = dayOrdinal(a),
    last = dayOrdinal(b);
  if (last < first || last - first > 3652) return undefined;
  const result: number[] = [];
  for (let at = first; at <= last; at++) result.push(calendarDate(at));
  return result;
}
/** Synodic phase sampled at noon in Asuncion (UTC-3), 0=new, .5=full.
 * Meeus solar/lunar longitude terms; icon only, not an eclipse/astrometry API. */
export function moonPhase(day: number): number {
  let year = Math.floor(day / 10000),
    month = Math.floor(day / 100) % 100;
  const date = day % 100;
  if (month <= 2) {
    year--;
    month += 12;
  }
  const a = Math.floor(year / 100),
    b = 2 - a + Math.floor(a / 4);
  const jd =
    Math.floor(365.25 * (year + 4716)) +
    Math.floor(30.6001 * (month + 1)) +
    date +
    b -
    1524.5 +
    15 / 24;
  const t = (jd - 2451545) / 36525;
  const r = (x: number) => (x * Math.PI) / 180;
  const d = 297.8501921 + 445267.1114034 * t - 0.0018819 * t * t;
  const m = 357.5291092 + 35999.0502909 * t - 0.0001536 * t * t;
  const p = 134.9633964 + 477198.8675055 * t + 0.0087414 * t * t;
  const f = 93.272095 + 483202.0175233 * t - 0.0036539 * t * t;
  const correction =
    6.288774 * Math.sin(r(p)) +
    1.274027 * Math.sin(r(2 * d - p)) +
    0.658314 * Math.sin(r(2 * d)) +
    0.213618 * Math.sin(r(2 * p)) -
    0.185116 * Math.sin(r(m)) -
    0.114332 * Math.sin(r(2 * f)) +
    0.058793 * Math.sin(r(2 * d - 2 * p)) +
    0.057066 * Math.sin(r(2 * d - m - p)) +
    0.053322 * Math.sin(r(2 * d + p)) +
    0.045758 * Math.sin(r(2 * d - m)) -
    0.040923 * Math.sin(r(m - p)) -
    0.03472 * Math.sin(r(d)) -
    0.030383 * Math.sin(r(m + p)) +
    0.015327 * Math.sin(r(2 * d - 2 * f)) -
    0.012528 * Math.sin(r(p + 2 * f)) +
    0.01098 * Math.sin(r(p - 2 * f)) +
    0.010675 * Math.sin(r(4 * d - p)) -
    0.004778 * Math.sin(r(2 * d - 2 * p - m));
  const solar =
    1.914602 * Math.sin(r(m)) +
    0.019993 * Math.sin(r(2 * m)) +
    0.000289 * Math.sin(r(3 * m));
  return ((((d + correction - solar) % 360) + 360) % 360) / 360;
}
