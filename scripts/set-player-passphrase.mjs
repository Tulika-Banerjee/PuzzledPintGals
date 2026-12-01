import { createClient } from '@supabase/supabase-js';
import { playerNames } from '../src/competition/standings.js';
import { isValidPlayerPassphrase } from '../src/competition/playerPassphrase.js';

async function setPlayerPassphrase() {
  const player = process.argv[2]?.toLowerCase();
  if (!Object.hasOwn(playerNames, player) || process.argv.length !== 3) {
    throw new Error(`Choose one player slug: ${Object.keys(playerNames).join(', ')}.`);
  }
  const { VITE_SUPABASE_URL, SUPABASE_SECRET_KEY, CALENDAR_PLAYER_PASSPHRASE } = process.env;
  if (!VITE_SUPABASE_URL || !SUPABASE_SECRET_KEY?.startsWith('sb_secret_')) {
    throw new Error('Set the Supabase project URL and secret key in your local environment.');
  }
  const url = new URL(VITE_SUPABASE_URL);
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Use the HTTPS project URL shown in the Supabase dashboard.');
  }
  if (!CALENDAR_PLAYER_PASSPHRASE || !isValidPlayerPassphrase(CALENDAR_PLAYER_PASSPHRASE)) {
    throw new Error('Use a private phrase of at least 12 characters and at most 72 UTF-8 bytes, with no spaces at either end.');
  }
  const admin = createClient(url.origin, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: profile, error: profileError } = await admin.from('profiles').select('id')
    .eq('player_slug', player).maybeSingle();
  if (profileError || !profile) throw new Error('Couldn’t find the player’s calendar account.');

  const { data: existing, error: userError } = await admin.auth.admin.getUserById(profile.id);
  if (userError || !existing.user?.email || existing.user.app_metadata?.pint_calendar_admin) {
    throw new Error('The calendar must be assigned to an existing player account with an email address.');
  }
  const { error } = await admin.auth.admin.updateUserById(profile.id, { password: CALENDAR_PLAYER_PASSPHRASE });
  if (error) throw new Error(`Couldn’t save the passphrase. ${error.message}`);
  console.log(`Passphrase set for ${playerNames[player]}. Text the prefix “${player}-” followed by the private phrase you entered.`);
}

setPlayerPassphrase().catch(error => {
  console.error(error instanceof Error ? error.message : 'Couldn’t set the passphrase.');
  process.exitCode = 1;
});
