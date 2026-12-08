import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import SpotifyTrack from './components/SpotifyTrack';
import './style.css';
import './atlanta.css';
import './components/atlanta/city-hunt-journal.css';
const track = new URLSearchParams(location.search).get('spotifyTrack');
createRoot(document.getElementById('root')).render(
  <React.StrictMode>{track ? <SpotifyTrack track={track}/> : <App/>}</React.StrictMode>
);
