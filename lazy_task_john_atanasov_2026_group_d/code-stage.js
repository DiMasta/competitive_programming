/* Stage 3: the solution's code, revealed block by block (versions), with a
   step-by-step debugger that runs exactly the code of the current version. */
window.CodeStage = (() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const STEP_MS = 850;    // auto-run: pause between steps
  const ERASE_MS = 1200;  // ...and after an erase (lets the animation finish)
  const MIN_LEN = 2;
  const MAX_LEN = 20;

  // ---------- The program, token by token ----------
  // A segment is: "plain text" | [colorClass, "text"] | V(variable) |
  // P(part, segments) – a sub-expression the debugger can highlight |
  // U(use, segments)  – S[i] / S[i + 1], linked to the letters of S on the right.
  const V = v => ({ v });
  const P = (part, s) => ({ part, s });
  const U = (use, s) => ({ use, s });
  const L = (ind, ...s) => ({ ind, s });

  const LINES = [
    /*  1 */ L(0, ["pp", "#include"], ["st", "<iostream>"]),
    /*  2 */ L(0),
    /*  3 */ L(0, ["ty", "using"], " ", ["ty", "namespace"], " std;"),
    /*  4 */ L(0),
    /*  5 */ L(0, ["ty", "int"], " ", ["fn", "main"], "() {"),
    /*  6 */ L(1, ["tc", "string"], " ", V("S"), ";"),
    /*  7 */ L(1, "cin >> ", V("S"), ";"),
    /*  8 */ L(0),
    /*  9 */ L(1, ["ty", "bool"], " ", V("found"), " = ", ["ty", "false"], ";"),
    /* 10 */ L(1, ["kw", "for"], " (",
                P("init", [["ty", "int"], " ", V("i"), " = ", ["nu", "0"]]), "; ",
                P("cond", [V("i"), " < ", V("S"), ".", ["fn", "size"], "() - ", ["nu", "1"]]), "; ",
                P("incr", [V("i"), "++"]), ") {"),
    /* 11 */ L(2, ["kw", "if"], " (",
                P("cond", [U("si", [V("S"), "[", V("i"), "]"]), " > ",
                           U("si1", [V("S"), "[", V("i"), " + ", ["nu", "1"], "]"])]), ") {"),
    /* 12 */ L(3, V("S"), ".", ["fn", "erase"], "(", V("i"), ", ", ["nu", "1"], ");"),
    /* 13 */ L(3, V("found"), " = ", ["ty", "true"], ";"),
    /* 14 */ L(3, ["kw", "break"], ";"),
    /* 15 */ L(2, "}"),
    /* 16 */ L(1, "}"),
    /* 17 */ L(0),
    /* 18 */ L(1, ["kw", "if"], " (", P("cond", ["!", V("found")]), ") {"),
    /* 19 */ L(2, V("S"), ".", ["fn", "erase"], "(", V("S"), ".", ["fn", "size"], "() - ", ["nu", "1"], ", ", ["nu", "1"], ");"),
    /* 20 */ L(1, "}"),
    /* 21 */ L(0),
    /* 22 */ L(1, "cout << ", V("S"), " << endl;"),
    /* 23 */ L(0, "}"),
  ];

  // Indent guides: one per block, shown once the block's opening line is.
  const BLOCKS = [
    { open: 5, from: 6, to: 22, level: 1 },
    { open: 10, from: 11, to: 15, level: 2 },
    { open: 11, from: 12, to: 14, level: 3 },
    { open: 18, from: 19, to: 19, level: 2 },
  ];

  // The versions (slides 2–13): lines added at each step.
  const VERSIONS = (() => {
    const added = [[1, 3, 5, 23], [6], [7], [10, 16], [11, 15], [12], [14], [22], [9], [13], [18, 20], [19]];
    let acc = [];
    return added.map(a => new Set(acc = acc.concat(a)));
  })();

  const LH = 1.45; // code line height (em)

  // ---------- Interpreter ----------
  // Yields an event *before* executing each step (like a debugger: the
  // highlighted line is the next one to run). The cin step receives the typed
  // word through next(word).
  let vm = null;

  function* program(has) {
    yield { line: 5 };
    if (has(6)) { yield { line: 6 }; vm.S = ""; }
    if (has(7)) { vm.S = yield { line: 7, input: true }; }
    if (has(9)) { yield { line: 9 }; vm.found = false; }
    if (has(10)) {
      yield { line: 10, part: "init" };
      vm.i = 0;
      for (;;) {
        const lim = vm.S.length - 1;
        const go = vm.i < lim;
        yield { line: 10, part: "cond" };
        if (!go) break;
        let stop = false;
        if (has(11)) {
          const i = vm.i, a = vm.S[i], b = vm.S[i + 1];
          yield { line: 11, part: "cond", si: i, si1: i + 1 };
          if (a > b) {
            if (has(12)) { yield { line: 12, erase: vm.i }; vm.S = vm.S.slice(0, vm.i) + vm.S.slice(vm.i + 1); }
            if (has(13)) { yield { line: 13 }; vm.found = true; }
            if (has(14)) { yield { line: 14 }; stop = true; }
          }
        }
        if (stop) break;
        yield { line: 10, part: "incr" };
        vm.i++;
      }
      vm.i = undefined; // i lives only inside the for loop
    }
    if (has(18)) {
      yield { line: 18, part: "cond" };
      if (!vm.found && has(19)) {
        yield { line: 19, erase: vm.S.length - 1 };
        vm.S = vm.S.slice(0, -1);
      }
    }
    if (has(22)) { yield { line: 22 }; vm.out += vm.S + "\n"; }
    yield { line: 23 };
  }

  // ---------- DOM ----------
  let root, codeEl, lineEls, guideEls, verText, verPrev, verNext, playBtn, stepBtn, stopBtn;
  let dataEl, cinInput, cinHint, caret, sBox, sCells, sIdx, sPtr, outEl, outPre, tip;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function icon(d) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    for (const p of [].concat(d)) {
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", p);
      svg.appendChild(path);
    }
    return svg;
  }

  function button(id, label, d) {
    const b = el("button", "ctl");
    b.type = "button";
    b.id = id;
    b.setAttribute("aria-label", label);
    b.title = label;
    b.appendChild(icon(d));
    return b;
  }

  const ICONS = {
    play: "M8 5.5v13l10.5-6.5z",
    pause: ["M8.5 5.5v13", "M15.5 5.5v13"],
    step: ["M4.5 12.5a7.5 7.5 0 0 1 14.2-3.4", "M19.5 4.5v5h-5", "M10.4 18.2a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0"],
    stop: "M6.5 6.5h11v11h-11z",
    prev: "M14.5 6l-6 6 6 6",
    next: "M9.5 6l6 6-6 6",
  };

  function renderSegs(segs, parent) {
    for (const s of segs) {
      if (typeof s === "string") parent.append(s);
      else if (Array.isArray(s)) parent.append(el("span", `tk-${s[0]}`, s[1]));
      else if (s.v) { const v = el("span", "tk-va var", s.v); v.dataset.var = s.v; parent.append(v); }
      else {
        const span = el("span", s.part ? "part" : "use");
        if (s.part) span.dataset.part = s.part; else span.dataset.use = s.use;
        renderSegs(s.s, span);
        parent.append(span);
      }
    }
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

  function build() {
    root = document.getElementById("dbg");

    // Left: toolbar + code.
    const codePane = el("div", "dbg-code");
    const bar = el("div", "dbg-bar");
    playBtn = button("dbgPlay", "Run step by step (F5)", ICONS.play);
    stepBtn = button("dbgStep", "Next step (F10)", ICONS.step);
    stopBtn = button("dbgStop", "Stop (Shift+F5)", ICONS.stop);
    const ver = el("div", "ver");
    verPrev = button("verPrev", "Previous code version", ICONS.prev);
    verNext = button("verNext", "Next code version", ICONS.next);
    verText = el("span", "ver-text");
    ver.append(verPrev, verText, verNext);
    bar.append(playBtn, stepBtn, stopBtn, ver);

    codeEl = el("div", "code");
    codeEl.setAttribute("aria-label", "Code");
    guideEls = BLOCKS.map(b => {
      const g = el("div", "guide");
      g.style.left = `calc(var(--gut) + ${(b.level - 1) * 4}ch)`;
      g.style.top = `${(b.from - 1) * LH}em`;
      g.style.height = `${(b.to - b.from + 1) * LH}em`;
      codeEl.append(g);
      return g;
    });
    lineEls = LINES.map((ln, k) => {
      const row = el("div", "cl");
      row.dataset.line = k + 1;
      const txt = el("span", "txt");
      txt.style.paddingLeft = `${ln.ind * 4}ch`;
      renderSegs(ln.s, txt);
      row.append(txt);
      codeEl.append(row);
      return row;
    });
    codePane.append(bar, codeEl);

    // Right: the word S, at one fixed spot for the whole run. When cin runs,
    // the same cells become the input box: letters appear as they are typed.
    dataEl = el("div", "dbg-data");

    sBox = el("div", "svar");
    sBox.hidden = true;
    sCells = el("div", "svar-cells");
    caret = el("span", "svar-caret");
    cinInput = el("input", "svar-input");
    cinInput.type = "text";
    cinInput.id = "cinInput";
    cinInput.maxLength = MAX_LEN;
    cinInput.spellcheck = false;
    cinInput.autocomplete = "off";
    cinInput.setAttribute("autocapitalize", "off");
    cinInput.setAttribute("aria-label", "Input for cin >> S (lowercase letters a–z)");
    sIdx = el("div", "svar-idx");
    sPtr = el("div", "svar-ptr");
    sPtr.append(el("span", "ptr-arrow", "▲"), el("span", "tk-va", "i"));
    cinHint = el("div", "svar-hint", "cin >> S   ·   Enter ↵");
    outEl = el("div", "out");
    outEl.hidden = true;
    outPre = el("pre", "out-text");
    outEl.append(el("span", "out-label", "output"), outPre);
    const sMain = el("div", "svar-main"); // cells + indices; i, caret and input align to it
    sMain.append(sCells, caret, cinInput, sIdx, sPtr);
    sBox.append(sMain, cinHint, outEl);
    dataEl.append(sBox);

    tip = el("div", "tip");
    tip.hidden = true;
    tip.setAttribute("role", "tooltip");

    root.append(codePane, dataEl, tip);
    wire();
  }

  // ---------- Versions ----------
  let vi = 0;

  function showVersion(animate) {
    const vis = VERSIONS[vi];
    lineEls.forEach((row, k) => {
      const on = vis.has(k + 1);
      const was = row.classList.contains("on");
      row.classList.toggle("on", on);
      row.classList.remove("new");
      if (on && !was && animate) { void row.offsetWidth; row.classList.add("new"); }
    });
    guideEls.forEach((g, k) => g.classList.toggle("on", vis.has(BLOCKS[k].open)));
    verText.textContent = `${vi + 1} / ${VERSIONS.length}`;
    verPrev.disabled = vi === 0;
    verNext.disabled = vi === VERSIONS.length - 1;
  }

  function setVersion(k, animate = true) {
    if (k < 0 || k >= VERSIONS.length) return false;
    if (k !== vi) { stop(); vi = k; showVersion(animate); }
    return true;
  }

  // ---------- Debugger ----------
  let gen = null, cur = null, playing = false, finished = false, timer = 0, lastWasErase = false;

  function start() {
    vm = { S: undefined, i: undefined, found: undefined, out: "" };
    const vis = VERSIONS[vi];
    gen = program(l => vis.has(l));
    finished = false;
    clearData();
    advance(gen.next());
  }

  function advance(r) {
    if (r.done) { cur = null; finished = true; playing = false; }
    else cur = r.value;
    render();
  }

  // Execute the highlighted step and move to the next one.
  function step() {
    if (!gen || finished) { start(); return; }
    if (cur.input) { openCin(); return; }
    exec(undefined);
  }

  function exec(value) {
    const ev = cur;
    const r = gen.next(value);
    lastWasErase = ev.erase !== undefined;
    syncData(ev);
    advance(r);
  }

  function play() {
    if (!gen || finished) start();
    playing = true;
    render();
    schedule();
  }

  function pause() {
    playing = false;
    clearTimeout(timer);
    render();
  }

  function schedule() {
    clearTimeout(timer);
    if (!playing || finished || !cur) return;
    if (cur.input) { openCin(); return; } // continues after Enter
    timer = setTimeout(() => {
      step();
      schedule();
    }, lastWasErase ? ERASE_MS : STEP_MS);
  }

  function stop() {
    clearTimeout(timer);
    gen = null; cur = null; vm = null;
    playing = false; finished = false; lastWasErase = false;
    closeCin();
    clearData();
    render();
  }

  // ---------- Rendering: code side ----------

  function render() {
    codeEl.querySelectorAll(".cl.cur").forEach(e => e.classList.remove("cur"));
    codeEl.querySelectorAll(".part.active").forEach(e => e.classList.remove("active"));
    codeEl.querySelectorAll(".use.on").forEach(e => e.classList.remove("on"));
    if (cur) {
      const row = lineEls[cur.line - 1];
      row.classList.add("cur");
      if (cur.part) row.querySelector(`[data-part="${cur.part}"]`).classList.add("active");
      if (cur.si !== undefined) row.querySelectorAll(".use").forEach(u => u.classList.add("on"));
    }
    root.classList.toggle("running", !!gen && !finished);

    playBtn.replaceChildren(icon(playing ? ICONS.pause : ICONS.play));
    const playLabel = playing ? "Pause (F5)" : (gen && !finished ? "Continue (F5)" : "Run step by step (F5)");
    playBtn.setAttribute("aria-label", playLabel);
    playBtn.title = playLabel;
    stopBtn.disabled = !gen;

    markData();
    renderTip();
  }

  // ---------- Rendering: data side (S, i, output) ----------
  let shown;       // the string currently drawn
  let cell = 64;   // letter cell size (px)
  let editing = false;

  function clearData() {
    shown = undefined;
    editing = false;
    sBox.hidden = true;
    sBox.classList.remove("editing");
    sCells.replaceChildren();
    sIdx.replaceChildren();
    outEl.hidden = true;
    outPre.textContent = "";
  }

  function liveCells() {
    return [...sCells.querySelectorAll(".scell:not(.removing)")];
  }

  function makeSCell(ch) {
    const c = el("span", "cell scell");
    c.append(el("span", "glyph", ch), makeCross());
    return c;
  }

  // Letters shrink only for long words; at least 6 cells always fit.
  function sizeFor(n) {
    const avail = dataEl.clientWidth * 0.92;
    return Math.max(24, Math.floor(Math.min(84, avail / Math.max(n, 6), window.innerHeight * 0.13)));
  }

  // The word's anchor: a fixed left edge and top, in whole pixels.
  function placeBox() {
    const r = dataEl.getBoundingClientRect(); // the pane itself may sit between pixels
    sBox.style.left = `${Math.round(r.left + r.width * 0.04) - r.left}px`;
    sBox.style.top = `${Math.round(r.top + r.height * 0.4) - r.top}px`;
  }

  function setCell(c) {
    cell = c;
    sBox.style.setProperty("--cell", `${cell}px`);
    sBox.style.fontSize = `${cell / 0.9}px`;
  }

  function drawIndices(n) {
    sIdx.replaceChildren(...Array.from({ length: n }, (_, k) => el("span", "sidx", String(k))));
  }

  function drawS(s) {
    shown = s;
    placeBox();
    sBox.hidden = s.length === 0 && !editing;
    setCell(sizeFor(s.length));
    sCells.replaceChildren(...[...s].map(makeSCell));
    drawIndices(s.length);
  }

  // Same removal as in stages 1–2: zoom away, letters on the right slide left.
  function eraseAt(k) {
    const cells = liveCells();
    const target = cells[k];
    if (!target) return;
    const box = sCells.getBoundingClientRect();
    const others = cells.filter(c => c !== target);
    const first = new Map(others.map(c => [c, c.getBoundingClientRect().left]));
    const tr = target.getBoundingClientRect();
    target.classList.add("removing", "x");
    target.style.position = "absolute";
    target.style.left = `${Math.round(tr.left - box.left)}px`;
    target.style.top = `${Math.round(tr.top - box.top)}px`;
    others.forEach(c => {
      const dx = first.get(c) - c.getBoundingClientRect().left;
      if (Math.abs(dx) < 0.5) return;
      c.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }],
        { duration: 520, delay: 260, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" });
    });
    target.animate(
      [
        { transform: "scale(1)", opacity: 1, filter: "blur(0px)" },
        { transform: "scale(0.5)", opacity: 0.85, filter: "blur(0.5px)", offset: 0.5 },
        { transform: "scale(0.06)", opacity: 0, filter: "blur(2.5px)" }
      ],
      { duration: 650, easing: "cubic-bezier(.45, 0, .55, 1)", fill: "forwards" }
    ).finished.then(() => target.remove(), () => {});
    // The last index disappears: the string is one shorter.
    const lastIdx = sIdx.lastElementChild;
    if (lastIdx) lastIdx.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 450, fill: "forwards" })
      .finished.then(() => lastIdx.remove(), () => {});
    shown = shown.slice(0, k) + shown.slice(k + 1);
  }

  // After a step ran: bring the data side in line with the program state.
  function syncData(ev) {
    if (vm.S === undefined) { sBox.hidden = true; return; }
    if (ev.erase !== undefined && shown !== undefined) eraseAt(ev.erase);
    else if (vm.S !== shown) drawS(vm.S);
    if (vm.out) { outEl.hidden = false; outPre.textContent = vm.out.trimEnd(); }
  }

  // Highlights for the step about to run: S[i] / S[i + 1], the letter to erase, i.
  function markData() {
    const cells = liveCells();
    cells.forEach(c => c.classList.remove("si", "si1", "x"));
    if (cur && cur.si !== undefined) {
      cells[cur.si] && cells[cur.si].classList.add("si");
      cells[cur.si1] && cells[cur.si1].classList.add("si1");
    }
    if (cur && cur.erase !== undefined && cells[cur.erase]) cells[cur.erase].classList.add("x");
    const i = vm && vm.i;
    const showPtr = !sBox.hidden && i !== undefined;
    sPtr.classList.toggle("on", showPtr);
    if (showPtr) sPtr.style.transform = `translateX(${i * cell}px)`;
  }

  // ---------- cin: typing straight into the word's cells ----------
  let lastInput = "baba";

  function openCin() {
    if (editing) { cinInput.focus(); return; }
    editing = true;
    sBox.hidden = false;
    sBox.classList.add("editing");
    placeBox();
    cinInput.value = lastInput;
    cinInput.focus();
    cinInput.select();
    renderInput();
  }

  // Mirror the (invisible) input into the cells: letters, selection, caret.
  function renderInput() {
    if (!editing) return;
    const v = cinInput.value;
    setCell(sizeFor(v.length + 1));
    const all = v.length > 0 && cinInput.selectionStart === 0 && cinInput.selectionEnd === v.length;
    sCells.replaceChildren(...[...v].map(ch => {
      const c = makeSCell(ch);
      if (all) c.classList.add("sel");
      return c;
    }));
    sIdx.replaceChildren();
    caret.style.transform = `translateX(${(all ? v.length : cinInput.selectionEnd) * cell}px)`;
    caret.classList.toggle("hide", all);
    cinInput.style.width = `${Math.max(v.length + 1, 6) * cell}px`;
    // restart the blink so the caret is visible right after typing
    caret.classList.remove("blink"); void caret.offsetWidth; caret.classList.add("blink");
  }

  function submitCin() {
    const w = sanitize(cinInput.value);
    if (w.length < MIN_LEN) {
      sBox.classList.remove("invalid"); void sBox.offsetWidth; sBox.classList.add("invalid");
      return;
    }
    lastInput = w;
    // The typed letters stay exactly where they are: they now are S.
    editing = false;
    sBox.classList.remove("editing");
    cinInput.blur();
    liveCells().forEach(c => c.classList.remove("sel"));
    shown = w;
    drawIndices(w.length);
    sIdx.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    if (!gen || !cur || !cur.input) return;
    exec(w);
    schedule();
  }

  function closeCin() {
    if (!editing) return;
    editing = false;
    sBox.classList.remove("editing");
    if (document.activeElement === cinInput) cinInput.blur();
  }

  function sanitize(v) {
    return v.toLowerCase().replace(/[^a-z]/g, "").slice(0, MAX_LEN);
  }

  // ---------- Hover: variable values ----------
  let tipVar = null, tipAnchor = null, hideTimer = 0, sExpanded = false;

  function renderTip() {
    if (!tipVar || !tipAnchor || !tipAnchor.isConnected) { tip.hidden = true; return; }
    const name = tipVar;
    const value = vm ? vm[name] : undefined;
    tip.replaceChildren();

    if (value === undefined) {
      const head = el("div", "tip-head");
      head.append(el("span", "tk-va", name), el("span", "tip-muted",
        gen ? " — not in scope here" : " — run the program (▶) to see its value"));
      tip.append(head);
    } else if (name === "S") {
      const head = el("div", "tip-head");
      const tw = el("button", "tip-twisty", sExpanded ? "▾" : "▸");
      tw.type = "button";
      tw.setAttribute("aria-expanded", String(sExpanded));
      tw.setAttribute("aria-label", sExpanded ? "Hide characters" : "Show characters");
      tw.addEventListener("click", () => { sExpanded = !sExpanded; renderTip(); });
      head.append(tw, el("span", "tk-va", "S"), " = ", el("span", "tk-st", `"${value}"`),
        el("span", "tip-muted", `  size ${value.length}`));
      tip.append(head);
      if (sExpanded) {
        const list = el("div", "tip-rows");
        [...value].forEach((ch, k) => {
          const r = el("div", "tip-row");
          if (cur && cur.si === k) r.classList.add("si");
          if (cur && cur.si1 === k) r.classList.add("si1");
          if (cur && cur.erase === k) r.classList.add("x");
          r.append(el("span", "tip-idx", `[${k}]`), el("span", "tk-st", `'${ch}'`));
          list.append(r);
        });
        if (!value.length) list.append(el("div", "tip-muted", "(empty)"));
        tip.append(list);
      }
    } else {
      const head = el("div", "tip-head");
      head.append(el("span", "tk-va", name), " = ",
        el("span", typeof value === "boolean" ? "tk-ty" : "tk-nu", String(value)));
      tip.append(head);
    }

    tip.hidden = false;
    const a = tipAnchor.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = Math.min(Math.max(8, a.left - 6), window.innerWidth - w - 8);
    let y = a.bottom + 6;
    if (y + h > window.innerHeight - 8) y = Math.max(8, a.top - h - 6);
    tip.style.left = `${Math.round(x)}px`;
    tip.style.top = `${Math.round(y)}px`;
  }

  function hideTipSoon() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { tipVar = null; tipAnchor = null; tip.hidden = true; }, 220);
  }

  // ---------- Events ----------
  function wire() {
    playBtn.addEventListener("click", () => (playing ? pause() : play()));
    stepBtn.addEventListener("click", () => { if (playing) pause(); step(); });
    stopBtn.addEventListener("click", stop);
    verPrev.addEventListener("click", () => setVersion(vi - 1));
    verNext.addEventListener("click", () => setVersion(vi + 1));

    cinInput.addEventListener("input", () => {
      const clean = sanitize(cinInput.value);
      if (clean !== cinInput.value) cinInput.value = clean;
      sBox.classList.remove("invalid");
      renderInput();
    });
    cinInput.addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); submitCin(); }
    });
    // Caret moves / selection changes (arrows, Home/End, Ctrl+A, ...).
    document.addEventListener("selectionchange", () => {
      if (editing && document.activeElement === cinInput) renderInput();
    });
    cinInput.addEventListener("blur", () => caret.classList.add("hide"));
    cinInput.addEventListener("focus", renderInput);

    codeEl.addEventListener("mouseover", e => {
      const t = e.target.closest(".var");
      if (!t || !t.closest(".cl.on")) return;
      clearTimeout(hideTimer);
      tipVar = t.dataset.var;
      tipAnchor = t;
      renderTip();
    });
    codeEl.addEventListener("mouseout", e => { if (e.target.closest(".var")) hideTipSoon(); });
    tip.addEventListener("mouseenter", () => clearTimeout(hideTimer));
    tip.addEventListener("mouseleave", hideTipSoon);
  }

  // ---------- Public API (used by app.js) ----------
  let built = false;

  return {
    // Enter the stage: first version, or the last one when coming back.
    enter(fromEnd = false) {
      if (!built) { build(); built = true; }
      stop();
      vi = fromEnd ? VERSIONS.length - 1 : 0;
      showVersion(false);
    },
    leave() { if (built) { stop(); tipVar = null; tip.hidden = true; } },
    restart() { stop(); },
    // Next / previous code version; false at either end (app.js then changes stage).
    navigate(delta) { return setVersion(vi + delta); },
    // Debugger keys, VS Code style. Returns true when handled.
    key(e) {
      if (e.key === "F5" && e.shiftKey) { stop(); return true; }
      if (e.key === "F5") { playing ? pause() : play(); return true; }
      if (e.key === "F10") { if (playing) pause(); step(); return true; }
      return false;
    },
    layout() {
      if (!built) return;
      if (!sBox.hidden) placeBox();
      renderTip();
    },
    // For tests.
    get version() { return vi + 1; },
  };
})();
