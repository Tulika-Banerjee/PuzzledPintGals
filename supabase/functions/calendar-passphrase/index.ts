import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.120.0/cors';

const auth = { persistSession: false, autoRefreshToken: false };
const headers = { ...corsHeaders, 'Cache-Control': 'no-store' };
const invalid = () => Response.json({ error: 'invalid_passphrase' }, { status: 401, headers });
const unavailable = () => Response.json({ error: 'sign_in_unavailable' }, { status: 503, headers });

function defaultKey(kind: 'PUBLISHABLE' | 'SECRET', legacy: string) {
  const keys = JSON.parse(Deno.env.get(`SUPABASE_${kind}_KEYS`) || '{}');
  return keys.default || Deno.env.get(legacy);
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return new Response(null, { status: 405, headers });

  let input;
  try { input = await request.json(); } catch { return invalid(); }
  const { player, passphrase } = input ?? {};
  if (typeof player !== 'string' || !/^(upasana|ramyani|priya|savani|shreya)$/.test(player)
    || typeof passphrase !== 'string' || passphrase.trim() !== passphrase || passphrase.length < 12
    || new TextEncoder().encode(passphrase).length > 72) return invalid();

  try {
    const url = Deno.env.get('SUPABASE_URL');
    const publishableKey = defaultKey('PUBLISHABLE', 'SUPABASE_ANON_KEY');
    const secretKey = defaultKey('SECRET', 'SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !publishableKey || !secretKey) return unavailable();

    const admin = createClient(url, secretKey, { auth });
    const { data: profile, error: profileError } = await admin.from('profiles').select('id')
      .eq('player_slug', player).maybeSingle();
    if (profileError) return unavailable();
    if (!profile) return invalid();

    const { data: existing, error: userError } = await admin.auth.admin.getUserById(profile.id);
    if (userError) return userError.status === 404 ? invalid() : unavailable();
    if (!existing.user?.email || existing.user.app_metadata?.pint_calendar_admin) return invalid();

    // Supabase Auth verifies the password and applies its token endpoint rate limit.
    const client = createClient(url, publishableKey, { auth });
    const { data, error } = await client.auth.signInWithPassword({ email: existing.user.email, password: passphrase });
    if (error?.status === 429) return Response.json({ error: 'rate_limited' }, { status: 429, headers });
    if (error && (!error.status || error.status >= 500)) return unavailable();
    if (error || !data.session || data.user?.id !== profile.id) return invalid();

    const { access_token, refresh_token } = data.session;
    return Response.json({ access_token, refresh_token }, { headers });
  } catch {
    return unavailable();
  }
});
