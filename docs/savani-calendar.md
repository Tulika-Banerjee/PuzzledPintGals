# Savani’s Advent calendar

This creator review contains spoilers for all 24 dates. The puzzles follow the common December 2026 schedule. The exact grids, clues, paths, aliases, difficulty settings, and reward text are in the [Savani configuration](../public/puzzles/savani.js).

| Day | Puzzle | Pints | Answer and solution notes |
| --- | --- | --- | --- |
| 1 | Left on Read · Wordle | 2 | **GHOST**. Six dictionary-checked attempts. The chat art stays above the board. The answer appears on a keepsake after the reveal. |
| 2 | Brain Rot & Board Games · Connections | 4 | BTS songs **BUTTER, FIRE, BLACK SWAN, IDOL**. Neuroscience terms **SPIKE, PLASTICITY, REWARD, SYNAPSE**. Board games **TURN, DECK, DICE, TOKEN**. Sitcom references **ALEXIS, CLAIRE, DAVID, FLEABAG**. Each group has an explanation. |
| 3 | It’s All in Your Head · Mini Crossword | 3 | Across **NEURON, SYNAPSE**. Down **CORTEX, DOPAMINE, AXON, BRAIN**. All six numbered answers intersect in one connected grid. |
| 4 | Remember When? · Semantle | 3 | **MEMORY**. The offline vocabulary has 120 guesses in six editorial similarity tiers. **RECALL** is very close, **HIPPOCAMPUS** is connected, and **TRAVEL** is distant. |
| 5 | A Pinch of Something · Word Scramble | 2 | **MASALA**. The rack contains three As, M, S, and L. The playable title keeps the answer hidden. |
| 6 | Operation: Guess Who · Who Am I? | 2 | **ANYA FORGER** or **ANYA**. Five dossier cards progress from unusual abilities to her family and favorite snack. |
| 7 | Behind the Spotlight · Spotle | 3 | **RM**, **KIM NAMJOON**, or **NAMJOON**. Compare seven BTS members by act, nationality, birth year, group debut, solo project, and role. The reward is **Wild Flower (with youjeen)**. |
| 8 | The Marvelous Mystery · Cryptic Crossword | 5 | Across **VISION, STARK, MARVEL**. Down **SHIELD, WANDA, LOKI, THOR**. The explanations identify the hidden letters, anagrams, and the T + HOR charade. |
| 9 | A Taste of Maharashtra · Strands | 4 | **MISAL PAV, POHA, MODAK, PURAN POLI, THALIPEETH, VADA PAV**. The **MAHARASHTRIAN** spangram connects the left and right edges. All 56 cells are assigned to unique paths. Misal Pav supplies the three extra letters needed for the 7 × 8 grid. |
| 10 | The Game Night Challenge · Queens | 3 | Place the meeples in columns **5, 3, 6, 2, 4, 1** from the top row down. This is the only placement that meets all row, column, region, and touching rules. |
| 11 | Paws and Clues · Nonogram | 3 | A **10 × 10 dog paw print** with four toes. The row and column clues have exactly one solution. The paw zooms out before the envelope opens. |
| 12 | The Curl Struggle · Rebus | 2 | **BAD HAIR DAY** or **BADHAIRDAY**. A forecast stamp, tangled letters, and a calendar tab give the three parts of the phrase. |
| 13 | From Date to Love · Word Ladder | 3 | **DATE → DOTE → DOVE → LOVE** is one legal path. Up to six one-letter changes are allowed. |
| 14 | Anime Around the World · Worldle | 2 | **JAPAN**. Also accepts **Nippon**, **Nihon**, and **JPN**. Guessing South Korea gives **924 km east** toward the target using the map’s reference points. |
| 15 | The Secret Recipe · Mastermind | 3 | **GINGER → TOMATO → GARLIC → BASIL**. Ten attempts with four distinct ingredients. Right-slot and misplaced marks stay with each guess. |
| 16 | Board Game Brain · Mini Sudoku | 3 | **654123 / 123654 / 541236 / 236541 / 412365 / 365412**. Digits represent a die, meeple, card, chess pawn, token, and hourglass. The 6 × 6 grid has one solution. |
| 17 | A Recipe for Chaos · Cryptogram | 3 | **FOLD IN THE CHEESE**. Spaces stay in place, and repeated cipher letters update together. The playable title keeps the phrase hidden. |
| 18 | The Great Northern Adventure · Globle | 3 | **CANADA**. Distance and heat compare Natural Earth reference points. The cruise artwork describes a setting, and the clues refer to geography. |
| 19 | Name That Tune · Song Guess | 3 | **LAST NITE** by **The Strokes**. **LAST NIGHT** is accepted. The official player is optional during six clue-based attempts, and the song reveal precedes the envelope. The selection is provisional. |
| 20 | Bollywood Buzz · Spelling Bee | 3 | **CINEMAS** letters with **A** in the center. The curated vocabulary has 103 entries and three pangrams, **CINEMAS, AMNESIC, AMNESIAC**. Nine accepted words unlock the envelope, and scoring continues until the player chooses to reveal it. |
| 21 | The Art of Rearranging · Waffle | 4 | Across **MODEL, GRAIN, TONES**. Down **MIGHT, DRAWN, LINES**. The scramble can be restored in ten swaps within the thirteen-swap budget. |
| 22 | A Familiar Pin on the Map · Pinpoint | 3 | **PUNE** or **POONA**. Five clues cover Maratha history, education, Shaniwar Wada, Aga Khan Palace, and the city’s nickname. The playable title keeps the city hidden. |
| 23 | The Sitcom Cinematic Universe · Mystery Word Search | 3 | **ALEXIS, DAVID, MOIRA, STEVIE, BOO, CLAIRE, MARTIN, CAMERON, GLORIA**. Read the six uncovered letters left to right and top to bottom for **FAMILY**. The successful guess rolls the credits. |
| 24 | The Final Episode · Riddle | 4 | **INSIDE JOKE** or **AN INSIDE JOKE**. Solving the demo riddle unlocks the Day 24 photo slot and Christmas gift. The personal riddle and message are pending. |

## Local preview

Run `npm run dev`, sign in with the [admin passcode](../SUPABASE_SETUP.md#5-create-the-calendar-admin-account), and select Savani.

Testing mode opens every date. Author tools include hints, a photo preview, shortcuts, and resets. Day 19 can simulate an unavailable Spotify player. Test solves and resets use separate browser storage. Player sign-in uses the December 2026 date locks.

## Files and remaining content

- [Savani’s puzzle data](../public/puzzles/savani.js) and [24 configurable photo slots](../public/data/savani-photos.json). Replace a date’s `null` with a path relative to `public/` when its photo is supplied.
- [Calendar integration](../public/legacy.html) and [React gallery and gift routing](../src/App.jsx) connect the photos, saved progress, creator controls, and finale.
- [Shared puzzle engines](../public/puzzles/personal-games.js), [puzzle art and styles](../public/puzzles/personal-puzzles.css), and [reveal styling](../public/memory-reveal.css) supply the optional artwork and controls used by Savani’s games.
- [Savani’s validation tests](../tests/savani-puzzles.test.mjs) check grid coverage and uniqueness, the cipher, geography, dictionary rules, clue targets, and solutions.

The 24 personal photos and the final personal riddle and Christmas message are waiting on creator content. The song choice and difficulty ratings are ready for Savani’s creator playtest.

## Validation

All 24 days were solved through the shared game controls in local Chrome. Every solve reached the envelope and saved its date. The browser checks covered a 360 px phone viewport, saved attempts and hints across reload, touch play, day and calendar resets, normal date locks, the placeholder gallery, the demo gift, and both the live and unavailable Spotify paths. The 75 automated tests and Vite production build passed.

## References and playback

- The Spotle roster uses BIGHIT’s group and release information. The official reward embed is for RM and youjeen. [BTS profile](https://ibighit.com/zh/bts/profile), [BIGHIT discographies](https://bts.ibighit.com/eng/discography/), [Wild Flower on Spotify](https://open.spotify.com/embed/track/1AZjCZSGEjlxUufFQwSszF).
- Day 19 uses the official Spotify recording. The embed can show the title, and playback depends on Spotify and browser permissions. The complete clue route works independently of playback. [Last Nite on Spotify](https://open.spotify.com/embed/track/3SUusuA9jH1v6PVwtYMbdv), [Is This It on Spotify](https://open.spotify.com/embed?uri=spotify%3Aalbum%3A2k8KgmDp9oHrmu0MIj4XDE).
- The neuroscience and dossier clues use the original research institute and the series publisher. [NINDS Brain Basics](https://www.ninds.nih.gov/health-information/public-education/brain-basics), [VIZ’s Spy × Family overview](https://www.viz.com/spy-x-family).
- The geography games use the project’s bundled Natural Earth data and great-circle distances. Alaska and Canada are treated as distinct places. [Natural Earth country data](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/), [Transport Canada’s Pacific cruise overview](https://tc.canada.ca/en/corporate-services/transparency/corporate-management-reporting/transportation-canada-annual-reports/transportation-canada-2011/marine-transportation).
- Maharashtra Tourism and the Pune district government support the dish names and landmark clues. [Maharashtra Tourism on Pune’s cuisine](https://maharashtratourism.gov.in/districts/pune/), [District Pune](https://pune.gov.in/en/), [Shaniwar Wada](https://pune.gov.in/en/tourist-place/shaniwarwada/), [Aga Khan Palace](https://pune.gov.in/en/tourist-place/aagakhan-palace/).
