import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ADMIN_EMAIL, isAdminPasscode } from '../competition/adminAccount';
import { isValidPlayerPassphrase, parsePlayerPassphrase, signInWithPlayerPassphrase } from '../competition/playerPassphrase';
import EntryGlassButton from './EntryGlassButton';

export function StaticAtlanta({phase, onReady}) {
  useEffect(()=>{onReady(false);},[onReady]);
  return (
    <div className="atlanta-static" aria-hidden="true">
      {(phase==='globe'||phase==='entering')&&(
        <div className="static-globe">
          <span>❄</span>
        </div>
      )}
    </div>
  );
}

export function Entry({phase, ready, onEnter}) {
  return (
    <main className="atlanta-opening" aria-label="Atlanta snow globe">
      {phase==='globe' && <EntryGlassButton ready={ready} onEnter={onEnter}/>}
      {phase==='entering'&&<p className="visually-hidden" role="status">Entering Atlanta</p>}
    </main>
  );
}

function LocalCalendarForm({friends, onChoose}) {
  const [name,setName]=useState('');
  const [error,setError]=useState(false);

  function submit(event){
    event.preventDefault();
    const slug=name.trim().toLowerCase();
    if(friends.includes(slug))onChoose(slug);
    else setError(true);
  }

  return (
    <form className="atlanta-entry-form" onSubmit={submit}>
      <label htmlFor="friend-input">Your first name</label>
      <div className="atlanta-entry-row">
        <input id="friend-input" placeholder="Enter your name" value={name} autoComplete="off"
          autoCapitalize="words" aria-invalid={error} aria-describedby={error?'friend-error':undefined}
          onChange={event=>{setName(event.target.value);setError(false);}}/>
        <button type="submit">Open My Calendar <ArrowUpRight size={16} aria-hidden="true"/></button>
      </div>
      {error&&<p className="atlanta-form-error" id="friend-error" role="alert">Try Upasana, Savani, Ramyani, Shreya, or Priya.</p>}
    </form>
  );
}

function CalendarCodeForm({ account }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const token = code.trim();
    const playerPassphrase = parsePlayerPassphrase(token);
    const adminPasscode = !playerPassphrase && isAdminPasscode(token);
    if (playerPassphrase && !isValidPlayerPassphrase(playerPassphrase.passphrase)) {
      setMessage('Enter the full calendar passphrase from your text.');
      return;
    }
    if (!playerPassphrase && !adminPasscode && !/^[A-Za-z0-9_-]{32,256}$/.test(token)) {
      setMessage('Paste the full calendar code from your text.');
      return;
    }
    if (!navigator.onLine) {
      setMessage('Connect to the internet to use your calendar code.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      let result;
      if (playerPassphrase) result = await signInWithPlayerPassphrase(account.client, playerPassphrase);
      else if (adminPasscode) result = await account.client.auth.signInWithPassword({ email: ADMIN_EMAIL, password: token });
      else result = await account.client.auth.verifyOtp({ token_hash: token, type: 'email' });
      const { error } = result;
      if (!error) setCode('');
      else if (error.status === 429) {
        setMessage('Too many attempts. Wait a moment before trying again.');
      } else if (error.code === 'otp_expired' || [400, 401, 403].includes(error.status)) {
        setMessage(playerPassphrase ? 'That passphrase didn’t match. Check the spelling and capitalization.'
          : adminPasscode ? 'That code is invalid.' : 'That code is invalid, expired, or already used. Ask for a fresh code.');
      } else setMessage('Sign-in is unavailable right now. Try again shortly.');
    } catch {
      setMessage('Sign-in is unavailable right now. Try again shortly.');
    } finally {
      setBusy(false);
    }
  }

  async function useAnotherCode() {
    setMessage('');
    const { error } = await account.client.auth.signOut({ scope: 'local' });
    if (error) setMessage('Couldn’t switch accounts. Try again when connected.');
  }

  if (account.status === 'loading' || account.status === 'ready' || account.status === 'admin') {
    return <p className="atlanta-form-error" role="status">Opening your calendar…</p>;
  }
  if (account.status === 'profile-error' || account.status === 'unassigned') {
    return <div className="atlanta-entry-form">
      <p className="atlanta-form-error" role="status">{account.status === 'unassigned'
        ? 'Your account needs a calendar assignment. Ask the calendar creator to link it.'
        : 'Your calendar couldn’t load. Check your connection and try again.'}</p>
      <div className="atlanta-entry-row">
        {account.status === 'profile-error' && <button type="button" onClick={account.retryProfile}>Try again</button>}
        <button type="button" onClick={useAnotherCode}>Use another code</button>
      </div>
      {message && <p className="atlanta-form-error" role="alert">{message}</p>}
    </div>;
  }
  return (
    <form className="atlanta-entry-form" onSubmit={submit}>
      <label htmlFor="calendar-code">Your calendar code</label>
      <div className="atlanta-entry-row">
        <input id="calendar-code" type="password" placeholder="Paste your code" value={code}
          autoComplete="off" autoCapitalize="none" spellCheck={false} required maxLength={256}
          aria-invalid={Boolean(message)} aria-describedby={message ? 'calendar-code-message' : undefined}
          onChange={event => { setCode(event.target.value); setMessage(''); }}/>
        <button type="submit" disabled={busy}>
          {busy ? 'Opening…' : 'Open My Calendar'} <ArrowUpRight size={16} aria-hidden="true"/>
        </button>
      </div>
      {message && <p className="atlanta-form-error" id="calendar-code-message" role="alert">{message}</p>}
    </form>
  );
}

export function WelcomeOverlay({account, friends, onChoose}) {
  const heading=useRef(null);
  useEffect(()=>{heading.current?.focus({preventScroll:true});},[]);
  return (
    <main className="atlanta-welcome">
      <div className="atlanta-welcome-copy">
        <h1 ref={heading} tabIndex={-1}>Puzzled Pint Gals</h1>
        <p className="atlanta-subtitle">Advent Calendar</p>
        <p className="atlanta-description">24 days of puzzles, memories, and a little Christmas magic.</p>
        {account.client ? <CalendarCodeForm account={account}/> : <LocalCalendarForm friends={friends} onChoose={onChoose}/>}
      </div>
    </main>
  );
}
