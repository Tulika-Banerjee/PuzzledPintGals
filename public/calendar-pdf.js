const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 28;
const BOARD_TOP = 108;
const MAX_PHOTOS = 12;

function readImage(src) {
  const image = new Image();
  return new Promise(resolve => {
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    if (/^https?:/.test(src)) image.crossOrigin = 'anonymous';
    image.src = src;
  });
}

function loadArtwork(svg) {
  const sized = svg.replace('<svg ', '<svg width="100" height="100" ');
  return readImage('data:image/svg+xml,' + encodeURIComponent(sized));
}

export function selectCalendarPhotos(tiles) {
  const available = tiles.filter(tile => tile.photo);
  const count = Math.min(available.length, MAX_PHOTOS);
  return new Set(Array.from({ length: count }, (_, i) => available[Math.floor((i + .5) * available.length / count)].day));
}

export function calendarPdfChoices(tiles, options) {
  const defaults = selectCalendarPhotos(tiles);
  return Object.fromEntries(tiles.map(tile => {
    const choice = options?.[tile.day];
    return [tile.day, {
      photo: Boolean(tile.photo && (choice?.photo ?? defaults.has(tile.day))),
      caption: choice?.caption ?? false,
      theme: choice?.theme ?? true,
    }];
  }));
}

function wrapCaption(context, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && context.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function drawPhoto(context, photo, tile, x, y, width, height) {
  const [horizontal = '50%', vertical = '50%'] = (tile.photoPosition || '').trim().split(/\s+/).filter(Boolean);
  const alignment = (value, start, end) => {
    if (value === start) return 0;
    if (value === end) return 1;
    return /^-?[\d.]+%$/.test(value) ? parseFloat(value) / 100 : .5;
  };
  const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight);
  const w = photo.naturalWidth * scale, h = photo.naturalHeight * scale;
  const ax = tile.photoCrop?.x ?? alignment(horizontal, 'left', 'right');
  const ay = tile.photoCrop?.y ?? alignment(vertical, 'top', 'bottom');
  const zoom = tile.photoCrop?.zoom ?? 1;
  if (zoom !== 1) {
    context.translate(x + width * ax, y + height * ay);
    context.scale(zoom, zoom);
    context.translate(-x - width * ax, -y - height * ay);
  }
  context.drawImage(photo, x + (width - w) * ax, y + (height - h) * ay, w, h);
}

function drawMemoryCaption(context, caption, x, y, width, height) {
  const padding = Math.min(7, width * .08);
  const family = 'Sacramento, Georgia, serif';
  let fontSize = Math.min(16, width * .16, height * .22);
  let lines = [];
  for (; fontSize > 4; fontSize -= .5) {
    context.font = `${fontSize}px ${family}`;
    lines = caption.split('\n').flatMap(line => wrapCaption(context, line, width - 2 * padding));
    if (lines.length * fontSize * 1.1 <= height * .36) break;
  }
  const lineHeight = fontSize * 1.1;
  const captionTop = y + height - padding - lines.length * lineHeight;
  const shadeTop = Math.max(y, captionTop - padding * 2);
  const gradient = context.createLinearGradient(0, shadeTop, 0, y + height);
  gradient.addColorStop(0, '#18152200');
  gradient.addColorStop(.52, '#181522d6');
  gradient.addColorStop(1, '#181522');
  context.fillStyle = gradient;
  context.fillRect(x, shadeTop, width, y + height - shadeTop);
  context.fillStyle = '#fff1dc';
  context.textAlign = 'center';
  context.textBaseline = 'top';
  lines.forEach((line, i) => context.fillText(line, x + width / 2, captionTop + i * lineHeight, width - 2 * padding));
}

function drawDateCard(context, tile, artwork, x, y, width, height) {
  context.fillStyle = tile.color;
  context.fillRect(x, y, width, height);
  const wide = tile.size === 'wide' || tile.size === 'feature';
  const padding = Math.min(wide ? 10 : 8, width * .12);
  const numberSize = Math.min(wide ? 27 : 22, height * .33);
  const dateTop = Math.min(5, height * .085);
  const captionInset = Math.min(9, height * .14);
  const captionHeight = height - (dateTop + numberSize * 1.11 + captionInset);
  let captionSize = Math.min(wide ? 12 : 10, width * .16);
  let lines = [];
  if (tile.theme) {
    for (; captionSize > 4; captionSize -= .5) {
      context.font = `600 ${captionSize}px Fraunces, Georgia, serif`;
      lines = wrapCaption(context, tile.theme, width - padding * 2);
      if (lines.length * captionSize * 1.19 <= captionHeight) break;
    }
  }
  const lineHeight = captionSize * 1.19;
  const dividerY = y + height - (lines.length ? lineHeight * lines.length + captionInset : 0);

  context.save();
  context.beginPath();
  context.rect(x, y, width, dividerY - y);
  context.clip();
  if (artwork) {
    const size = Math.min(width * (wide ? .58 : .73), (dividerY - y) * (height > 92 ? 1.08 : 1.14));
    const artX = x + width - size - (wide ? 10 : 2), artY = dividerY - size + 2;
    context.drawImage(artwork, artX, artY, size, size);
  }
  context.fillStyle = tile.ink;
  context.font = `800 ${numberSize}px "DM Sans", sans-serif`;
  context.textBaseline = 'top';
  context.fillText(String(tile.day).padStart(2, '0'), x + padding, y + dateTop);
  context.restore();

  if (lines.length) {
    context.strokeStyle = tile.ink;
    context.globalAlpha = .29;
    context.lineWidth = .5;
    context.beginPath();
    context.moveTo(x + padding, dividerY);
    context.lineTo(x + width - padding, dividerY);
    context.stroke();
    context.globalAlpha = 1;
    context.fillStyle = tile.ink;
    context.textBaseline = 'top';
    lines.forEach((line, i) => context.fillText(line, x + padding, dividerY + captionInset * .48 + i * lineHeight, width - padding * 2));
  }
}

async function renderCalendar({ name, year, tiles, board, options }) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(PAGE_WIDTH * 3);
  canvas.height = Math.round(PAGE_HEIGHT * 3);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas rendering unavailable');
  context.scale(canvas.width / PAGE_WIDTH, canvas.height / PAGE_HEIGHT);
  const choices = calendarPdfChoices(tiles, options);
  const cards = await Promise.all(tiles.map(async tile => {
    const photo = choices[tile.day].photo ? await readImage(tile.photo) : null;
    return { tile, photo, artwork: photo ? null : await loadArtwork(tile.artwork) };
  }));
  await Promise.all([
    document.fonts?.load('600 28px Fraunces'),
    document.fonts?.load('800 22px "DM Sans"'),
    document.fonts?.load('16px Sacramento'),
  ]).catch(() => {});

  const paper = context.createLinearGradient(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  paper.addColorStop(0, '#f8ece1');
  paper.addColorStop(.38, '#fffaf0');
  paper.addColorStop(1, '#edf0e4');
  context.fillStyle = paper;
  context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  context.strokeStyle = '#d9c6aa';
  context.lineWidth = .8;
  context.strokeRect(15, 15, PAGE_WIDTH - 30, PAGE_HEIGHT - 30);

  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.fillStyle = '#865750';
  context.font = '800 9px "DM Sans", sans-serif';
  context.fillText('PUZZLED PINT GALS  ·  DECEMBER ' + year, PAGE_WIDTH / 2, 38);
  context.fillStyle = '#365547';
  context.font = '600 31px Fraunces, Georgia, serif';
  context.fillText(`${name}’s Advent Calendar`, PAGE_WIDTH / 2, 73);
  context.strokeStyle = '#d0b190';
  context.beginPath();
  context.moveTo(PAGE_WIDTH / 2 - 38, 89);
  context.lineTo(PAGE_WIDTH / 2 + 38, 89);
  context.stroke();
  context.textAlign = 'left';

  // Scale the live mosaic as a group so every printed tile keeps its on-screen aspect ratio.
  const boardScale = Math.min((PAGE_WIDTH - 2 * MARGIN) / board.width, (PAGE_HEIGHT - BOARD_TOP - 38) / board.height);
  const boardLeft = (PAGE_WIDTH - board.width * boardScale) / 2;
  for (const { tile, photo, artwork } of cards) {
    const x = boardLeft + tile.bounds.x * boardScale;
    const y = BOARD_TOP + tile.bounds.y * boardScale;
    const w = tile.bounds.width * boardScale;
    const h = tile.bounds.height * boardScale;
    context.save();
    context.beginPath();
    context.roundRect(x, y, w, h, 3);
    context.clip();
    const choice = choices[tile.day];
    if (photo) {
      context.save();
      drawPhoto(context, photo, tile, x, y, w, h);
      context.restore();
      if (choice.caption && tile.caption) drawMemoryCaption(context, tile.caption, x, y, w, h);
    } else drawDateCard(context, choice.theme ? tile : { ...tile, theme: '' }, artwork, x, y, w, h);
    context.restore();
  }
  return canvas;
}

// Embed a single opaque JPEG as a full-page image in a standard A4 PDF.
export function wrapJpegInPdf(jpeg, width, height) {
  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let byteLength = 0;
  const append = value => {
    const chunk = typeof value === 'string' ? encoder.encode(value) : value;
    chunks.push(chunk);
    byteLength += chunk.byteLength ?? chunk.size;
  };
  const object = (...parts) => {
    offsets.push(byteLength);
    append(`${offsets.length} 0 obj\n`);
    parts.forEach(append);
    append('\nendobj\n');
  };
  append('%PDF-1.4\n');
  append(new Uint8Array([37, 226, 227, 207, 211, 10]));
  object('<< /Type /Catalog /Pages 2 0 R >>');
  object('<< /Type /Pages /Count 1 /Kids [3 0 R] >>');
  object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /XObject << /Calendar 4 0 R >> >> /Contents 5 0 R >>`);
  object(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>\nstream\n`, jpeg, '\nendstream');
  const content = `q ${PAGE_WIDTH} 0 0 ${PAGE_HEIGHT} 0 0 cm /Calendar Do Q`;
  object(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xref = byteLength;
  append(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`);
  offsets.forEach(offset => append(`${String(offset).padStart(10, '0')} 00000 n \n`));
  append(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}

export async function downloadCalendarPdf(calendar) {
  const canvas = await renderCalendar(calendar);
  const image = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .94));
  if (!image) throw new Error('Calendar image could not be exported');
  const pdf = wrapJpegInPdf(image, canvas.width, canvas.height);
  const url = URL.createObjectURL(pdf);
  const link = document.createElement('a');
  link.href = url;
  link.download = `puzzled-pint-gals-${calendar.slug}-${calendar.year}-gallery.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
