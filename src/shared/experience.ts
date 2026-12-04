export function monthIndex(isoMonth: string): number {
  const [year, month] = isoMonth.split("-").map(Number);
  return year * 12 + month - 1;
}

export interface Period {
  start: number;
  end: number;
}

export function monthsWorked(periods: Period[]): number {
  const months = new Set<number>();
  for (const { start, end } of periods) {
    for (let month = start; month <= end; month++) months.add(month);
  }
  return months.size;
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
