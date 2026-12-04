const controls = document.querySelector<HTMLElement>(".filters");
const papers = [...document.querySelectorAll<HTMLElement>(".paper")];
const years = document.querySelectorAll<HTMLElement>(".year-group");
const status = document.querySelector("#results");

function matches(paper: HTMLElement, filter: string) {
  return filter === "all" || paper.dataset.tags?.split(" ").includes(filter);
}

if (controls) {
  const buttons = controls.querySelectorAll<HTMLButtonElement>(
    "button[data-filter]",
  );
  for (const button of buttons) {
    const filter = button.dataset.filter!;
    const counter = button.querySelector("span");
    if (counter)
      counter.textContent = String(
        papers.filter((paper) => matches(paper, filter)).length,
      );
    button.addEventListener("click", () => {
      for (const other of buttons)
        other.setAttribute("aria-pressed", String(other === button));
      for (const paper of papers) paper.hidden = !matches(paper, filter);
      for (const year of years)
        year.hidden = !year.querySelector(".paper:not([hidden])");
      const count = papers.filter((paper) => !paper.hidden).length;
      const label =
        document.documentElement.lang === "en"
          ? "Publications shown: "
          : "Показано публикаций: ";
      if (status) status.textContent = label + count;
    });
  }
  controls.hidden = false;
}
