# Puzzled Pint Gals · Christmas Wonder

A React + Vite Advent Calendar with an interactive Atlanta snow globe, a continuous 3D flight into the city, a textured-photo memory gallery, and an opening Christmas present. The existing calendar and puzzles run in the embedded legacy module.

## What's preserved

- All 24 existing puzzle formats and their configured starter questions
- The five friend links (`#upasana`, `#savani`, `#ramyani`, `#shreya`, `#priya`)
- Upasana's 24 embedded pictures, now extracted into `public/memories/upasana/`
- Date layout, puzzle hints, completion, photo reveals and flip-to-answer interaction
- Test controls, reset solved puzzles, preview all photos
- LocalStorage progress under the original `adv:<friend>` keys (same-origin storage)

**Migration note:** The original puzzle interface currently runs inside `public/legacy.html` as a same-origin iframe, underneath a new React/3D shell. This is deliberate: it keeps all puzzle engines and existing interactions stable while the 3D experience is developed. The calendar itself has not yet been rewritten as native React components. The 3D snow globe, shader, gallery and gift are actual Three.js objects.

## Uploading to GitHub (no terminal necessary)

1. Download the ZIP bundle from ChatGPT and extract it on your computer.
2. Open https://github.com/Tulika-Banerjee/PuzzledPintGals
3. Select **Add file → Upload files**; upload the **contents** of the extracted `PuzzledPintGals-project` folder. All files and folders must be at the repository root: `package.json`, `src`, `public`, `vite.config.js`, and `.github`. **GitHub's web uploader can be awkward with nested folders**; GitHub Desktop is easier for a full project, particularly its hidden `.github` directory. See CLI alternative below.
4. Go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
5. View the **Actions** tab for the build. Once successful, the website will be at https://tulika-banerjee.github.io/PuzzledPintGals/.

### Most reliable upload (GitHub Desktop)

- Install [GitHub Desktop](https://desktop.github.com/) and sign in.
- Clone the empty `Tulika-Banerjee/PuzzledPintGals` repository to your computer.
- Copy everything **inside** this project folder into the cloned repository folder (including hidden `.github`).
- In GitHub Desktop, commit your changes and click **Push origin**.
- In the GitHub website, set Settings → Pages → **GitHub Actions**.

### Command-line alternative

```bash
# From the directory containing this project's files
# Run once in an empty cloned repository directory:
npm install
npm run build
# Then add, commit, and push with Git.
```

Or to push this package into the empty remote without cloning first:

```bash
git init
git branch -M main
git remote add origin https://github.com/Tulika-Banerjee/PuzzledPintGals.git
git add .
git commit -m "Launch Puzzled Pint Gals 3D calendar"
git push -u origin main
```

## Local preview

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open `/PuzzledPintGals/` on the URL Vite prints. Enter the [admin passcode](SUPABASE_SETUP.md#5-create-the-calendar-admin-account) in the calendar code field to unlock all 24 dates and access the calendar switcher, photo preview, editor, solve, and reset controls. Testing progress is stored separately in the browser. Use `npm run build` and `npm run preview` to check the production bundle.

Use **Download gallery** above the tiles to save a one-page PDF with a mix of available photos and illustrated dates. The PDF keeps the crop and shape of each tile. In testing mode, **Show all photos (testing)** makes all assigned photos eligible for the print layout.

The local development server also shows Auto, Day, and Night lighting controls. Select **Edit photos** on the opening screen to drag or resize a photo. The focused photo and handle also respond to arrow keys. **Save layout** writes to `public/photo-layout.json`, with separate portrait and landscape layouts.

## How it's organized

- `src/components/SnowGlobe.jsx` — shared WebGL canvas and pointer, touch, and keyboard interaction
- `src/components/atlanta/` — landmark geometry, globe details, snowfall, Atlanta solar lighting, and camera flight
- `src/components/AtlantaExperience.jsx` — entry button, welcome form, and WebGL fallback
- `src/components/MemoryGallery.jsx` — real 3D photo-textured gallery
- `src/components/GiftScene.jsx` — 3D gift box with animated lid
- `src/App.jsx` — homepage, friend routing, progress, gallery, gift and embedded calendar integration
- `src/atlanta.css` and `src/style.css` — cinematic overlays, calendar styling, and responsive layouts
- `src/data/photos.json` — photo manifest
- `public/memories/upasana/` — 24 unique JPG photos
- `public/legacy.html` — embedded calendar, starter puzzles, testing controls, and photo reveals
- `public/puzzles/` — shared schedule, game engines, styling, and personalized puzzle definitions
- `public/data/ramyani-photos.json` — Ramyani’s 24 configurable photo slots
- `.github/workflows/deploy.yml` — deploy on pushes to main

### Atlanta references

The skyline is an original procedural model. It uses approximate building coordinates and heights and compresses the Peachtree corridor to fit Midtown and Downtown into one globe. The opening view looks west-northwest from an angle inspired by Jackson Street Bridge. The photographs below are visual references for the models and are separate from the site's assets. [Discover Atlanta](https://discoveratlanta.com/things-to-do/jackson-street-bridge/), [CTBUH Atlanta building heights](https://www.skyscrapercenter.com/city/atlanta), [Bank of America Plaza](https://www.skyscrapercenter.com/building/id/429), [One Atlantic Center](https://sah-archipedia.org/buildings/GA-01-121-0088), [191 Peachtree Tower](https://www.kendall-heaton.com/projects/one-ninety-one-peachtree-tower/), [Westin Peachtree Plaza](https://georgiawildlife.com/sites/default/files/hpd/pdf/Peachtree%20Center%20HD%20Final%204-24-17.pdf), [NOAA solar position equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF).

Georgia Tech and Midtown references include the red-brick Tech Tower, the domed McCamish Pavilion, the Fox Theatre, and the rooflines of 1100 and 1180 Peachtree. [Georgia Tech campus map](https://visits.gatech.edu/images/pdf/CampusMapJuly2025.pdf), [Georgia Tech Tower](https://c21u.gatech.edu/massive-open-online-courses), [McCamish Pavilion](https://populous.com/projects/georgia-tech-hank-mccamish-pavillion), [City of Atlanta's Fox Theatre record](https://www.atlantaga.gov/government/departments/city-planning/historic-preservation/property-district-information/fox-theatre), [1100 Peachtree](https://www.1100peachtree.com/), [1180 Peachtree](https://www.pickardchilton.com/work/1180-peachtree).

The stadium model uses the open eight-panel roof and angled facade. Piedmont Park includes Lake Clara Meer, a footbridge, the gazebo, and the Active Oval. [HOK stadium design](https://www.hok.com/projects/view/mercedes-benz-stadium/), [Piedmont Park Conservancy maps](https://piedmontpark.org/maps/).

## Editing puzzles and photos

Edit Upasana's titles, clues, difficulty, answers, and photo flip captions in `public/puzzles/upasana.js`. Each day's `flipCaption` is a short note about its theme. Day 24 holds her gift message. In preview mode, open **Author tools (testing)** on a day to check its answer, preview its assigned photo, or reset that day's completion. **Reset solved puzzles (testing)** on the calendar clears only the selected friend's completion on this browser.

All five calendars use AirDraw for Day 24. Draw with touch, a mouse, the keyboard, or optional camera hand tracking. Saving opens the Memory Gallery and adds the drawing after the dated photos. Drawings are saved in the current browser.

The common date order is in `public/puzzles/puzzle-schedule.js`. Select Ramyani from the admin calendar switcher to test her calendar. Her clues, answers, and pending gift message are in `public/puzzles/ramyani.js`. Her photo assignments are in `public/data/ramyani-photos.json`, which the calendar and React gallery both read.

Priya’s puzzle content is in `public/puzzles/priya.js` and her photo slots are in `public/data/priya-photos.json`. The [Priya creator review](docs/priya-calendar.md) includes spoilers, ratings, and instructions for adding her photos and personal finale.

Savani’s puzzles and demo gift are in `public/puzzles/savani.js`, and her 24 photo slots are in `public/data/savani-photos.json`. The [Savani creator review](docs/savani-calendar.md) contains the solutions and ratings.

Shreya’s puzzle details are in `public/puzzles/shreya.js`, and her photo slots are in `public/data/shreya-photos.json`. The [Shreya creator review](docs/shreya-calendar.md) includes solutions, difficulty ratings, and details on the TV and finale demos. All five calendars use the shared puzzle engines and controls in `public/puzzles/`.

Semantle uses hand-ranked vocabularies. Spotle uses curated suggestions and looks up other names in MusicBrainz or Wikidata when the player submits a guess. Its comparisons label fields with unavailable data. Spotle rewards and Song Guess use official Spotify players. Opening the player during Song Guess may display the answer. Testing mode can simulate unavailability. [MusicBrainz artist search](https://musicbrainz.org/doc/MusicBrainz_API/Search#Artist), [Wikidata API](https://www.mediawiki.org/wiki/Wikibase/API), [Spotify embed documentation](https://developer.spotify.com/documentation/embeds/tutorials/creating-an-embed).

The geography games measure great-circle distances between Natural Earth reference points. The dictionaries are filtered versions of the public-domain English word list with supplemental entries. The world map and metropolitan France outline use Natural Earth's 1:110m country data and the South Korea silhouette uses its 1:50m coastline. [English words](https://github.com/dwyl/english-words), [Natural Earth 1:110m countries](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/), [Natural Earth 1:50m countries](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/).

Use the speaker and music buttons in the bottom-right corner to control sound effects and Christmas music for the current tab. Sound effects start with your first interaction. The original waltz fades out for effects and pauses while a Spotify player is visible.

Ramyani’s clues draw on Cumberbatch’s credits, Pollock’s studio practice, the recording artists’ discographies, the original series listing, and Karnataka Tourism’s city guide. [Cumberbatch credits](https://www.conwayvangeldergrant.com/actors/benedict-cumberbatch/), [MoMA on Pollock](https://www.moma.org/collection/works/61034), [Recording Academy artist discographies](https://www.grammy.com/news/one-direction-solo-music-albums-songs-harry-styles-zayn-malik-niall-horan-liam-payne-louis-tomlinson/), [Crave series listing](https://www.crave.ca/en/series/heated-rivalry-59137), [Karnataka Tourism](https://karnatakatourism.org/en/destinations/bengaluru/).

The music and story clues draw on the artists' discographies, Netflix's series announcement, and Satyajit Ray's film archive. SRM's academic curriculum documents its motto. Tata Steel and East Singhbhum document the Jamshedpur clues. [BTS discography](https://bighitsmusic.com/bts/discography), [BTS profile](https://bighitsmusic.com/bts/profile), [TXT profile](https://bighitsmusic.com/txt/profile), [Hueningkai interview](https://magazine.weverse.io/article/view/43?artist=TOMORROWXTOGETHER&lang=en), [Anuv Jain's studio recording](https://www.youtube.com/watch?v=PJWemSzExXs), [Netflix series announcement](https://about.netflix.com/en/news/netflix-confirms-casting-for-korean-high-school-zombie-series-all-of-us-are-dead), [Satyajit Ray archive](https://satyajitray.org/joi-baba-felunath-the-elephant-god/), [SRM academic curriculum](https://webstor.srmist.edu.in/web_assets/downloads/2026/srmist-btech-mechanical-engineering-curriculum-2026.pdf), [Tata Steel city guide](https://www.tatasteel.com/media/7153/jamshedpur-brochure_revised_final.pdf), [East Singhbhum tourism](https://jamshedpur.nic.in/tourist-places-2/).

## Important privacy note

GitHub Pages publishes all site files publicly, including `public/memories/upasana/`. Solving a puzzle hides a picture in the interface but does **not** prevent visitors from obtaining the photo URLs. Do not upload private photos without permission. This site has no authentication.

## Testing status

Run `npm test` to validate both personalized calendars, the shared schedule, and photo mappings. The local production build generates the calendar and scene assets under the GitHub Pages base path.
