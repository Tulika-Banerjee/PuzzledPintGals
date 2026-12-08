const storageKey = 'pint-sound-previews';
const defaults = { effects: true, music: true, track: 0 };
let preferences = defaults;
try {
  const saved = JSON.parse(sessionStorage.getItem(storageKey));
  preferences = { ...defaults, effects: saved?.effects !== false, music: saved?.music ?? defaults.music, track: saved?.track ?? 0 };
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
  bulletin: [[55,0,.17,.14],[60,.13,.20,.15],[67,.29,.30,.15],[72,.48,.50,.12]],
  rivalry: [[53,0,.16,.11],[65,.13,.15,.14],[68,.25,.13,.13],[72,.37,.17,.14],
    [57,.51,.16,.10],[74,.62,.16,.13],[72,.75,.13,.12],[77,.92,.35,.12]],
  pet: [[74,0,.24,.14],[77,.10,.27,.13],[81,.22,.39,.11],[86,.35,.27,.07]],
  feed: [[65,0,.24,.14],[72,.10,.28,.12],[77,.25,.40,.12],[81,.37,.35,.09]],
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
const backgroundTracks = [
  { title: 'Snow Globe Waltz', beat: .68, bars: waltz },
  { title: 'Christmas at Intermezzo', beat: .56, bars: [
    [48,[55,59,64],[76,74,72]], [45,[55,60,64],[71,null,69]],
    [50,[57,60,65],[72,76,77]], [43,[57,59,65],[74,null,71]],
    [52,[55,59,62],[79,76,74]], [45,[55,60,64],[76,72,69]],
    [50,[57,60,65],[77,76,74]], [43,[55,59,65],[71,null,74]],
  ] },
  { title: 'Piedmont After Dark', beat: .84, bars: [
    [53,[57,60,64],[72,69,67]], [48,[55,60,64],[64,null,67]],
    [50,[57,60,65],[69,72,74]], [46,[53,57,62],[77,null,74]],
    [45,[52,55,60],[72,76,72]], [50,[57,60,65],[69,null,65]],
    [43,[53,59,62],[67,71,74]], [48,[55,60,64],[72,null,null]],
  ] },
  { title: 'Baker Street Swing', beat: .36, beatsPerBar: 4, chordsAt:[.67,1.67,2.67,3.67],
    chordLength:.16, leadLength:.24, bell:false, bars: [
      [48,[52,55,58],[72,76,79,74]], [45,[55,60,64],[76,null,72,69]],
      [50,[53,57,60],[74,77,81,77]], [43,[53,59,62],[79,77,74,null]],
      [52,[55,59,62],[76,79,83,81]], [45,[55,60,64],[79,76,null,72]],
      [50,[53,57,60],[77,74,71,74]], [48,[52,55,57],[72,null,67,null]],
    ] },
  { title: 'Aquarium After Hours', beat: 1.05, beatsPerBar: 4, chordsAt:[0],
    chordLength:4.3, leadLength:2.1, chordWave:'sine', bars: [
      [41,[53,60,67],[77,null,79,null]], [45,[52,60,64],[76,null,null,null]],
      [46,[53,60,65],[74,null,77,null]], [48,[55,62,64],[72,null,null,76]],
      [41,[53,60,67],[79,null,81,null]], [43,[53,58,62],[77,null,74,null]],
      [46,[53,60,65],[72,null,74,null]], [48,[55,60,64],[76,null,null,null]],
    ] },
];
if (!Number.isInteger(preferences.track) || !backgroundTracks[preferences.track]) preferences.track=0;

let context;
let musicBus;
let trackBus;
let effectBus;
let air;
const ambience = {
  // Marble Toast, "Cafe ambiance" (CC0).
  cafe: { file:'intermezzo-chatter.mp3', volume:.22, level:0 },
  // Ksd5, "Swale" (CC0).
  water: { file:'lake-water.mp3', volume:.34, level:0 },
};
let bulletinBus;
let bulletinTimer;
let nextBulletin;
let bulletinOpen=false;
let bulletinBar=0;
let scheduler;
let nextBar = 0;
let bar = 0;
let quietUntil = 0;
const openPlayers = new Set();
const frequency = midi => 440 * 2 ** ((midi - 69) / 12);

export function audioPreferences() {
  return { ...preferences };
}

export function backgroundTrackTitle(index) {
  return backgroundTracks[index].title;
}

function savePreference(key, value) {
  preferences = { ...preferences, [key]: value };
  try { sessionStorage.setItem(storageKey, JSON.stringify(preferences)); } catch {}
}

export function advanceBackgroundTrack() {
  const track = (preferences.track + 1) % backgroundTracks.length;
  savePreference('track', track);
  if (context) {
    trackBus.disconnect();
    trackBus = context.createGain();
    trackBus.connect(musicBus);
    nextBar = 0;
    bar = 0;
    if (preferences.music) scheduleBars();
  }
  unlockAdventAudio();
  return track;
}

function note(bus, midi, at, duration, volume, bell = false, waveform = 'triangle') {
  const fundamentals = bell ? [[1, volume, 'sine'], [2.004, volume * .19, 'sine']] : [[1, volume, waveform]];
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

function rustle(at, duration, level, tone, attack = .045) {
  const buffer = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  buffer.buffer = air;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(tone, at);
  filter.frequency.exponentialRampToValueAtTime(tone * .45, at + duration);
  filter.Q.value = .55;
  envelope.gain.setValueAtTime(.0001, at);
  envelope.gain.exponentialRampToValueAtTime(level, at + attack);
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
  const volume = bulletinTimer ? .32 : 1;
  if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
  else gain.cancelScheduledValues(now);
  const level = canPlay ? (quietUntil>now ? .22 : .70) * volume : 0;
  gain.setTargetAtTime(level, now, .05);
  if (canPlay && quietUntil>now) gain.setTargetAtTime(.70*volume,quietUntil,.17);
}

function scheduleBars() {
  if (context.state !== 'running' || document.hidden) return;
  if (nextBar < context.currentTime) nextBar = context.currentTime + .06;
  if (nextBar > context.currentTime + .35) return;
  const { beat, bars, beatsPerBar=3, chordsAt=[1, 2], chordLength=.43,
    leadLength=beat*1.12, bell=true, chordWave='triangle' } = backgroundTracks[preferences.track];
  const [bass, chord, melody] = bars[bar];
  note(trackBus, bass, nextBar, beat * (beatsPerBar-.5), .08);
  for (const beatIndex of chordsAt) {
    for (const pitch of chord) note(trackBus, pitch, nextBar + beatIndex * beat, chordLength, .027, false, chordWave);
  }
  for (const [i, pitch] of melody.entries()) {
    if (pitch) note(trackBus, pitch, nextBar + i * beat, i === 0 && !melody[1] ? Math.max(leadLength, beat*2.28) : leadLength, .09, bell);
  }
  nextBar += beat * beatsPerBar;
  bar = (bar + 1) % bars.length;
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
    trackBus = context.createGain();
    effectBus = context.createGain();
    musicBus.gain.value = 0;
    effectBus.gain.value = .42;
    musicBus.connect(context.destination);
    trackBus.connect(musicBus);
    effectBus.connect(context.destination);
    air = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const noise = air.getChannelData(0);
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
    for (const sound of Object.values(ambience)) {
      sound.bus=context.createGain();
      sound.bus.gain.value=0;
      sound.bus.connect(effectBus);
    }
    bulletinBus=context.createGain();
    bulletinBus.gain.value=0;
    bulletinBus.connect(context.destination);
    document.addEventListener('visibilitychange',()=>{
      applyMusicGain();
      syncAmbience();
      syncBulletin();
    });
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
  syncAmbience();
  syncBulletin();
  return true;
}

export function unlockAdventAudio() {
  if ((!preferences.music && !preferences.effects) || context?.state==='running') return;
  activate().catch(()=>{});
}

async function loadAmbience(sound) {
  try {
    const url = `${import.meta.env.BASE_URL}audio/${sound.file}`;
    const response = await fetch(url);
    if (!response.ok) return;
    sound.buffer = await context.decodeAudioData(await response.arrayBuffer());
    applyAmbience(sound);
  } catch {}
}

function applyAmbience(sound) {
  if (!sound.bus) return;
  const level = preferences.effects && !document.hidden && context.state==='running' ? sound.level : 0;
  if (level && !sound.buffer && !sound.request) sound.request = loadAmbience(sound);
  if (level && sound.buffer && !sound.loop) {
    sound.loop = context.createBufferSource();
    sound.loop.buffer = sound.buffer;
    sound.loop.loop = true;
    sound.loop.connect(sound.bus);
    sound.loop.start();
  }
  sound.bus.gain.setTargetAtTime(level*sound.volume,context.currentTime,.24);
}

function syncAmbience() {
  for (const sound of Object.values(ambience)) applyAmbience(sound);
}

export function setStreetAmbience(cafe, water) {
  for (const [sound,level] of [[ambience.cafe,cafe],[ambience.water,water]]) {
    if (Math.abs(level-sound.level)<.025 && (level!==0 || sound.level===0)) continue;
    sound.level=level;
    applyAmbience(sound);
  }
}

export function playStreetBirdSound(bird) {
  if (!preferences.effects || context?.state!=='running' || document.hidden) return false;
  const now = context.currentTime + .02;
  if (bird==='pigeon') {
    const beats = [[0,.086,.15,1290],[.095,.106,.19,1720],[.20,.094,.14,1430],
      [.312,.101,.105,1830],[.431,.086,.063,1510]];
    for (const [offset,duration,volume,tone] of beats) rustle(now+offset,duration,volume,tone,.025);
  } else if (bird==='goose') {
    for (const [offset,pitch,volume] of [[.40,80,.095],[.52,77,.083],[.75,82,.075],[.87,78,.058]]) {
      note(effectBus,pitch,now+offset,.054,volume);
      rustle(now+offset,.047,volume*.9,1850,.007);
    }
  }
  return true;
}

export function playWaymoHorn() {
  if (!preferences.effects || context?.state!=='running' || document.hidden) return false;
  const now=context.currentTime+.012;
  for (const offset of [0,.17]) {
    note(effectBus,54,now+offset,.13,.16);
    note(effectBus,59,now+offset,.12,.093);
    note(effectBus,66,now+offset,.10,.036);
  }
  return true;
}

function scheduleBulletin() {
  const now=context.currentTime;
  if (nextBulletin<now) nextBulletin=now+.035;
  if (nextBulletin>now+.25) return;
  const bass=[43,41,46,48][bulletinBar%4];
  for (const offset of [0,.38,.76,1.14]) note(bulletinBus,bass,nextBulletin+offset,.26,.091);
  for (const [offset,midi] of [[.18,bass+24],[.58,bass+19],[1,bass+24],[1.33,bass+26]]) {
    note(bulletinBus,midi,nextBulletin+offset,.15,.048,true);
  }
  nextBulletin+=1.52;
  bulletinBar++;
}

function syncBulletin() {
  if (!bulletinBus) return;
  const play=bulletinOpen && preferences.effects && !document.hidden && context.state==='running';
  const wasPlaying=Boolean(bulletinTimer);
  if (play && !wasPlaying) {
    nextBulletin=context.currentTime+.28;
    bulletinBar=0;
    bulletinTimer=window.setInterval(scheduleBulletin,110);
  } else if (!play && wasPlaying) {
    clearInterval(bulletinTimer);
    bulletinTimer=null;
  }
  bulletinBus.gain.setTargetAtTime(play ? .65 : 0,context.currentTime,.055);
  if (play!==wasPlaying) applyMusicGain();
}

export function setBulletinAudio(open) {
  bulletinOpen=open;
  if (open) unlockAdventAudio();
  syncBulletin();
}

export async function setAudioPreference(key, value) {
  savePreference(key, value);
  if (value) {
    try { return await activate(); } catch { return false; }
  }
  if (context) {
    syncScheduler();
    syncAmbience();
    syncBulletin();
  }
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
    if (cue === 'pet') rustle(now+.12,.24,.06,3600);
    if (cue === 'feed') rustle(now,.33,.084,2600);
    return true;
  } catch { return false; }
}
