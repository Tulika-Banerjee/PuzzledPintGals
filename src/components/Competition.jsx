import React, { useState, useSyncExternalStore } from 'react';
import PintScoreboard from './PintScoreboard';
import { useCompetition } from '../competition/useCompetition';

const sidebarViewport = window.matchMedia('(min-width: 1000px)');

function subscribeSidebar(listener) {
  sidebarViewport.addEventListener('change', listener);
  return () => sidebarViewport.removeEventListener('change', listener);
}

function boardStatus(state, testing, client) {
  if (!client) return 'Shared scores are awaiting setup.';
  if (!state.online) return state.board ? 'Offline · Last loaded standings' : 'Shared scores are offline.';
  if (state.boardError) return 'Shared scores couldn’t refresh.';
  if (!state.board) return 'Loading standings…';
  return testing ? 'Live scores · Read-only in testing mode' : '';
}

export default function Competition({ friend, testing, iframe, account }) {
  const [openPreference, setOpenPreference] = useState(null);
  const [signOutError, setSignOutError] = useState(false);
  const isDesktop = useSyncExternalStore(subscribeSidebar, () => sidebarViewport.matches);
  const expanded = openPreference ?? isDesktop;
  const { client, profile } = account;
  const state = useCompetition({ friend, testing, iframe, profile, open: expanded });

  async function signOut() {
    setSignOutError(false);
    try {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) setSignOutError(true);
    } catch {
      setSignOutError(true);
    }
  }

  return (
    <PintScoreboard key={friend} friend={friend} board={state.board}
      expanded={expanded} onToggle={() => setOpenPreference(!expanded)}
      status={boardStatus(state, testing, client)}>
      {!testing && <>
        {state.pending > 0 && <p className="pint-scoreboard-status" role="status">
          {state.pending} {state.pending === 1 ? 'result' : 'results'} pending on this device.
        </p>}
        {state.syncError && <p className="pint-scoreboard-status" role="status">{state.syncError}</p>}
        {profile && <details className="pint-scoreboard-settings">
          <summary>Board settings</summary>
          <p>Signed in as {profile.display_name}</p>
          {state.online && state.realtime && <p>Live updates connected</p>}
          <div className="pint-scoreboard-actions">
            <button type="button" disabled={!state.online} onClick={async () => {
              await state.sync();
              state.refresh();
            }}>Refresh scores</button>
            <button type="button" onClick={signOut}>Sign out</button>
          </div>
          {signOutError && <p role="alert">Couldn’t sign out. Try again when connected.</p>}
        </details>}
      </>}
    </PintScoreboard>
  );
}
