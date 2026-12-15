const TYPED_DATE = /^(?:(\d{1,2})\s*[/.-]\s*)?(\d{4})$/;

/** "3/2022" and "03/2022" become "2022-03"; "2022" stays. Null when it is not a date. */
export function parseTypedDate(text: string): string | null {
  const match = TYPED_DATE.exec(text.trim());
  if (!match) return null;
  const [, month, year] = match;
  if (!month) return year;
  if (Number(month) < 1 || Number(month) > 12) return null;
  return `${year}-${month.padStart(2, "0")}`;
}

export function formatDate(date: string): string {
  const [year, month] = date.split("-");
  return month ? `${month}/${year}` : year;
}

/** Compares only what both dates have: 2019 is not before 2019-07. */
export function isBefore(first: string, second: string): boolean {
  const shared = Math.min(first.length, second.length);
  return first.slice(0, shared) < second.slice(0, shared);
}

export function formatPeriod(start: string | null, end: string | null, ongoing: string): string {
  const until = end ? formatDate(end) : ongoing;
  return start ? `${formatDate(start)} – ${until}` : `Início não informado – ${until}`;
}
