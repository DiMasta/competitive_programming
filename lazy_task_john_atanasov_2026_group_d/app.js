(() => {
  "use strict";

  // ---------- Stages ----------
  // single:  remove one letter, the rest slide left.
  // collect: every removal sends the formed word to an alphabetical column on
  //          the left, and the full word comes back for the next removal.
  // code:    the solution, version by version, with a debugger (code-stage.js).
  // `word` is each stage's starting word (a custom word lasts until the
  // stage changes).
  const STAGES = [
    { mode: "single", word: "aa", title: "Remove one letter" },
    { mode: "collect", word: "baba", title: "Every removal, in order" },
    { mode: "code", title: "The code" },
  ];

  // ---------- Timings (ms) ----------
  const REMOVE_MS = 650;   // removed letter zooms away into the distance
  const SLIDE_MS = 520;    // letters on the right slide left
  const SLIDE_DELAY = 260; // slide starts once the removed letter is mostly gone
  const FLY_MS = 700;      // formed word flies to the column
  // A new word can only be sent to the column after REMOVE + SLIDE, which is
  // longer than FLY_MS: two words are never in flight at the same time.

  const MIN_LEN = 2;  // the task: 2 <= |S|
  const MAX_LEN = 20; // what fits comfortably on screen

  const SVG_NS = "http://www.w3.org/2000/svg";

  const anchor = document.getElementById("anchor");
  const wordEl = document.getElementById("word");
  const columnEl = document.getElementById("column");
  const prevBtn = document.getElementById("prev");
  const nextBtn = document.getElementById("next");
  const refreshBtn = document.getElementById("refresh");
  const editBtn = document.getElementById("edit");
  const form = document.getElementById("wordForm");
  const input = document.getElementById("wordInput");
  const applyBtn = document.getElementById("wordApply");
  const menuBtn = document.getElementById("menuBtn");
  const menu = document.getElementById("menu");
  const menuStages = document.getElementById("menuStages");
  const watchToggle = document.getElementById("watchToggle");

  let stageIndex = 0;
  let word = STAGES[0].word; // the word in the center; refresh brings it back
  let busy = false;     // a removal is animating
  let rows = [];        // column rows, sorted: { word, index, el }
  let geo = null;       // current layout, see computeLayout()
  let sessionId = 0;    // bumps on restart / stage change to drop stale callbacks

  const mode = () => STAGES[stageIndex].mode;

  // ---------- Layout (whole pixels only) ----------

  function computeLayout() {
    const V = window.innerWidth;
    const H = window.innerHeight;
    const n = word.length;
    const maxCell = 0.9 * Math.min(Math.max(72, 0.14 * V), 200);
    const g = { n };

    let budget = 0.86 * V;
    if (mode() === "collect") {
      const m = n - 1;                       // letters per formed word
      g.colCell = Math.max(8, Math.floor(Math.min(34, (0.24 * V) / m, (0.8 * H) / (n * 1.2))));
      g.rowH = Math.round(g.colCell * 1.2);
      // Room on the left for the order numbers ("12.") shown on hover.
      const colFont = g.colCell / 0.9;
      g.numW = Math.ceil(colFont * (0.56 * String(n).length + 0.28 + 0.4));
      g.colX = Math.round(Math.max(24, 0.04 * V)) + g.numW;
      g.colY = Math.round((H - n * g.rowH) / 2); // room for all n words, centered
      const gap = Math.max(32, 0.03 * V);
      budget = V - 2 * (g.colX + m * g.colCell + gap);
    }
    g.cell = Math.max(16, Math.floor(Math.min(maxCell, budget / n, 0.4 * H)));
    g.x = Math.round((V - n * g.cell) / 2);
    g.y = Math.round((H - g.cell) / 2);
    return g;
  }

  function sizeCells(el, cell) {
    el.style.setProperty("--cell", `${cell}px`);
    el.style.fontSize = `${cell / 0.9}px`;
  }

  function applyLayout() {
    geo = computeLayout();
    sizeCells(anchor, geo.cell);
    anchor.style.left = `${geo.x}px`;
    anchor.style.top = `${geo.y}px`;
    if (mode() === "collect") {
      // The column box covers the numbers and every row, so hovering anywhere
      // over it (gaps included) keeps the numbers visible.
      columnEl.style.left = `${geo.colX - geo.numW}px`;
      columnEl.style.top = `${geo.colY}px`;
      columnEl.style.width = `${geo.numW + (geo.n - 1) * geo.colCell}px`;
      columnEl.style.height = `${rows.length * geo.rowH}px`;
      columnEl.style.setProperty("--num-w", `${geo.numW}px`);
      rows.forEach((r, i) => {
        sizeCells(r.el, geo.colCell);
        r.el.style.setProperty("--row-y", `${rowOffset(i)}px`);
        r.rankEl.textContent = `${i + 1}.`;
      });
    }
  }

  // Top of row i inside the column, with the cell centered in the row.
  function rowOffset(i) {
    return i * geo.rowH + Math.round((geo.rowH - geo.colCell) / 2);
  }

  // ---------- Building blocks ----------

  function makeGlyphCell(ch, tag = "span") {
    const el = document.createElement(tag);
    el.className = "cell";
    const glyph = document.createElement("span");
    glyph.className = "glyph";
    glyph.textContent = ch;
    el.appendChild(glyph);
    return el;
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

  function makeLetter(ch, index) {
    const btn = makeGlyphCell(ch, "button");
    btn.type = "button";
    btn.classList.add("letter");
    btn.dataset.index = index;
    btn.setAttribute("aria-label", `Remove letter ${index + 1} (${ch})`);
    btn.appendChild(makeCross());
    btn.addEventListener("click", () => onLetterClick(btn));
    return btn;
  }

  // ---------- Center word ----------

  function render({ animate = true, delay = 0 } = {}) {
    wordEl.getAnimations({ subtree: true }).forEach(a => a.cancel());
    wordEl.classList.remove("busy");
    wordEl.replaceChildren(...[...word].map(makeLetter));
    applyLayout();

    if (animate) {
      [...wordEl.children].forEach((el, i) => {
        el.animate(
          [{ opacity: 0, transform: "translateY(0.12em)" }, { opacity: 1, transform: "none" }],
          { duration: 320, delay: delay + i * 35, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" }
        );
      });
    }
  }

  function liveLetters() {
    return [...wordEl.querySelectorAll(".letter:not(.removing)")];
  }

  // Removed letter zooms away; letters on its right slide left (FLIP).
  // Resolves when everything has settled.
  function animateRemoval(target) {
    const wordRect = wordEl.getBoundingClientRect();
    const others = liveLetters().filter(el => el !== target);
    const first = new Map(others.map(el => [el, el.getBoundingClientRect().left]));
    const targetRect = target.getBoundingClientRect();

    others.forEach(el => el.getAnimations().forEach(a => a.cancel()));
    target.getAnimations().forEach(a => a.cancel());

    // Take the removed letter out of the flow, pinned where it is now.
    target.classList.add("removing");
    target.style.position = "absolute";
    target.style.left = `${Math.round(targetRect.left - wordRect.left)}px`;
    target.style.top = `${Math.round(targetRect.top - wordRect.top)}px`;

    const anims = [];
    others.forEach(el => {
      const dx = first.get(el) - el.getBoundingClientRect().left;
      if (Math.abs(dx) < 0.5) return;
      anims.push(el.animate(
        [{ transform: `translateX(${dx}px)` }, { transform: "translateX(0)" }],
        { duration: SLIDE_MS, delay: SLIDE_DELAY, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" }
      ));
    });

    // Zoom out into the distance: shrink, fade and soften.
    const out = target.animate(
      [
        { transform: "scale(1)",    opacity: 1,    filter: "blur(0px)" },
        { transform: "scale(0.5)",  opacity: 0.85, filter: "blur(0.5px)", offset: 0.5 },
        { transform: "scale(0.06)", opacity: 0,    filter: "blur(2.5px)" }
      ],
      { duration: REMOVE_MS, easing: "cubic-bezier(.45, 0, .55, 1)", fill: "forwards" }
    );
    out.finished.then(() => target.remove(), () => {});
    anims.push(out);

    return Promise.all(anims.map(a => a.finished));
  }

  function onLetterClick(target) {
    if (busy || target.disabled) return;
    const index = Number(target.dataset.index);

    if (mode() === "single") {
      // Exactly one letter may be removed: lock the rest of the word.
      wordEl.querySelectorAll(".letter").forEach(el => { el.disabled = true; });
      animateRemoval(target).catch(() => {});
      return;
    }

    // collect: the same letter can't be removed twice.
    const existing = rows.find(r => r.index === index);
    if (existing) {
      deny(target, existing);
      return;
    }

    busy = true;
    wordEl.classList.add("busy");
    const formed = word.slice(0, index) + word.slice(index + 1);
    const session = sessionId;
    animateRemoval(target).then(() => {
      if (session !== sessionId) return; // restarted meanwhile
      sendToColumn(formed, index);
    }, () => {});
  }

  function deny(letter, row) {
    letter.getAnimations().forEach(a => a.cancel());
    letter.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-0.05em)" },
        { transform: "translateX(0.05em)" },
        { transform: "translateX(-0.035em)" },
        { transform: "translateX(0.02em)" },
        { transform: "translateX(0)" }
      ],
      { duration: 380, easing: "ease-out" }
    );
    row.el.classList.remove("flash");
    void row.el.offsetWidth; // restart the highlight animation
    row.el.classList.add("flash");
  }

  // ---------- Column ----------

  function sendToColumn(formed, index) {
    // Sorted insert (after equal words).
    let pos = rows.findIndex(r => r.word > formed);
    if (pos === -1) pos = rows.length;

    const rowEl = document.createElement("li");
    rowEl.className = "row pending";
    rowEl.setAttribute("aria-label", formed);
    const rankEl = document.createElement("span");
    rankEl.className = "rank";
    rankEl.setAttribute("aria-hidden", "true");
    rowEl.append(rankEl, ...[...formed].map(ch => makeGlyphCell(ch)));
    const row = { word: formed, index, el: rowEl, rankEl };
    rows.splice(pos, 0, row);

    // Place the new row before showing it so it doesn't slide in from 0.
    sizeCells(rowEl, geo.colCell);
    rowEl.style.setProperty("--row-y", `${rowOffset(pos)}px`);
    columnEl.appendChild(rowEl);
    applyLayout(); // the rows below make room (CSS transition)

    // The formed word, exactly where it sits in the center right now.
    const flyer = document.createElement("div");
    flyer.className = "flyer";
    sizeCells(flyer, geo.cell);
    flyer.append(...[...formed].map(ch => makeGlyphCell(ch)));
    document.body.appendChild(flyer);

    const from = `translate(${geo.x}px, ${geo.y}px) scale(1)`;
    const to = `translate(${geo.colX}px, ${geo.colY + rowOffset(pos)}px) scale(${geo.colCell / geo.cell})`;

    // Simultaneously the full word comes back in the center (a beat later,
    // so the formed word has cleared the spot).
    busy = false;
    render({ delay: 180 });

    const session = sessionId;
    flyer.animate([{ transform: from }, { transform: to }],
      { duration: FLY_MS, easing: "cubic-bezier(.3, 0, .2, 1)", fill: "forwards" })
      .finished.then(() => {
        if (session === sessionId) rowEl.classList.remove("pending");
        return flyer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }).finished;
      })
      .catch(() => {})
      .finally(() => flyer.remove());
  }

  function clearColumn() {
    rows = [];
    columnEl.replaceChildren();
    document.querySelectorAll(".flyer").forEach(f => f.remove());
  }

  // ---------- Controls ----------

  function reset() {
    sessionId++;
    busy = false;
    clearColumn();
    render();
  }

  function updateStageButtons() {
    prevBtn.disabled = stageIndex === 0;
    nextBtn.disabled = stageIndex === STAGES.length - 1;
    editBtn.disabled = mode() === "code"; // stage 3 reads its word with cin
    [...menuStages.querySelectorAll(".menu-stage")].forEach((b, k) => {
      if (k === stageIndex) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
  }

  function goToStage(i, { fromEnd = false } = {}) {
    if (i < 0 || i >= STAGES.length || i === stageIndex) return;
    if (mode() === "code") CodeStage.leave();
    stageIndex = i;
    if (STAGES[i].word) word = STAGES[i].word;
    closeForm();
    document.body.dataset.mode = mode();
    updateStageButtons();
    if (mode() === "code") {
      sessionId++;
      busy = false;
      clearColumn();
      wordEl.replaceChildren();
      CodeStage.enter(fromEnd);
    } else {
      reset();
    }
  }

  // Next/previous: in stage 3 this walks through the code versions first,
  // like slides, and only then changes stage.
  function navigate(delta) {
    if (mode() === "code" && CodeStage.navigate(delta)) return;
    goToStage(stageIndex + delta, { fromEnd: delta < 0 });
  }

  function restart() {
    if (mode() === "code") CodeStage.restart();
    else reset();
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
    input.value = word;
    applyBtn.disabled = input.value.length < MIN_LEN;
    input.focus();
    input.select();
  }

  function closeForm() {
    if (form.hidden) return;
    // Let go of the field first, so keys (R, arrows) work right away.
    if (form.contains(document.activeElement)) document.activeElement.blur();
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
    const w = sanitize(input.value);
    if (w.length < MIN_LEN) return;
    word = w;
    closeForm();
    reset();
  });

  input.addEventListener("keydown", e => {
    if (e.key === "Escape") { closeForm(); editBtn.focus(); }
  });

  // Click anywhere else closes the field.
  document.addEventListener("pointerdown", e => {
    if (!form.hidden && !form.contains(e.target) && !editBtn.contains(e.target)) closeForm();
  });

  // ---------- Menu (bottom left): stage + options ----------
  const WATCH_KEY = "lazyTask.watch";

  STAGES.forEach((st, k) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "menu-stage";
    const num = document.createElement("span");
    num.className = "num";
    num.textContent = `${k + 1}`;
    b.append(num, st.title);
    b.addEventListener("click", () => { goToStage(k); closeMenu(); });
    li.append(b);
    menuStages.append(li);
  });

  function openMenu() {
    menu.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
  }

  function closeMenu() {
    if (menu.hidden) return;
    if (menu.contains(document.activeElement)) document.activeElement.blur();
    menu.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
  }

  menuBtn.addEventListener("click", () => (menu.hidden ? openMenu() : closeMenu()));
  document.addEventListener("pointerdown", e => {
    if (!menu.hidden && !menu.contains(e.target) && !menuBtn.contains(e.target)) closeMenu();
  });
  menu.addEventListener("keydown", e => {
    if (e.key === "Escape") { closeMenu(); menuBtn.focus(); }
  });

  // The watch table is off by default; the choice is remembered.
  let watchOn = false;
  try { watchOn = localStorage.getItem(WATCH_KEY) === "1"; } catch (_) { /* private mode */ }
  watchToggle.checked = watchOn;
  CodeStage.setWatch(watchOn);
  watchToggle.addEventListener("change", () => {
    CodeStage.setWatch(watchToggle.checked);
    try { localStorage.setItem(WATCH_KEY, watchToggle.checked ? "1" : "0"); } catch (_) { /* ignore */ }
  });

  // Keyboard: R restarts; arrows / PageUp / PageDown (presenter remotes) go
  // to the next/previous code version or stage; F5 / F10 / Shift+F5 debug.
  document.addEventListener("keydown", e => {
    if (e.target.closest("input, textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (mode() === "code" && CodeStage.key(e)) { e.preventDefault(); return; }
    if (e.key === "r" || e.key === "R") restart();
    else if (e.key === "ArrowRight" || e.key === "PageDown") navigate(1);
    else if (e.key === "ArrowLeft" || e.key === "PageUp") navigate(-1);
  });

  window.addEventListener("resize", () => {
    if (mode() === "code") CodeStage.layout();
    else applyLayout();
  });

  document.body.dataset.mode = mode();
  updateStageButtons();
  render();
})();
