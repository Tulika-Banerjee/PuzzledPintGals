import { useCallback, useEffect, useRef, useState } from 'react';
import { competitionClient as client } from './client';

const PREFIX = 'pint:pending-result:';
const OUTBOX_EVENT = 'pint:outbox';
const pendingKey = result => `${PREFIX}${result.friend}:${result.day}`;

function readResults(friend) {
  try {
    return Object.keys(localStorage).filter(key => key.startsWith(`${PREFIX}${friend}:`)).flatMap(key => {
      try { const result = JSON.parse(localStorage.getItem(key)); return result ? [result] : []; }
      catch { return []; }
    });
  } catch { return []; }
}

function persist(result) {
  try { localStorage.setItem(pendingKey(result), JSON.stringify(result)); }
  catch { /* Keep in-memory results for an immediate retry if storage is blocked. */ }
}

function discard(result) {
  try { localStorage.removeItem(pendingKey(result)); } catch {}
  window.dispatchEvent(new Event(OUTBOX_EVENT));
}

export function useCompetition({ friend, testing, iframe, open, profile }) {
  const [online, setOnline] = useState(navigator.onLine);
  const [pending, setPending] = useState(0);
  const [syncError, setSyncError] = useState('');
  const [board, setBoard] = useState(null);
  const [boardError, setBoardError] = useState(false);
  const [realtime, setRealtime] = useState(false);
  const pendingMemory = useRef(new Map());
  const syncing = useRef(false);
  const activePuzzle = useRef(null);
  const starts = useRef(new Map());
  const boardRequest = useRef(0);
  const account = useRef(null);
  account.current = profile;
  const viewerKey = profile?.id ?? (testing ? 'calendar-admin' : null);
  const viewer = useRef(null);
  viewer.current = viewerKey;

  const begin = useCallback((player, day) => {
    const key = `${player.id}:${day}`;
    if (!starts.current.has(key)) {
      const request = client.rpc('begin_puzzle', { p_day: day }).then(({ error }) => {
        if (error) starts.current.delete(key);
      }).catch(() => starts.current.delete(key));
      starts.current.set(key, request);
    }
  }, []);

  const resultsFor = useCallback(slug => {
    const rows = new Map(readResults(slug).map(result => [pendingKey(result), result]));
    for (const [key, result] of pendingMemory.current) if (result.friend === slug && !rows.has(key)) rows.set(key, result);
    return [...rows.values()];
  }, []);

  const sync = useCallback(async () => {
    const player = account.current;
    if (!client || !player || testing || !navigator.onLine || syncing.current) return;
    syncing.current = true;
    let issue = '';
    try {
      for (const result of resultsFor(player.player_slug)) {
        if (account.current?.id !== player.id) break;
        if (result.userId && result.userId !== player.id) {
          issue = 'A pending result belongs to a different account.';
          continue;
        }
        const bound = { ...result, userId: player.id };
        persist(bound);
        pendingMemory.current.set(pendingKey(bound), bound);
        await starts.current.get(`${player.id}:${bound.day}`);
        if (account.current?.id !== player.id) break;
        const { data, error } = await client.rpc('submit_puzzle_result', {
          p_user_id: player.id, p_day: bound.day, p_version: bound.version, p_hints: bound.hints, p_mistakes: bound.mistakes,
          p_attempts: bound.attempts, p_elapsed_ms: bound.elapsedMs, p_offline: bound.offline,
        });
        if (error) {
          issue = error.code === '22023' ? 'A result is waiting for an eligible competition date or valid scoring data.'
            : 'A result is still pending. Retry when the connection is available.';
          continue;
        }
        if (data?.result?.user_id !== player.id) {
          issue = 'The score has not been confirmed for this account.';
          continue;
        }
        pendingMemory.current.delete(pendingKey(bound));
        discard(bound);
        window.dispatchEvent(new CustomEvent('pint-score-confirmed', { detail: { friend: bound.friend, result: data.result } }));
      }
      setSyncError(issue);
    } catch { setSyncError('A result is still pending. Try again when online.'); }
    finally { syncing.current = false; setPending(resultsFor(friend).length); }
  }, [friend, resultsFor, testing]);

  const refresh = useCallback(async () => {
    const signedInViewer = viewer.current;
    if (!client || !signedInViewer || !navigator.onLine) return;
    const request = ++boardRequest.current;
    try {
      const { data, error } = await client.rpc('get_leaderboard');
      if (request !== boardRequest.current || viewer.current !== signedInViewer) return;
      if (error || !Array.isArray(data?.players)) { setBoardError(true); return; }
      setBoardError(false);
      setBoard(data);
    } catch { if (request === boardRequest.current) setBoardError(true); }
  }, []);

  useEffect(() => {
    activePuzzle.current = null;
    function message(event) {
      if (event.origin !== location.origin || event.source !== iframe.current?.contentWindow) return;
      const entry = event.data;
      if (!entry || entry.testing !== false || testing || entry.friend !== friend) return;
      if (entry.type === 'pint-score-start') {
        activePuzzle.current = entry.day;
        if (account.current?.player_slug === friend && navigator.onLine) begin(account.current, entry.day);
      } else if (entry.type === 'pint-score-end') activePuzzle.current = null;
      else if (entry.type === 'pint-score-queued' && entry.result?.status === 'completed'
        && entry.result.friend === friend && entry.result.day === entry.day) {
        const result = entry.result;
        const key = pendingKey(result);
        if (!pendingMemory.current.has(key) && !readResults(friend).some(row => pendingKey(row) === key)) {
          pendingMemory.current.set(key, result);
        }
        setPending(resultsFor(friend).length);
        sync();
      }
    }
    addEventListener('message', message);
    return () => removeEventListener('message', message);
  }, [friend, iframe, testing, sync, resultsFor, begin]);

  useEffect(() => {
    const update = () => { setPending(testing ? 0 : resultsFor(friend).length); };
    const change = () => { setOnline(navigator.onLine); update(); if (navigator.onLine) sync(); };
    const refetch = () => { if (open) refresh(); };
    const confirmed = () => { update(); refetch(); };
    change();
    addEventListener('online', change);
    addEventListener('offline', change);
    addEventListener('storage', update);
    addEventListener(OUTBOX_EVENT, update);
    addEventListener('pint-score-confirmed', confirmed);
    addEventListener('pint-city-bonus-confirmed', refetch);
    addEventListener('focus', refetch);
    const retry = setInterval(() => { sync(); refetch(); }, 30_000);
    return () => {
      clearInterval(retry);
      removeEventListener('online', change);
      removeEventListener('offline', change);
      removeEventListener('storage', update);
      removeEventListener(OUTBOX_EVENT, update);
      removeEventListener('pint-score-confirmed', confirmed);
      removeEventListener('pint-city-bonus-confirmed', refetch);
      removeEventListener('focus', refetch);
    };
  }, [friend, open, testing, refresh, resultsFor, sync, profile]);

  useEffect(() => {
    setBoard(null);
    setRealtime(false);
    setBoardError(false);
  }, [viewerKey]);
  useEffect(() => {
    if (!client || !viewerKey || !online) return;
    if (!testing && profile?.player_slug === friend && activePuzzle.current !== null) begin(profile, activePuzzle.current);
    if (!open) return;
    refresh();
    const channel = client.channel('pint-scoreboard').on('postgres_changes', {
      event: 'UPDATE', schema: 'public', table: 'scoreboard_updates', filter: 'id=eq.1',
    }, refresh).subscribe(state => setRealtime(state === 'SUBSCRIBED'));
    return () => { boardRequest.current++; setRealtime(false); client.removeChannel(channel); };
  }, [viewerKey, profile, friend, testing, online, open, refresh, begin]);

  return { online, pending, syncError, board, boardError, realtime, refresh, sync };
}
