# Shreya’s Advent calendar

This creator review contains spoilers. The complete wording of every clue and hint, all grids and solution paths, accepted answers, and reward settings are in [Shreya’s puzzle configuration](../public/puzzles/shreya.js). All 24 dates use the shared December 2026 puzzle schedule.

| Day | Puzzle | Pints | Solution and play notes |
| --- | --- | --- | --- |
| 1 | Get a Grip · Wordle | 2 | **CHALK**. Six guesses, repeated-letter scoring, and a keepsake with the answer after the reveal. |
| 2 | Strength in Numbers · Connections | 4 | Climbing **CRIMP, SLAB, DYNO, BELAY**. Board games **TURN, DECK, TOKEN, DRAFT**. Biology lab **CULTURE, CELL, STAIN, SLIDE**. Walking and hiking **PACE, TRAIL, STRIDE, ROUTE**. |
| 3 | It’s All in the Genes · Mini Crossword | 3 | Across **DNA, GENE, CELL, EVOLUTION, PROTEIN**. Down **ALLELE, NEURON, MITOSIS**. All eight connect in one numbered grid. |
| 4 | The Curious Mind · Semantle | 4 | **CURIOSITY**. Six hand-ranked tiers contain 120 distinct guesses. **INQUISITIVENESS** and **WONDER** score closer than **OCEAN**. |
| 5 | A Peach of a Puzzle · Word Scramble | 2 | **PEACHTREE**. Nine movable letters, including three Es. The skyline art and progressive clues point to Atlanta. |
| 6 | A Trailblazer’s Story · Who Am I? | 3 | **SAVITRIBAI PHULE**, **SAVITRIBAI**, or **SAVITRIBAI JYOTIRAO PHULE**. Five clues cover education, social reform, Bhide Wada, and Jyotirao. A photograph of her statue appears after solving. |
| 7 | Behind the Spotlight · Spotle | 3 | **TWENTY ONE PILOTS**, including the hyphenated spelling, **21 PILOTS**, and **TOP**. Six acts compare by country, debut album year, act type, and genre. The band photo and **Stressed Out** precede the envelope. |
| 8 | Publish or Perish · Cryptic Crossword | 5 | Across **GRANT, THESIS, LAB, DATA**. Down **STUDY, METHOD, PEER, RESULT**. The clues include anagrams, hidden words, a backwards hidden answer, a deletion, and charades. |
| 9 | A Tamil Feast · Strands | 4 | **IDLI, DOSA, PONGAL, VADAI, RASAM, SAMBAR**, plus **TAMIL CUISINE**. Seven distinct paths use all 42 squares. |
| 10 | The Trailblazers’ Challenge · Queens | 3 | Stars go in columns **1, 3, 6, 4, 2, 5**, top to bottom. Only one arrangement satisfies all six regions and the no-touch rule. This and Day 6 are the two explicitly feminist puzzles. |
| 11 | Rhythm in Pixels · Nonogram | 3 | A **13 × 14 Bharatanatyam dancer**. The uniquely solvable bitmap uses a bent-knee stance, a bun, and asymmetric arms. The colored image appears before the envelope. |
| 12 | Always Going Somewhere · Rebus | 2 | **ON THE MOVE**. A sign sits above three frames in which MOVE shifts right. Spacing, capitalization, and punctuation are normalized. |
| 13 | Back on Your Feet · Word Ladder | 3 | **FOOT → ROOT → ROOK → ROCK**. **FOOT → LOOT → LOOK → LOCK → ROCK** also fits the six-move budget. |
| 14 | Back to the Motherland · Worldle | 2 | **INDIA**. Also accepts **Bharat** and **Republic of India**. The more detailed Natural Earth silhouette includes offshore islands. |
| 15 | The Secret Vegetarian Recipe · Mastermind | 3 | **TOMATO → SPINACH → PANEER → GARLIC**. Four distinct ingredients, ten guesses, and exact and misplaced feedback. |
| 16 | Board Game Brain · Mini Sudoku | 3 | **613254 / 254613 / 132546 / 546132 / 325461 / 461325**. Digits represent a die, meeple, card, token, chess pawn, and hourglass. The 2 × 3 boxes give one solution. |
| 17 | The Climber’s Cipher · Cryptogram | 3 | **ONE HOLD AT A TIME**. The substitution keeps spaces and repeats. The playable title keeps the phrase hidden. |
| 18 | Somewhere Across the World · Globle | 3 | **SINGAPORE**. The supplemental map adds its outline and label point. Heat and distance use great-circle distances between map reference points. |
| 19 | Festival Flashback · Song Guess | 3 | **LET IT HAPPEN** by **Tame Impala**. Six guesses and five clue cards, plus the official album-track embed. The song choice is provisional. |
| 20 | Climb Your Way Up · Spelling Bee | 3 | **CLIMBER** letters with **I** in the center. There are 42 accepted words and two pangrams, **CLIMBER** and **RECLIMB**. Nine words unlock the reveal, and players can keep scoring. |
| 21 | The PhD Puzzle · Waffle | 4 | Across **SCOPE, AUDIT, ERROR**. Down **SCALE, ORDER, ENTER**. These research and data-entry terms fit the crossings. The board has a verified ten-swap route and a thirteen-swap budget. |
| 22 | A City of Peaches · Pinpoint | 3 | **ATLANTA** or **ATLANTA GA**. Five clues progress from the railroad terminus to the state capital, with the skyline filling in along the way. |
| 23 | Previously On… · Mystery Word Search | 3 | **EPISODE, SERIES, SEASON, FINALE, SCREEN, SCRIPT, SCENE, RECAP, ADS**. The remaining letters spell **REMOTE** in reading order. This playable demo uses general TV terms while favorite shows are pending. |
| 24 | The Ultimate Side Quest · Riddle | 4 | **PARTY** or **A PARTY**. The demo has a complete riddle, photo slot, and gift reward. The personal riddle and Christmas message are pending. |

## Local preview and editing

Run `npm run dev`, sign in with the [admin passcode](../SUPABASE_SETUP.md#5-create-the-calendar-admin-account), and select Shreya. Author tools show hints, answers, day resets, and photo previews. Player sign-in uses the regular date locks.

- [Shreya’s puzzle data](../public/puzzles/shreya.js), [photo slots](../public/data/shreya-photos.json), and [India and Singapore map supplement](../public/puzzles/shreya-countries.json) hold personal content and data. Assign a photo by replacing its date’s `null` with a path relative to `public/`.
- [Legacy calendar](../public/legacy.html) and [React calendar shell](../src/App.jsx) connect Shreya’s saved day progress, gallery, testing controls, and demo gift. Existing completion on this browser can be replayed with **Reset this day** in testing mode.
- [Shared puzzle engines](../public/puzzles/personal-games.js), [puzzle styles](../public/puzzles/personal-puzzles.css), [pint-tab copy](../public/puzzles/pint-tab.js), and [reveal styles](../public/memory-reveal.css) add the themed art and sparkling-peach variation of the common meter.
- [Shreya’s automated tests](../tests/shreya-puzzles.test.mjs) check schedule, exact targets, all crossing and tracing grids, uniqueness of the logic puzzles, geography, and reward configuration. [Artwork and photo credits](answer-reveal-art.md) lists the reveal images.

The 24 personal photos, favorite TV series, personal riddle and holiday message, and confirmation of the Day 19 song and ratings are pending creator input.

## Validation

The local Chrome playthrough solved all 24 days through their game controls and opened each memory reward. Browser checks covered phone layouts at 360 px, touch input, progress after reload, individual and full resets, normal date locks, all 24 placeholder slots, the gallery, and the demo gift. Both live Spotify reveals started playback in Chrome, and Day 19 was also solved with its player disabled. The 91 automated tests and Vite production build passed. The build reports its existing Three.js chunk-size warning.

## Sources and playback

- The archive clues follow the Maharashtra government’s published chronology and the account of the schools and trusts. [Savitribai Phule chronology](https://sahitya.marathi.gov.in/ebooks/%E0%A4%B8%E0%A4%BE%E0%A4%B5%E0%A4%BF%E0%A4%A4%E0%A5%8D%E0%A4%B0%E0%A5%80%E0%A4%AC%E0%A4%BE%E0%A4%88%20%E0%A4%AB%E0%A5%81%E0%A4%B2%E0%A5%87%20%E0%A4%B8%E0%A4%AE%E0%A4%97%E0%A5%8D%E0%A4%B0%20%E0%A4%B5%E0%A4%BE%E0%A4%99%E0%A5%8D%E2%80%8C%E0%A4%AE%E0%A4%AF.pdf#page=143), [Education and social reform](https://cdnbbsr.s3waas.gov.in/s33837a451cd0abc5ce4069304c5442c87/uploads/2024/11/20241126690139104.pdf#page=21).
- Spotle debut years use the original albums. The act types and broad genre descriptions are curated comparisons. [Twenty One Pilots](https://open.spotify.com/intl-de/album/6rgWZP4QFBjEFF0n6JWEOa), [InnerSpeaker](https://open.spotify.com/intl-pt/album/7xNM4SI2vSzh4JW7x382QB), [Is This It](https://open.spotify.com/embed/album/2k8KgmDp9oHrmu0MIj4XDE), [Hot Fuss](https://open.spotify.com/album/6TJmQnO44YE5BtTxH8pop1), [All We Know Is Falling](https://open.spotify.com/intl-fr/album/67f6SSb8yKduNCK15DsafC), [Antidotes release credits](https://open.spotify.com/track/1Ofy67k2ofFwEcIxZyX2va).
- The music rewards use Spotify’s official player. The clue route works independently of listening. Opening the player in Song Guess can display the track and artist. Availability and automatic playback depend on Spotify and the browser. [Stressed Out](https://open.spotify.com/embed/track/3CRDbSIZ4r5MsZ0YwxuEkn), [Let It Happen](https://open.spotify.com/embed/track/2X485T9Z5Ly0xyaghN73ed).
- Days 14 and 18 use Natural Earth 5.1.2 at 1:50m for India and Singapore. Singapore’s constitution lists Tamil among its official languages. [Natural Earth 1:50m data](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_admin_0_countries.geojson), [Singapore constitution](https://sso.agc.gov.sg/Act/CONS1963?ProvIds=pr1-%2Cpr4-%2Cpr153A-).
- The Atlanta clues draw on the city’s railroad history, the civil rights history of Ebenezer, the Bank of America Plaza spire, and the two named institutions. [Atlanta history](https://www.atlantaga.gov/home/showpublisheddocument/65298#page=13), [Ebenezer Baptist Church](https://www.nps.gov/places/ebenezer-heritage-sanctuary.htm), [Bank of America Plaza](https://www.skyscrapercenter.com/building/id/429), [Georgia Tech](https://visits.gatech.edu/visit/explore-atlanta), [Georgia Aquarium](https://www.georgiaaquarium.org/contact-us/).
