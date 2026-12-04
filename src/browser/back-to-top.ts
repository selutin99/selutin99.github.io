const topLink = document.querySelector<HTMLAnchorElement>(".back-to-top");
const header = document.querySelector<HTMLElement>("#top");

if (topLink && header && "IntersectionObserver" in window) {
  topLink.hidden = true;
  topLink.classList.add("is-floating");

  const observer = new IntersectionObserver(([entry]) => {
    topLink.hidden = entry.isIntersecting;
  });
  observer.observe(header);
}
