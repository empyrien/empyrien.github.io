(() => {
  const chapters = new Map(
    Array.from(document.querySelectorAll(".chapter"), chapter => [chapter.id, chapter])
  );
  let current;

  function display({ focus = false } = {}) {
    const next = chapters.get(location.hash.slice(1)) || chapters.get("start");
    if (current === next) return;

    for (const chapter of chapters.values()) {
      chapter.hidden = chapter !== next;
    }
    current = next;
    document.body.style.setProperty("--light", next.dataset.light);

    if (next.id === "look-for-yourself") {
      const enteredFrom = history.state?.journeyFrom;
      const prior = chapters.get(enteredFrom);
      const previous = next.querySelector(".previous");
      const previousId = prior?.querySelector('a[href="#look-for-yourself"]')
        ? prior.id
        : next.dataset.previous;
      previous.setAttribute("href", `#${previousId}`);
    }

    if (focus) {
      requestAnimationFrame(() => {
        if (current !== next) return;
        document.getElementById(next.getAttribute("aria-labelledby")).focus({ preventScroll: true });
        window.scrollTo(0, 0);
      });
    }
  }

  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    if (anchor.hash === "#journey") {
      event.preventDefault();
      document.getElementById(current.getAttribute("aria-labelledby")).focus();
      return;
    }
    if (!chapters.has(anchor.hash.slice(1))) return;

    event.preventDefault();
    if (location.hash !== anchor.hash) {
      history.pushState({ journeyFrom: current.id }, "", anchor.hash);
    }
    if (current.id === anchor.hash.slice(1)) {
      document.getElementById(current.getAttribute("aria-labelledby")).focus();
    } else {
      display({ focus: true });
    }
  });

  window.addEventListener("hashchange", () => {
    if (location.hash === "#journey") return;
    display({ focus: true });
  });
  window.addEventListener("popstate", () => {
    if (location.hash === "#journey") return;
    display({ focus: true });
  });

  display();
  document.body.classList.add("interactive");
})();
