# Set up shared Advent scores

The calendar runs on GitHub Pages. Supabase handles the shared Pint Board and player accounts. Each December puzzle is worth up to 100 points on the board, for a season maximum of 2,400. The personal mug above the dates tracks difficulty pints earned in that browser.

## 1. Create the project and configure Vite

1. Create a project in the [Supabase dashboard](https://supabase.com/dashboard). Save the database password in your password manager.
2. In the project’s **Connect** dialog, copy the project URL. Under **Settings → API Keys**, select the **Publishable and secret API keys** tab and copy the `sb_publishable_…` key. [Supabase API key guide](https://supabase.com/docs/guides/getting-started/api-keys)
3. From the repository, copy `.env.example` to `.env.local`. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` with the two public values. Keep database passwords and secret/service-role keys outside Vite and frontend files.
4. Use Node.js 22 or later. Run `npm install` and `npm run dev`. Restart Vite after changes to `.env.local`.

## 2. Apply the migration

- **CLI workflow.** Sign into the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started). Run `supabase init` from the repository root if there is no `supabase/config.toml`. Then run `supabase link --project-ref YOUR_PROJECT_REF` and `supabase db push` against the intended project. Check the project reference and migration before confirming the database change.
- **Dashboard workflow.** Open **SQL Editor** and run the files in `supabase/migrations` in numeric order. If the player codes and board already work, apply only `202611300003_calendar_admin.sql`. The dashboard option runs the SQL without recording CLI migration history entries.

The migration enables RLS and grants read access to a player’s own profile and detailed results. It exposes `begin_puzzle`, `submit_puzzle_result`, and `get_leaderboard` to authenticated users with mapped profiles. `submit_puzzle_result` calculates points in Postgres and writes at most one result per authenticated user per day. The migration publishes only an update counter through Realtime. It uses restricted database functions, so there are zero Edge Functions to configure or deploy. [Database functions](https://supabase.com/docs/guides/database/functions) · [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Realtime database changes](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes)

## 3. Assign the five calendars

1. In **Authentication → URL Configuration**, set the site URL to `https://tulika-banerjee.github.io/PuzzledPintGals/`. Add that exact URL and the exact local `http://localhost:<port>/PuzzledPintGals/` URL you use to the redirect allowlist. The pasted code is verified on the page. [Redirect URL settings](https://supabase.com/docs/guides/auth/redirect-urls)
2. Enable the **Email** provider and turn off public sign-ups. The welcome screen accepts codes you generate and text yourself. This flow needs no SMTP service or email template changes. [Supabase code generation](https://supabase.com/docs/reference/javascript/auth-admin-generatelink)
3. In **Authentication → Users**, create one confirmed user account for each approved email using **Create new user**. Copy each user’s UUID. The assigned email stays in Supabase and friends enter only the calendar code.
4. In **SQL Editor**, run the following once after replacing each placeholder with its corresponding UUID. Enter each friend’s mapping carefully. Players cannot assign or change these mappings from the site.

```sql
insert into public.profiles (id, display_name, player_slug) values
  ('UPASANA_USER_UUID'::uuid, 'Upasana', 'upasana'),
  ('RAMYANI_USER_UUID'::uuid, 'Ramyani', 'ramyani'),
  ('PRIYA_USER_UUID'::uuid, 'Priya', 'priya'),
  ('SAVANI_USER_UUID'::uuid, 'Savani', 'savani'),
  ('SHREYA_USER_UUID'::uuid, 'Shreya', 'shreya');
```

## 4. Generate and text a calendar code

Run the following in your local terminal from the project directory after setting up `.env.local`. Paste the project’s `sb_secret_…` key at the hidden prompt. Replace `upasana` with whichever calendar you want to open.

```sh
printf 'Supabase secret key: '
IFS= read -rs SUPABASE_SECRET_KEY
printf '\n'
SUPABASE_SECRET_KEY="$SUPABASE_SECRET_KEY" node --env-file=.env.local scripts/create-calendar-code.mjs upasana
unset SUPABASE_SECRET_KEY
```

Text the long code printed by the script privately to that friend. They can open Puzzled Pint Gals, choose **Enter the Magic**, and paste the code under **Your calendar code**. Supabase verifies the one-time code and the site opens their assigned calendar with the Pint Board already signed in. Generate it when they’re ready. Supabase codes expire after one hour by default, and a fresh code is needed for a new session. [Code verification](https://supabase.com/docs/reference/javascript/auth-verifyotp) · [Code expiration](https://supabase.com/docs/guides/auth/auth-email-passwordless)

The dashboard secret key is for code generation in your terminal. Send only the code printed by the script.

## 5. Create the calendar admin account

After applying `202611300003_calendar_admin.sql`, run this once from the project directory. Enter your Supabase secret key and your chosen admin passcode at the two hidden prompts. The script creates a separate, confirmed account without sending email. [Supabase admin account creation](https://supabase.com/docs/reference/javascript/auth-admin-createuser)

```sh
printf 'Supabase secret key: '
IFS= read -rs SUPABASE_SECRET_KEY
printf '\nCalendar admin passcode: '
IFS= read -rs CALENDAR_ADMIN_PASSCODE
printf '\n'
SUPABASE_SECRET_KEY="$SUPABASE_SECRET_KEY" CALENDAR_ADMIN_PASSCODE="$CALENDAR_ADMIN_PASSCODE" \
  node --env-file=.env.local scripts/create-calendar-admin.mjs
unset SUPABASE_SECRET_KEY CALENDAR_ADMIN_PASSCODE
```

Paste the admin passcode in **Your calendar code**. Testing mode opens all 24 dates and lets you switch calendars, preview the photos, and save tile layouts and gallery captions. Saved edits appear for the corresponding player. The Pint Board shows live standings. Test completions, reset controls, local scores, and drawings stay in the testing copy on that browser. Choose **Exit testing mode** to sign out. If you’re signed in as a player, use **The Pint Board → Board settings → Sign out** before entering the admin passcode.

## 6. Preview and test

- Open the local site and paste a code when prompted. Check that it opens the assigned calendar, then expand **Board settings** in **The Pint Board** to verify the signed-in player. The **Overall**, **Daily**, and **Stats** views are in the same panel.
- Sign in with the admin passcode to test any date. Add `?greetingDate=2026-12-02` before the hash to preview a specific day’s greeting while signed in as admin.
- To verify official scoring, use the normal `#upasana` route with Upasana’s verified account on an open December puzzle. The server uses Eastern dates. A result submitted before its Eastern unlock stays queued until eligible.
- Solve one puzzle. The reveal shows a local estimate while submission is pending and updates to the official score if confirmation arrives while the recap is open. Confirm the date appears once in the Daily tab. Refresh or reopen the puzzle to check that the stored result is stable.
- With a second signed-in player on a separate browser or device, open the leaderboard. Confirm both players see the result. If Realtime is unavailable, use **Refresh scores** or leave the board open for the periodic refresh.
- To test offline behavior, start a fresh normal-route puzzle, disconnect, solve it where the game’s data is available, and reconnect. The result should be labeled pending until acknowledged. Official offline results receive accuracy points only.
- `npm test` runs the JavaScript and local PostgreSQL migration checks. Its database tests simulate roles, dates and the Auth UID while exercising the actual RPCs. Use a nonproduction Supabase project to verify real code redemption, Realtime, and cross-device sync end to end.

## 7. Enable the hosted leaderboard when ready

In the GitHub repository’s **Settings → Secrets and variables → Actions → Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` with the two public values. The Pages build reads them from repository variables and preserves `/PuzzledPintGals/`. When these values are absent, the calendar keeps its original name entry for disconnected previews. Bundled photos and puzzle files on GitHub Pages are public assets.

## Set up reusable calendar passphrases

1. In the Supabase project, open **Edge Functions → Deploy a new function → Via Editor**. Name it `calendar-passphrase`, replace the editor contents with [`index.ts`](supabase/functions/calendar-passphrase/index.ts), and deploy it. In the function’s settings, turn off the built-in **Verify JWT** setting so a signed-out visitor can enter a passphrase. The function signs the player in through Supabase Auth. [Deploy from the Dashboard](https://supabase.com/docs/guides/functions/quickstart-dashboard) · [Function authentication](https://supabase.com/docs/guides/functions/auth-headers)
2. Choose a different private phrase for each friend. Each phrase must have at least 12 characters, fit within 72 UTF-8 bytes, and have no spaces at either end. Run this block from the project folder, replacing `priya` with the friend’s slug each time.

   ```zsh
   (
     printf 'Supabase secret key: '
     IFS= read -rs SUPABASE_SECRET_KEY
     printf '\nPrivate player phrase: '
     IFS= read -rs CALENDAR_PLAYER_PASSPHRASE
     printf '\n'
     SUPABASE_SECRET_KEY="$SUPABASE_SECRET_KEY" \
     CALENDAR_PLAYER_PASSPHRASE="$CALENDAR_PLAYER_PASSPHRASE" \
       node --env-file=.env.local scripts/set-player-passphrase.mjs priya
   )
   ```

3. Text that friend the complete code, which consists of her lowercase name, a hyphen, and the private phrase you entered. For Priya, it starts with `priya-`. She pastes the whole code into **Your calendar code**. The private phrase is case-sensitive and can be reused after sign-out. Run the same script with a new phrase to change it. The original one-time calendar codes still work.
4. Test the passphrase on the local site in a signed-out browser, then push `main` to deploy the site changes.

## Scoring and retries

The browser records time from the first meaningful puzzle interaction and pauses on puzzle exit or when the tab is hidden. Progress checkpoints preserve accumulated time. Hints cost 8 points and qualifying wrong submissions cost 4. Accepted exploratory guesses use their format’s efficiency rule instead of a separate mistake penalty. `public/puzzles/competition-scoring.js` describes all 24 formats and their benchmarks. Successful totals combine up to 70 accuracy and 30 speed points. First credits and restored clues are free unless a player explicitly requests an additional clue.

The server validates the mapped identity, date, scoring version and bounded counters, then calculates the official score using its versioned rule rows. An online server start record and plausible elapsed time are required for speed credit. Offline or unverified timing receives zero speed points. The browser owns the timer and puzzle interactions, so these checks support a friendly competition. Someone inspecting or modifying the client can still fabricate activity or inspect answers. Stronger resistance would require trusted solution validation and a redesign of puzzle delivery.

Only the first successful official result persists. A replay or repeated submission returns that original result. Existing game retries and rewards remain available. Unsolved or exhausted attempts earn zero until a successful solve. Existing unlocks remain local and carry no retroactive official points, because they have no reliable scoring history. New queued results sync when the corresponding account is signed in and online. The queue lives in the browser until confirmation, so keep that browser’s site data while results are pending.

## Reset and troubleshoot

- **Testing reset.** The calendar’s reset controls affect the testing copy of progress. Test scores and drawings stay in testing mode.
- **Official reset.** Use an administrative SQL session in a separate test project. To discard a specific official test, first review the row by `user_id` and `puzzle_day`. Delete only that reviewed row and its matching `competition_private.puzzle_sessions` row, then increment `public.scoreboard_updates.revision` for `id = 1` in the same transaction. Clear a matching pending normal-route result on the test device only after confirming it is disposable. Ordinary players have no reset permission.
- **Awaiting setup.** Check `.env.local` or the GitHub Actions variables, then restart or rebuild. Both values must refer to the same project.
- **Player assignment required.** Check that the verified account’s Auth UUID matches `public.profiles.id` and maps to one of the five slugs.
- **Invalid, expired, or used code.** Generate a fresh code and send it privately. Confirm that the app and the code-generation command both point to the same Supabase project.
- **Pending keeps appearing.** Confirm the account mapping, the open Eastern date, and that the schema is installed in the same project as the public key. Return online and use **Refresh scores**. A pending result tied to an account will only be submitted by that account.
- **Live updates disconnected.** Confirm `scoreboard_updates` belongs to the `supabase_realtime` publication. The board can still refresh directly.
