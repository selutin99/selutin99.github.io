const filters = document.querySelector(".filters");
const buttons = [...filters.querySelectorAll("button[data-filter]")];
const papers = [...document.querySelectorAll(".paper")];
const years = document.querySelectorAll(".year-group");
const status = document.querySelector("#results");
const english = document.documentElement.lang === "en";

function matchesFilter(paper, filter) {
  return filter === "all" || paper.dataset.tags.split(" ").includes(filter);
}

for (const button of buttons) {
  const count = papers.filter(paper => matchesFilter(paper, button.dataset.filter)).length;
  button.querySelector("span").textContent = count;
}

filters.addEventListener("click", event => {
  const selected = event.target.closest("button[data-filter]");
  if (!selected) return;

  for (const button of buttons) {
    button.setAttribute("aria-pressed", String(button === selected));
  }
  for (const paper of papers) {
    paper.hidden = !matchesFilter(paper, selected.dataset.filter);
  }
  for (const year of years) {
    year.hidden = !year.querySelector(".paper:not([hidden])");
  }
  const count = papers.filter(paper => !paper.hidden).length;
  status.textContent = (english ? "Publications shown: " : "Показано публикаций: ") + count;
});
filters.hidden = false;
