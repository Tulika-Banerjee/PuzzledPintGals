import { useCallback, useEffect, useState } from 'react';
import { archivePlaces, giftArchivePlaces } from './archivePlaces';

function readVisits(key) {
  try {
    const visits=JSON.parse(localStorage.getItem(key));
    return Array.isArray(visits)
      ? visits.map(id=>Number.isInteger(id) ? giftArchivePlaces[id-1] : id).filter(id=>Object.hasOwn(archivePlaces,id))
      : [];
  } catch {
    return [];
  }
}

export default function useCityHunt({ active, client, playerId, friend, testing }) {
  const [saved,setSaved] = useState({});
  const [preview,setPreview] = useState({});
  const [retry,setRetry] = useState(0);
  const [visits,setVisits] = useState({});
  const visitKey = friend ? `pint-hunt-visits:${testing ? 'testing' : playerId ?? 'local'}:${friend}` : null;
  const recordVisit = useCallback(stop=>{
    if (!visitKey || !Object.hasOwn(archivePlaces,stop)) return;
    setVisits(current=>{
      const previous=current[visitKey] ?? (testing ? [] : readVisits(visitKey));
      return previous.includes(stop) ? current : {...current,[visitKey]:[...previous,stop]};
    });
  },[visitKey,testing]);

  useEffect(()=>{
    if (!visitKey || testing || !visits[visitKey]) return;
    try {
      localStorage.setItem(visitKey,JSON.stringify(visits[visitKey]));
    } catch {}
  },[visitKey,visits,testing]);

  useEffect(()=>{
    if (!active || !client || !playerId || testing) return;
    const request = new AbortController();
    setSaved(current=>({...current,[playerId]:null}));
    client.rpc('get_city_gift_hunt').abortSignal(request.signal).then(({data,error})=>{
      if (request.signal.aborted) return;
      setSaved(current=>({...current,[playerId]:!error && Number.isInteger(data) && data>=0 && data<=3 ? data : 'error'}));
    }).catch(()=>{
      if (!request.signal.aborted) setSaved(current=>({...current,[playerId]:'error'}));
    });
    return ()=>request.abort();
  },[active,client,playerId,retry,testing]);

  function advance(solved) {
    if (testing) setPreview(previous=>({...previous,[friend]:{...previous[friend],[solved]:true}}));
    else {
      setSaved(current=>({...current,[playerId]:solved}));
      if (solved===3) window.dispatchEvent(new Event('pint-city-bonus-confirmed'));
    }
  }

  const next = [1,2,3].find(stop=>!preview[friend]?.[stop]) ?? 4;
  const solved = testing ? next-1
    : !playerId ? 0 : saved[playerId] ?? null;
  const places = visitKey ? visits[visitKey] ?? (testing ? [] : readVisits(visitKey)) : [];
  const pastStops = Number.isInteger(solved) ? giftArchivePlaces.slice(0,solved) : [];
  const visited = [...new Set([...places,...pastStops])];
  return { solved,visited,recordVisit,advance,retry:()=>setRetry(value=>value+1) };
}
