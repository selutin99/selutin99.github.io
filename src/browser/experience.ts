import {
  formatDuration,
  experienceYears,
  jobPeriod,
  monthsWorked,
  type Period,
} from "../shared/experience";

const language = document.documentElement.lang;
const jobs = document.querySelectorAll<HTMLElement>(".jobs > li");
const years = document.querySelector<HTMLElement>("[data-experience-years]");
const periods: Period[] = years
  ? JSON.parse(years.dataset.experienceYears!)
  : Array.from(jobs, (job) => {
      const [from, through] = job.querySelectorAll<HTMLTimeElement>("time");
      return jobPeriod(from.dateTime, through?.dateTime);
    });
let timer: number;

function refresh() {
  const today = new Date();
  if (years) years.textContent = String(experienceYears(periods, today));
  jobs.forEach((job, index) => {
    const length = job.querySelector(".job-length");
    if (length)
      length.textContent = formatDuration(
        monthsWorked([periods[index]], today),
        language,
      );
  });
  const total = document.querySelector<HTMLElement>("#experience-total");
  if (total) {
    total.textContent = formatDuration(monthsWorked(periods, today), language);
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
