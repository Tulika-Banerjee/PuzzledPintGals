import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

function configuredClient() {
  if (!url || !key?.startsWith('sb_publishable_')) return null;
  try { return createClient(url, key); } catch { return null; }
}
export const competitionClient = configuredClient();
