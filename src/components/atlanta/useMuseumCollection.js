import { useEffect, useState } from 'react';
import { museumGalleries } from './museumPlan';
import photosManifest from '../../data/photos.json';

export default function useMuseumCollection({ active, preview, client, viewerKey, base }) {
  const [snapshot,setSnapshot]=useState(null);
  useEffect(()=>{
    if (!active || !viewerKey || (!client && !preview)) return;
    const controller=new AbortController();
    const {signal}=controller;
    let request=0;
    const albums=Promise.all(museumGalleries.map(async ({slug})=>{
      if (slug==='upasana') return [slug,photosManifest.upasana];
      try {
        const response=await fetch(base+'data/'+slug+'-photos.json',{signal});
        if (response.ok) return [slug,await response.json()];
      } catch(error) {
        if (signal.aborted) throw error;
      }
      return [slug,{}];
    }));
    async function load(){
      const generation=++request;
      try {
        const query = preview
          ? client?.from('calendar_customizations').select('friend,layout,captions').abortSignal(signal)
          : client.rpc('get_museum_collection').abortSignal(signal);
        const [response,assets]=await Promise.all([query,albums]);
        if (signal.aborted || generation!==request) return;
        const { data, error }=response ?? {};
        if (preview) {
          const customizations=Object.fromEntries((Array.isArray(data)?data:[]).filter(row=>row?.friend).map(row=>[row.friend,row]));
          setSnapshot({viewerKey,preview,customizations,assets:Object.fromEntries(assets),unavailable:Boolean(error)});
        } else {
          if(error || !data || typeof data!=='object' || Array.isArray(data)) throw new Error('Invalid museum response');
          setSnapshot({viewerKey,preview,unlocks:data,assets:Object.fromEntries(assets)});
        }
      } catch {
        if (!signal.aborted && generation===request) setSnapshot(current=>current?.viewerKey===viewerKey && current.preview===preview && current.assets
          ? { ...current, unavailable:true } : {viewerKey,preview,unavailable:true});
      }
    }
    load();
    window.addEventListener('focus',load);
    window.addEventListener('online',load);
    return ()=>{
      controller.abort();
      window.removeEventListener('focus',load);
      window.removeEventListener('online',load);
    };
  },[active,preview,client,viewerKey,base]);
  return snapshot?.viewerKey===viewerKey && snapshot.preview===preview ? snapshot : null;
}
