# Lazy Task · John Atanasov Autumn Informatics Tournament 2026 · Group D

Interactive classroom presentation for task D1 "Lazy" (statement and analysis in `../lazy_task/`):
remove exactly one letter from a word so that the result is the lexicographically smallest.

Open `index.html` in a browser (no build step, no server needed).
Deployed with GitHub Pages from `main`.

## Stage 1: remove one letter (starts with `aa`)
- The word is centered on a plain background that follows the OS theme (white in light mode).
- Hover a letter: a semi-transparent red X appears over it.
- Click a letter: it zooms away into the distance, the letters to its right slide left,
  and the word stays left-aligned to its original start. Only one letter can be removed.

## Stage 2: all words, in alphabetical order (starts with `baba`)
- Each removal sends the formed word flying to a column on the left, into its alphabetical
  place; at the same time the full word comes back in the center for the next removal.
- Choosing a letter that was already removed is refused: the letter shakes and its word
  in the column is highlighted.
- Hover the column to see each word's place in the order (`1.`, `2.`, ...).

## Stage 3: the code, step by step
- The dropdown above the code switches between three example solutions. Each one is revealed
  step by step (‹ › next to the dropdown, or the arrow keys); lines keep their final positions
  and newly added lines flash briefly. Choosing a solution starts again from its first step.
  - **First B** (8 steps): the subtask with only `a` and `b`, where a `b` is guaranteed: erase the
    first `b`. Its `cin` accepts only `a` and `b`, and the word must contain a `b`.
  - **Brute force** (11 steps): builds every `candidate` and keeps the smallest with
    `candidate < best`; `candidate` and `best` are drawn under `S`, and at the comparison their
    first differing letters are boxed in blue / orange.
  - **Full** (default, 12 steps, as on slides 2–13 of the lesson deck): the greedy solution,
    erase the first `S[i]` with `S[i] > S[i + 1]`, or the last letter.
- ▶ runs the code shown at the current step, step by step like a debugger (⏸ pauses), ⤼ executes one step,
  ■ stops. The interpreter runs exactly the code shown, so e.g. step 6 of Full (`erase` without
  `break`) really removes several letters.
- When `cin >> S` runs, you type the word on the right straight into its letter cells
  (lowercase a–z, 2–20 letters): an empty box with a glowing outline and a cursor. After Enter the letters stay exactly where they were typed:
  the word keeps that left edge for the whole run, with its indices and an `i` pointer below;
  `cout` shows the output underneath, in letter cells as big as the input's, in a green box.
- `S[i]` / `S[i + 1]` are boxed in blue / orange both in the code and on the letters;
  the letter about to be erased gets a red X, then zooms away.
- Hover a variable in the code to see its value; for strings, ▸ opens an array view
  with indices.
- Optional watch table under the code: the local variables in scope and their values
  (a changed value flashes). Turn it on in the menu; the code doesn't move when it appears.

## Menu (bottom left)
- ☰ opens a small window: jump to any stage, and the **Watch table** switch
  (off by default; the choice is remembered in this browser).

## Controls (bottom center)
| Icon | Action | Keys |
|------|--------|------|
| ‹ | Previous stage | ← / PageUp (in stage 3: previous step of the code first) |
| ↻ | Restart the current word (clears the column; stops the debugger) | R |
| ✎ | Enter a new word (a–z, 2–20 letters), Enter to apply, Esc to cancel; lasts until the stage changes | |
| › | Next stage | → / PageDown (in stage 3: next step of the code first) |

Debugger keys (stage 3): F5 run / pause, F10 next step, Shift+F5 stop.
