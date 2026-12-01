import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { CAPTIONS_FILE, MAX_CAPTION_LENGTH } from '../data/memoryCaptions';
import CalendarDialog from './CalendarDialog';
import MemoryTunnel from './MemoryTunnel';
import SceneFallback from './SceneFallback';
import './memory-tunnel.css';

const BASE = import.meta.env.BASE_URL;
const GALLERY_FAREWELL = "It's been great making these memories together, here's to many more!!";

function readOverrides(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
  } catch {}
  return {};
}

function FlatPhoto({ photo }) {
  const { crop } = photo;
  const alt = photo.day ? `Memory from December ${photo.day}` : 'Your Christmas drawing';
  return <div className="gallery-fallback">
    {photo.url ? <figure className="gallery-paper">
      {crop ? <div className="gallery-photo-crop" style={{ '--crop-aspect': crop.aspect }}>
        <img src={photo.url} alt={alt} style={{
          left: `${-100 * crop.left / crop.width}%`,
          top: `${-100 * crop.top / crop.height}%`,
          width: `${100 / crop.width}%`,
          height: `${100 / crop.height}%`,
        }} />
      </div> : <img src={photo.url} alt={alt} />}
      <figcaption aria-hidden="true" className={photo.caption.includes('\n') ? 'gallery-caption-multiline' : undefined}>
        <span>{photo.caption || '\u00a0'}</span>
      </figcaption>
    </figure> : <div className="gallery-photo-placeholder" aria-hidden="true">✧</div>}
  </div>;
}

export default function MemoryGallery({ photos, drawing, friend, editable, client, customCaptions, onSaveCaptions, onClose, reducedMotion }) {
  const scrollRef = useRef(null);
  const drive = useRef({ position: 0, x: 0, y: 0, wake: null });
  const editButton = useRef(null);
  const captionInput = useRef(null);
  const storageKey = `pint:memory-captions:${friend}`;
  const [index, setIndex] = useState(0);
  const [shared, setShared] = useState(null);
  const [overrides] = useState(() => readOverrides(storageKey));
  const [drafts, setDrafts] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const editing = drafts !== null;
  const saved = { ...shared, ...overrides, ...customCaptions };
  const galleryPhotos = photos.map(photo => ({
    ...photo,
    caption: drafts?.[photo.sourceDay ?? photo.day] ?? saved[photo.sourceDay ?? photo.day] ?? 'A little moment to keep',
  }));
  if (drawing) galleryPhotos.push({ id: 'drawing', url: drawing.url, caption: 'A memory in your own hand' });
  const closingNote = drawing?.farewell ?? GALLERY_FAREWELL;
  galleryPhotos.push({ id: 'farewell', farewell: closingNote });
  const last = galleryPhotos.length - 1;
  const photo = galleryPhotos[Math.min(index, last)];
  const previewFarewell = photo.day === 24 || photo.id === 'drawing';
  const canEditPhoto = Boolean(photo.day && photo.url);

  useEffect(() => {
    const controller = new AbortController();
    fetch(BASE + CAPTIONS_FILE, { signal: controller.signal, cache: 'no-store' })
      .then(response => response.ok ? response.json() : {})
      .then(config => setShared(config?.[friend] ?? {}))
      .catch(() => { if (!controller.signal.aborted) setShared({}); });
    return () => controller.abort();
  }, [friend]);

  useEffect(() => {
    if (editing) captionInput.current?.focus();
  }, [editing]);

  function stopEditing() {
    setDrafts(null);
    requestAnimationFrame(() => editButton.current?.focus());
  }

  async function saveCaptions(event) {
    event.preventDefault();
    const changes = Object.fromEntries(Object.entries(drafts).map(([day, text]) => [day, text.trim()]));
    setSaving(true);
    setNotice('');
    try {
      const { data, error } = await client.rpc('save_calendar_captions', { p_friend: friend, p_captions: changes });
      if (error || !data) throw new Error('Couldn’t save captions.');
      onSaveCaptions(data);
      setNotice('Captions saved to the shared calendar.');
      stopEditing();
    } catch {
      setNotice('Couldn’t save the captions. Your edits are still here.');
    } finally {
      setSaving(false);
    }
  }

  function downloadCaptions() {
    const data = JSON.stringify({ [friend]: saved }, null, 2) + '\n';
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${friend}-memory-captions.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function syncScroll() {
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    const progress = scrollTop / Math.max(1, scrollHeight - clientHeight);
    const position = Math.min(last, Math.max(0, progress * last));
    if (Math.round(position) !== Math.round(drive.current.position)) setIndex(Math.round(position));
    drive.current.position = position;
    drive.current.wake?.();
  }

  function moveTo(next) {
    const scroll = scrollRef.current;
    if (!last) return;
    const stop = Math.min(last, Math.max(0, next));
    scroll.scrollTop = stop / last * (scroll.scrollHeight - scroll.clientHeight);
    syncScroll();
  }

  function handleKeys(event) {
    if (event.target === captionInput.current) return;
    const stop = Math.round(drive.current.position);
    switch (event.key) {
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': moveTo(stop - 1); break;
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': moveTo(stop + 1); break;
      case 'Home': moveTo(0); break;
      case 'End': moveTo(last); break;
      default: return;
    }
    event.preventDefault();
  }

  function updatePointer(x, y) {
    drive.current.x = x;
    drive.current.y = y;
    drive.current.wake?.();
  }

  const fallback = photo.farewell ? <div className="gallery-farewell" aria-hidden="true">
    <span>✦</span>
    <p>{photo.farewell}</p>
  </div> : <>
    {previewFarewell && <div className="gallery-farewell-peek" aria-hidden="true">{closingNote}</div>}
    <FlatPhoto photo={photo} />
  </>;
  return <CalendarDialog label="Unlocked memories gallery" className="memory-tunnel"
    onClose={editing ? stopEditing : onClose} onKeyDown={handleKeys}>
    <button className="gallery-close" onClick={onClose} aria-label="Close gallery"><X /></button>
    <div className="gallery-stage">
      {reducedMotion ? fallback : <SceneFallback fallback={fallback}>
        <div className="gallery-tunnel-canvas" aria-hidden="true">
          <MemoryTunnel photos={galleryPhotos} drive={drive} scrollRef={scrollRef} onSelect={moveTo} />
        </div>
      </SceneFallback>}
      <div ref={scrollRef} className="gallery-drive-scroll" role="region" tabIndex={last ? 0 : undefined}
        aria-label="Memory tunnel" aria-describedby={last ? 'gallery-drive-hint' : undefined} onScroll={syncScroll}
        onPointerMove={event => {
          if (reducedMotion || event.pointerType === 'touch') return;
          const rect = event.currentTarget.getBoundingClientRect();
          updatePointer((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
        }} onPointerLeave={() => updatePointer(0, 0)}>
        <div className="gallery-drive-track" style={{ '--travel-stops': last }} aria-hidden="true" />
      </div>
    </div>
    <footer className="gallery-tunnel-footer">
      <div className="gallery-controls">
        <button onClick={() => moveTo(index - 1)} disabled={index === 0} data-advent-cue="gallery" aria-label="Previous photo"><ChevronLeft /></button>
        <div className="gallery-photo-status" aria-live="polite" aria-atomic="true">
          <span>{photo.farewell ? 'The final note' : photo.day ? `December ${photo.day}` : 'Your Christmas drawing'}</span>
          {photo.farewell ? <span className="gallery-caption-accessible">{photo.farewell}</span> : <>
            <span>{index + 1} / {photos.length + Number(Boolean(drawing))}</span>
            {photo.url ? <span className="gallery-caption-accessible">{photo.caption}</span> : <span>Photo coming soon</span>}
          </>}
        </div>
        <button onClick={() => moveTo(index + 1)} disabled={index >= last} data-advent-cue="gallery" aria-label="Next photo"><ChevronRight /></button>
      </div>
      {last > 0 && <p id="gallery-drive-hint">{previewFarewell ? 'Keep scrolling for the final note' : 'Scroll or swipe through the memories'}</p>}
      {editable && photos.some(item => item.url) && <div className="gallery-caption-tools">
        {editing ? <form className="gallery-caption-form" onSubmit={saveCaptions}>
          <label htmlFor="gallery-caption-input">{photo.day ? `Caption for December ${photo.day}` : 'Select a dated photo to edit its caption'}</label>
          <textarea id="gallery-caption-input" ref={captionInput} rows={2} maxLength={MAX_CAPTION_LENGTH}
            value={canEditPhoto ? photo.caption : ''} placeholder={photo.day && !photo.url ? 'Photo coming soon' : undefined}
            disabled={saving || !canEditPhoto} onChange={event => {
              setDrafts({ ...drafts, [photo.sourceDay ?? photo.day]: event.target.value });
              setNotice('');
            }} />
          <div className="gallery-caption-actions">
            <button type="submit" disabled={saving || !Object.keys(drafts).length}>Save captions</button>
            <button type="button" onClick={stopEditing} disabled={saving}>Cancel</button>
          </div>
        </form> : <div className="gallery-caption-actions">
          <button ref={editButton} type="button" disabled={shared === null || !canEditPhoto} onClick={() => {
            setNotice('');
            setDrafts({});
          }}>Edit captions</button>
          <button type="button" onClick={downloadCaptions} disabled={shared === null}>Download captions</button>
        </div>}
        {notice && <p role="status">{notice}</p>}
      </div>}
    </footer>
  </CalendarDialog>;
}
