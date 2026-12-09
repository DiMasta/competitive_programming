(() => {
  "use strict";

  // Presentation stages. Only stage 1 exists for now, so the
  // previous/next controls stay inactive.
  const STAGES = [
    { word: "aa" },
  ];

  const REMOVE_MS = 650;   // removed letter: zooms away into the distance
  const SLIDE_MS = 520;    // letters on the right: slide left
  const SLIDE_DELAY = 260; // slide starts shortly after the removal begins

  const SVG_NS = "http://www.w3.org/2000/svg";

  const MIN_LEN = 2;        // the task: 2 <= |S|
  const MAX_LEN = 20;       // what fits comfortably on screen

  const anchor = document.getElementById("anchor");
  const wordEl = document.getElementById("word");
  const prevBtn = document.getElementById("prev");
  const nextBtn = document.getElementById("next");
  const refreshBtn = document.getElementById("refresh");
  const editBtn = document.getElementById("edit");
  const form = document.getElementById("wordForm");
  const input = document.getElementById("wordInput");
  const applyBtn = document.getElementById("wordApply");

  let stageIndex = 0;
  let currentWord = STAGES[0].word; // the word "refresh" brings back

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

  function render(word, { animate = true } = {}) {
    wordEl.getAnimations({ subtree: true }).forEach(a => a.cancel());
    wordEl.replaceChildren(...[...word].map(makeLetter));
    // Lock the anchor to the full word's width: the word starts centered and
    // keeps its left edge in place while letters disappear. --n also scales
    // the letters down so long words still fit.
    anchor.style.setProperty("--n", word.length);
    anchor.style.width = `calc(${word.length} * var(--cell))`;

    if (animate) {
      [...wordEl.children].forEach((el, i) => {
        el.animate(
          [{ opacity: 0, transform: "translateY(0.12em)" }, { opacity: 1, transform: "none" }],
          { duration: 320, delay: i * 35, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" }
        );
      });
    }
  }

  function liveLetters() {
    return [...wordEl.querySelectorAll(".letter:not(.removing)")];
  }

  function removeLetter(target) {
    if (target.disabled) return;

    // Exactly one letter may be removed: lock the rest of the word.
    wordEl.querySelectorAll(".letter").forEach(el => { el.disabled = true; });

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

  // ---------- Controls ----------

  function updateStageButtons() {
    prevBtn.disabled = stageIndex === 0;
    nextBtn.disabled = stageIndex === STAGES.length - 1;
  }

  function goToStage(i) {
    if (i < 0 || i >= STAGES.length || i === stageIndex) return;
    stageIndex = i;
    currentWord = STAGES[i].word;
    closeForm();
    render(currentWord);
    updateStageButtons();
  }

  function restart() {
    render(currentWord);
    refreshBtn.querySelector("svg").animate(
      [{ transform: "rotate(0deg)" }, { transform: "rotate(-360deg)" }],
      { duration: 450, easing: "cubic-bezier(.4, 0, .2, 1)" }
    );
  }

  function sanitize(value) {
    return value.toLowerCase().replace(/[^a-z]/g, "").slice(0, MAX_LEN);
  }

  function openForm() {
    form.hidden = false;
    editBtn.setAttribute("aria-expanded", "true");
    input.value = currentWord;
    applyBtn.disabled = input.value.length < MIN_LEN;
    input.focus();
    input.select();
  }

  function closeForm() {
    if (form.hidden) return;
    form.hidden = true;
    editBtn.setAttribute("aria-expanded", "false");
  }

  prevBtn.addEventListener("click", () => goToStage(stageIndex - 1));
  nextBtn.addEventListener("click", () => goToStage(stageIndex + 1));
  refreshBtn.addEventListener("click", restart);
  editBtn.addEventListener("click", () => (form.hidden ? openForm() : closeForm()));

  // Only lowercase a–z, as in the task.
  input.addEventListener("input", () => {
    const clean = sanitize(input.value);
    if (clean !== input.value) input.value = clean;
    applyBtn.disabled = clean.length < MIN_LEN;
  });

  form.addEventListener("submit", e => {
    e.preventDefault();
    const word = sanitize(input.value);
    if (word.length < MIN_LEN) return;
    currentWord = word;
    closeForm();
    render(currentWord);
  });

  input.addEventListener("keydown", e => {
    if (e.key === "Escape") { closeForm(); editBtn.focus(); }
  });

  // Click anywhere else closes the field.
  document.addEventListener("pointerdown", e => {
    if (!form.hidden && !form.contains(e.target) && !editBtn.contains(e.target)) closeForm();
  });

  // Keyboard: R restarts; arrows / PageUp / PageDown (presenter remotes) change stage.
  document.addEventListener("keydown", e => {
    if (e.target === input || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "r" || e.key === "R") restart();
    else if (e.key === "ArrowRight" || e.key === "PageDown") goToStage(stageIndex + 1);
    else if (e.key === "ArrowLeft" || e.key === "PageUp") goToStage(stageIndex - 1);
  });

  updateStageButtons();
  render(currentWord);
})();
