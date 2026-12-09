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

## Controls (bottom center)
| Icon | Action | Keys |
|------|--------|------|
| ‹ | Previous stage | ← / PageUp |
| ↻ | Restart the current word (clears the column) | R |
| ✎ | Enter a new word (a–z, 2–20 letters), Enter to apply, Esc to cancel; lasts until the stage changes | |
| › | Next stage | → / PageDown |
