import { playerNames } from './standings.js';

export function parsePlayerPassphrase(code) {
  const split = code.indexOf('-');
  if (split < 0) return null;
  const player = code.slice(0, split).toLowerCase();
  if (!Object.hasOwn(playerNames, player)) return null;
  return { player, passphrase: code.slice(split + 1) };
}

export function isValidPlayerPassphrase(passphrase) {
  return passphrase.trim() === passphrase && passphrase.length >= 12
    && new TextEncoder().encode(passphrase).length <= 72;
}

export async function signInWithPlayerPassphrase(client, credentials) {
  const { data, error } = await client.functions.invoke('calendar-passphrase', { body: credentials });
  if (error) {
    if (error.context?.status === 429) return { error: { status: 429 } };
    const detail = await error.context?.json?.().catch(() => null);
    return { error: { status: detail?.error === 'invalid_passphrase' ? 401 : 503 } };
  }
  if (!data?.access_token || !data.refresh_token) return { error: { status: 503 } };
  return client.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
}
