export function monthIndex(isoMonth: string): number {
  const [year, month] = isoMonth.split("-").map(Number);
  return year * 12 + month - 1;
}

export interface Period {
  start: number;
  end?: number;
}

export function jobPeriod(start: string, end?: string): Period {
  return { start: monthIndex(start), end: end ? monthIndex(end) : undefined };
}

export function monthsWorked(periods: Period[], today = new Date()): number {
  const currentMonth = today.getFullYear() * 12 + today.getMonth();
  const months = new Set<number>();
  for (const { start, end } of periods) {
    const through = Math.min(end ?? currentMonth, currentMonth);
    for (let month = start; month <= through; month++) months.add(month);
  }
  return months.size;
}

export function experienceYears(periods: Period[], today = new Date()): number {
  // "Over N years" starts in month 12N + 1 because both endpoints count.
  return Math.max(0, Math.floor((monthsWorked(periods, today) - 1) / 12));
}

export function formatDuration(count: number, language: string): string {
  const years = Math.floor(count / 12);
  const months = count % 12;
  const format = (value: number, unit: "year" | "month") =>
    new Intl.NumberFormat(language, {
      style: "unit",
      unit,
      unitDisplay: "long",
    }).format(value);
  const parts: string[] = [];
  if (years) parts.push(format(years, "year"));
  if (months || !years) parts.push(format(months, "month"));
  return parts.join(" ");
}
