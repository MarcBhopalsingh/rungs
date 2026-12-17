# Build plan

The app is built one feature at a time from [mvp.md](mvp.md). Each feature goes through: engineer build → designer pass → commit → shrink → commit. Tick a feature only once all of that is done.

- [x] **F1 Play the chain**: static web app scaffold and the core game on the three example puzzles. Chain board, active and focused rungs, typing with a physical and on-screen keyboard, right, wrong and repeat guesses, Reveal letter, given rungs, lives, win and loss. Spec §1, §2, §8 game screen, UX moments 1, 2 and 5. Acceptance criteria 5 to 14.
- [x] **F2 Daily puzzle**: today's puzzle chosen by local date, puzzle number from `LAUNCH_DATE`, loading skeleton, "No puzzle today", error with Retry, the `validate-puzzles` script. Spec §3 (loading), §5, §8 loading/no puzzle/error states. Acceptance criteria 1 to 4 and 20.
- [ ] **F3 Results, persistence and share**: saving and restoring the day's game, local stats and streaks, the end and result card with countdown and rollover, the share text with `navigator.share` or clipboard. Spec §3 (persistence, stats), §4, UX moments 3 and 4. Acceptance criteria 15 to 19.
- [ ] **F4 Help, stats and accessibility**: How to play overlay (auto on first visit), stats overlay from the header, screen-reader labels, keyboard reachability, focus rings, reduced motion. Spec §8 overlays and accessibility.
