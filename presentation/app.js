(() => {
  "use strict";

  // Stage 1: the starting word.
  const INITIAL_WORD = "aa";

  const REMOVE_MS = 650;   // removed letter: zooms away into the distance
  const SLIDE_MS = 520;    // letters on the right: slide left
  const SLIDE_DELAY = 260; // slide starts shortly after the removal begins

  const SVG_NS = "http://www.w3.org/2000/svg";

  const anchor = document.getElementById("anchor");
  const wordEl = document.getElementById("word");

  function makeLetter(ch) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "letter";
    btn.setAttribute("aria-label", `Remove letter ${ch}`);
    const glyph = document.createElement("span");
    glyph.className = "glyph";
    glyph.textContent = ch;
    btn.appendChild(glyph);
    btn.appendChild(makeCross());
    btn.addEventListener("click", () => removeLetter(btn));
    return btn;
  }

  function makeCross() {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "cross");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", "M18 18 L82 82 M82 18 L18 82");
    svg.appendChild(path);
    return svg;
  }

  function render(word) {
    wordEl.getAnimations({ subtree: true }).forEach(a => a.cancel());
    wordEl.replaceChildren(...[...word].map(makeLetter));
    // Lock the anchor to the full word's width: the word starts centered and
    // keeps its left edge in place while letters disappear.
    anchor.style.width = `calc(${word.length} * var(--cell))`;
  }

  function liveLetters() {
    return [...wordEl.querySelectorAll(".letter:not(.removing)")];
  }

  function removeLetter(target) {
    if (target.classList.contains("removing")) return;

    const wordRect = wordEl.getBoundingClientRect();
    const others = liveLetters().filter(el => el !== target);

    // FIRST: where everything is on screen right now (mid-animation included).
    const first = new Map(others.map(el => [el, el.getBoundingClientRect().left]));
    const targetRect = target.getBoundingClientRect();

    // Stop running slides so the layout below is measured without transforms.
    others.forEach(el => el.getAnimations().forEach(a => a.cancel()));
    target.getAnimations().forEach(a => a.cancel());

    // Take the removed letter out of the flow, pinned where it is now.
    target.classList.add("removing");
    target.style.position = "absolute";
    target.style.left = `${targetRect.left - wordRect.left}px`;
    target.style.top = `${targetRect.top - wordRect.top}px`;
    target.blur();

    // LAST + INVERT + PLAY: slide the remaining letters into their new spots.
    others.forEach(el => {
      const dx = first.get(el) - el.getBoundingClientRect().left;
      if (Math.abs(dx) < 0.5) return;
      el.animate(
        [{ transform: `translateX(${dx}px)` }, { transform: "translateX(0)" }],
        { duration: SLIDE_MS, delay: SLIDE_DELAY, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" }
      );
    });

    // Removal: the letter (with its X) zooms out into the distance and fades.
    // Scale falls off like perspective (fast at first, then slower) while the
    // letter dims and softens as it gets "farther" away.
    const out = target.animate(
      [
        { transform: "scale(1)",    opacity: 1,    filter: "blur(0px)" },
        { transform: "scale(0.5)",  opacity: 0.85, filter: "blur(0.5px)", offset: 0.5 },
        { transform: "scale(0.06)", opacity: 0,    filter: "blur(2.5px)" }
      ],
      { duration: REMOVE_MS, easing: "cubic-bezier(.45, 0, .55, 1)", fill: "forwards" }
    );
    out.finished.then(() => target.remove(), () => {});
  }

  // "r" restarts the stage (handy while presenting).
  document.addEventListener("keydown", e => {
    if (e.key === "r" || e.key === "R") render(INITIAL_WORD);
  });

  render(INITIAL_WORD);
})();
