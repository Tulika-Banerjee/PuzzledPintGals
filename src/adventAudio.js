const storageKey = 'pint-sound-previews';
const defaults = { effects: true, music: false };
let preferences = defaults;
try {
  const saved = JSON.parse(sessionStorage.getItem(storageKey));
  preferences = { effects: saved?.effects !== false, music: saved?.music === true };
} catch {}

const cues = {
  tap: [[77, 0, .075, .095]],
  date: [[67, 0, .25, .18], [74, .085, .3, .12]],
  cheers: [[91, 0, .36, .16], [96, .045, .25, .09]],
  match: [[74, 0, .15, .12], [81, .06, .26, .10]],
  picture: [[69, 0, .59, .14], [76, .11, .55, .11], [81, .24, .66, .09]],
  shake: [[83, 0, .21, .09], [88, .11, .29, .07], [86, .22, .23, .085]],
  flight: [[57, 0, .9, .12], [64, .14, .82, .12], [69, .31, .84, .14], [76, .49, .8, .12], [81, .72, .8, .12], [85, .95, 1.15, .10]],
  unlock: [[72, 0, .55, .19], [76, .105, .56, .17], [79, .23, .67, .18], [84, .41, .9, .14]],
  flap: [[65, .04, .19, .065], [72, .11, .25, .07]],
  photo: [[81, 0, .42, .14], [86, .12, .54, .10], [88, .27, .7, .09]],
  gallery: [[72, 0, .19, .125], [77, .075, .21, .065]],
  gift: [[60, 0, .62, .15], [67, .13, .62, .15], [72, .27, .65, .13], [76, .4, .81, .12], [79, .55, 1, .13]],
  airdraw: [[67, 0, .48, .14], [72, .14, .55, .13], [76, .28, .56, .12], [79, .44, .68, .13], [84, .62, .95, .12], [72, .62, .85, .08]],
  nudge: [[64, 0, .15, .095], [60, .08, .15, .068]],
};

// Three beats to a bar, with a soft bass, two plucked chords and a bell melody.
const waltz = [
  [50,[54,57,62],[69,66,74]], [47,[54,59,62],[73,null,69]],
  [43,[55,59,62],[67,71,74]], [45,[55,61,64],[76,73,69]],
  [50,[54,57,62],[78,76,74]], [49,[54,57,62],[69,null,66]],
  [47,[54,59,62],[71,74,78]], [45,[55,61,64],[76,null,73]],
  [55,[59,62,67],[74,79,78]], [54,[57,62,66],[76,74,69]],
  [52,[55,59,64],[67,71,76]], [45,[55,61,64],[73,74,76]],
  [47,[54,59,62],[78,74,71]], [43,[55,59,62],[74,null,67]],
  [45,[55,61,64],[69,73,76]], [50,[54,57,62],[74,null,null]],
];

let context;
let musicBus;
let effectBus;
let air;
let scheduler;
let nextBar = 0;
let bar = 0;
let quietUntil = 0;
const openPlayers = new Set();
const beat = .68;
const frequency = midi => 440 * 2 ** ((midi - 69) / 12);

export function audioPreferences() {
  return { ...preferences };
}

function note(bus, midi, at, duration, volume, bell = false) {
  const fundamentals = bell ? [[1, volume, 'sine'], [2.004, volume * .19, 'sine']] : [[1, volume, 'triangle']];
  for (const [ratio, strength, waveform] of fundamentals) {
    const osc = context.createOscillator();
    const envelope = context.createGain();
    osc.type = waveform;
    osc.frequency.value = frequency(midi) * ratio;
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.exponentialRampToValueAtTime(strength, at + .018);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    osc.connect(envelope).connect(bus);
    osc.start(at);
    osc.stop(at + duration + .015);
  }
}

function rustle(at, duration, level, tone) {
  const buffer = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  buffer.buffer = air;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(tone, at);
  filter.frequency.exponentialRampToValueAtTime(tone * .45, at + duration);
  filter.Q.value = .55;
  envelope.gain.setValueAtTime(.0001, at);
  envelope.gain.exponentialRampToValueAtTime(level, at + .045);
  envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
  buffer.connect(filter).connect(envelope).connect(effectBus);
  buffer.start(at);
  buffer.stop(at + duration);
}

function applyMusicGain() {
  if (!context) return;
  const now = context.currentTime;
  const gain = musicBus.gain;
  const canPlay = preferences.music && !openPlayers.size && !document.hidden;
  if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
  else gain.cancelScheduledValues(now);
  gain.setTargetAtTime(canPlay && quietUntil <= now ? .42 : 0, now, .035);
  if (canPlay && quietUntil > now) gain.setTargetAtTime(.42, quietUntil, .13);
}

function scheduleBars() {
  if (context.state !== 'running' || document.hidden) return;
  if (nextBar < context.currentTime) nextBar = context.currentTime + .06;
  if (nextBar > context.currentTime + .35) return;
  const [bass, chord, melody] = waltz[bar];
  note(musicBus, bass, nextBar, 1.7, .08);
  for (const beatIndex of [1, 2]) {
    for (const pitch of chord) note(musicBus, pitch, nextBar + beatIndex * beat, .43, .027);
  }
  for (const [i, pitch] of melody.entries()) {
    if (pitch) note(musicBus, pitch, nextBar + i * beat, i === 0 && !melody[1] ? 1.55 : .76, .09, true);
  }
  nextBar += beat * 3;
  bar = (bar + 1) % waltz.length;
}

function syncScheduler() {
  if (preferences.music && !scheduler) {
    scheduler = window.setInterval(scheduleBars, 120);
    scheduleBars();
  } else if (!preferences.music && scheduler) {
    window.clearInterval(scheduler);
    scheduler = null;
    nextBar = 0;
  }
  applyMusicGain();
}

async function activate() {
  if (!context) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    context = new Audio();
    musicBus = context.createGain();
    effectBus = context.createGain();
    musicBus.gain.value = 0;
    musicBus.connect(context.destination);
    effectBus.connect(context.destination);
    air = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const noise = air.getChannelData(0);
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
    document.addEventListener('visibilitychange', applyMusicGain);
  }
  if (context.state !== 'running') {
    let timeout;
    try {
      await Promise.race([
        context.resume(),
        new Promise(resolve => { timeout = window.setTimeout(resolve, 1500); }),
      ]);
    } finally {
      window.clearTimeout(timeout);
    }
    if (context.state !== 'running') return false;
  }
  syncScheduler();
  return true;
}

export async function setAudioPreference(key, value) {
  preferences = { ...preferences, [key]: value };
  try { sessionStorage.setItem(storageKey, JSON.stringify(preferences)); } catch {}
  if (value) {
    try { return await activate(); } catch { return false; }
  }
  if (context) syncScheduler();
  return true;
}

export function muteMusicForPlayer(open, player = 'calendar') {
  if (openPlayers.has(player) === open) return;
  if (open) openPlayers.add(player);
  else openPlayers.delete(player);
  applyMusicGain();
}

export async function playAdventSound(cue, preview = false) {
  if (!Object.hasOwn(cues, cue) || (!preview && !preferences.effects && !preferences.music)) return false;
  try {
    if (!await activate() || (!preview && !preferences.effects)) return false;
    const now = context.currentTime + .018;
    const tones = cues[cue];
    quietUntil = Math.max(quietUntil, now + Math.max(...tones.map(([, offset, duration]) => offset + duration)) + .07);
    applyMusicGain();
    for (const [pitch, offset, duration, volume] of tones) note(effectBus, pitch, now + offset, duration, volume, cue !== 'tap');
    if (cue === 'flap') rustle(now, .24, .15, 2100);
    if (cue === 'flight') rustle(now, .9, .11, 2600);
    if (cue === 'shake') rustle(now, .41, .075, 4100);
    return true;
  } catch { return false; }
}
