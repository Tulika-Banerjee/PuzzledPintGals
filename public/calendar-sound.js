export function calendarCue(cue) {
  const host = window.frameElement?.ownerDocument.defaultView;
  // Run in the same click handler so the host can start audio on the first gesture.
  if (host) host.dispatchEvent(new host.CustomEvent('pint-audio', { detail: cue }));
}

export function unlockCalendarAudio() {
  const host=window.frameElement?.ownerDocument.defaultView;
  if (host) host.dispatchEvent(new host.Event('pint-audio-unlock'));
}
