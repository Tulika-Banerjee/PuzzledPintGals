const mediaPermissions = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';

function loadSpotifyEmbedAPI(host) {
  const view = host.defaultView;
  // The reveal lives in the host document even when the calendar iframe changes.
  return view.pintSpotifyEmbedAPI ??= new Promise((resolve, reject) => {
    const script = host.createElement('script');
    script.src = 'https://open.spotify.com/embed/iframe-api/v1';
    script.async = true;
    view.onSpotifyIframeApiReady = resolve;
    script.onerror = () => {
      script.remove();
      delete view.pintSpotifyEmbedAPI;
      reject(new Error('Spotify embed script unavailable'));
    };
    host.head.append(script);
  });
}

export function mountSongRevealPlayer(container, track, onPlayback) {
  const host = container.ownerDocument;
  const slot = host.createElement('div');
  container.append(slot);
  let controller;
  let active = true;
  let started = false;
  loadSpotifyEmbedAPI(host).then(api => {
    if (!active) return;
    api.createController(slot, { uri: 'spotify:track:' + track, width: '100%', height: 152 }, player => {
      if (!active) { player.destroy(); return; }
      controller = player;
      player.addListener('ready', () => { if (active) player.play(); });
      player.addListener('playback_update', ({ data }) => {
        if (!active || started || data.isPaused || data.isBuffering || data.position <= 0) return;
        started = true;
        onPlayback();
      });
    });
  }).catch(() => {
    if (!active) return;
    const frame = host.createElement('iframe');
    frame.title = 'Spotify track player';
    frame.src = 'https://open.spotify.com/embed/track/' + track;
    frame.allow = mediaPermissions;
    container.replaceChildren(frame);
  });

  return () => {
    active = false;
    controller?.destroy();
  };
}

export function songPlayer(track, { expanded = false, testing = false } = {}) {
  const panel = document.createElement('section');
  panel.className = 'spotify-panel';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'btn ghost';
  const content = document.createElement('div');
  const fallback = document.createElement('p');
  fallback.append('If playback is restricted, you can ');
  const external = document.createElement('a');
  external.href = 'https://open.spotify.com/track/' + track;
  external.target = '_blank';
  external.rel = 'noopener noreferrer';
  external.textContent = 'open the track on Spotify';
  fallback.append(external, expanded ? '.' : ' or solve with the clues.');
  content.append(fallback);

  let visible = expanded;
  let simulateUnavailable = false;
  function refresh() {
    toggle.textContent = visible ? 'Hide Spotify player' : 'Listen on Spotify';
    toggle.setAttribute('aria-expanded', String(visible));
    content.hidden = !visible;
    content.querySelector('iframe')?.remove();
    if (!visible) return;
    if (simulateUnavailable) return;

    const frame = document.createElement('iframe');
    const url = new URL('../', import.meta.url);
    url.searchParams.set('spotifyTrack', track);
    frame.src = url.href;
    frame.title = 'Spotify listening player';
    frame.allow = mediaPermissions;
    frame.allowFullscreen = true;
    content.prepend(frame);
  }
  toggle.onclick = () => { visible = !visible; refresh(); };
  if (!expanded) {
    const warning = document.createElement('p');
    warning.textContent = 'The Spotify player may show the title and artist.';
    panel.append(warning);
  }
  panel.append(toggle, content);
  if (testing) {
    const option = document.createElement('label');
    option.className = 'spotify-testing';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.onchange = () => { simulateUnavailable = checkbox.checked; refresh(); };
    option.append(checkbox, 'Simulate unavailable player (testing)');
    content.append(option);
  }
  refresh();
  return panel;
}
