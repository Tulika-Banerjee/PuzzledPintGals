const WIDTH = 900;
const HEIGHT = 600;
const INK = [
  ['Mint', '#8ef4ca'], ['Blush', '#ff92b4'], ['Gold', '#ffda89'],
  ['Blue', '#9abcff'], ['Lavender', '#d2b4ff'], ['Ivory', '#fff5df'],
];
const MEDIAPIPE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const HAND_MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];
const PINCH_START = .16;
const PINCH_RELEASE = .272;
const clamp = (value, max) => Math.max(0, Math.min(max, value));

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function button(text, handler, className = 'btn ghost') {
  const control = element('button', className, text);
  control.type = 'button';
  control.addEventListener('click', handler);
  return control;
}

function drawSegment(context, stroke, point, previous = point) {
  context.save();
  context.globalCompositeOperation = stroke.erase ? 'destination-out' : 'source-over';
  context.strokeStyle = stroke.color;
  context.fillStyle = stroke.color;
  context.lineWidth = stroke.width;
  context.lineCap = 'round';
  context.shadowColor = stroke.color;
  context.shadowBlur = stroke.erase ? 0 : stroke.width * .6;
  context.beginPath();
  if (previous === point) {
    context.arc(point.x, point.y, stroke.width / 2, 0, Math.PI * 2);
    context.fill();
  } else {
    context.moveTo(previous.x, previous.y);
    context.lineTo(point.x, point.y);
    context.stroke();
  }
  context.restore();
}

function cameraBounds(video) {
  const scale = Math.max(WIDTH / video.videoWidth, HEIGHT / video.videoHeight);
  const width = video.videoWidth * scale;
  const height = video.videoHeight * scale;
  return { x: (WIDTH - width) / 2, y: (HEIGHT - height) / 2, width, height };
}

async function loadTracker() {
  const { HandLandmarker, FilesetResolver } = await import(`${MEDIAPIPE}/vision_bundle.mjs`);
  const files = await FilesetResolver.forVisionTasks(`${MEDIAPIPE}/wasm`);
  const options = { runningMode: 'VIDEO', numHands: 2 };
  try {
    return await HandLandmarker.createFromOptions(files, { ...options, baseOptions: { modelAssetPath: HAND_MODEL, delegate: 'GPU' } });
  } catch {
    return HandLandmarker.createFromOptions(files, { ...options, baseOptions: { modelAssetPath: HAND_MODEL, delegate: 'CPU' } });
  }
}

export function mountAirDraw(container, save, onInk) {
  container.classList.add('airdraw');
  const prompt = element('h3', 'airdraw-prompt', 'Make something with you');
  const intro = element('p', 'airdraw-intro', 'Pinch your thumb and index finger to draw, then open them to lift the pen. Save to add your drawing to the gallery, with a snapshot if your camera is on.');
  const toolbar = element('div', 'airdraw-tools');
  const swatches = element('div', 'airdraw-swatches');
  swatches.setAttribute('role', 'group');
  swatches.setAttribute('aria-label', 'Ink colors');
  const stage = element('div', 'airdraw-stage');
  const video = element('video');
  video.hidden = true;
  video.autoplay = true;
  video.muted = true;
  video.playsInline = true;
  video.setAttribute('aria-hidden', 'true');
  const canvas = element('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Drawing canvas');
  canvas.setAttribute('aria-describedby', 'airdraw-keys');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const overlay = element('canvas', 'airdraw-landmarks');
  overlay.width = WIDTH;
  overlay.height = HEIGHT;
  overlay.setAttribute('aria-hidden', 'true');
  const markers = overlay.getContext('2d');
  const cursor = element('span', 'airdraw-cursor');
  cursor.hidden = true;
  cursor.setAttribute('aria-hidden', 'true');
  stage.append(video, canvas, overlay, cursor);
  const feedback = element('p', 'airdraw-status');
  feedback.setAttribute('role', 'status');
  const keys = element('p', 'airdraw-keys', 'Arrow keys move the pen. Hold Shift while moving to draw, or press Space to make a dot.');
  keys.id = 'airdraw-keys';
  const widthLabel = element('label', 'airdraw-width', 'Brush');
  const width = element('input');
  width.type = 'range';
  width.min = 3;
  width.max = 40;
  width.value = 11;
  widthLabel.append(width);
  let color = INK[0][1];
  let erasing = false;
  let strokes = [];
  let pointerId;
  let pointerStroke;
  let keyboardPoint = { x: WIDTH / 2, y: HEIGHT / 2 };
  let session;
  let disposed = false;
  let saving = false;

  function report(message) {
    if (feedback.textContent !== message) feedback.textContent = message;
  }

  function newStroke(point) {
    onInk?.();
    const stroke = { color, width: Number(width.value) * (erasing ? 2 : 1), erase: erasing, points: [point] };
    strokes.push(stroke);
    drawSegment(context, stroke, point);
    updateActions();
    return stroke;
  }

  function extendStroke(stroke, point) {
    const previous = stroke.points.at(-1);
    if (Math.hypot(point.x - previous.x, point.y - previous.y) < 1.4) return;
    stroke.points.push(point);
    drawSegment(context, stroke, point, previous);
  }

  function redraw() {
    context.clearRect(0, 0, WIDTH, HEIGHT);
    for (const stroke of strokes) {
      stroke.points.forEach((point, i) => drawSegment(context, stroke, point, stroke.points[i - 1] || point));
    }
    updateActions();
  }

  function paintCursor(point, pinched = false) {
    cursor.hidden = !point;
    if (!point) return;
    cursor.style.left = `${point.x / WIDTH * 100}%`;
    cursor.style.top = `${point.y / HEIGHT * 100}%`;
    cursor.style.color = erasing ? '#fff5df' : color;
    cursor.classList.toggle('is-down', pinched);
  }

  function pointerPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: clamp((event.clientX - rect.left) * WIDTH / rect.width, WIDTH),
      y: clamp((event.clientY - rect.top) * HEIGHT / rect.height, HEIGHT) };
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || saving || pointerStroke) return;
    event.preventDefault();
    pointerId = event.pointerId;
    canvas.setPointerCapture(pointerId);
    pointerStroke = newStroke(pointerPoint(event));
  });
  canvas.addEventListener('pointermove', event => {
    if (pointerStroke && event.pointerId === pointerId && !saving) extendStroke(pointerStroke, pointerPoint(event));
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, event => {
      if (event.pointerId === pointerId) pointerStroke = null;
    });
  }
  canvas.addEventListener('keydown', event => {
    const moves = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] };
    if (saving || (!moves[event.key] && event.key !== ' ')) return;
    event.preventDefault();
    const previous = keyboardPoint;
    if (event.key === ' ') newStroke(previous);
    else {
      const [x, y] = moves[event.key];
      keyboardPoint = { x: clamp(previous.x + x, WIDTH), y: clamp(previous.y + y, HEIGHT) };
      if (event.shiftKey) extendStroke(newStroke(previous), keyboardPoint);
    }
    paintCursor(keyboardPoint);
  });
  canvas.addEventListener('focus', () => { if (!session) paintCursor(keyboardPoint); });
  canvas.addEventListener('blur', () => { if (!session) paintCursor(null); });

  function updateSwatches() {
    for (const swatch of swatches.children) swatch.setAttribute('aria-pressed', String(!erasing && swatch.dataset.ink === color));
    eraser.setAttribute('aria-pressed', String(erasing));
  }

  for (const [name, ink] of INK) {
    const swatch = button('', () => { color = ink; erasing = false; updateSwatches(); }, 'airdraw-swatch');
    swatch.dataset.ink = ink;
    swatch.style.setProperty('--swatch', ink);
    swatch.setAttribute('aria-label', name);
    swatches.append(swatch);
  }
  const eraser = button('Eraser', () => { erasing = !erasing; updateSwatches(); });
  function resetPens() {
    pointerStroke = null;
    session?.hands.clear();
  }
  const undo = button('Undo', () => { strokes.pop(); resetPens(); redraw(); });
  const clear = button('Clear', () => { strokes = []; resetPens(); redraw(); });

  function stopCamera(streamSession = session) {
    if (!streamSession) return;
    cancelAnimationFrame(streamSession.frame);
    streamSession.stream?.getTracks().forEach(track => track.stop());
    streamSession.tracker?.close();
    if (streamSession !== session) return;
    session = null;
    video.srcObject = null;
    video.hidden = true;
    markers.clearRect(0, 0, WIDTH, HEIGHT);
    paintCursor(null);
    camera.textContent = 'Retry camera';
    camera.hidden = false;
  }

  function trackHands(result, frameSession) {
    markers.clearRect(0, 0, WIDTH, HEIGHT);
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const distance = (a, b) => Math.hypot((a.x - b.x) * vw, (a.y - b.y) * vh, (a.z - b.z) * vw);
    const bounds = cameraBounds(video);
    const project = point => ({
      x: bounds.x + (1 - point.x) * bounds.width,
      y: bounds.y + point.y * bounds.height,
    });
    const visible = new Set();
    let drawing = false;

    (result.landmarks ?? []).forEach((landmarks, index) => {
      const side = result.handedness?.[index]?.[0]?.categoryName;
      const id = side && !visible.has(side) ? side : index;
      visible.add(id);
      const hand = frameSession.hands.get(id) ?? { pinched: 0, released: 0, pen: null, stroke: null };
      frameSession.hands.set(id, hand);
      const thumb = landmarks[4];
      const finger = landmarks[8];
      const pinch = distance(thumb, finger) / Math.max(1, distance(landmarks[0], landmarks[9]));
      const target = project({ x: (thumb.x + finger.x) / 2, y: (thumb.y + finger.y) / 2 });
      hand.pen = {
        x: clamp(hand.pen ? hand.pen.x * .45 + target.x * .55 : target.x, WIDTH),
        y: clamp(hand.pen ? hand.pen.y * .45 + target.y * .55 : target.y, HEIGHT),
      };
      hand.pinched = pinch < PINCH_START ? hand.pinched + 1 : 0;
      hand.released = pinch > PINCH_RELEASE ? hand.released + 1 : 0;
      if (hand.released >= 3) hand.stroke = null;
      if (!hand.stroke && hand.pinched >= 2) hand.stroke = newStroke(hand.pen);
      if (hand.stroke) extendStroke(hand.stroke, hand.pen);
      drawing ||= Boolean(hand.stroke);
      drawMarkers(landmarks.map(project), hand, pinch);
    });
    for (const id of frameSession.hands.keys()) if (!visible.has(id)) frameSession.hands.delete(id);
    if (!visible.size) report('Show your hand to the camera.');
    else if (drawing) report('Drawing · open your fingers to stop.');
    else report(`${visible.size} ${visible.size === 1 ? 'hand' : 'hands'} tracked · pinch to draw.`);
  }

  function drawMarkers(points, hand, pinch) {
    markers.strokeStyle = '#e7fff6b3';
    markers.lineWidth = 2.5;
    markers.beginPath();
    for (const [from, to] of HAND_CONNECTIONS) {
      markers.moveTo(points[from].x, points[from].y);
      markers.lineTo(points[to].x, points[to].y);
    }
    markers.stroke();
    markers.fillStyle = '#fff4d8';
    markers.beginPath();
    for (const point of points) {
      markers.moveTo(point.x + 4, point.y);
      markers.arc(point.x, point.y, 4, 0, Math.PI * 2);
    }
    markers.fill();
    const { x, y } = hand.pen;
    const radius = Math.max(9, Number(width.value) / 2 + 3);
    markers.beginPath();
    markers.arc(x, y, radius, 0, Math.PI * 2);
    markers.fillStyle = markers.strokeStyle = erasing ? '#fff5df' : color;
    if (hand.stroke) markers.fill();
    else {
      markers.stroke();
      const fill = clamp((PINCH_RELEASE - pinch) / (PINCH_RELEASE - PINCH_START), 1);
      markers.beginPath();
      markers.arc(x, y, radius + 5, -Math.PI / 2, -Math.PI / 2 + fill * Math.PI * 2);
      markers.strokeStyle = '#fff4d8c9';
      markers.stroke();
    }
  }

  function cameraFrame(time, current) {
    if (session !== current) return;
    try {
      if (!saving && video.readyState >= 2 && video.currentTime !== current.lastFrame && time - current.lastRun >= 40) {
        current.lastFrame = video.currentTime;
        current.lastRun = time;
        trackHands(current.tracker.detectForVideo(video, time), current);
      }
      current.frame = requestAnimationFrame(next => cameraFrame(next, current));
    } catch {
      current.tracker.close();
      current.tracker = null;
      current.hands.clear();
      markers.clearRect(0, 0, WIDTH, HEIGHT);
      retryTracking('Hand tracking stopped. You can still draw on the camera preview.');
    }
  }

  function retryTracking(message) {
    camera.textContent = 'Retry tracking';
    camera.hidden = false;
    report(message);
  }

  async function startTracking(current) {
    camera.hidden = true;
    report('Loading hand tracking…');
    try {
      current.tracker = await loadTracker();
      if (session !== current) { stopCamera(current); return; }
      current.frame = requestAnimationFrame(time => cameraFrame(time, current));
    } catch {
      if (session === current) retryTracking('Hand tracking couldn’t load. You can still draw on the camera preview.');
    }
  }

  async function startCamera() {
    if (disposed || saving) return;
    if (session) return startTracking(session);
    if (!window.isSecureContext) {
      report('Open AirDraw on HTTPS or localhost to use the camera.');
      return;
    }
    const current = { hands: new Map(), lastFrame: -1, lastRun: -Infinity };
    session = current;
    camera.hidden = true;
    report('Allow camera access to start drawing in the air.');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera API unavailable');
      current.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } }, audio: false });
      if (session !== current) { stopCamera(current); return; }
      current.stream.getVideoTracks().forEach(track => track.addEventListener('ended', () => {
        if (session !== current) return;
        stopCamera(current);
        report('The camera disconnected. Try reconnecting it.');
      }, { once: true }));
      video.srcObject = current.stream;
      video.hidden = false;
      await video.play();
      if (session !== current) return;
      paintCursor(null);
      await startTracking(current);
    } catch (error) {
      if (session !== current) return;
      stopCamera(current);
      if (error?.name === 'NotAllowedError') report('Camera access is blocked. Allow it in your browser settings, then retry.');
      else report('The camera couldn’t start. Connect a camera and try again.');
    }
  }

  const camera = button('Retry camera', startCamera);
  camera.hidden = true;

  const finish = button('Save to memories', async () => {
    const pixels = context.getImageData(0, 0, WIDTH, HEIGHT).data;
    if (!pixels.some((value, index) => index % 4 === 3 && value > 0)) {
      report('Add some ink before saving.');
      return;
    }
    pointerStroke = null;
    saving = true;
    updateActions();
    report('Saving your drawing…');
    try {
      const output = element('canvas');
      output.width = WIDTH;
      output.height = HEIGHT;
      const image = output.getContext('2d');
      if (session?.stream?.active && video.readyState >= 2 && video.videoWidth && video.videoHeight) {
        const bounds = cameraBounds(video);
        image.save();
        image.translate(WIDTH, 0);
        image.scale(-1, 1);
        image.drawImage(video, bounds.x, bounds.y, bounds.width, bounds.height);
        image.restore();
      } else {
        const paper = image.createLinearGradient(0, 0, WIDTH, HEIGHT);
        paper.addColorStop(0, '#24374c');
        paper.addColorStop(1, '#171e31');
        image.fillStyle = paper;
        image.fillRect(0, 0, WIDTH, HEIGHT);
      }
      image.drawImage(canvas, 0, 0);
      const png = await new Promise(resolve => output.toBlob(resolve, 'image/png'));
      if (!png) throw new Error('Drawing export failed');
      if (!disposed) await save(png);
      stopCamera();
    } catch {
      if (!disposed) report('The drawing could not be saved. You can try again.');
    } finally {
      saving = false;
      if (!disposed) updateActions();
    }
  }, 'btn red');

  function updateActions() {
    finish.disabled = undo.disabled = clear.disabled = saving || !strokes.length;
    camera.disabled = saving;
  }

  toolbar.append(swatches, widthLabel, eraser, undo, clear);
  const actions = element('div', 'airdraw-actions');
  actions.append(finish, camera);
  container.append(prompt, intro, toolbar, stage, feedback, actions, keys);
  updateSwatches();
  updateActions();
  const startup = requestAnimationFrame(startCamera);
  const onPageHide = () => { cancelAnimationFrame(startup); stopCamera(); };
  const onPageShow = event => { if (event.persisted) startCamera(); };
  const dispose = () => {
    disposed = true;
    onPageHide();
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('pageshow', onPageShow);
  };
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);
  return dispose;
}
