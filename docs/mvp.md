# Rungs: MVP spec

This is the single source of truth for the MVP. The designer owns how it looks, the engineer owns how it's built, and this doc owns what it does. Where it makes a call, follow it. Where it says "assumption", flag anything that turns out to be wrong.

---

## 0. The story

**As a** casual daily-puzzle player who already does Wordle or Connections with their morning coffee, **I want** one short word-chain puzzle a day that I can solve in a couple of minutes and share without spoilers, **so that** I get a quick "aha" every day and something to compare with friends.

**Core users** get one fresh, fair puzzle each day with fast feedback on every guess. **New users** arrive through a share string that friends paste into group chats, and can play right away with no sign-up.

---

## 1. Who it's for and the core loop

**Audience:** adults who already play daily web puzzles on their phones. They play in short breaks, mostly on mobile and sometimes on desktop, and share results in group chats. They like wordplay but don't want a long session.

**Name:** pick one before launch (assumption: none of these has been checked for trademark or domain conflicts).
1. **Rungs** (recommended): the chain reads like a ladder you climb from both ends.
2. **Hitch**: short, and it means a link or knot.
3. **Linkage**: says exactly what the game is about.

This doc uses "Rungs" throughout. Swap the name in one config constant.

**One session (target 1 to 3 minutes):**
1. Open the site. Today's chain is already on screen: 7 rungs, with the top and bottom words shown and the 5 middle words hidden. Each hidden word shows only its first letter and its length.
2. Type a guess for one of the two active rungs, which are the hidden words next to a known word.
3. A right guess locks the word in and makes the next rung active. A wrong guess costs a life and reveals one more letter of that word.
4. Solve all 5 hidden words before you run out of lives, and the result card appears with a Share button and a countdown to tomorrow's puzzle.
5. Come back tomorrow.

---

## 2. Game rules

### The chain
- **7 words in a fixed order.** Word 1 (top) and word 7 (bottom) are given. Words 2 to 6 are hidden.
- **Every adjacent pair forms a common compound word or two-word phrase**, top to bottom: `word[i] + word[i+1]`. For example, SUN + FLOWER gives "sunflower" and HOLE + PUNCH gives "hole punch".
- Every word is a single token of letters A to Z with no spaces or hyphens. Hidden words are 3 to 7 letters long. Given words are 2 to 8 letters long.

### What's shown at the start
- The top and bottom words, in full.
- Each hidden word as tiles: its **first letter is revealed** and the rest are blank, so the player can see its length.

### Which words can be guessed
- **Two rungs are active at a time:** the first unsolved word below the solved run from the top, and the last unsolved word above the solved run from the bottom. When only one hidden word is left, only that rung is active.
- One active rung has **focus**, and that's where typing goes. At the start of the game and after every solve, focus goes to the top active rung. Tapping or clicking the other active rung moves focus to it. Hidden rungs that aren't active can't be focused.

### Guessing
- The player types into the focused rung's blank tiles. Revealed letters are locked and the cursor skips over them. Input is A to Z only and always shown in uppercase. Backspace deletes the last typed letter, never a revealed one.
- **Enter** submits, and only works once every tile is filled. Otherwise nothing happens (the tiles may nudge to show this).
- **Matching:** the guess, uppercased, must equal the answer or one of that rung's `accept` alternates exactly. Because the tile count fixes the length, there are no plural, space or hyphen cases to handle at play time. Authors resolve those in the data.
- **Right guess:** the word locks as solved, and the next rung in that direction becomes active. An accepted alternate is shown as the canonical answer, so the chain still reads correctly.
- **Wrong guess:** lose 1 life, the typed letters clear, and the **next unrevealed letter** of that word is revealed (left to right).
- **Repeat guess:** a wrong guess already tried on that rung is rejected with an "Already tried" message. It costs no life and reveals nothing.
- **Reveal letter button:** reveals the next letter of the focused rung and costs 1 life, exactly like a wrong guess. It's for when the player is stuck and has nothing to type.
- **Word fully revealed by hints:** if a reveal uncovers the last letter, the word is marked **given** (not solved) and the chain moves on as if it were solved.

### Lives, winning and losing
- **5 lives.** Each wrong guess or reveal costs one.
- **Win:** every hidden word is solved or given while you still have at least 1 life.
- **Lose:** your lives reach 0. The game ends at once, and all remaining words are revealed and marked unsolved.
- **Score:** mistakes made (0 to 4 on a win). A perfect game is 0 mistakes.

### No timer
Speed isn't scored. Thinking time doesn't cost anything.

---

## 3. The daily puzzle

- **One puzzle per local calendar date, the same for everyone.** The client works out today's date (`YYYY-MM-DD`) from the device's local timezone, so the puzzle changes at **local midnight** like Wordle.
- **Puzzle number** = days since `LAUNCH_DATE` + 1, so launch day is #1. `LAUNCH_DATE` is a config constant (assumption: early January 2027).
- **Loading:** the client fetches `/puzzles/YYYY-MM/YYYY-MM-DD.json`. Puzzles are static files, so publishing a new day only means adding a file. No code changes are needed.
- **Rollover while the page is open:** if the date changes during a session, the current game stays as it is. The countdown on the end screen reaches 0 and then shows "New puzzle ready", and tapping it loads the new day.
- **Coming back the same day:** game state is saved to `localStorage` after every action. Reopening shows an in-progress game exactly as it was, and a finished game opens on the end screen.
- **Stats** are stored locally (no accounts):
  - `played`, `wins`, `currentStreak`, `maxStreak`, `lastWonDate`, and `distribution` (the count of wins at 0, 1, 2, 3 and 4 mistakes, plus losses).
  - **Streak:** a win today when `lastWonDate` was yesterday adds 1 to the streak. Any other win sets it to 1. A loss sets it to 0. On load, if `lastWonDate` is earlier than yesterday, the displayed current streak is 0.
- **Storage keys:** `rungs:game:YYYY-MM-DD` for each day's game, `rungs:stats`, and `rungs:seenHelp`. Keep only the last 7 days of game keys.
- **Clock changes and cheating** are ignored in the MVP.

---

## 4. Share result

The Share button uses `navigator.share` when the browser supports it (mobile) and copies to the clipboard otherwise, then shows a "Copied" toast. The text is exactly:

**Win**
```
Rungs #12 ❤️❤️❤️🤍🤍
🟩🟨🟨🟩🟩
https://rungs.example
```

**Loss**
```
Rungs #12 💔
🟩🟨🟥🟥🟥
https://rungs.example
```

- **Line 1:** the name, `#` plus the puzzle number, and a space. On a win, the lives left as ❤️ followed by the lives lost as 🤍, 5 symbols in all. On a loss, a single 💔.
- **Line 2:** one square for each hidden word, top to bottom:
  - 🟩 solved without losing a life on that word
  - 🟨 solved after losing at least 1 life on it
  - 🟥 not solved (given by hints, or still hidden when the game was lost)
- **Line 3:** the site URL, a config constant.
- No answers, letters or lengths appear anywhere.

---

## 5. Puzzle data

### Schema (one file per day: `public/puzzles/YYYY-MM/YYYY-MM-DD.json`)
```json
{
  "date": "2027-01-01",
  "words": ["SUN", "FLOWER", "POT", "HOLE", "PUNCH", "LINE", "DANCE"],
  "links": ["sunflower", "flowerpot", "pothole", "hole punch", "punchline", "line dance"],
  "accept": {}
}
```
| field | type | rule |
|---|---|---|
| `date` | string `YYYY-MM-DD` | must match the filename |
| `words` | string[7] | uppercase A to Z only; `words[0]` and `words[6]` are 2 to 8 letters, `words[1..5]` are 3 to 7 letters; no word appears twice in a chain |
| `links` | string[6] | the human-readable compound for each pair; lowercased with spaces and hyphens removed, it must equal `words[i] + words[i+1]` lowercased |
| `accept` | object, optional | maps a hidden index (`"1"` to `"5"`) to other answers that are also valid with **both** neighbours; each must be the same length and start with the same first letter as the canonical word |

`links` lets a reviewer check every connection at a glance, and lets the validator catch typos.

### Worked examples (every link checked)

**#1: 2027-01-01**
```json
{
  "date": "2027-01-01",
  "words": ["SUN", "FLOWER", "POT", "HOLE", "PUNCH", "LINE", "DANCE"],
  "links": ["sunflower", "flowerpot", "pothole", "hole punch", "punchline", "line dance"],
  "accept": {}
}
```

**#2: 2027-01-02**
```json
{
  "date": "2027-01-02",
  "words": ["HEAD", "LIGHT", "HOUSE", "BOAT", "YARD", "STICK", "SHIFT"],
  "links": ["headlight", "lighthouse", "houseboat", "boatyard", "yardstick", "stick shift"],
  "accept": {}
}
```

**#3: 2027-01-03**
```json
{
  "date": "2027-01-03",
  "words": ["DOOR", "BELL", "HOP", "SCOTCH", "TAPE", "WORM", "HOLE"],
  "links": ["doorbell", "bellhop", "hopscotch", "scotch tape", "tapeworm", "wormhole"],
  "accept": {}
}
```

How `accept` works: none of the three examples needs it. If a play-tester finds a second word with the same length and first letter that forms a common compound with **both** neighbours, add it under that rung's index, for example `"accept": {"3": ["WORD"]}`. If an alternate is so good it makes the puzzle unfair, rewrite the chain instead.

### Authoring, validation and scheduling
- **Authoring:** a person writes each day's JSON file by hand. Rules of thumb:
  - Every link should be a compound most adult English speakers know (US English, assumption).
  - Mix easy and hard links within a chain.
  - Avoid proper nouns, brand names and offensive words.
  - Don't reuse a hidden word within 30 days.
- **Validation:** a `validate-puzzles` script (run locally and in CI) checks:
  - every file against the schema rules above, including the `links` match, uppercase A to Z, lengths, no duplicate words, and `accept` length and first letter
  - that the filename equals `date`
  - **no gaps**: a file exists for every date from `LAUNCH_DATE` through today + 14 days
  - it warns (but doesn't fail) when a hidden word was used in the previous 30 days
- **Review:** each new puzzle is play-tested by one person other than its author before it merges.
- **Scheduling:** merging puzzle files to the main branch publishes them with the static site. Keep a buffer of at least 14 days. Publishing content never needs app code changes.
- **Spoilers:** future files can be fetched by anyone who goes looking. This is accepted for the MVP; Wordle shipped the same way.

---

## 6. Out of scope for the MVP

- Accounts, login, cloud sync, or stats shared across devices
- Leaderboards, friends and social features beyond the share string
- An archive of past puzzles, practice mode or unlimited play
- Hard mode, timers or difficulty settings
- Rejecting guesses that aren't dictionary words (any filled guess counts)
- Sounds, haptics settings and themes beyond what the designer considers essential
- A PWA install prompt, push notifications or email
- Hiding or encrypting the answers in the client
- A CMS or admin UI for puzzles, and puzzles submitted by players
- Ads, payments and analytics (add privacy-light page-view analytics later if needed)
- Languages other than English

---

## 7. Acceptance criteria (engineer)

**Daily mechanic**
1. On first load, the page fetches `/puzzles/<local month>/<local date>.json` and shows the puzzle number worked out from `LAUNCH_DATE`.
2. Setting the device clock to a different date shows that date's puzzle and number after a reload.
3. If today's file returns a 404, the "No puzzle today" state appears instead of an error, and no stats change.
4. If the fetch fails for a network reason, the error state offers a Retry button that refetches.

**Play**

5. Only the two rungs next to the solved runs can take focus. Clicking any other hidden rung does nothing.
6. Enter does nothing until every blank tile in the focused rung is filled.
7. Typing skips over revealed letters, and Backspace never removes a revealed letter.
8. A right guess (in any letter case) locks the word, keeps lives unchanged and moves the active rung along.
9. An `accept` alternate counts as correct and is shown as the canonical word.
10. A wrong guess removes 1 life and reveals the next letter. Repeating that same wrong guess on that rung costs nothing and shows "Already tried".
11. Reveal letter removes 1 life and reveals the next letter of the focused rung.
12. A rung whose last letter is revealed by a hint becomes "given" and the game continues.
13. Solving or giving every hidden word with at least 1 life left is a win. Reaching 0 lives is an immediate loss that reveals every word.
14. The game works fully with a physical keyboard (letters, Backspace, Enter, Tab to switch focus between active rungs) and with the on-screen keyboard.

**Persistence**

15. Reloading in the middle of a game restores lives, revealed letters, solved and given rungs, tried guesses and focus exactly.
16. Reloading after finishing opens the end screen, and the game can't be played again.
17. Stats update once per day's game. A streak counts consecutive daily wins, and missing a day or losing resets it as described in section 3.

**Share**

18. The share text matches the formats in section 4 exactly, character for character, for a perfect win, a win with mistakes, and a loss.
19. On browsers without `navigator.share`, the text is copied to the clipboard and a "Copied" toast appears.

**Data**

20. `validate-puzzles` fails on: a bad `links` match, a lowercase or non-letter character in a word, a length out of range, a duplicate word, a path that doesn't match `date`, an `accept` alternate with the wrong length or first letter, and any missing date in the required range. It passes on the three example puzzles.

---

## 8. Screens and states (designer)

Design mobile-first for a 375 px wide viewport. The game must fit on one screen without scrolling at 375×667. On desktop, centre it in a narrow column. All visual style choices are yours.

### Game screen (the only real screen)
- **Header:** the name, the puzzle number, a help button (?) and a stats button.
- **Lives:** 5 markers. Losing a life should be clearly felt.
- **The chain:** 7 rows stacked vertically with a visible connection between each pair, so it reads as a chain or ladder. Each word is shown as letter tiles. Row states:
  - given end word
  - hidden, inactive
  - hidden, active and unfocused
  - hidden, active and focused
  - solved
  - given by hints
  - unsolved, revealed at the end
- **Message line:** brief one-line feedback such as "Already tried" or "Not enough letters".
- **On-screen keyboard:** a QWERTY layout with Enter and Backspace, plus a separate **Reveal letter** control that clearly costs a life. Don't open the device's native keyboard on mobile.

### UX moments that matter most
1. **Right guess:** the most satisfying beat in the game. The word locks in and the link to its neighbour visibly "connects", then the next rung lights up as active.
2. **Wrong guess:** quick and readable, not punishing. The tiles shake, a life drains, and the newly revealed letter appears with its own small animation so the player notices the new clue.
3. **Win:** the whole chain connects from top to bottom in a short cascade, then the result card appears. Keep it under about 1.5 seconds before the card shows.
4. **Loss:** the remaining words are revealed in an "unsolved" style. The player should still get the answers and the "oh, of course" moment.
5. **Switching focus** between the top and bottom active rungs should be obvious and take one tap.

### Overlays and states
- **How to play:** opens automatically on the very first visit, then only from the help button. Three short rules and one tiny example chain. One button closes it.
- **End and result card:** win or loss headline, mistakes or lives left, the square row from the share text, a **Share** button, stats (played, win %, current streak, max streak, mistake distribution) and a countdown to the next puzzle ("Next Rungs in 4:12:09").
- **Stats overlay:** the same stats block, available any time from the header. Before any game has been played, show zeros with a "Play today's chain to start your streak" message.
- **Loading:** a skeleton chain, with no layout shift when the puzzle arrives.
- **No puzzle today:** a friendly message ("Today's chain is still being forged, check back soon") and the stats button still works.
- **Error:** "Couldn't load today's puzzle" with a Retry button.

### Accessibility
- Colour must never be the only signal. Solved, given and unsolved rungs need an icon or text difference as well as colour.
- Tiles and rungs need screen-reader labels, for example "Rung 3 of 7, 4 letters, starts with H, active".
- Every action must be reachable by keyboard, with a visible focus ring.
- Respect `prefers-reduced-motion`.

---

## Assumptions
- It's a static web app on static hosting, with no backend.
- Content is in English, with compounds judged by US usage.
- Launch is in early January 2027, with at least 30 puzzles written before launch.
- The name and domain still need checking. "rungs.example" is a placeholder.
