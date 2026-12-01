import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { MAX_PHOTO_WIDTH, MIN_PHOTO_WIDTH, PHOTO_RAILS, PROFILE_QUERY } from '../data/photoLayout';

const portraitQuery = window.matchMedia(PROFILE_QUERY);
const getProfile = () => portraitQuery.matches ? 'portrait' : 'landscape';
const subscribeProfile = listener => {
  portraitQuery.addEventListener('change', listener);
  return () => portraitQuery.removeEventListener('change', listener);
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const viewportUnit = () => Math.min(window.innerWidth, window.innerHeight);
const direction = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};

function adjust(position, dx, dy, mode) {
  const unit = viewportUnit();
  const dragSize = Math.abs(dx) > Math.abs(dy * 1.27) ? dx : dy * 1.27;
  const width = mode === 'resize'
    ? clamp(position.width + dragSize / unit, MIN_PHOTO_WIDTH, MAX_PHOTO_WIDTH)
    : position.width;
  const marginX = (width * unit * .56 + 5) / window.innerWidth;
  const marginY = (width * unit * .49 + 5) / window.innerHeight;
  return {
    x: clamp(position.x + (mode === 'move' ? dx / window.innerWidth : 0), marginX, 1 - marginX),
    y: clamp(position.y + (mode === 'move' ? dy / window.innerHeight : 0), marginY, 1 - marginY),
    width,
  };
}

export default function FloatingMemories({ photos, base, editable }) {
  const profile = useSyncExternalStore(subscribeProfile, getProfile);
  const [layouts, setLayouts] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const overlay = useRef(null);
  const editButton = useRef(null);
  const gesture = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(base + 'photo-layout.json', { cache:'no-store', signal:controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Photo layout request failed.');
        return response.json();
      })
      .then(setLayouts)
      .catch(error => {
        if (error.name !== 'AbortError') {
          setLayouts({});
          setStatus('Could not read the saved layout.');
        }
      });
    return () => controller.abort();
  }, [base]);

  const editing = editable && draft?.profile === profile;
  const layout = editing ? draft.photos : layouts?.[profile];

  useEffect(() => {
    setDraft(null);
    gesture.current = null;
  }, [profile]);

  useEffect(() => {
    if (editing) overlay.current?.querySelector('[data-photo]')?.focus({ preventScroll:true });
  }, [editing]);

  function beginEditing() {
    const positions = Object.fromEntries([...overlay.current.querySelectorAll('[data-photo]')].map(card => {
      const rect = card.getBoundingClientRect();
      return [card.dataset.photo, {
        x: (rect.left + rect.width / 2) / window.innerWidth,
        y: (rect.top + rect.height / 2) / window.innerHeight,
        width: clamp(card.offsetWidth / viewportUnit(), MIN_PHOTO_WIDTH, MAX_PHOTO_WIDTH),
      }];
    }));
    setStatus('');
    setDraft({ profile, photos: positions });
  }

  function closeEditor() {
    setDraft(null);
    requestAnimationFrame(() => editButton.current?.focus());
  }

  async function saveLayout() {
    setSaving(true);
    setStatus('Saving…');
    try {
      const response = await fetch(base + '__photo-layout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save the photo layout.');
      setLayouts(current => ({ ...current, [draft.profile]: result.photos }));
      setStatus('Saved to public/photo-layout.json.');
    } catch (error) {
      setStatus(error.message);
    } finally {
      setSaving(false);
    }
  }

  function update(day, position) {
    setDraft(current => current && ({ ...current, photos: { ...current.photos, [day]: position } }));
    setStatus('');
  }

  function start(event, day, mode) {
    if (!editing || saving || event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { pointer:event.pointerId, day, mode, x:event.clientX, y:event.clientY, position:layout[day] };
  }

  function move(event) {
    const active = gesture.current;
    if (!editing || saving || active?.pointer !== event.pointerId) return;
    update(active.day, adjust(active.position, event.clientX - active.x, event.clientY - active.y, active.mode));
  }

  function stop(event) {
    if (gesture.current?.pointer === event.pointerId) gesture.current = null;
  }

  function keyboard(event, day, mode) {
    if (!editing || saving || !direction[event.key] || event.target !== event.currentTarget) return;
    event.preventDefault();
    event.stopPropagation();
    const [dx, dy] = direction[event.key];
    const step = event.shiftKey ? 20 : 5;
    update(day, adjust(layout[day], dx * step, dy * step, mode));
  }

  return (
    <>
      {editable && (
        <div className="photo-layout-toolbar">
          <button ref={editButton} hidden={editing} type="button" onClick={beginEditing} disabled={!layouts}>Edit photos</button>
          {editing && (
            <>
              <p><strong>{profile === 'portrait' ? 'Portrait' : 'Landscape'} layout</strong><br/>
                Drag to move. Pull a corner to resize.</p>
              <div className="photo-layout-actions">
                <button type="button" onClick={saveLayout} disabled={saving}>Save layout</button>
                <button type="button" onClick={closeEditor} disabled={saving}>Done</button>
              </div>
            </>
          )}
          <p className="photo-layout-status" role="status">{status}</p>
        </div>
      )}
      <div ref={overlay}
        className={['atlanta-memories', layout && 'has-photo-layout', editing && 'is-editing'].filter(Boolean).join(' ')}
        aria-hidden={editing ? undefined : true}>
        {PHOTO_RAILS.map((days, index) => (
          <div key={index} className="atlanta-photo-rail" style={{ '--photo-count':days.length }}>
            {days.map(day => {
              const position = layout?.[day];
              return (
                <figure key={day} data-photo={day} className="atlanta-memory"
                  tabIndex={editing ? 0 : undefined} aria-label={editing ? `Move photo from day ${day} with arrow keys` : undefined}
                  style={position && { left:`${position.x * 100}%`, top:`${position.y * 100}%`, width:`${position.width * 100}vmin` }}
                  onPointerDown={editing ? event => start(event, day, 'move') : undefined}
                  onPointerMove={editing ? move : undefined}
                  onPointerUp={editing ? stop : undefined}
                  onPointerCancel={editing ? stop : undefined}
                  onLostPointerCapture={editing ? stop : undefined}
                  onKeyDown={editing ? event => keyboard(event, day, 'move') : undefined}>
                  <img src={base + photos[day]} alt="" decoding="async" draggable={false}/>
                  {editing && <button className="photo-resize-handle" type="button"
                    aria-label={`Resize photo from day ${day} with arrow keys`}
                    disabled={saving} onPointerDown={event => start(event, day, 'resize')}
                    onKeyDown={event => keyboard(event, day, 'resize')}>↘</button>}
                </figure>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}
