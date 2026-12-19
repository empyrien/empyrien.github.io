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

    // With only one chapter on screen, its title is the main heading.
    const heading = document.getElementById(next.getAttribute("aria-labelledby"));
    heading.setAttribute("aria-level", "1");
    const previous = next.querySelector(".previous");
    if (previous) {
      const origin = chapters.get(history.state?.journeyFrom);
      previous.hash = origin && origin !== next ? origin.id : next.dataset.previous;
    }

    if (focus) {
      requestAnimationFrame(() => {
        if (current !== next) return;
        heading.focus({ preventScroll: true });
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
    if (anchor.matches(".previous") && history.state?.journeyFrom === anchor.hash.slice(1)) {
      history.back();
      return;
    }
    if (location.hash !== anchor.hash) {
      history.pushState({ journeyFrom: current.id }, "", anchor.hash);
    }
    if (current.id === anchor.hash.slice(1)) {
      document.getElementById(current.getAttribute("aria-labelledby")).focus();
    } else {
      display({ focus: true });
    }
  });

  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    if (event.target.closest("a, button, input, select, textarea, summary, [contenteditable]")) return;
    const action = current.querySelector(".button--primary, .path-card");
    if (action) {
      event.preventDefault();
      action.click();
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
