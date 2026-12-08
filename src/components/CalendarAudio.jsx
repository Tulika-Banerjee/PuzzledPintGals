import React, { useState } from 'react';
import { Music2, Volume2 } from 'lucide-react';
import WalkIconButton from './atlanta/WalkIconButton';
import { advanceBackgroundTrack, audioPreferences, backgroundTrackTitle, playAdventSound, setAudioPreference } from '../adventAudio';

export default function CalendarAudio({ showRecord }) {
  const [settings, setSettings] = useState(audioPreferences);
  const [warning, setWarning] = useState(false);

  async function toggle(key, value) {
    setSettings(current => ({ ...current, [key]: value }));
    const ready = await setAudioPreference(key, value);
    const worked = ready && (key !== 'effects' || !value || await playAdventSound('unlock'));
    setWarning(!worked);
  }

  return (
    <div className="calendar-audio">
      {showRecord && <div className="calendar-record-player" data-track={settings.track}>
        <button className="calendar-record" type="button" aria-label="Change background music" onClick={()=>{
          const track = advanceBackgroundTrack();
          setSettings(current => ({ ...current, track }));
        }}>
          <span className="calendar-record-disc" data-spinning={settings.music} aria-hidden="true"/>
        </button>
        <span className="calendar-record-title" role="status">{backgroundTrackTitle(settings.track)}</span>
      </div>}
      <div className="calendar-audio-settings" role="group" aria-label="Audio">
        <WalkIconButton icon={Volume2} className="calendar-audio-icon" label="Sound effects" aria-pressed={settings.effects}
          onClick={() => toggle('effects', !settings.effects)}/>
        <WalkIconButton icon={Music2} className="calendar-audio-icon" label="Christmas music" aria-pressed={settings.music}
          onClick={() => toggle('music', !settings.music)}/>
      </div>
      {warning && <p className="calendar-audio-warning" role="status">Sound could not start in this tab.</p>}
    </div>
  );
}
