/* Stage 3: example solutions as code (the greedy one revealed block by block,
   in versions), with a step-by-step debugger that runs exactly the code shown. */
window.CodeStage = (() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const STEP_MS = 850;    // auto-run: pause between steps
  const ERASE_MS = 1200;  // ...and after an erase (lets the animation finish)
  const MIN_LEN = 2;
  const MAX_LEN = 20;
  const LH = 1.45;        // code line height (em)

  // ---------- Code, token by token ----------
  // A segment is: "plain text" | [colorClass, "text"] | V(variable) |
  // P(part, segments) – a sub-expression the debugger can highlight |
  // U(use, segments)  – a use linked to highlighted letters ("si" blue, "si1" orange).
  const V = v => ({ v });
  const P = (part, s) => ({ part, s });
  const U = (use, s) => ({ use, s });
  const L = (ind, ...s) => ({ ind, s });

  const HEAD = [
    L(0, ["pp", "#include"], " ", ["st", "<iostream>"]),
    L(0),
    L(0, ["ty", "using"], " ", ["ty", "namespace"], " std;"),
    L(0),
    L(0, ["ty", "int"], " ", ["fn", "main"], "() {"),
    L(1, ["tc", "string"], " ", V("S"), ";"),
    L(1, "cin >> ", V("S"), ";"),
    L(0),
  ];

  // Lines 18–23 of the two "scan" solutions.
  const SCAN_TAIL = [
    L(1, ["kw", "if"], " (", P("cond", ["!", V("found")]), ") {"),
    L(2, V("S"), ".", ["fn", "erase"], "(", V("S"), ".", ["fn", "size"], "() - ", ["nu", "1"], ", ", ["nu", "1"], ");"),
    L(1, "}"),
    L(0),
    L(1, "cout << ", V("S"), " << endl;"),
    L(0, "}"),
  ];

  const scanLines = (limit, test) => [
    ...HEAD,
    /*  9 */ L(1, ["ty", "bool"], " ", V("found"), " = ", ["ty", "false"], ";"),
    /* 10 */ L(1, ["kw", "for"], " (",
                P("init", [["ty", "int"], " ", V("i"), " = ", ["nu", "0"]]), "; ",
                P("cond", limit), "; ",
                P("incr", [V("i"), "++"]), ") {"),
    /* 11 */ L(2, ["kw", "if"], " (", P("cond", test), ") {"),
    /* 12 */ L(3, V("S"), ".", ["fn", "erase"], "(", V("i"), ", ", ["nu", "1"], ");"),
    /* 13 */ L(3, V("found"), " = ", ["ty", "true"], ";"),
    /* 14 */ L(3, ["kw", "break"], ";"),
    /* 15 */ L(2, "}"),
    /* 16 */ L(1, "}"),
    /* 17 */ L(0),
    ...SCAN_TAIL,
  ];

  const SCAN_BLOCKS = [
    { open: 5, from: 6, to: 22, level: 1 },
    { open: 10, from: 11, to: 15, level: 2 },
    { open: 11, from: 12, to: 14, level: 3 },
    { open: 18, from: 19, to: 19, level: 2 },
  ];

  // ---------- Interpreters ----------
  // Each yields an event *before* executing a step (like a debugger: the
  // highlighted line runs next). cin receives the typed word via next(word).
  // Event fields: line, part (sub-expression), uses (color S[i]-like uses),
  // marks [[variable, index, "si" | "si1" | "x"]], erase [variable, index],
  // assign (variable that gets a new value), input (cin).
  let vm = null;

  // Greedy and "first b" share their shape: a scan that erases one letter.
  function scanProgram(limitOf, testEvent, test) {
    return function* (has) {
      yield { line: 5 };
      if (has(6)) { yield { line: 6 }; vm.S = ""; }
      if (has(7)) { vm.S = yield { line: 7, input: true }; }
      if (has(9)) { yield { line: 9 }; vm.found = false; }
      if (has(10)) {
        yield { line: 10, part: "init" };
        vm.i = 0;
        for (;;) {
          yield { line: 10, part: "cond" };
          if (!(vm.i < limitOf(vm.S))) break;
          let stop = false;
          if (has(11)) {
            yield testEvent(vm.i);
            if (test(vm.S, vm.i)) {
              if (has(12)) {
                yield { line: 12, erase: ["S", vm.i], marks: [["S", vm.i, "x"]] };
                vm.S = vm.S.slice(0, vm.i) + vm.S.slice(vm.i + 1);
              }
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
          const k = vm.S.length - 1;
          yield { line: 19, erase: ["S", k], marks: [["S", k, "x"]] };
          vm.S = vm.S.slice(0, -1);
        }
      }
      if (has(22)) { yield { line: 22 }; vm.out += vm.S + "\n"; }
      yield { line: 23 };
    };
  }

  // First B: the input is guaranteed to hold only a and b, with at least one b.
  function* firstBProgram(has) {
    yield { line: 5 };
    if (has(6)) { yield { line: 6 }; vm.S = ""; }
    if (has(7)) { vm.S = yield { line: 7, input: true }; }
    if (has(9)) {
      yield { line: 9, part: "init" };
      vm.i = 0;
      for (;;) {
        yield { line: 9, part: "cond" };
        if (!(vm.i < vm.S.length)) break;
        let stop = false;
        if (has(10)) {
          yield { line: 10, part: "cond", uses: true, marks: [["S", vm.i, "si"]] };
          if (vm.S[vm.i] === "b") {
            if (has(11)) {
              yield { line: 11, erase: ["S", vm.i], marks: [["S", vm.i, "x"]] };
              vm.S = vm.S.slice(0, vm.i) + vm.S.slice(vm.i + 1);
            }
            if (has(12)) { yield { line: 12 }; stop = true; }
          }
        }
        if (stop) break;
        yield { line: 9, part: "incr" };
        vm.i++;
      }
      vm.i = undefined;
    }
    if (has(16)) { yield { line: 16 }; vm.out += vm.S + "\n"; }
    yield { line: 17 };
  }

  function* bruteProgram(has) {
    yield { line: 5 };
    if (has(6)) { yield { line: 6 }; vm.S = ""; }
    if (has(7)) { vm.S = yield { line: 7, input: true }; }
    if (has(9)) { yield { line: 9, assign: "best" }; vm.best = vm.S; }
    if (has(10)) {
      yield { line: 10, erase: ["best", 0], marks: [["best", 0, "x"]] };
      vm.best = vm.best.slice(1);
    }
    if (has(11)) {
      yield { line: 11, part: "init" };
      vm.i = 1;
      for (;;) {
        yield { line: 11, part: "cond" };
        if (!(vm.i < vm.S.length)) break;
        if (has(12)) { yield { line: 12, assign: "candidate" }; vm.candidate = vm.S; }
        if (has(13)) {
          yield { line: 13, erase: ["candidate", vm.i], marks: [["candidate", vm.i, "x"]] };
          vm.candidate = vm.candidate.slice(0, vm.i) + vm.candidate.slice(vm.i + 1);
        }
        if (has(14)) {
          // candidate < best is decided at the first position where they differ.
          let k = 0;
          while (k < vm.best.length && vm.candidate[k] === vm.best[k]) k++;
          const marks = k < vm.best.length ? [["candidate", k, "si"], ["best", k, "si1"]] : [];
          yield { line: 14, part: "cond", uses: true, marks };
          if (vm.candidate < vm.best && has(15)) { yield { line: 15, assign: "best" }; vm.best = vm.candidate; }
        }
        vm.candidate = undefined; // candidate lives only inside one iteration
        yield { line: 11, part: "incr" };
        vm.i++;
      }
      vm.i = undefined;
    }
    if (has(19)) { yield { line: 19 }; vm.out += vm.best + "\n"; }
    yield { line: 20 };
  }

  // Steps: the lines each step adds to the code.
  const steps = added => {
    let acc = [];
    return added.map(a => new Set(acc = acc.concat(a)));
  };

  // ---------- The solutions ----------
  const GREEDY_LINES = scanLines(
    [V("i"), " < ", V("S"), ".", ["fn", "size"], "() - ", ["nu", "1"]],
    [U("si", [V("S"), "[", V("i"), "]"]), " > ", U("si1", [V("S"), "[", V("i"), " + ", ["nu", "1"], "]"])]);

  const FIRSTB_LINES = [
    ...HEAD,
    /*  9 */ L(1, ["kw", "for"], " (",
                P("init", [["ty", "int"], " ", V("i"), " = ", ["nu", "0"]]), "; ",
                P("cond", [V("i"), " < ", V("S"), ".", ["fn", "size"], "()"]), "; ",
                P("incr", [V("i"), "++"]), ") {"),
    /* 10 */ L(2, ["kw", "if"], " (", P("cond", [U("si", [V("S"), "[", V("i"), "]"]), " == ", ["st", "'b'"]]), ") {"),
    /* 11 */ L(3, V("S"), ".", ["fn", "erase"], "(", V("i"), ", ", ["nu", "1"], ");"),
    /* 12 */ L(3, ["kw", "break"], ";"),
    /* 13 */ L(2, "}"),
    /* 14 */ L(1, "}"),
    /* 15 */ L(0),
    /* 16 */ L(1, "cout << ", V("S"), " << endl;"),
    /* 17 */ L(0, "}"),
  ];

  const BRUTE_LINES = [
    ...HEAD,
    /*  9 */ L(1, ["tc", "string"], " ", V("best"), " = ", V("S"), ";"),
    /* 10 */ L(1, V("best"), ".", ["fn", "erase"], "(", ["nu", "0"], ", ", ["nu", "1"], ");"),
    /* 11 */ L(1, ["kw", "for"], " (",
                P("init", [["ty", "int"], " ", V("i"), " = ", ["nu", "1"]]), "; ",
                P("cond", [V("i"), " < ", V("S"), ".", ["fn", "size"], "()"]), "; ",
                P("incr", [V("i"), "++"]), ") {"),
    /* 12 */ L(2, ["tc", "string"], " ", V("candidate"), " = ", V("S"), ";"),
    /* 13 */ L(2, V("candidate"), ".", ["fn", "erase"], "(", V("i"), ", ", ["nu", "1"], ");"),
    /* 14 */ L(2, ["kw", "if"], " (", P("cond", [U("si", [V("candidate")]), " < ", U("si1", [V("best")])]), ") {"),
    /* 15 */ L(3, V("best"), " = ", V("candidate"), ";"),
    /* 16 */ L(2, "}"),
    /* 17 */ L(1, "}"),
    /* 18 */ L(0),
    /* 19 */ L(1, "cout << ", V("best"), " << endl;"),
    /* 20 */ L(0, "}"),
  ];

  const SOLUTIONS = [
    {
      title: "First B",
      lines: FIRSTB_LINES,
      blocks: [
        { open: 5, from: 6, to: 16, level: 1 },
        { open: 9, from: 10, to: 13, level: 2 },
        { open: 10, from: 11, to: 12, level: 3 },
      ],
      versions: steps([[1, 3, 5, 17], [6], [7], [9, 14], [10, 13], [11], [12], [16]]),
      program: firstBProgram,
      vars: [["S", "string"], ["i", "int"]],
      extra: [],
      top: 0.36,
      // the subtask: only a and b, and there is a b
      letters: /[^ab]/g,
      valid: w => w.includes("b"),
    },
    {
      title: "Brute force",
      lines: BRUTE_LINES,
      blocks: [
        { open: 5, from: 6, to: 19, level: 1 },
        { open: 11, from: 12, to: 16, level: 2 },
        { open: 14, from: 15, to: 15, level: 3 },
      ],
      versions: steps([[1, 3, 5, 20], [6], [7], [9], [10], [11, 17], [12], [13], [14, 16], [15], [19]]),
      program: bruteProgram,
      vars: [["S", "string"], ["best", "string"], ["i", "int"], ["candidate", "string"]],
      extra: ["candidate", "best"],
      top: 0.14,
    },
    {
      title: "Full",
      lines: GREEDY_LINES,
      blocks: SCAN_BLOCKS,
      // As on slides 2–13 of the lesson deck.
      versions: steps([[1, 3, 5, 23], [6], [7], [10, 16], [11, 15], [12], [14], [22], [9], [13], [18, 20], [19]]),
      program: scanProgram(S => S.length - 1,
        i => ({ line: 11, part: "cond", uses: true, marks: [["S", i, "si"], ["S", i + 1, "si1"]] }),
        (S, i) => S[i] > S[i + 1]),
      vars: [["S", "string"], ["found", "bool"], ["i", "int"]],
      extra: [],
      top: 0.36,
    },
  ];
  const DEFAULT_SOLUTION = 2;

  // ---------- DOM helpers ----------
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
    if (id) b.id = id;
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
    chevron: "M7 10l5 5 5-5",
    check: "M5 12.5l4.5 4.5L19 7.5",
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

  // ---------- Build ----------
  let root, codePane, codeEl, lineEls = [], guideEls = [], verBox, verText, verPrev, verNext;
  let playBtn, stepBtn, stopBtn, solBtn, solLabel, solMenu, watchEl;
  let dataEl, cinInput, caret, sBox, sMain, sCells, sIdx, sPtr, extrasEl, outEl, outCells, tip;

  function build() {
    root = document.getElementById("dbg");

    // Left: toolbar + code + watch table.
    codePane = el("div", "dbg-code");
    const bar = el("div", "dbg-bar");

    const sol = el("div", "sol");
    solBtn = el("button", "sol-btn");
    solBtn.type = "button";
    solBtn.id = "solBtn";
    solBtn.setAttribute("aria-haspopup", "listbox");
    solBtn.setAttribute("aria-expanded", "false");
    solBtn.title = "Example solutions";
    solLabel = el("span", "sol-label");
    solBtn.append(solLabel, icon(ICONS.chevron));
    solMenu = el("div", "sol-menu");
    solMenu.id = "solMenu";
    solMenu.setAttribute("role", "listbox");
    solMenu.hidden = true;
    SOLUTIONS.forEach((s, k) => {
      const opt = el("button", "sol-opt");
      opt.type = "button";
      opt.setAttribute("role", "option");
      opt.dataset.k = k;
      opt.append(icon(ICONS.check), el("span", "", s.title));
      opt.addEventListener("click", () => { closeSolMenu(); setSolution(k); });
      solMenu.append(opt);
    });
    sol.append(solBtn, solMenu);

    playBtn = button("dbgPlay", "Run step by step (F5)", ICONS.play);
    stepBtn = button("dbgStep", "Next step (F10)", ICONS.step);
    stopBtn = button("dbgStop", "Stop (Shift+F5)", ICONS.stop);
    verBox = el("div", "ver");
    verPrev = button("verPrev", "Previous step of the code", ICONS.prev);
    verNext = button("verNext", "Next step of the code", ICONS.next);
    verText = el("span", "ver-text");
    verBox.append(verPrev, verText, verNext);
    bar.append(sol, playBtn, stepBtn, stopBtn, verBox);

    codeEl = el("div", "code");
    codeEl.setAttribute("aria-label", "Code");

    watchEl = el("div", "watch");
    watchEl.setAttribute("aria-label", "Local variables");
    watchEl.hidden = !watchOn;

    // The watch table hangs under the code without taking part in the
    // layout: turning it on or off never moves the code.
    const codeWrap = el("div", "code-wrap");
    codeWrap.append(codeEl, watchEl);
    codePane.append(bar, codeWrap);

    // Right: the word S, at one fixed spot for the whole run. When cin runs,
    // the same cells become the input box: letters appear as they are typed.
    dataEl = el("div", "dbg-data");
    sBox = el("div", "svar");
    sBox.hidden = true;
    sMain = el("div", "svar-main"); // S cells + indices; i, caret and input align to it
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
    sMain.append(sCells, caret, cinInput, sIdx, sPtr);
    mainRow.cells = sCells;
    mainRow.idx = sIdx;
    extrasEl = el("div", "svar-extras");
    outEl = el("div", "out");
    outEl.hidden = true;
    outEl.setAttribute("aria-label", "Program output");
    outCells = el("div", "out-cells");
    outEl.append(outCells);
    sBox.append(sMain, extrasEl, outEl);
    dataEl.append(sBox);

    tip = el("div", "tip");
    tip.hidden = true;
    tip.setAttribute("role", "tooltip");

    root.append(codePane, dataEl, tip);
    wire();
  }

  // ---------- Solution + versions ----------
  let si = DEFAULT_SOLUTION; // current solution
  let vi = 0;                // current version of it
  const sol = () => SOLUTIONS[si];

  function buildCode() {
    const s = sol();
    guideEls = s.blocks.map(b => {
      const g = el("div", "guide");
      g.style.left = `calc(var(--gut) + ${(b.level - 1) * 4}ch)`;
      g.style.top = `${(b.from - 1) * LH}em`;
      g.style.height = `${(b.to - b.from + 1) * LH}em`;
      return g;
    });
    lineEls = s.lines.map((ln, k) => {
      const row = el("div", "cl");
      row.dataset.line = k + 1;
      const txt = el("span", "txt");
      txt.style.paddingLeft = `${ln.ind * 4}ch`;
      renderSegs(ln.s, txt);
      row.append(txt);
      return row;
    });
    codeEl.replaceChildren(...guideEls, ...lineEls);

    // Extra string rows on the right (brute force: candidate, best).
    rows = { S: mainRow };
    extrasEl.replaceChildren(...s.extra.map(name => {
      const r = el("div", "xrow");
      r.hidden = true;
      const label = el("span", "xrow-label tk-va", name);
      const cells = el("div", "xrow-cells");
      r.append(label, cells);
      rows[name] = { name, el: r, cells, idx: null, shown: undefined };
      return r;
    }));

    solLabel.textContent = s.title;
    [...solMenu.children].forEach((o, k) => o.setAttribute("aria-selected", String(k === si)));
    verBox.hidden = s.versions.length < 2;
  }

  function showVersion(animate) {
    const vis = sol().versions[vi];
    lineEls.forEach((row, k) => {
      const on = vis.has(k + 1);
      const was = row.classList.contains("on");
      row.classList.toggle("on", on);
      row.classList.remove("new");
      if (on && !was && animate) { void row.offsetWidth; row.classList.add("new"); }
    });
    guideEls.forEach((g, k) => g.classList.toggle("on", vis.has(sol().blocks[k].open)));
    verText.textContent = `${vi + 1} / ${sol().versions.length}`;
    verPrev.disabled = vi === 0;
    verNext.disabled = vi === sol().versions.length - 1;
  }

  function setVersion(k, animate = true) {
    if (k < 0 || k >= sol().versions.length) return false;
    if (k !== vi) { stop(); vi = k; showVersion(animate); }
    return true;
  }

  // Switching solution starts again from its first step.
  function setSolution(k) {
    if (k === si) return;
    stop();
    si = k;
    vi = 0; // a new solution starts from its first step
    buildCode();
    showVersion(false);
    render();
  }

  // ---------- Debugger ----------
  let gen = null, cur = null, playing = false, finished = false, timer = 0, lastWasErase = false;

  function start() {
    vm = { out: "" };
    const vis = sol().versions[vi];
    gen = sol().program(l => vis.has(l));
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
    lastWasErase = !!ev.erase;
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
      if (cur.uses) row.querySelectorAll(".use").forEach(u => u.classList.add("on"));
    }
    root.classList.toggle("running", !!gen && !finished);

    playBtn.replaceChildren(icon(playing ? ICONS.pause : ICONS.play));
    const playLabel = playing ? "Pause (F5)" : (gen && !finished ? "Continue (F5)" : "Run step by step (F5)");
    playBtn.setAttribute("aria-label", playLabel);
    playBtn.title = playLabel;
    stopBtn.disabled = !gen;

    markData();
    renderWatch();
    renderTip();
  }

  // ---------- Watch table: local variables in scope ----------
  let watchOn = false;
  let watchPrev = {};

  function fmt(type, v) {
    if (type === "string") return [`"${v}"`, "tk-st"];
    if (type === "bool") return [String(v), "tk-ty"];
    return [String(v), "tk-nu"];
  }

  function renderWatch() {
    if (!watchEl || watchEl.hidden) return;
    const table = el("table", "watch-table");
    const head = el("tr");
    head.append(el("th", "", "Variable"), el("th", "", "Value"));
    table.append(head);
    let any = false;
    for (const [name, type] of sol().vars) {
      const v = vm ? vm[name] : undefined;
      if (v === undefined) continue;
      any = true;
      const [text, cls] = fmt(type, v);
      const tr = el("tr");
      const td = el("td", "watch-val");
      td.append(el("span", cls, text));
      tr.append(el("td", "watch-name tk-va", name), td);
      if (watchPrev[name] !== undefined && watchPrev[name] !== v) tr.classList.add("changed");
      table.append(tr);
    }
    if (!any) {
      const tr = el("tr");
      const td = el("td", "watch-empty", gen ? "no variables in scope yet" : "run the program (▶) to see the variables");
      td.colSpan = 2;
      tr.append(td);
      table.append(tr);
    }
    watchEl.replaceChildren(table);
    watchPrev = {};
    if (vm) for (const [name] of sol().vars) watchPrev[name] = vm[name];
  }

  function setWatch(on) {
    watchOn = on;
    if (!watchEl) return;
    watchEl.hidden = !on;
    root.classList.toggle("with-watch", on);
    watchPrev = {};
    renderWatch();
  }

  // ---------- Rendering: data side (strings, i, output) ----------
  let cell = 64;     // letter cell size of S (px)
  let editing = false;
  const mainRow = { name: "S", el: null, cells: null, idx: null, shown: undefined, main: true };
  let rows = { S: mainRow };

  function clearData() {
    editing = false;
    sBox.hidden = true;
    sBox.classList.remove("editing");
    for (const r of Object.values(rows)) {
      r.shown = undefined;
      r.cells.replaceChildren();
      if (r.idx) r.idx.replaceChildren();
      if (r.el) r.el.hidden = true;
    }
    outEl.hidden = true;
    outCells.replaceChildren();
  }

  function liveCells(r) {
    return [...r.cells.querySelectorAll(".scell:not(.removing)")];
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
    sBox.style.top = `${Math.round(r.top + r.height * sol().top) - r.top}px`;
  }

  function setCell(c) {
    cell = c;
    sBox.style.setProperty("--cell", `${cell}px`);
    sBox.style.fontSize = `${cell / 0.9}px`;
    // the smaller rows (candidate, best) get their own whole-pixel cell size
    const small = Math.round(cell * 0.62);
    extrasEl.style.setProperty("--cell", `${small}px`);
    extrasEl.style.fontSize = `${small / 0.9}px`;
  }

  function drawIndices(n) {
    sIdx.replaceChildren(...Array.from({ length: n }, (_, k) => el("span", "sidx", String(k))));
  }

  function drawRow(r, s) {
    r.shown = s;
    if (r.main) {
      placeBox();
      sBox.hidden = s.length === 0 && !editing;
      setCell(sizeFor(s.length));
      drawIndices(s.length);
    } else {
      r.el.hidden = false;
    }
    r.cells.replaceChildren(...[...s].map(makeSCell));
  }

  // Same removal as in stages 1–2: zoom away, letters on the right slide left.
  function eraseAt(r, k) {
    const cells = liveCells(r);
    const target = cells[k];
    if (!target) return;
    const box = r.cells.getBoundingClientRect();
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
    const lastIdx = r.idx && r.idx.lastElementChild;
    if (lastIdx) lastIdx.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 450, fill: "forwards" })
      .finished.then(() => lastIdx.remove(), () => {});
    r.shown = r.shown.slice(0, k) + r.shown.slice(k + 1);
  }

  // After a step ran: bring the data side in line with the program state.
  function syncData(ev) {
    for (const r of Object.values(rows)) {
      const v = vm[r.name];
      if (v === undefined) {
        r.shown = undefined;
        if (r.main) sBox.hidden = true; else r.el.hidden = true;
        continue;
      }
      if (ev.erase && ev.erase[0] === r.name && r.shown !== undefined) eraseAt(r, ev.erase[1]);
      else if (v !== r.shown) {
        drawRow(r, v);
        if (ev.assign === r.name) liveCells(r).forEach((c, k) => c.animate(
          [{ opacity: 0, transform: "translateY(-0.25em)" }, { opacity: 1, transform: "none" }],
          { duration: 300, delay: k * 25, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" }));
      }
    }
    if (vm.out) drawOutput(vm.out.trimEnd());
  }

  // The output looks like the input: the same letter cells, in a green box.
  function drawOutput(text) {
    outEl.hidden = false;
    outEl.style.setProperty("--cell", `${cell}px`);
    outCells.replaceChildren(...[...text].map(makeSCell));
    liveCells({ cells: outCells }).forEach((c, k) => c.animate(
      [{ opacity: 0, transform: "translateY(0.15em)" }, { opacity: 1, transform: "none" }],
      { duration: 320, delay: k * 35, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" }));
  }

  // Highlights for the step about to run (S[i], S[i + 1], the letter to erase,
  // the first difference of candidate and best) and the i pointer.
  function markData() {
    for (const r of Object.values(rows)) liveCells(r).forEach(c => c.classList.remove("si", "si1", "x"));
    if (cur && cur.marks) for (const [name, k, cls] of cur.marks) {
      const c = rows[name] && liveCells(rows[name])[k];
      if (c) c.classList.add(cls);
    }
    const i = vm && vm.i;
    const showPtr = !sBox.hidden && i !== undefined;
    sPtr.classList.toggle("on", showPtr);
    if (showPtr) sPtr.style.transform = `translateX(${i * cell}px)`;
  }

  // ---------- cin: typing straight into the word's cells ----------

  function openCin() {
    if (editing) { cinInput.focus(); return; }
    editing = true;
    sBox.hidden = false;
    sBox.classList.add("editing");
    placeBox();
    cinInput.value = "";
    cinInput.focus();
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
    if (w.length < MIN_LEN || (sol().valid && !sol().valid(w))) {
      sBox.classList.remove("invalid"); void sBox.offsetWidth; sBox.classList.add("invalid");
      return;
    }
    // The typed letters stay exactly where they are: they now are S.
    editing = false;
    sBox.classList.remove("editing");
    cinInput.blur();
    liveCells(mainRow).forEach(c => c.classList.remove("sel"));
    mainRow.shown = w;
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
    // First B reads only a and b (the subtask); the others any a–z.
    return v.toLowerCase().replace(sol().letters || /[^a-z]/g, "").slice(0, MAX_LEN);
  }

  // ---------- Hover: variable values ----------
  let tipVar = null, tipAnchor = null, hideTimer = 0;
  const expanded = new Set(); // string variables shown as arrays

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
    } else if (typeof value === "string") {
      const open = expanded.has(name);
      const head = el("div", "tip-head");
      const tw = el("button", "tip-twisty", open ? "▾" : "▸");
      tw.type = "button";
      tw.setAttribute("aria-expanded", String(open));
      tw.setAttribute("aria-label", open ? "Hide characters" : "Show characters");
      tw.addEventListener("click", () => { open ? expanded.delete(name) : expanded.add(name); renderTip(); });
      head.append(tw, el("span", "tk-va", name), " = ", el("span", "tk-st", `"${value}"`),
        el("span", "tip-muted", `  size ${value.length}`));
      tip.append(head);
      if (open) {
        const marks = (cur && cur.marks || []).filter(m => m[0] === name);
        const list = el("div", "tip-rows");
        [...value].forEach((ch, k) => {
          const r = el("div", "tip-row");
          for (const m of marks) if (m[1] === k) r.classList.add(m[2]);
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

  // ---------- Solutions menu ----------
  function openSolMenu() {
    solMenu.hidden = false;
    solBtn.setAttribute("aria-expanded", "true");
    const curOpt = solMenu.children[si];
    if (curOpt) curOpt.focus();
  }

  function closeSolMenu() {
    if (solMenu.hidden) return;
    if (solMenu.contains(document.activeElement)) solBtn.focus();
    solMenu.hidden = true;
    solBtn.setAttribute("aria-expanded", "false");
  }

  // ---------- Events ----------
  function wire() {
    playBtn.addEventListener("click", () => (playing ? pause() : play()));
    stepBtn.addEventListener("click", () => { if (playing) pause(); step(); });
    stopBtn.addEventListener("click", stop);
    verPrev.addEventListener("click", () => setVersion(vi - 1));
    verNext.addEventListener("click", () => setVersion(vi + 1));

    solBtn.addEventListener("click", () => (solMenu.hidden ? openSolMenu() : closeSolMenu()));
    solMenu.addEventListener("keydown", e => {
      const opts = [...solMenu.children];
      const k = opts.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); opts[(k + 1) % opts.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); opts[(k - 1 + opts.length) % opts.length].focus(); }
      else if (e.key === "Escape") { e.preventDefault(); closeSolMenu(); }
      else return;
      e.stopPropagation(); // don't let these keys change stage / version
    });
    document.addEventListener("pointerdown", e => {
      if (!solMenu.hidden && !solMenu.contains(e.target) && !solBtn.contains(e.target)) closeSolMenu();
    });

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

  function ensureBuilt() {
    if (built) return;
    build();
    built = true;
    buildCode();
    setWatch(watchOn);
  }

  return {
    // Enter the stage: the chosen solution starts at its first step (or the
    // last one when coming back from a later stage).
    enter(fromEnd = false) {
      ensureBuilt();
      stop();
      vi = fromEnd ? sol().versions.length - 1 : 0;
      showVersion(false);
    },
    leave() { if (built) { stop(); closeSolMenu(); tipVar = null; tip.hidden = true; } },
    restart() { stop(); },
    // Next / previous code version; false at either end (app.js then changes stage).
    navigate(delta) { return built && setVersion(vi + delta); },
    // Debugger keys, VS Code style. Returns true when handled.
    key(e) {
      if (e.key === "F5" && e.shiftKey) { stop(); return true; }
      if (e.key === "F5") { playing ? pause() : play(); return true; }
      if (e.key === "F10") { if (playing) pause(); step(); return true; }
      return false;
    },
    setWatch(on) { watchOn = on; if (built) setWatch(on); },
    layout() {
      if (!built) return;
      if (!sBox.hidden) placeBox();
      renderTip();
    },
    // For tests.
    get version() { return vi + 1; },
    get solution() { return si; },
  };
})();
