import React, { useState } from 'react';
import { X } from 'lucide-react';
import CalendarDialog from './CalendarDialog';
import CalendarPicker from './CalendarPicker';
import './calendar-photo-editor.css';

const days = Array.from({ length: 24 }, (_, index) => index + 1);
const choices = days.map(day => ({ value: String(day), label: `December ${day}` }));
const framingChoices = [{ value: 'contain', label: 'Show whole photo' }, { value: 'cover', label: 'Fill photo frame' }];
const photoSurfaces = {
  tile: { label: 'Calendar tile', dateLabel: 'Calendar tile', cropKey: 'crops', saved: 'Tile photos' },
  envelope: { label: 'Envelope reveal', dateLabel: 'Envelope date', cropKey: 'envelopeCrops', aspect: 4 / 5, saved: 'Envelope framing' },
  reward: { label: 'Unlocked memory', dateLabel: 'Memory date', cropKey: 'rewardCrops', aspect: 4 / 3, saved: 'Unlocked memory framing' },
};

export default function CalendarPhotoEditor({ friend, client, layout, photos, ratios, onSave, onClose }) {
  const [draft, setDraft] = useState(() => layout ?? { order: days, crops: {} });
  const [surface, setSurface] = useState('tile');
  const [day, setDay] = useState(1);
  const [swapDay, setSwapDay] = useState(2);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const source = draft.order[day - 1];
  const { cropKey, aspect, dateLabel, saved } = photoSurfaces[surface];
  const tile = surface === 'tile';
  const crop = draft[cropKey]?.[source] ?? (!tile ? { x: .5, y: .5, zoom: 1, fit: 'contain' }
    : { x: .5, y: .5, zoom: friend === 'upasana' && source === 10 ? 1.13 : 1 });
  const position = `${crop.x * 100}% ${crop.y * 100}%`;
  const otherDay = swapDay === day ? days.find(date => date !== day) : swapDay;
  const photoUrl = slot => photos[draft.order[slot - 1]];
  const base = import.meta.env.BASE_URL;

  function changeCrop(field, value) {
    const crops = { ...draft[cropKey], [source]: { ...crop, [field]: value } };
    setDraft({ ...draft, [cropKey]: crops });
    setDirty(true);
    setNotice('');
  }
  function resetCrop() {
    const crops = { ...draft[cropKey] };
    delete crops[source];
    setDraft({ ...draft, [cropKey]: crops });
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
      if (error || !data) throw new Error(error?.message || 'Couldn’t save the photo edits.');
      onSave(data);
      setDirty(false);
      setNotice(`${saved} saved to the shared calendar.`);
    } catch (error) {
      setNotice(error.message || 'Couldn’t save the photo edits.');
    } finally {
      setSaving(false);
    }
  }
  function close() {
    if (!saving && (!dirty || window.confirm('Discard unsaved photo edits?'))) onClose();
  }

  return <CalendarDialog label="Edit tile photos" className="calendar-photo-editor" onClose={close}>
    <button type="button" className="gallery-close" aria-label="Close tile photo editor" onClick={close}><X/></button>
    <form className="calendar-photo-editor-card" onSubmit={save}>
      <h2>Edit tile photos</h2>
      <fieldset disabled={saving}>
        <div className="calendar-photo-editor-surfaces" role="group" aria-label="Photo preview">
          {Object.entries(photoSurfaces).map(([key, { label }]) =>
            <button key={key} type="button" aria-pressed={surface === key} onClick={() => setSurface(key)}>{label}</button>)}
        </div>
        <div className="calendar-photo-editor-grid">
          <div className="calendar-photo-editor-preview" data-surface={surface} style={{ '--tile-aspect': aspect ?? (ratios[day - 1] || 1) }}>
            {photoUrl(day)
              ? <img src={base + photoUrl(day)} alt={`Photo preview for December ${day}`}
                  style={{ objectFit: crop.fit, objectPosition: position, transformOrigin: position, transform: `scale(${crop.zoom})` }}/>
              : <p>No photo assigned</p>}
          </div>
          <div className="calendar-photo-editor-controls">
            <div><span>{dateLabel}</span><CalendarPicker key={surface} label={dateLabel} value={String(day)} choices={choices} onChange={value => setDay(Number(value))}/></div>
            {!tile && photoUrl(day) && <div><span>Framing</span><CalendarPicker label="Framing" value={crop.fit} choices={framingChoices} onChange={value => changeCrop('fit', value)}/></div>}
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
            <button type="button" disabled={!draft[cropKey]?.[source]} onClick={resetCrop}>{tile ? 'Reset crop' : 'Reset framing'}</button>
          </div>
        </div>
        {tile && <div className="calendar-photo-editor-swap">
          <div><span>Swap with another tile</span><CalendarPicker label="Swap with another tile" value={String(otherDay)}
            choices={choices.filter(choice => Number(choice.value) !== day)} onChange={value => setSwapDay(Number(value))}/></div>
          {photoUrl(otherDay) && <img src={base + photoUrl(otherDay)} alt={`Photo on December ${otherDay}`}/>}
          <button type="button" disabled={!photoUrl(day) || !photoUrl(otherDay)} onClick={swapPhotos}>Swap photos</button>
        </div>}
      </fieldset>
      <button className="calendar-photo-editor-save" type="submit" disabled={saving || !dirty}>{saving ? 'Saving…' : tile ? 'Save tile edits' : 'Save framing'}</button>
      {notice && <p role="status">{notice}</p>}
    </form>
  </CalendarDialog>;
}
