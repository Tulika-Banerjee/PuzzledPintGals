import React from 'react';

export default function SpotifyTrack({ track }) {
  if (!/^[A-Za-z0-9]{22}$/.test(track)) return <p>Spotify track unavailable.</p>;
  return (
    <iframe
      title="Spotify track player"
      src={`https://open.spotify.com/embed/track/${track}`}
      width="100%"
      height="152"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
      style={{ display: 'block', border: 0, borderRadius: 12 }}
    />
  );
}
