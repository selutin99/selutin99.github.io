for (const button of document.querySelectorAll<HTMLButtonElement>(
  "button[data-scroll-to]",
)) {
  const target = document.getElementById(button.dataset.scrollTo!);
  if (!target) continue;
  button.hidden = false;
  button.addEventListener("click", () => {
    target.focus({ preventScroll: true });
    target.scrollIntoView();
  });
}

const topButton =
  document.querySelector<HTMLButtonElement>("button.back-to-top");
const header = document.getElementById("top");

if (topButton && header && "IntersectionObserver" in window) {
  topButton.hidden = true;
  topButton.classList.add("is-floating");

  const observer = new IntersectionObserver(([entry]) => {
    topButton.hidden = entry.isIntersecting;
  });
  observer.observe(header);
}
