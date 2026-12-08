import React, { useId, useRef, useState } from 'react';
import { Moon, Sun, SunMoon } from 'lucide-react';
import WalkIconButton from './WalkIconButton';

const modes = { Auto: SunMoon, Day: Sun, Night: Moon };

export default function AtlantaLighting({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const control = useRef(null);

  function close() {
    setOpen(false);
    control.current?.querySelector('button').focus();
  }

  return <div className="atlanta-lighting" ref={control} role="group" aria-label="Atlanta lighting"
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => {
      if (open && event.key === 'Escape') {
        event.preventDefault();
        close();
      }
    }}>
    <WalkIconButton icon={modes[value]} label={`Lighting: ${value}`} aria-expanded={open}
      aria-controls={open ? id : undefined} onClick={() => setOpen(current => !current)} />
    {open && <div id={id} className="atlanta-lighting-options" role="group" aria-label="Lighting modes">
      {Object.entries(modes).map(([mode, Icon]) => <button key={mode} type="button" className="walk-button"
        aria-pressed={value === mode} onClick={() => { onChange(mode); close(); }}>
        <Icon size={16} aria-hidden="true"/>{mode}
      </button>)}
    </div>}
  </div>;
}
