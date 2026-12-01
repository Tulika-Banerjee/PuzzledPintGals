import { useEffect, useState } from 'react';
import { competitionClient as client } from './client';

export function usePlayerAccount() {
  const [session, setSession] = useState(undefined);
  const [lookup, setLookup] = useState(null);
  const [retry, setRetry] = useState(0);
  const admin = session?.user.app_metadata?.pint_calendar_admin === true;
  const userId = admin ? null : session?.user.id;

  useEffect(() => {
    if (!client) return;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!client || !userId) {
      setLookup(null);
      return;
    }
    let request;
    async function loadProfile() {
      request?.abort();
      const controller = new AbortController();
      const { signal } = controller;
      // Keep an already loaded profile if the connection drops during a refresh.
      request = controller;
      try {
        const { data, error } = await client.from('profiles').select('id, player_slug, display_name')
          .eq('id', userId).abortSignal(signal).maybeSingle();
        if (signal.aborted) return;
        if (error) throw error;
        setLookup({ userId, profile: data, failed: false });
      } catch {
        if (!signal.aborted) setLookup(current => current?.userId === userId && current.profile
          ? current : { userId, profile: null, failed: true });
      }
    }
    loadProfile();
    window.addEventListener('online', loadProfile);
    return () => {
      request?.abort();
      window.removeEventListener('online', loadProfile);
    };
  }, [userId, retry]);

  const result = userId && lookup?.userId === userId ? lookup : null;
  let status = 'loading';
  if (!client) status = 'unconfigured';
  else if (session === null) status = 'signed-out';
  else if (admin) status = 'admin';
  else if (result) status = result.failed ? 'profile-error' : result.profile ? 'ready' : 'unassigned';

  return { client, status, admin, profile: result?.profile ?? null, retryProfile: () => setRetry(value => value + 1) };
}
