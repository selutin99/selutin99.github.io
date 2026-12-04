(() => {
  const language = document.documentElement.lang;
  const years = new Intl.NumberFormat(language, { style: "unit", unit: "year", unitDisplay: "long" });
  const months = new Intl.NumberFormat(language, { style: "unit", unit: "month", unitDisplay: "long" });
  const jobs = document.querySelectorAll(".jobs > li");
  const total = document.querySelector("#experience-total");

  function monthNumber(value) {
    const [year, month] = value.split("-").map(Number);
    return year * 12 + month - 1;
  }

  function duration(count) {
    const fullYears = Math.floor(count / 12);
    const remainder = count % 12;
    const parts = [];
    if (fullYears) parts.push(years.format(fullYears));
    if (remainder || !fullYears) parts.push(months.format(remainder));
    return parts.join(" ");
  }

  let timer;
  function refresh() {
    const today = new Date();
    const currentMonth = today.getFullYear() * 12 + today.getMonth();
    const workedMonths = new Set();
    for (const job of jobs) {
      const [from, through] = job.querySelectorAll("time");
      const start = monthNumber(from.dateTime);
      const end = through ? Math.min(currentMonth, monthNumber(through.dateTime)) : currentMonth;
      for (let month = start; month <= end; month++) workedMonths.add(month);
      job.querySelector(".job-length").textContent = duration(Math.max(0, end - start + 1));
    }
    total.textContent = duration(workedMonths.size);
    total.hidden = false;
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    clearTimeout(timer);
    timer = setTimeout(refresh, tomorrow - today);
  }

  refresh();
  window.addEventListener("pageshow", refresh);
})();
