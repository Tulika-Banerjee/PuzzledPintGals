import { calendarPdfChoices } from './calendar-pdf.js';

export function editCalendarPdf({ host, name, tiles, options, save, restoreFocus }) {
  function node(tag, text, className) {
    const element = host.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  const choices = calendarPdfChoices(tiles, options);
  const dialog = node('dialog', '', 'calendar-pdf-dialog');
  dialog.setAttribute('aria-labelledby', 'calendar-pdf-heading');
  const form = node('form', '', 'calendar-pdf-form');
  const header = node('header');
  const heading = node('h2', `Customize ${name}’s gallery PDF`);
  heading.id = 'calendar-pdf-heading';
  header.append(heading, node('p', 'Flip a card, then tap its check mark to keep that face. Photos appear in your friend’s PDF as they unlock them.'));
  const days = node('div', '', 'calendar-pdf-days');
  const pending = new Set();
  const status = node('p');
  status.setAttribute('role', 'status');

  function reportPending() {
    status.textContent = pending.size === 0 ? '' : `${pending.size} ${pending.size === 1 ? 'card needs' : 'cards need'} a check mark to keep the preview.`;
  }

  function checkbox(label, value, disabled, onChange) {
    const wrapper = node('label');
    const input = node('input');
    input.type = 'checkbox';
    input.checked = value;
    input.disabled = disabled;
    input.addEventListener('change', () => onChange(input.checked));
    wrapper.append(input, node('span', label));
    return wrapper;
  }

  for (const tile of tiles) {
    const choice = choices[tile.day];
    const field = node('fieldset');
    field.append(node('legend', `December ${tile.day}`));
    const content = node('div', '', 'calendar-pdf-day');
    const card = node('div', '', 'calendar-pdf-card');
    const flip = node('button', '', 'calendar-pdf-flip');
    flip.type = 'button';
    flip.disabled = !tile.photo;
    const swivel = node('span', '', 'calendar-pdf-swivel');
    swivel.setAttribute('aria-hidden', 'true');
    const illustrated = node('span', '', 'calendar-pdf-face calendar-pdf-illustrated');
    illustrated.style.backgroundColor = tile.color;
    illustrated.style.color = tile.ink;
    const artwork = node('img');
    artwork.alt = '';
    artwork.src = `data:image/svg+xml,${encodeURIComponent(tile.artwork.replace('<svg ', '<svg width="100" height="100" '))}`;
    illustrated.append(node('strong', String(tile.day).padStart(2, '0')), artwork);
    swivel.append(illustrated);
    if (tile.photo) {
      const face = node('span', '', 'calendar-pdf-face calendar-pdf-photo');
      const photo = node('img');
      photo.alt = '';
      photo.loading = 'lazy';
      photo.src = tile.photo;
      photo.style.objectPosition = tile.photoPosition ?? '';
      if (tile.photoCrop) {
        const { x, y, zoom } = tile.photoCrop;
        photo.style.objectPosition = photo.style.transformOrigin = `${x * 100}% ${y * 100}%`;
        photo.style.transform = `scale(${zoom})`;
      }
      face.append(photo);
      swivel.append(face);
    }
    flip.append(swivel);
    const keep = node('button', '✓', 'calendar-pdf-keep');
    keep.type = 'button';
    keep.disabled = !tile.photo;
    let showPhoto = choice.photo;

    function updateCard() {
      const kept = showPhoto === choice.photo;
      const face = showPhoto ? 'photo' : 'illustration';
      flip.dataset.face = face;
      const action = tile.photo ? `Flip to ${showPhoto ? 'illustration' : 'photo'}.` : 'Photo unavailable.';
      flip.setAttribute('aria-label', `December ${tile.day} ${face}. ${action}`);
      keep.setAttribute('aria-label', `Keep ${face} for December ${tile.day}`);
      keep.setAttribute('aria-pressed', String(kept));
      keep.title = kept ? `${face === 'photo' ? 'Photo' : 'Illustration'} kept` : 'Keep this face';
      if (kept) pending.delete(tile.day);
      else pending.add(tile.day);
      reportPending();
    }

    flip.onclick = () => { showPhoto = !showPhoto; updateCard(); };
    keep.onclick = () => { choice.photo = showPhoto; updateCard(); };
    updateCard();
    card.append(flip, keep);
    const controls = node('div', '', 'calendar-pdf-choices');
    const caption = checkbox('Show memory caption', choice.caption, !tile.photo || !tile.caption, checked => { choice.caption = checked; });
    const theme = checkbox('Show illustrated theme', choice.theme, !tile.theme, checked => { choice.theme = checked; });
    if (tile.caption) caption.append(node('small', tile.caption));
    if (tile.theme) theme.append(node('small', tile.theme));
    controls.append(caption, theme);
    content.append(card, controls);
    field.append(content);
    days.append(field);
  }

  const footer = node('footer');
  const cancel = node('button', 'Cancel');
  cancel.type = 'button';
  cancel.onclick = () => dialog.close();
  const submit = node('button', 'Save PDF choices', 'calendar-pdf-save');
  submit.type = 'submit';
  footer.append(status, cancel, submit);
  form.append(header, days, footer);
  dialog.append(form);
  host.body.append(dialog);
  let saving = false;
  dialog.addEventListener('cancel', event => { if (saving) event.preventDefault(); });
  dialog.addEventListener('close', () => { dialog.remove(); restoreFocus(); }, { once: true });
  form.onsubmit = async event => {
    event.preventDefault();
    if (saving) return;
    saving = true;
    submit.disabled = cancel.disabled = days.inert = true;
    status.textContent = 'Saving…';
    try {
      await save(choices);
      dialog.close();
    } catch {
      status.textContent = 'Couldn’t save the PDF choices. Try again.';
    } finally {
      saving = false;
      submit.disabled = cancel.disabled = days.inert = false;
    }
  };
  dialog.showModal();
}
