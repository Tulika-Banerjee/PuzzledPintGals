import { createClient } from '@supabase/supabase-js';
import { playerNames } from '../src/competition/standings.js';

async function createCalendarCode() {
  const slug = process.argv[2]?.toLowerCase();
  if (!Object.hasOwn(playerNames, slug) || process.argv.length !== 3) {
    throw new Error(`Choose one player slug: ${Object.keys(playerNames).join(', ')}.`);
  }

  const { VITE_SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!VITE_SUPABASE_URL || !SUPABASE_SECRET_KEY?.startsWith('sb_secret_')) {
    throw new Error('Set the project URL and its Supabase secret key in your local environment.');
  }
  const url = new URL(VITE_SUPABASE_URL);
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Use the HTTPS project URL shown in the Supabase dashboard.');
  }

  const admin = createClient(url.origin, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: profile, error: profileError } = await admin.from('profiles').select('id')
    .eq('player_slug', slug).maybeSingle();
  if (profileError || !profile) throw new Error('Couldn’t load the player’s profile. Check its assignment and the project credentials.');

  const { data: userData, error: userError } = await admin.auth.admin.getUserById(profile.id);
  if (userError || !userData.user?.email) throw new Error('The assigned Supabase account needs an email address.');

  const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email: userData.user.email });
  if (error || data?.user?.id !== profile.id || !data.properties?.hashed_token) {
    throw new Error('Couldn’t generate a calendar code for the assigned account.');
  }
  process.stdout.write(data.properties.hashed_token + '\n');
}

createCalendarCode().catch(error => {
  console.error(error instanceof Error ? error.message : 'Couldn’t generate the calendar code.');
  process.exitCode = 1;
});
