import { calendarCue } from './calendar-sound.js';
import { crosswordEntries } from './puzzles/rules.js';
import { mountSongRevealPlayer } from './puzzles/song-player.js';

export function frameMemoryPhoto(image, crop) {
  if (!crop || !Number.isFinite(crop.x) || crop.x < 0 || crop.x > 1
    || !Number.isFinite(crop.y) || crop.y < 0 || crop.y > 1
    || !Number.isFinite(crop.zoom) || crop.zoom < 1 || crop.zoom > 3) return;
  const position = `${crop.x * 100}% ${crop.y * 100}%`;
  image.style.objectFit = crop.fit === 'cover' ? 'cover' : 'contain';
  image.style.objectPosition = image.style.transformOrigin = position;
  image.style.transform = `scale(${crop.zoom})`;
}

function showScoreCard(dialog, element, score, day, reducedMotion, onContinue) {
  const view = dialog.ownerDocument.defaultView;
  const summary = element('section', 'memory-score-summary');
  const heading = element('h2', '', 'Puzzle complete!');
  heading.id = 'memory-score-title';
  const medal = element('div', 'memory-score-medal');
  medal.setAttribute('role', 'meter');
  medal.setAttribute('aria-label', 'Puzzle points');
  medal.setAttribute('aria-valuemin', '0');
  medal.setAttribute('aria-valuemax', '100');
  const scoreFace = element('div', 'memory-score-face');
  scoreFace.setAttribute('aria-hidden', 'true');
  const points = element('strong', 'memory-score-points', '0');
  scoreFace.append(points, element('span', '', 'out of 100'));
  const sparks = element('div', 'memory-score-sparks');
  sparks.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5;
    const spark = element('i');
    spark.style.setProperty('--spark-x', Math.cos(angle) * (.59 + i % 3 * .06));
    spark.style.setProperty('--spark-y', Math.sin(angle) * (.59 + i % 3 * .06));
    spark.style.setProperty('--spark-delay', i * 45 + 'ms');
    sparks.append(spark);
  }
  medal.append(scoreFace, sparks);

  function metric(label, value, className) {
    const item = element('div', className);
    const total = element('dd', '', value);
    item.append(element('dt', '', label), total);
    return [item, total];
  }

  const breakdown = element('dl', 'memory-score-breakdown');
  const [accuracy, accuracyValue] = metric('Accuracy', '', 'memory-score-accuracy');
  const [speed, speedValue] = metric('Speed', '', 'memory-score-speed');
  breakdown.append(accuracy, speed);
  const details = element('dl', 'memory-score-details');
  const seconds = Math.floor(score.elapsedMs / 1000);
  details.append(metric('Hints', String(score.hints))[0], metric('Mistakes', String(score.mistakes))[0],
    metric('Active time', `${Math.floor(seconds / 60)}m ${seconds % 60}s`)[0]);
  const label = element('p', 'memory-score-label', score.testing ? 'Testing score'
    : score.offline ? 'Offline result · accuracy points only'
    : score.stored ? 'Local estimate · waiting for sync' : 'Local estimate · browser storage is unavailable');
  label.setAttribute('role', 'status');
  const proceed = element('button', 'memory-score-continue', 'Continue to memory');
  proceed.type = 'button';
  proceed.dataset.adventCue = 'none';

  let frame;
  let shownAccuracy = 0;
  let shownTotal = 0;
  let targetTotal;
  let targetAccuracy;
  function draw(earnedAccuracy, total) {
    shownAccuracy = earnedAccuracy;
    shownTotal = total;
    medal.style.setProperty('--earned-accuracy', earnedAccuracy + '%');
    medal.style.setProperty('--earned-score', total + '%');
    points.textContent = String(Math.round(total));
  }
  function display(earnedAccuracy, earnedSpeed, total) {
    accuracyValue.textContent = `${earnedAccuracy} / 70`;
    speedValue.textContent = `${earnedSpeed} / 30`;
    medal.setAttribute('aria-valuenow', String(total));
    if (targetTotal === total && targetAccuracy === earnedAccuracy) return;
    targetTotal = total;
    targetAccuracy = earnedAccuracy;
    view.cancelAnimationFrame(frame);
    if (reducedMotion) {
      draw(earnedAccuracy, total);
      return;
    }
    const start = view.performance.now();
    const initialAccuracy = shownAccuracy;
    const initialTotal = shownTotal;
    function animate(now) {
      const elapsed = Math.min(1, (now - start) / 650);
      const progress = 1 - (1 - elapsed) ** 3;
      draw(initialAccuracy + (earnedAccuracy - initialAccuracy) * progress, initialTotal + (total - initialTotal) * progress);
      if (elapsed < 1) frame = view.requestAnimationFrame(animate);
    }
    frame = view.requestAnimationFrame(animate);
  }
  function displayConfirmed(result) {
    display(result.accuracy_score, result.speed_score, result.score);
    label.textContent = result.speed_eligible ? 'Official score confirmed' : 'Official score confirmed · accuracy points only';
  }
  function confirm(event) {
    const { friend, result } = event.detail ?? {};
    if (friend === score.friend && result?.puzzle_day === day) displayConfirmed(result);
  }
  function stop() {
    view.cancelAnimationFrame(frame);
    view.removeEventListener('pint-score-confirmed', confirm);
  }

  summary.append(heading, medal, breakdown, details, label, proceed);
  dialog.append(summary);
  dialog.classList.add('is-scoring');
  dialog.setAttribute('aria-labelledby', heading.id);
  if (!score.testing) view.addEventListener('pint-score-confirmed', confirm);
  proceed.addEventListener('click', () => {
    stop();
    summary.remove();
    dialog.classList.remove('is-scoring');
    onContinue();
  }, { once: true });
  dialog.showModal();
  proceed.focus({ preventScroll: true });
  if (score.confirmedResult) displayConfirmed(score.confirmedResult);
  else display(score.accuracy, score.speed, score.points);
  return stop;
}

export function revealMemory(puzzle, day, after, score) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // A same-origin calendar iframe fills its content, so center the reveal
  // in the containing page's viewport. Direct visits use the local document.
  const host = window.frameElement?.ownerDocument ?? document;
  function element(tag, className = '', text) {
    const node = host.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  const dialog = element('dialog', 'memory-reveal');
  const title = element('h2', 'memory-reveal-title', 'A memory, unlocked!');
  title.id = 'memory-reveal-title';
  dialog.setAttribute('aria-labelledby', title.id);

  const scene = element('div', 'memory-reveal-scene');
  scene.setAttribute('aria-hidden', 'true');
  const sparks = element('div', 'memory-sparkles');
  for (let i = 0; i < 22; i++) {
    const spark = element('i', 'memory-spark');
    const angle = i * (Math.PI * 2 / 22);
    const radius = .66 + (i % 4) * .13;
    spark.style.setProperty('--x', Math.cos(angle) * radius);
    spark.style.setProperty('--y', Math.sin(angle) * radius * .7);
    spark.style.setProperty('--size', 4 + (i % 5) * 2 + 'px');
    spark.style.setProperty('--delay', i * 53 + 'ms');
    sparks.append(spark);
  }

  const packet = element('div', 'memory-envelope-stage');
  const rotor = element('div', 'memory-envelope-rotor');
  const reverse = element('div', 'memory-envelope-reverse');
  const front = element('div', 'memory-envelope-front');
  const slot = element('div', 'memory-letter-slot');
  const photo = element('figure', 'memory-letter');
  const photoFrame = element('div', 'memory-letter-picture');
  const placeholder = () => element('span', 'memory-letter-placeholder', '♡');
  if (puzzle.photo) {
    const image = element('img', 'memory-letter-photo');
    image.alt = '';
    frameMemoryPhoto(image, puzzle.envelopeCrop);
    image.addEventListener('error', () => image.replaceWith(placeholder()), { once: true });
    image.src = new URL(puzzle.photo, document.baseURI).href;
    photoFrame.append(image);
  } else {
    photoFrame.append(placeholder());
  }
  photo.append(photoFrame);
  const memoryCaption = puzzle.photo && puzzle.memoryCaption?.trim();
  if (memoryCaption) {
    const note = element('figcaption', 'memory-letter-caption', memoryCaption);
    note.id = 'memory-letter-caption';
    if (memoryCaption.length > 42) note.classList.add('is-long');
    photo.append(note);
  }
  slot.append(photo);

  const lid = element('div', 'memory-envelope-lid');
  lid.append(element('span', 'memory-wax-seal', '✦'));
  front.append(slot, element('div', 'memory-envelope-pocket'), lid);
  rotor.append(reverse, front);
  packet.append(rotor);
  scene.append(element('div', 'memory-reveal-halo'), packet, sparks);

  const skip = element('button', 'memory-reveal-skip', 'Skip animation');
  skip.type = 'button';
  const showMemory = element('button', 'memory-reveal-continue');
  showMemory.type = 'button';
  if (memoryCaption) showMemory.setAttribute('aria-describedby', 'memory-letter-caption');
  showMemory.hidden = true;
  showMemory.append(element('span', 'memory-reveal-action-label', 'View your memory'));

  const picture = puzzle.t === 'nonogram' && puzzle.grid?.length
    ? element('section', 'nonogram-preview') : null;
  const spotle = puzzle.t === 'spotle';
  const song = (puzzle.t === 'songguess' || spotle) && puzzle.spotifyTrack
    ? element('section', spotle ? 'song-reveal spotle-reveal' : 'song-reveal') : null;
  const solvedCrossword = (puzzle.t === 'crossword' || puzzle.t === 'cryptic') && puzzle.grid?.length;
  const person = puzzle.t === 'hints' && (puzzle.answerPortrait?.name || puzzle.answerLabel || puzzle.answer);
  const achievement = (person || solvedCrossword) ? element('section', 'answer-reveal') : null;
  const intro = picture || song || achievement;
  let caption;
  let answerImage;
  let player;
  let playHint;
  let continueToPhoto;

  function appendPortrait(container) {
    const portrait = puzzle.answerPortrait;
    if (!portrait) return;
    const frame = element('figure', 'answer-reveal-portrait');
    const image = element('img', 'answer-reveal-image');
    image.alt = portrait.alt || '';
    image.addEventListener('error', () => { frame.hidden = true; }, { once: true });
    image.src = new URL(portrait.src, document.baseURI).href;
    frame.append(image);
    if (portrait.credit) {
      const { label, source, license, licenseLabel = 'CC BY-SA 4.0' } = portrait.credit;
      const credit = element('figcaption', 'answer-reveal-credit');
      const addLink = (text, href) => {
        const link = element('a', '', text);
        link.href = href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        credit.append(link);
      };
      addLink(label, source);
      if (license) {
        credit.append(' · ');
        addLink(licenseLabel, license);
      }
      frame.append(credit);
    }
    container.append(frame);
    return image;
  }

  if (picture) {
    const art = element('div', 'nonogram-preview-art');
    art.dataset.art = puzzle.pictureArt ?? '';
    art.setAttribute('aria-hidden', 'true');
    art.style.setProperty('--picture-columns', puzzle.grid[0].length);
    puzzle.grid.forEach((row, y) => {
      for (const [x, bit] of [...row].entries()) {
        const pixel = element('span', 'nonogram-preview-pixel');
        if (bit === '1') pixel.dataset.fill = puzzle.pictureColors?.[y]?.[x] ?? (y < 4 ? 'top' : 'base');
        art.append(pixel);
      }
    });
    caption = element('h2', 'nonogram-preview-label', puzzle.pictureLabel || 'Completed Nonogram');
    picture.append(art, caption);
  }
  if (song) {
    caption = element('h2', 'song-reveal-title', puzzle.answerPortrait?.name || puzzle.answerLabel || puzzle.answer);
    song.append(caption);
    if (spotle) appendPortrait(song);
    if (puzzle.artist) song.append(element('p', 'song-reveal-artist', puzzle.artist));
    player = element('div', 'song-reveal-player');
    playHint = element('p', 'song-reveal-hint', 'Press Play if the song doesn’t start.');
    const external = element('a', 'song-reveal-link', 'Open in Spotify');
    external.href = 'https://open.spotify.com/track/' + puzzle.spotifyTrack;
    external.target = '_blank';
    external.rel = 'noopener noreferrer';
    song.append(player, playHint, external);
  }
  if (achievement) {
    caption = element('h2', 'answer-reveal-title', person || 'Crossword complete!');
    if (person) {
      achievement.append(element('p', 'answer-reveal-kicker', 'You got it!'), caption);
      answerImage = appendPortrait(achievement);
    } else {
      const entries = crosswordEntries(puzzle.grid);
      const numbers = new Map(entries.map(entry => [entry.cells[0], entry.number]));
      const grid = element('div', 'answer-reveal-grid');
      grid.style.setProperty('--answer-columns', puzzle.grid[0].length);
      grid.style.setProperty('--answer-rows', puzzle.grid.length);
      grid.setAttribute('role', 'img');
      const answers = ['Across', 'Down'].map(axis => axis + ': ' + entries.filter(entry => entry.axis === axis)
        .map(entry => entry.number + ' ' + entry.word).join(', '));
      grid.setAttribute('aria-label', answers.join('. '));
      for (const [index, letter] of [...puzzle.grid.join('')].entries()) {
        const block = letter === '#';
        const tile = element('span', block ? 'answer-reveal-cell is-block' : 'answer-reveal-cell', block ? '' : letter);
        tile.setAttribute('aria-hidden', 'true');
        if (numbers.has(index)) tile.append(element('small', '', String(numbers.get(index))));
        grid.append(tile);
      }
      achievement.append(caption, grid);
    }
  }
  if (intro) {
    caption.id = 'memory-reveal-intro-title';
    continueToPhoto = element('button', picture ? 'memory-reveal-skip' : 'reveal-intro-continue', 'Continue');
    continueToPhoto.type = 'button';
    continueToPhoto.dataset.adventCue = 'none';
    intro.append(continueToPhoto);
  }
  if (intro || score) dialog.style.setProperty('--reveal-veil-start', '1');
  host.body.append(dialog);

  let timeout;
  let active = true;
  let envelopeStarted = false;
  let stopSong;
  let stopScore;
  const soundTimers = [];
  function cleanUp() {
    active = false;
    window.clearTimeout(timeout);
    stopSong?.();
    stopScore?.();
    soundTimers.forEach(id => window.clearTimeout(id));
    window.removeEventListener('pagehide', cleanUp);
    window.removeEventListener('hashchange', cleanUp);
    dialog.close();
    dialog.remove();
  }
  function finish() {
    if (!active) return;
    cleanUp();
    after();
  }
  function holdOpen() {
    if (!active || !showMemory.hidden) return;
    window.clearTimeout(timeout);
    const moveFocus = host.activeElement === skip;
    showMemory.hidden = false;
    if (moveFocus) showMemory.focus({ preventScroll: true });
    skip.hidden = true;
  }
  function startEnvelope() {
    if (!active || envelopeStarted) return;
    envelopeStarted = true;
    window.clearTimeout(timeout);
    stopSong?.();
    stopSong = null;
    intro?.remove();
    // Inserting the envelope here gives every child a fresh animation timeline.
    dialog.append(title, scene, skip, showMemory);
    dialog.setAttribute('aria-labelledby', title.id);
    dialog.classList.add('is-envelope');
    skip.focus({ preventScroll: true });
    calendarCue('unlock');
    if (reducedMotion) holdOpen();
    else {
      const duration = parseFloat(host.defaultView.getComputedStyle(dialog).getPropertyValue('--reveal-duration')) || 5600;
      soundTimers.push(window.setTimeout(() => calendarCue('flap'), duration * .43));
      soundTimers.push(window.setTimeout(() => calendarCue('photo'), duration * .53));
      // Make the open envelope clickable even if animation events are suppressed.
      timeout = window.setTimeout(holdOpen, duration + 600);
    }
  }

  skip.addEventListener('click', finish);
  continueToPhoto?.addEventListener('click', startEnvelope, { once: true });
  showMemory.addEventListener('click', finish);
  dialog.addEventListener('close', finish);
  dialog.addEventListener('animationend', event => {
    if (envelopeStarted && event.target === dialog && event.animationName === 'memory-reveal-veil') holdOpen();
  });
  window.addEventListener('pagehide', cleanUp);
  window.addEventListener('hashchange', cleanUp);
  function startReward() {
    if (!intro) {
      startEnvelope();
      return;
    }
    dialog.append(intro);
    dialog.setAttribute('aria-labelledby', caption.id);
    continueToPhoto.focus({ preventScroll: true });
    if (picture) {
      calendarCue('picture');
      timeout = window.setTimeout(startEnvelope, 3000);
    } else if (achievement) {
      calendarCue('picture');
      const hold = () => {
        if (!active || !achievement.isConnected) return;
        window.clearTimeout(timeout);
        timeout = window.setTimeout(startEnvelope, 3800);
      };
      if (answerImage && !answerImage.complete) {
        answerImage.addEventListener('load', hold, { once: true });
        answerImage.addEventListener('error', hold, { once: true });
        timeout = window.setTimeout(startEnvelope, 6500);
      } else hold();
    } else if (song) {
      const view = host.defaultView;
      const setSongOpen = open => view.dispatchEvent(new view.CustomEvent('pint-song-reveal', { detail: open }));
      setSongOpen(true);
      const stopPlayback = mountSongRevealPlayer(player, puzzle.spotifyTrack, () => {
        playHint.hidden = true;
        timeout = window.setTimeout(startEnvelope, 8000);
      });
      stopSong = () => {
        stopPlayback();
        setSongOpen(false);
      };
    }
  }
  if (score) {
    stopScore = showScoreCard(dialog, element, score, day, reducedMotion, startReward);
  } else {
    dialog.showModal();
    startReward();
  }
}
