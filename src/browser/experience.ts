import {
  formatDuration,
  monthIndex,
  monthsWorked,
  type Period,
} from "../shared/experience";

const language = document.documentElement.lang;
const jobs = document.querySelectorAll<HTMLElement>(".jobs > li");
let timer: number;

function refresh() {
  const today = new Date();
  const currentMonth = today.getFullYear() * 12 + today.getMonth();
  const periods: Period[] = [];
  for (const job of jobs) {
    const [from, through] = job.querySelectorAll<HTMLTimeElement>("time");
    const start = monthIndex(from.dateTime);
    const end = through
      ? Math.min(currentMonth, monthIndex(through.dateTime))
      : currentMonth;
    periods.push({ start, end });
    const length = job.querySelector(".job-length");
    if (length)
      length.textContent = formatDuration(
        Math.max(0, end - start + 1),
        language,
      );
  }
  const total = document.querySelector<HTMLElement>("#experience-total");
  if (total) {
    total.textContent = formatDuration(monthsWorked(periods), language);
    total.hidden = false;
  }
  const tomorrow = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + 1,
  );
  clearTimeout(timer);
  timer = window.setTimeout(refresh, tomorrow.getTime() - today.getTime());
}

refresh();
window.addEventListener("pageshow", refresh);
