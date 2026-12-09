import React, { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Footprints, Images } from 'lucide-react';
import AtlantaLighting from './components/atlanta/AtlantaLighting';
import CalendarAudio from './components/CalendarAudio';
import CalendarPicker from './components/CalendarPicker';
import DailyGreeting from './components/DailyGreeting';
import { Entry, StaticAtlanta, WelcomeOverlay } from './components/AtlantaExperience';
import FloatingMemories from './components/FloatingMemories';
import SceneFallback from './components/SceneFallback';
import { getAtlantaLight } from './components/atlanta/atlantaTime';
import { stadiumScale } from './components/atlanta/walkingMotion';
import WalkOverlay, { MuseumArtwork } from './components/atlanta/WalkOverlay';
import { bulletinSite } from './components/atlanta/cityBulletinData';
import { useCompetition } from './competition/useCompetition';
import CityBonusDialog from './components/atlanta/CityBonusDialog';
import useCityHunt from './components/atlanta/useCityHunt';
import { museumGalleries, unlockedMuseumPhotos } from './components/atlanta/museumPlan';
import useMuseumCollection from './components/atlanta/useMuseumCollection';
import { aquariumSite, cafeSite, canOpenCalendarDay, createWalker, destinationForDay, lastOpenCalendarDay, museumSite, openCalendarDays, ponceSite, stadiumSite } from './components/atlanta/atlantaWalk';
import { scooterSite } from './components/atlanta/streetLife';
import photosManifest from './data/photos.json';
import { dailyGreetings } from './data/dailyGreetings';
import { CAPTIONS_FILE, readCaptionOverrides } from './data/memoryCaptions';
import { muteMusicForPlayer, playAdventSound, unlockAdventAudio } from './adventAudio';
import { usePlayerAccount } from './competition/usePlayerAccount';
import './components/pint-scoreboard.css';

const SnowGlobe = lazy(() => import('./components/SnowGlobe'));
const MemoryGallery = lazy(() => import('./components/MemoryGallery'));
const GiftScene = lazy(() => import('./components/GiftScene'));
const Competition = lazy(() => import('./components/Competition'));
const CalendarPhotoEditor = lazy(() => import('./components/CalendarPhotoEditor'));
const CityHuntJournal = lazy(() => import('./components/atlanta/CityHuntJournal'));
const BASE = import.meta.env.BASE_URL;
const FRIENDS = Object.keys(dailyGreetings);
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const galleryCrops = {
  // Inside the photograph displayed on the screen in Upasana's Day 13 original.
  'memories/upasana/day-13.jpg': {
    left: 46 / 690,
    top: 67 / 1120,
    width: 602 / 690,
    height: 623 / 1120,
    aspect: 602 / 623,
  },
};

function displayName(slug) {
  return slug[0].toUpperCase() + slug.slice(1);
}

function readRoute() {
  const slug = location.hash.slice(1).toLowerCase().replace(/-preview$/, '');
  return FRIENDS.includes(slug) ? slug : null;
}

function subscribeMotion(listener) {
  motionPreference.addEventListener('change', listener);
  return () => motionPreference.removeEventListener('change', listener);
}

function readCompleted(slug, testing = false) {
  try {
    const key = (testing ? 'adv-preview:' : 'adv:') + slug;
    const days = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(days) ? days : [];
  } catch {
    return [];
  }
}

function useAtlantaDaylight(mode) {
  const [auto, setAuto] = useState(() => getAtlantaLight().daylight);
  useEffect(() => {
    const refresh = () => setAuto(getAtlantaLight().daylight);
    const minute = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(minute);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return mode === 'Auto' ? auto : Number(mode === 'Day');
}

function useLastOpenDay() {
  const [day, setDay] = useState(lastOpenCalendarDay);
  useEffect(() => {
    const refresh = () => setDay(lastOpenCalendarDay());
    const interval = setInterval(refresh, 30_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return day;
}

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [chapter, setChapter] = useState('globe');
  const [rendering3D, setRendering3D] = useState(null);
  const [lighting, setLighting] = useState('Auto');
  const daylight = useAtlantaDaylight(lighting);
  const account = usePlayerAccount();
  const testing = account.admin;
  const friend = testing || !account.client ? route
    : account.profile?.player_slug === route ? route : null;
  const roaming = rendering3D === true && ['walk', 'museum', 'stadium'].includes(chapter);
  const phase = friend ? (roaming ? chapter : 'calendar') : route ? 'welcome' : chapter;
  const reducedMotion = useSyncExternalStore(subscribeMotion, () => motionPreference.matches);
  const [completed, setCompleted] = useState(() => friend ? readCompleted(friend, testing) : []);
  const [cloudProgress, setCloudProgress] = useState(null);
  const [photoSlots, setPhotoSlots] = useState(null);
  const [photoLayouts, setPhotoLayouts] = useState(null);
  const [captionFile, setCaptionFile] = useState(null);
  const [customization, setCustomization] = useState(null);
  const [adminNotice, setAdminNotice] = useState('');
  const [tileEditorRatios, setTileEditorRatios] = useState(null);
  const [height, setHeight] = useState(1700);
  const [gallery, setGallery] = useState(false);
  const [previewPhotos, setPreviewPhotos] = useState(false);
  const [finale, setFinale] = useState(null);
  const [drawing, setDrawing] = useState(null);
  const [drawingImage, setDrawingImage] = useState(null);
  const [celebrating, setCelebrating] = useState(false);
  const [requestedWalkDay, setWalkDay] = useState(null);
  const lastOpenDay = useLastOpenDay();
  const walkDay = canOpenCalendarDay(requestedWalkDay, testing) ? requestedWalkDay : null;
  const [walkVenue, setWalkVenue] = useState('museum');
  const [walkPin, setWalkPin] = useState(null);
  const [walkStatus, setWalkStatus] = useState('loading');
  const [aerial, setAerial] = useState(false);
  const [cityPuzzle, setCityPuzzle] = useState(null);
  const [nearbyArtwork, setNearbyArtwork] = useState(-1);
  const [museumPreview, setMuseumPreview] = useState(false);
  const [museumRoom, setMuseumRoom] = useState(null);
  const [openedArtwork, setOpenedArtwork] = useState(null);
  const [bonusOpen, setBonusOpen] = useState(null);
  const walkOnLogin = useRef(false);
  const explorer = useRef({ outdoor: createWalker(), indoor: null, aerialView:{yaw:0,pitch:.24}, keys: new Set(), follow: false });
  const iframe = useRef(null);
  const calendarHeading = useRef(null);
  const competition = useCompetition({ friend, testing, iframe, profile: account.profile,
    open: Boolean(friend && (phase === 'calendar' || phase === 'walk')) });
  const bulletinStatus = !account.client || !competition.online || competition.boardError ? 'offline'
    : competition.board ? 'live' : 'loading';
  const calendarSettings = customization?.friend === friend ? customization : null;
  const photoLayout = calendarSettings?.layout ?? photoLayouts?.[friend];
  const customCaptions = calendarSettings?.captions;
  const pdfOptions = calendarSettings?.pdf_options;
  const pdfStatus = !account.client ? 'ready' : calendarSettings ? (calendarSettings.failed ? 'unavailable' : 'ready') : 'loading';
  const savedCaptions = useMemo(() => friend && captionFile ? {
    ...captionFile[friend], ...readCaptionOverrides(friend), ...customCaptions,
  } : null, [friend, captionFile, customCaptions]);
  const playerId = !testing && friend && account.profile?.player_slug === friend ? account.profile.id : null;
  const hunt = useCityHunt({active:phase==='walk',client:account.client,playerId,friend,testing});
  useEffect(()=>{
    explorer.current.huntStep=Number.isInteger(hunt.solved) ? hunt.solved : null;
  },[hunt.solved]);
  useEffect(()=>{ explorer.current.recordHuntVisit=hunt.recordVisit; },[hunt.recordVisit]);
  useEffect(()=>{ setBonusOpen(null); },[friend,phase,testing]);
  const sharedMuseum = useMuseumCollection({
    active:phase === 'museum', preview:testing && museumPreview, client:account.client, viewerKey:account.admin ? 'calendar-admin' : playerId, base:BASE,
  });
  const syncedDays = playerId && cloudProgress?.playerId === playerId ? cloudProgress.days : null;
  const openDays = Array.from({ length: testing ? 24 : lastOpenDay }, (_, index) => index + 1);
  const venue = { museum: museumSite, aquarium: aquariumSite, cafe: cafeSite, market: ponceSite, news: bulletinSite, stadium: stadiumSite, scooters: scooterSite,
    pin: { id: 'pin', label: 'Map pin', point: walkPin } };
  const destination = walkDay ? destinationForDay(walkDay) : venue[walkVenue];

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    const assigned = account.admin ? route ?? FRIENDS[0] : account.profile?.player_slug;
    if (phase !== 'welcome' || !FRIENDS.includes(assigned)) return;
    if (route) history.replaceState(history.state, '', `#${assigned}`);
    else location.hash = assigned;
    setRoute(assigned);
    if (walkOnLogin.current && rendering3D && !account.admin) {
      setWalkDay(openCalendarDays().at(-1) ?? null);
      setWalkStatus('loading');
      setChapter('walk');
    }
    walkOnLogin.current = false;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [phase, route, account.admin, account.profile?.player_slug, rendering3D]);
  useEffect(() => {
    setCompleted(friend ? readCompleted(friend, testing) : []);
    setHeight(1700);
    setGallery(false);
    setPreviewPhotos(false);
    setFinale(null);
    setTileEditorRatios(null);
    setOpenedArtwork(null);
    setCityPuzzle(null);
    setAdminNotice('');
    setCelebrating(false);
    muteMusicForPlayer(false);
    if (friend) calendarHeading.current?.focus({preventScroll:true});
  }, [route, friend, testing]);
  useEffect(() => {
    if (!playerId || !account.client) return;
    let request;
    async function restoreProgress() {
      request?.abort();
      request = new AbortController();
      const { signal } = request;
      const { data, error } = await account.client.from('puzzle_results').select('puzzle_day')
        .eq('user_id', playerId).abortSignal(signal);
      if (!signal.aborted && !error && Array.isArray(data)) {
        setCloudProgress({ playerId, days: data.map(row => row.puzzle_day) });
      }
    }
    restoreProgress();
    window.addEventListener('online', restoreProgress);
    window.addEventListener('focus', restoreProgress);
    return () => {
      request?.abort();
      window.removeEventListener('online', restoreProgress);
      window.removeEventListener('focus', restoreProgress);
    };
  }, [account.client, playerId]);
  useEffect(() => {
    if (syncedDays?.length) iframe.current?.contentWindow?.postMessage({
      type: 'pint-synced-progress', friend, days: syncedDays,
    }, location.origin);
  }, [friend, syncedDays]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(BASE + 'data/calendar-photos.json', { signal: controller.signal })
      .then(response => response.ok ? response.json() : {})
      .then(layouts => setPhotoLayouts(layouts ?? {}))
      .catch(() => { if (!controller.signal.aborted) setPhotoLayouts({}); });
    fetch(BASE + CAPTIONS_FILE, { signal: controller.signal, cache: 'no-store' })
      .then(response => response.ok ? response.json() : {})
      .then(captions => setCaptionFile(captions ?? {}))
      .catch(() => { if (!controller.signal.aborted) setCaptionFile({}); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!friend || !account.client) return;
    const controller = new AbortController();
    const { signal } = controller;
    account.client.from('calendar_customizations').select().eq('friend', friend)
      .abortSignal(signal).maybeSingle().then(({ data, error }) => {
        if (!signal.aborted) setCustomization({ friend, ...data, failed: Boolean(error) });
      });
    return () => controller.abort();
  }, [account.client, friend, testing]);
  useEffect(() => {
    if (photoLayout) iframe.current?.contentWindow?.postMessage({ type: 'pint-photo-layout', friend, layout: photoLayout }, location.origin);
  }, [friend, photoLayout]);
  useEffect(() => {
    if (savedCaptions) iframe.current?.contentWindow?.postMessage({
      type: 'pint-memory-captions', friend, captions: savedCaptions,
    }, location.origin);
  }, [friend, savedCaptions]);
  useEffect(() => {
    iframe.current?.contentWindow?.postMessage({ type: 'pint-pdf-options', friend, options: pdfOptions, status: pdfStatus }, location.origin);
  }, [friend, pdfStatus, pdfOptions]);
  useEffect(() => {
    if (chapter === 'entering' && (reducedMotion || rendering3D === false)) setChapter('welcome');
  }, [chapter, reducedMotion, rendering3D]);
  useEffect(() => {
    if (phase !== 'calendar' || cityPuzzle === null || !friend) return;
    if (!canOpenCalendarDay(cityPuzzle, testing)) {
      setCityPuzzle(null);
      return;
    }
    const send = () => {
      if (canOpenCalendarDay(cityPuzzle, testing)) iframe.current?.contentWindow?.postMessage({
        type: 'pint-open-city-puzzle', friend, day: cityPuzzle,
      }, location.origin);
    };
    send();
    const retry = setInterval(send, 300);
    return () => clearInterval(retry);
  }, [phase, cityPuzzle, friend, testing]);
  useEffect(() => {
    if (!friend || friend === 'upasana') return;
    const controller = new AbortController();
    fetch(BASE + `data/${friend}-photos.json`, { signal: controller.signal })
      .then(response => response.ok ? response.json() : {})
      .then(photos => setPhotoSlots({ friend, photos }))
      .catch(() => {});
    return () => controller.abort();
  }, [friend]);
  useEffect(() => {
    if (!drawing || drawing.friend !== friend) return;
    const url = URL.createObjectURL(drawing.png);
    setDrawingImage({ drawing, url });
    return () => URL.revokeObjectURL(url);
  }, [drawing, friend]);
  useEffect(() => {
    if (!celebrating) return;
    const timer = setTimeout(() => {
      setCelebrating(false);
      setGallery('unlocked');
    }, celebrating.score ? 2300 : reducedMotion ? 500 : 1750);
    return () => clearTimeout(timer);
  }, [celebrating, reducedMotion]);

  function choose(slug) {
    location.hash = slug;
    setRoute(slug);
    if (walkOnLogin.current && rendering3D && !account.admin) startWalk(openCalendarDays().at(-1) ?? null);
    walkOnLogin.current = false;
    window.scrollTo({top:0, behavior:'instant'});
  }

  function openTileEditor() {
    const cells = iframe.current?.contentDocument?.querySelectorAll('.doors .cell') ?? [];
    setTileEditorRatios(Array.from(cells, cell => {
      const { width, height } = cell.getBoundingClientRect();
      return height > 0 ? width / height : 1;
    }));
  }

  function saveTilePhotos(layout) {
    setCustomization(current => current?.friend === friend ? { ...current, layout } : current);
  }

  function saveGalleryCaptions(captions) {
    setCustomization(current => current?.friend === friend ? { ...current, captions } : current);
  }

  async function exitTesting() {
    setAdminNotice('');
    try {
      const { error } = await account.client.auth.signOut({ scope: 'local' });
      if (error) throw error;
      leaveCalendar('welcome');
    } catch {
      setAdminNotice('Couldn’t exit testing mode. Try again.');
    }
  }

  function leaveCalendar(destination) {
    if (location.hash) location.hash = '';
    setRoute(null);
    walkOnLogin.current = false;
    explorer.current.outdoor = createWalker();
    setChapter(destination);
    window.scrollTo({top:0, behavior:'instant'});
  }

  function startWalk(day, venue = 'museum') {
    setWalkDay(canOpenCalendarDay(day, testing) ? day : null);
    setWalkVenue(venue);
    setWalkStatus('loading');
    setAerial(false);
    explorer.current.follow = false;
    explorer.current.keys.clear();
    setChapter('walk');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function openWalkDestination(interior = false) {
    if (walkStatus !== 'arrived' && phase !== 'stadium') return;
    if (destination.point || destination.outdoorOnly) return;
    if (walkDay !== null && !canOpenCalendarDay(walkDay, testing)) return;
    explorer.current.follow = false;
    explorer.current.keys.clear();
    if (walkDay && !interior) {
      setCityPuzzle(walkDay);
      setChapter('calendar');
    } else if (destination.id === 'stadium') {
      explorer.current.outdoor.riding = false;
      explorer.current.indoor = { x: 0, z: 14 * stadiumScale[2], yaw: -.17, pitch: .13 };
      setChapter('stadium');
    } else openMuseum();
  }

  function exitMuseum() {
    const outdoor=explorer.current.outdoor;
    Object.assign(outdoor,{x:2.075,z:.750,yaw:Math.PI,vx:0,vz:0,touch:null});
    setOpenedArtwork(null);
    startWalk(walkDay,walkVenue);
  }

  function openHunt(stop) {
    const state=explorer.current;
    state.follow=false;
    state.keys.clear();
    Object.assign(state.outdoor,{vx:0,vz:0,touch:null});
    setBonusOpen(stop);
  }

  function openMuseum() {
    const state = explorer.current;
    if (phase !== 'walk' || !state.cityMap?.nearbyMuseum) return;
    state.follow = false;
    state.keys.clear();
    state.outdoor.riding = false;
    state.indoor = { x: 0, z: .72, yaw: completed.length ? -.49 : 0, pitch: .035 };
    setAerial(false);
    setNearbyArtwork(-1);
    setMuseumRoom(null);
    setChapter('museum');
  }

  useEffect(() => {
    function buttonSound(event) {
      const target = event.target.closest?.('button, a[href], summary, input[type="checkbox"]');
      if (target && !target.closest('.calendar-audio')) playAdventSound(target.dataset.adventCue || 'tap');
    }
    function calendarSound(event) {
      playAdventSound(event.detail);
    }
    function songRevealAudio(event) {
      muteMusicForPlayer(event.detail, 'song-reveal');
    }
    document.addEventListener('click', buttonSound, true);
    window.addEventListener('pointerup', unlockAdventAudio, true);
    window.addEventListener('keydown', unlockAdventAudio, true);
    window.addEventListener('pint-audio', calendarSound);
    window.addEventListener('pint-audio-unlock', unlockAdventAudio);
    window.addEventListener('pint-song-reveal', songRevealAudio);
    return () => {
      document.removeEventListener('click', buttonSound, true);
      window.removeEventListener('pointerup', unlockAdventAudio, true);
      window.removeEventListener('keydown', unlockAdventAudio, true);
      window.removeEventListener('pint-audio', calendarSound);
      window.removeEventListener('pint-audio-unlock', unlockAdventAudio);
      window.removeEventListener('pint-song-reveal', songRevealAudio);
    };
  }, []);

  useEffect(() => {
    const onMessage = event => {
      if (event.origin !== location.origin || event.source !== iframe.current?.contentWindow) return;
      if (event.data?.type === 'pint-calendar-ready' && event.data.friend === friend) {
        event.source.postMessage({
          type: 'pint-calendar-context', friend, testing, layout: photoLayout, syncedDays, captions: savedCaptions, pdfOptions, pdfStatus,
        }, location.origin);
      }
      if (event.data?.type === 'pint-city-puzzle-opened' && event.data.friend === friend) setCityPuzzle(null);
      if (event.data?.type === 'pint-return-to-city' && event.data.friend === friend && rendering3D) startWalk(event.data.day);
      if (event.data?.type === 'pint-save-pdf-options' && event.data.friend === friend && testing) {
        const { options, requestId } = event.data;
        account.client.rpc('save_calendar_pdf_options', { p_friend: friend, p_options: options }).then(({ data, error }) => {
          if (!error && data) setCustomization(current => current?.friend === friend ? { ...current, pdf_options: data } : current);
          event.source.postMessage({ type: 'pint-pdf-options-saved', requestId, options: error ? null : data }, location.origin);
        });
      }
      if (event.data?.type === 'pint-resize') setHeight(Math.max(700, Math.min(10000, Number(event.data.height) || 1700)));
      if (event.data?.type === 'pint-progress') {
        setCompleted(Array.isArray(event.data.completed) ? event.data.completed : friend ? readCompleted(friend, testing) : []);
        setPreviewPhotos(Boolean(testing && event.data.photoPreview));
        muteMusicForPlayer(event.data.spotifyOpen === true);
      }
      if (event.data?.type === 'pint-show-memory' && Number.isInteger(event.data.day) && event.data.day >= 1 && event.data.day <= 24) {
        setCompleted(Array.isArray(event.data.completed) ? event.data.completed : readCompleted(friend, testing));
        setGallery(event.data.day);
      }
      if (event.data?.type === 'pint-scroll') iframe.current.scrollIntoView({block:'start', behavior:'instant'});
      if (event.data?.type === 'pint-finale' && friend && typeof event.data.message === 'string') {
        setFinale({ friend, message: event.data.message });
      }
      const newDrawing = event.data?.type === 'pint-drawing-complete';
      if ((newDrawing || event.data?.type === 'pint-drawing-saved') && friend && event.data.drawing instanceof Blob
        && event.data.drawing.type === 'image/png' && typeof event.data.farewell === 'string') {
        const result = { friend, testing, png: event.data.drawing, farewell: event.data.farewell };
        setDrawing(current => newDrawing || current?.friend !== friend || current.testing !== testing ? result : current);
        if (newDrawing) {
          setCompleted(previous => [...new Set([...previous, ...readCompleted(friend, testing), 24])]);
          setCelebrating({ score: event.data.score });
          playAdventSound('airdraw');
        }
      }
    };
    addEventListener('message', onMessage);
    return () => removeEventListener('message', onMessage);
  }, [friend, testing, photoLayout, syncedDays, savedCaptions, pdfOptions, pdfStatus, account.client, rendering3D]);

  const allPhotos = (photoSlots?.friend === friend ? photoSlots?.photos : photosManifest[friend]) || {};
  const photoForDay = day => {
    const sourceDay = photoLayout?.order?.[day - 1] ?? day;
    const path = allPhotos[sourceDay];
    return {
      day,
      sourceDay,
      url: typeof path === 'string' && path ? BASE + path : null,
      crop: galleryCrops[path],
    };
  };
  const unlocked = [...new Set(completed)]
    .filter(day => openDays.includes(day))
    .sort((a, b) => a - b)
    .map(photoForDay);
  const galleryPhotos = gallery === 'preview' ? Array.from({length:24}, (_, i) => photoForDay(i+1)) : unlocked;
  const finishedDrawing = drawing && drawing.friend === friend && drawing.testing === testing
    && drawingImage?.drawing === drawing && openDays.includes(24) && completed.includes(24)
    ? { url: drawingImage.url, farewell: drawing.farewell } : null;
  const galleries = phase === 'museum' ? museumGalleries.map(room => {
    if (testing && museumPreview) {
      const options=sharedMuseum?.customizations?.[room.slug];
      const captions={...captionFile?.[room.slug], ...readCaptionOverrides(room.slug), ...options?.captions};
      const photos=unlockedMuseumPhotos(Array.from({length:24},(_,i)=>({day:i+1})),
        sharedMuseum?.assets?.[room.slug],options?.layout ?? photoLayouts?.[room.slug],BASE,galleryCrops)
        .map(photo=>({...photo,caption:captions[photo.sourceDay] ?? ''}));
      return {...room, photos};
    }
    let photos=unlockedMuseumPhotos(sharedMuseum?.unlocks?.[room.slug],sharedMuseum?.assets?.[room.slug],
      photoLayouts?.[room.slug],BASE,galleryCrops);
    if (room.slug===friend && !testing) {
      const personal=new Map(photos.map(photo=>[photo.day,photo]));
      for(const day of new Set([...completed,...(syncedDays ?? [])])) {
        if (!Number.isInteger(day) || day<1 || day>24 || !openDays.includes(day)) continue;
        const photo=photoForDay(day);
        if(photo.url) personal.set(day,photo);
      }
      photos=[...personal.values()].sort((a,b)=>a.day-b.day).map(photo=>({
        ...photo,caption:savedCaptions?.[photo.sourceDay] ?? '',
      }));
      if(finishedDrawing) photos.push({url:finishedDrawing.url,caption:'A memory in your own hand'});
    }
    return { ...room,photos };
  }) : [];
  const museumPhotos = galleries.flatMap(room=>room.photos);
  const galleryCount = (previewPhotos ? 24 : unlocked.length) + Number(Boolean(finishedDrawing));
  const galleryTooltip = galleryCount
    ? `Explore ${galleryCount} ${galleryCount === 1 ? 'memory' : 'memories'} in 3D`
    : 'Solve a puzzle to unlock the Memory Gallery';

  const utilityControls = phase !== 'entering' && <>
    <AtlantaLighting value={lighting} onChange={setLighting}/>
    <CalendarAudio showRecord={phase === 'walk'}/>
  </>;

  return (
    <div className={`app-root atlanta-app ${daylight >= .5 ? 'atlanta-day' : 'atlanta-night'}`} data-phase={phase}>
      <div className="atlanta-stage">
        <SceneFallback fallback={<StaticAtlanta phase={phase} onReady={setRendering3D}/>}>
          <Suspense fallback={null}>
            <SnowGlobe phase={phase} daylight={daylight} reducedMotion={reducedMotion}
              friend={friend} board={competition.board} bulletinStatus={bulletinStatus}
              explorer={explorer} destination={destination} walkDay={walkDay} onWalkStatus={setWalkStatus}
              aerial={aerial} onAerial={setAerial}
              galleries={galleries} onNearby={setNearbyArtwork} onMuseumRoom={setMuseumRoom} onMuseumExit={exitMuseum}
              onReady={setRendering3D} onArrive={() => setChapter('welcome')}/>
          </Suspense>
        </SceneFallback>
      </div>

      {(phase === 'globe' || phase === 'entering' || phase === 'welcome') && <FloatingMemories photos={photosManifest.upasana} base={BASE} editable={import.meta.env.DEV && phase === 'globe'}/>}

      {phase !== 'walk' && utilityControls && <div className="atlanta-utility atlanta-utility-global">{utilityControls}</div>}
      {(phase === 'globe' || phase === 'entering') && (
        <Entry phase={phase} ready={rendering3D !== null}
          onEnter={() => {
            playAdventSound('flight');
            walkOnLogin.current = rendering3D === true;
            setChapter(current => current === 'globe'
              ? (reducedMotion || !rendering3D ? 'welcome' : 'entering') : current);
          }}/>
      )}
      {phase === 'welcome' && <WelcomeOverlay account={account} friends={FRIENDS} onChoose={choose}/>}
      {roaming && <WalkOverlay phase={phase} controls={utilityControls} day={walkDay} days={openDays}
        destination={destination} board={competition.board} bulletinStatus={bulletinStatus} status={walkStatus} explorer={explorer} nearby={nearbyArtwork} photos={museumPhotos}
        galleries={galleries} museumRoom={museumRoom} museumUnavailable={sharedMuseum?.unavailable}
        museumPreview={testing && museumPreview} onMuseumPreview={testing ? () => {
          setNearbyArtwork(-1);
          setOpenedArtwork(null);
          setMuseumPreview(value=>!value);
        } : undefined}
        museumLoading={testing && museumPreview && !sharedMuseum}
        aerial={aerial} onAerial={setAerial} onMuseum={openMuseum}
        onHunt={()=>openHunt('journal')}
        onBonus={()=>{
          const stop=explorer.current.cityMap?.nearbyBonus;
          if (stop) openHunt(stop);
        }}
        onDestination={value => {
          if (value === String(walkDay ?? destination.id)) return;
          const isVenue = Object.hasOwn(venue, value);
          const day = isVenue ? null : Number(value);
          if (!isVenue && !canOpenCalendarDay(day, testing)) return;
          explorer.current.follow = false;
          setWalkVenue(isVenue ? value : 'museum');
          setWalkDay(day);
          setWalkStatus('loading');
        }} onPin={point => {
          explorer.current.follow = false;
          setWalkPin(point);
          setWalkVenue('pin');
          setWalkDay(null);
          setWalkStatus('loading');
        }} onOpen={openWalkDestination} onCalendar={() => setChapter('calendar')} onExit={phase==='museum' ? exitMuseum : () => startWalk(walkDay, walkVenue)}
        onInspect={index => {
          explorer.current.keys.clear();
          setOpenedArtwork(museumPhotos[index] ?? null);
        }}/>}
      {phase === 'museum' && openedArtwork && <MuseumArtwork photo={openedArtwork} onClose={() => setOpenedArtwork(null)}/>}
      {phase === 'walk' && bonusOpen === 'journal' && <Suspense fallback={null}>
        <CityHuntJournal solved={hunt.solved} visited={hunt.visited} testing={testing} onVisit={openHunt}
          onRetry={hunt.retry} onClose={()=>setBonusOpen(null)}/>
      </Suspense>}
      {phase === 'walk' && Number.isInteger(bonusOpen) && <CityBonusDialog key={bonusOpen} stop={bonusOpen}
        solved={hunt.solved} testing={testing} client={account.client} friend={friend}
        eligible={Boolean(playerId)}
        onSolve={progress=>{
          hunt.advance(progress);
          playAdventSound(bonusOpen===3 ? 'gift' : 'unlock');
        }} onClose={()=>setBonusOpen(null)}/>}
      {friend && (
        <div className="atlanta-calendar-content" hidden={phase !== 'calendar'}>
          <main className="calendar-shell calendar-with-pint-board">
            <div className="calendar-head">
              <div className="eyebrow">a December made for you <span aria-hidden="true">✳</span></div>
              <DailyGreeting key={route} friend={friend} testing={testing} headingRef={calendarHeading}/>
              <p>24 surprises, each with a little piece of our story.</p>
              {testing && <>
                <div className="puzzle-test-bar">
                  <p><strong>Testing mode</strong><span>All 24 dates are open. Test progress stays in this browser.</span></p>
                  <button type="button" className="puzzle-test-link" onClick={exitTesting}>Exit testing mode</button>
                </div>
                <div className="calendar-creator-tools">
                  <CalendarPicker label="Switch calendar for editing" value={friend}
                    choices={FRIENDS.map(slug => ({ value: slug, label: displayName(slug) }))} onChange={choose}/>
                  <button type="button" onClick={() => setGallery('preview')}>Edit gallery captions</button>
                  <button type="button" onClick={openTileEditor}
                    disabled={!photoLayouts || !calendarSettings || calendarSettings.failed || !Object.keys(allPhotos).length}>Edit tile photos</button>
                </div>
                {calendarSettings?.failed && <p role="status">Shared editor settings couldn’t load. Reopen the calendar to retry.</p>}
                {adminNotice && <p role="alert">{adminNotice}</p>}
              </>}
            </div>
            <div className="calendar-sidebar" data-walk-available={rendering3D === true}>
              <Suspense fallback={null}><Competition friend={friend} testing={testing} state={competition} account={account}/></Suspense>
              <div className="calendar-sidebar-actions">
                {rendering3D && <button className="calendar-sidebar-button" type="button" aria-label="Walk Atlanta" title="Walk Atlanta"
                  onClick={() => startWalk(openDays.at(-1) ?? null)}><Footprints size={21} aria-hidden="true"/></button>}
                <div className="calendar-gallery-control">
                  <button className="calendar-sidebar-button" type="button" aria-label="Memory gallery"
                    aria-describedby="calendar-gallery-tooltip"
                    onClick={() => setGallery(previewPhotos ? 'preview' : 'unlocked')} disabled={!galleryCount}>
                    <Images size={22} aria-hidden="true"/>
                  </button>
                  <span id="calendar-gallery-tooltip" className="calendar-gallery-tooltip" role="tooltip">{galleryTooltip}</span>
                </div>
                <button className="calendar-sidebar-button" type="button" aria-label="Back to snow globe" title="Back to snow globe"
                  onClick={() => leaveCalendar('globe')}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55"
                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M6.5 17a8 8 0 1 1 11 0m-11 0h11l2 4h-15zM12 7l-3 4h2l-2.5 3.5h7L13 11h2z"/>
                    <path d="M7 8h.01M17 8h.01M16.5 12.5h.01M7 12h.01"/>
                  </svg>
                </button>
              </div>
            </div>
            <div className="embedded-wrapper">
              <iframe key={`${friend}:${testing}`} ref={iframe} src={`${BASE}legacy.html?embed=1#${friend}`}
                title={`${displayName(friend)} Advent puzzles`} style={{height:height + 'px'}}
                allow="autoplay; camera; clipboard-write; encrypted-media; fullscreen; picture-in-picture"/>
            </div>
          </main>
          <div className="footer">Made with all the love, laughter, and questionable decisions ♡</div>
        </div>
      )}

      {celebrating && <div className="airdraw-fanfare" role="status">
        <div className="airdraw-fanfare-card">
          <span aria-hidden="true">✦</span>
          <strong>A new memory, made by you!</strong>
          {celebrating.score && <>
            <strong>{celebrating.score.points} / 100 points</strong>
            <progress value={celebrating.score.points} max={100} aria-label="Drawing points"/>
            <p>Accuracy {celebrating.score.accuracy}/70 · Speed {celebrating.score.speed}/30</p>
            <p>{celebrating.score.hints} hints · {celebrating.score.mistakes} mistakes · {Math.round(celebrating.score.elapsedMs / 1000)}s active</p>
            <p>{celebrating.score.testing ? 'Testing score' : 'Local score estimate'}</p>
          </>}
          <p>Opening the Memory Gallery…</p>
          {Array.from({length:12}, (_, i) => <i key={i} aria-hidden="true"
            style={{ '--spark-angle': `${i * 30}deg`, '--spark-delay': `${i * 22}ms` }}/>)}
        </div>
      </div>}
      <Suspense fallback={null}>
        {testing && tileEditorRatios && <CalendarPhotoEditor key={friend} friend={friend} client={account.client}
          layout={photoLayout} photos={allPhotos} ratios={tileEditorRatios} onSave={saveTilePhotos}
          onClose={() => setTileEditorRatios(null)}/>}
        {gallery && galleryPhotos.length > 0 && <MemoryGallery key={friend} friend={friend}
          editable={testing && Boolean(calendarSettings) && !calendarSettings.failed} client={account.client}
          savedCaptions={savedCaptions} onSaveCaptions={saveGalleryCaptions} initialDay={Number.isInteger(gallery) ? gallery : undefined}
          photos={galleryPhotos} drawing={finishedDrawing} reducedMotion={reducedMotion} onClose={() => setGallery(false)}/>}
        {finale && finale.friend === friend && <GiftScene reducedMotion={reducedMotion}
          message={finale.message} onClose={() => setFinale(null)}/>}
      </Suspense>
    </div>
  );
}
