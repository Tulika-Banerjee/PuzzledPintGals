import { createClient } from '@supabase/supabase-js';
import { ADMIN_EMAIL, isAdminPasscode } from '../src/competition/adminAccount.js';

async function createCalendarAdmin() {
  const { VITE_SUPABASE_URL, SUPABASE_SECRET_KEY, CALENDAR_ADMIN_PASSCODE } = process.env;
  if (!VITE_SUPABASE_URL || !SUPABASE_SECRET_KEY?.startsWith('sb_secret_')) {
    throw new Error('Set the project URL and its Supabase secret key in your local environment.');
  }
  const url = new URL(VITE_SUPABASE_URL);
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Use the HTTPS project URL shown in the Supabase dashboard.');
  }
  if (!CALENDAR_ADMIN_PASSCODE || CALENDAR_ADMIN_PASSCODE !== CALENDAR_ADMIN_PASSCODE.trim()
    || !isAdminPasscode(CALENDAR_ADMIN_PASSCODE)) {
    throw new Error('Enter a passcode of 8 to 31 characters with no surrounding spaces.');
  }
  const client = createClient(url.origin, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await client.auth.admin.createUser({
    email: ADMIN_EMAIL,
    password: CALENDAR_ADMIN_PASSCODE,
    email_confirm: true,
    app_metadata: { pint_calendar_admin: true },
  });
  if (error) throw new Error(`Couldn’t create the admin account. ${error.message}`);
  console.log('Admin account created. Enter your passcode in the calendar code field.');
}

createCalendarAdmin().catch(error => {
  console.error(error instanceof Error ? error.message : 'Couldn’t create the admin account.');
  process.exitCode = 1;
});
