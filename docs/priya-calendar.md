# Priya’s Advent calendar

This creator review contains puzzle spoilers. The [Priya configuration](../public/puzzles/priya.js) contains the exact clues, hints, grids, aliases, rewards, and difficulty settings. All 24 days follow the common schedule for December 2026.

| Day | Puzzle | Pints | Solution and clue design |
| --- | --- | --- | --- |
| 1 | Roll the Film | 2 | **SCENE**. A piece of a larger story and a repeated vowel. The answer has a keepsake card after the photo reveal. |
| 2 | A Case of Mixed Interests | 4 | Coffee terms **SHOT, FILTER, ROAST, BREW**. Dog commands **STAY, HEEL, SIT, COME**. Holmes associations **BAKER, VIOLIN, PIPE, STUDY**. Getting around **CRUISE, WALK, DRIVE, FLY**. The hints suggest alternate meanings and a first case. |
| 3 | The School Days Crossword | 3 | **BELL, BOOK, LUNCH, PUNE, QUIZ, CBSE**. The numbered clues mix classroom life with the school’s official name and affiliation. |
| 4 | Echoes of Yesterday | 4 | **NOSTALGIA**. Six editorial similarity tiers move from wistfulness and reminiscence to reading, travel, and other associated topics. The hints describe an old feeling returning. |
| 5 | Girl Dinner, Obviously | 2 | **CHARCUTERIE**. The hints point to cured meats and three repeated letters. The original snack-board illustration supplies the setting. |
| 6 | The Mystery Comedian | 3 | **DANIEL SLOSS** or **SLOSS**. Five clues move from comic style and international tours to Scotland, *Dark* and *Jigsaw*, and a name rhyme. |
| 7 | Behind the Spotlight | 3 | **CHRIS MARTIN**. Compared fields include country, birth year, act, debut album year, genre, recording focus, and role. The hints point to a millennium-era debut and a British vocalist and pianist. |
| 8 | The Silver Screen | 5 | **SCENE, STAR, LENS, FRAME, FADE, CAST**. Six lowercase cryptic clues use two hidden answers and four anagrams. Each has an enumeration and a post-solve explanation. |
| 9 | Lights, Camera, Action! | 4 | **CAMERA, DIRECTOR, ACTOR, SCRIPT, EDITING, CINEMA** and the spangram **FILMMAKING**. Hints distinguish roles and tasks and point to the spangram’s starting corner. |
| 10 | The Haunted House | 3 | Ghost columns **4, 2, 6, 1, 5, 3** from the top row. The hints point to the smallest rooms and region B. |
| 11 | Who’s a Good Girl? | 3 | A unique **10 × 10 beagle face**. Hints point to the full row and symmetry. The completed image zooms out in beagle colors before the envelope. |
| 12 | An Unexpected Turn | 2 | **PLOT TWIST**. The visual shows just PLOT bending around a ribbon. Two hints point from the arrangement to a storytelling phrase. |
| 13 | From Bean to Brew | 3 | **BEAN → BRAN → BRAD → BRED → BREW** is one valid route. The puzzle allows seven moves, with hints for the grain part, nail, and past tense. |
| 14 | Somewhere Magical | 2 | **ICELAND**. Natural Earth outline with geographic distance, bearing, and proximity. Hints point to the North Atlantic and the indented northwest coastline. |
| 15 | The Perfect Palette | 3 | **LAVENDER → BURGUNDY → COBALT → MUSTARD**. Six paint swatches, four distinct colors per guess, and ten guesses with a persistent feedback board. |
| 16 | At the Movies | 3 | **246531 / 531246 / 465312 / 312465 / 653124 / 124653**. Digits represent camera, ticket, popcorn, film reel, clapperboard, and projector. The 2 × 3 boxes and missing symbols guide the hints. |
| 17 | Once an Aggie... | 3 | **GIG 'EM, AGGIES!**. The cipher preserves spacing and punctuation. Hints point to the repeated opening letter and Texas A&M terminology. |
| 18 | Around the World | 4 | **VIETNAM**. The map uses Natural Earth reference points. Text and color feedback show distance. Hints narrow the search to mainland Southeast Asia and the eastern coast. |
| 19 | Name That Tune | 3 | **VIVA LA VIDA** by Coldplay. Five cards move from strings and the story of lost power to the 2008 album, artist, and title language. Six guesses. |
| 20 | The Creative Alphabet | 3 | **DRAWING** with **A** required. **DRAWING, AWARDING, WARDING** are examples of pangrams. The word list accepts ordinary English words. Nine entries unlock the photo and scoring can continue. |
| 21 | Coast to Coast | 4 | Across **TRAMS, LIGHT, STEPS**. Down **TOLLS, ANGLE, SITES**. Hints point to streetscape details and transport. The board solves in ten of thirteen swaps. |
| 22 | A City with Many Chapters | 3 | **PUNE** or **POONA**. Five clues progress through Maratha history, Shaniwar Wada, education, Aga Khan Palace, and the Oxford of the East. |
| 23 | Passport to Everywhere | 3 | Find **AURORA, GONDOLA, BOSPHORUS, HANOI, ICELAND, TROLLEY, SUBWAY, ROMA**. Read the remaining letters row by row for **THERE IS A WORLD OUT THERE**. |
| 24 | The Final Scene | 4 | **REPLAY** in the demo. Three cinema cue cards tell the player to combine **RE** and **PLAY**, then unlock the photo slot and a clearly labeled demo gift. |

The public titles for Days 12 and 22 protect the answers. The author names **Plot Twist** and **Back to Pune** are in the configuration. The original pint ratings are used throughout. Day 2’s **STUDY** is the most indirect entry. It points to *A Study in Scarlet*, and that connection is explained on the finished puzzle. [Arthur Conan Doyle’s *A Study in Scarlet*](https://www.gutenberg.org/files/244/244-h/244-h.htm)

## Preview and personalization

Start Vite with `npm run dev`, sign in with the [admin passcode](../SUPABASE_SETUP.md#5-create-the-calendar-admin-account), and select Priya. Testing mode can preview all photo slots, open author tools, solve instantly, or reset one or all of Priya’s test days. Player sign-in opens each date on schedule.

All 24 [photo slots](../public/data/priya-photos.json) are empty. Add files under `public/memories/priya/` and set the corresponding day’s slot to a relative path such as `memories/priya/day-01.jpg`. Priya can flip solved tiles and browse their placeholders in the memory gallery. In testing mode, the all-photo preview also opens all 24 slots in the gallery. Update Day 24’s `invitation`, `q`, `answer`, `a`, `hints`, `success`, `gift`, and `giftPending` when replacing the demo. December 24’s photo uses the same photo map as the other days.

Day 19 uses the official track embed. The optional listening button warns about visible song information, and clues can carry the game when the player is unavailable. The post-solve screen offers the official player before the envelope. [Viva La Vida on Spotify](https://open.spotify.com/track/1mea3bSkSGXuIRvnydlB5b), [Coldplay’s album notes](https://www.coldplay.com/viva-la-vida-biography/)

## Validation

All 24 puzzles were solved through their normal controls in Chrome. Desktop and touch-viewport checks covered repeat attempts, reloads, hint counts, date locks, author tools, individual and full resets, the placeholder gallery, and both views of the demo gift. The live Spotify track and the unavailable-player path were both exercised. All 59 automated tests and the Vite production build passed. The other calendars’ existing configurations also passed their regression checks.

## References for factual clues

- The school’s public information and affiliation certificate identify the city and board. [Delhi Public School Pune](https://www.dpspune.com/the-school), [CBSE affiliation certificate](https://www.dpspune.com/upload/pdf/B1-Pune%20-%20Affiliation%20Certificates.pdf)
- Daniel Sloss’s official biography verifies the Scottish and touring clues and the two specials. [Daniel Sloss biography](https://danielsloss.com/about/)
- Spotle’s suggested artists use published artist credits and debut releases. The “recording focus” field describes the listed act, so a band member can still have solo releases. [Chris Martin](https://musicbrainz.org/artist/98d1ec5a-dd97-4c0b-9c83-7928aac89bca), [Coldplay at UCL](https://www.ucl.ac.uk/about/search-faces-ucl/bloomsbury-big-stage-coldplay-band-formed-ucl), [Coldplay release timeline](https://timeline.coldplay.com/release/parachutes/), [Jonny Buckland’s official guitar credit](https://www.youtube.com/watch?v=Oncu0bgdcXU), [Thom Yorke](https://musicbrainz.org/artist/8ed2e0b3-aa4c-4e13-bec3-dc7393ed4d6b), [Radiohead discography](https://tbdrecords.com/artists/radiohead/), [Brandon Flowers](https://musicbrainz.org/artist/5b9dc76b-8574-4cb5-9496-ab1bc0d35c29), [Hot Fuss](https://musicbrainz.org/release-group/e8c09b4e-33ae-368b-8f70-24b4e14fb9ad), [Kevin Parker](https://musicbrainz.org/artist/b0ad6d5e-44f1-41a3-a452-1c378d350cb8), [Tame Impala’s debut](https://eu.tameimpala.com/products/tame-impala-innerspeaker-10th-anniversary-4lp)
- Texas A&M documents the Aggie cheer and gesture. [Texas A&M traditions](https://www.tamu.edu/about/faq.html)
- Maharashtra Tourism and the Pune district verify the Pinpoint landmarks, history, and nickname. [Maharashtra Tourism](https://maharashtratourism.gov.in/districts/pune/), [Pune district’s Shaniwar Wada reference](https://pune.gov.in/en/tourist-place/shaniwarwada/)

## Files changed

- [priya.js](../public/puzzles/priya.js) and [priya-photos.json](../public/data/priya-photos.json) hold Priya’s content and photo slots.
- [legacy.html](../public/legacy.html) and [App.jsx](../src/App.jsx) connect the content to the calendar, photos, creator controls, and demo gift.
- [MemoryGallery.jsx](../src/components/MemoryGallery.jsx) and [style.css](../src/style.css) let the existing gallery show unassigned photo slots.
- [personal-games.js](../public/puzzles/personal-games.js), [puzzle-progress.js](../public/puzzles/puzzle-progress.js), and [artist-catalog.js](../public/puzzles/artist-catalog.js) add the configured gameplay, per-day progress, and Spotle comparison.
- [personal-puzzles.css](../public/puzzles/personal-puzzles.css), [memory-reveal.js](../public/memory-reveal.js), and [memory-reveal.css](../public/memory-reveal.css) provide the Priya themes, symbols, and colored beagle reveal.
- [priya-puzzles.test.mjs](../tests/priya-puzzles.test.mjs), [README.md](../README.md), and this review document validation and configuration.
