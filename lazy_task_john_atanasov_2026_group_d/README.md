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
- The solution appears on the left, version by version (12 versions, as on slides 2–13 of the lesson deck);
  lines keep their final positions and newly added lines flash briefly.
- ▶ runs the current version step by step like a debugger (⏸ pauses), ⤼ executes one step,
  ■ stops. The interpreter runs exactly the code shown, so e.g. version 6 (`erase` without
  `break`) really removes several letters.
- When `cin >> S` runs, you type the word on the right straight into its letter cells
  (lowercase a–z, 2–20 letters): an empty box with a glowing outline and a cursor. After Enter the letters stay exactly where they were typed:
  the word keeps that left edge for the whole run, with its indices and an `i` pointer below;
  `cout` shows the output underneath.
- `S[i]` / `S[i + 1]` are boxed in blue / orange both in the code and on the letters;
  the letter about to be erased gets a red X, then zooms away.
- Hover `S`, `i` or `found` in the code to see its value; for `S`, ▸ opens an array view
  with indices.

## Controls (bottom center)
| Icon | Action | Keys |
|------|--------|------|
| ‹ | Previous stage | ← / PageUp (in stage 3: previous code version first) |
| ↻ | Restart the current word (clears the column; stops the debugger) | R |
| ✎ | Enter a new word (a–z, 2–20 letters), Enter to apply, Esc to cancel; lasts until the stage changes | |
| › | Next stage | → / PageDown (in stage 3: next code version first) |

Debugger keys (stage 3): F5 run / pause, F10 next step, Shift+F5 stop.
