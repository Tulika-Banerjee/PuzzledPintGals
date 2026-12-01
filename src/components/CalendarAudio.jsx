import React, { useState } from 'react';
import { Music2, Volume2, VolumeX } from 'lucide-react';
import { audioPreferences, playAdventSound, setAudioPreference } from '../adventAudio';

export default function CalendarAudio() {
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
      <div className="calendar-audio-settings" role="group" aria-label="Audio">
        <button type="button" aria-label="Sound effects" aria-pressed={settings.effects}
          title={settings.effects ? 'Mute sound effects' : 'Enable sound effects'}
          onClick={() => toggle('effects', !settings.effects)}>
          {settings.effects ? <Volume2 size={17} aria-hidden="true"/> : <VolumeX size={17} aria-hidden="true"/>}
        </button>
        <button type="button" className="calendar-audio-music" aria-label="Christmas music" aria-pressed={settings.music}
          title={settings.music ? 'Turn off Christmas music' : 'Turn on Christmas music'}
          onClick={() => toggle('music', !settings.music)}>
          <Music2 size={17} aria-hidden="true"/>
        </button>
      </div>
      {warning && <p className="calendar-audio-warning" role="status">Sound could not start in this tab.</p>}
    </div>
  );
}
