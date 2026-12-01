import React, { useState } from 'react';
import { X } from 'lucide-react';
import CalendarDialog from './CalendarDialog';
import CalendarPicker from './CalendarPicker';
import './calendar-photo-editor.css';

const days = Array.from({ length: 24 }, (_, index) => index + 1);
const choices = days.map(day => ({ value: String(day), label: `December ${day}` }));

export default function CalendarPhotoEditor({ friend, client, layout, photos, ratios, onSave, onClose }) {
  const [draft, setDraft] = useState(() => layout ?? { order: days, crops: {} });
  const [day, setDay] = useState(1);
  const [swapDay, setSwapDay] = useState(2);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const source = draft.order[day - 1];
  const crop = draft.crops[source] ?? { x: .5, y: .5, zoom: friend === 'upasana' && source === 10 ? 1.13 : 1 };
  const position = `${crop.x * 100}% ${crop.y * 100}%`;
  const otherDay = swapDay === day ? days.find(date => date !== day) : swapDay;
  const photoUrl = slot => photos[draft.order[slot - 1]];
  const base = import.meta.env.BASE_URL;

  function changeCrop(field, value) {
    const crops = { ...draft.crops, [source]: { ...crop, [field]: value } };
    setDraft({ ...draft, crops });
    setDirty(true);
    setNotice('');
  }
  function resetCrop() {
    const crops = { ...draft.crops };
    delete crops[source];
    setDraft({ ...draft, crops });
    setDirty(true);
    setNotice('');
  }
  function swapPhotos() {
    const order = [...draft.order];
    [order[day - 1], order[otherDay - 1]] = [order[otherDay - 1], order[day - 1]];
    setDraft({ ...draft, order });
    setDirty(true);
    setNotice('');
  }
  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      const { data, error } = await client.rpc('save_calendar_layout', { p_friend: friend, p_layout: draft });
      if (error || !data) throw new Error(error?.message || 'Couldn’t save the tile edits.');
      onSave(data);
      setDirty(false);
      setNotice('Tile photos saved to the shared calendar.');
    } catch (error) {
      setNotice(error.message || 'Couldn’t save the tile edits.');
    } finally {
      setSaving(false);
    }
  }
  function close() {
    if (!saving && (!dirty || window.confirm('Discard unsaved tile edits?'))) onClose();
  }

  return <CalendarDialog label="Edit tile photos" className="calendar-photo-editor" onClose={close}>
    <button type="button" className="gallery-close" aria-label="Close tile photo editor" onClick={close}><X/></button>
    <form className="calendar-photo-editor-card" onSubmit={save}>
      <h2>Edit tile photos</h2>
      <fieldset disabled={saving}>
        <div className="calendar-photo-editor-grid">
          <div className="calendar-photo-editor-preview" style={{ '--tile-aspect': ratios[day - 1] || 1 }}>
            {photoUrl(day)
              ? <img src={base + photoUrl(day)} alt={`Photo preview for December ${day}`}
                  style={{ objectPosition: position, transformOrigin: position, transform: `scale(${crop.zoom})` }}/>
              : <p>No photo assigned</p>}
          </div>
          <div className="calendar-photo-editor-controls">
            <div><span>Calendar tile</span><CalendarPicker label="Calendar tile" value={String(day)} choices={choices} onChange={value => setDay(Number(value))}/></div>
            <label htmlFor="calendar-photo-zoom"><span>Zoom <output aria-hidden="true">{Math.round(crop.zoom * 100)}%</output></span>
              <input id="calendar-photo-zoom" type="range" min="1" max="3" step=".01" value={crop.zoom} disabled={!photoUrl(day)}
                onChange={event => changeCrop('zoom', Number(event.target.value))}/>
            </label>
            <label>Horizontal position
              <input type="range" min="0" max="100" value={Math.round(crop.x * 100)} disabled={!photoUrl(day)}
                onChange={event => changeCrop('x', Number(event.target.value) / 100)}/>
            </label>
            <label>Vertical position
              <input type="range" min="0" max="100" value={Math.round(crop.y * 100)} disabled={!photoUrl(day)}
                onChange={event => changeCrop('y', Number(event.target.value) / 100)}/>
            </label>
            <button type="button" disabled={!draft.crops[source]} onClick={resetCrop}>Reset crop</button>
          </div>
        </div>
        <div className="calendar-photo-editor-swap">
          <div><span>Swap with another tile</span><CalendarPicker label="Swap with another tile" value={String(otherDay)}
            choices={choices.filter(choice => Number(choice.value) !== day)} onChange={value => setSwapDay(Number(value))}/></div>
          {photoUrl(otherDay) && <img src={base + photoUrl(otherDay)} alt={`Photo on December ${otherDay}`}/>}
          <button type="button" disabled={!photoUrl(day) || !photoUrl(otherDay)} onClick={swapPhotos}>Swap photos</button>
        </div>
      </fieldset>
      <button className="calendar-photo-editor-save" type="submit" disabled={saving || !dirty}>{saving ? 'Saving…' : 'Save tile edits'}</button>
      {notice && <p role="status">{notice}</p>}
    </form>
  </CalendarDialog>;
}
