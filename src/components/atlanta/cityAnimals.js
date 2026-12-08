export function nearestShore(x,z,polygons,canCross) {
  let shore = null, range = .095;
  eachShoreSegment(x,z,polygons,(px,pz,gap)=>{
    if (gap>=range || gap<.001) return;
    // End the line on the bank, just short of the water collision boundary.
    const bank=[px+(x-px)*.004/gap,pz+(z-pz)*.004/gap];
    if (!canCross([x,z],bank)) return;
    shore=[px,pz]; range=gap;
  });
  return shore;
}

export function shoreDistance(x,z,polygons) {
  let distance=Infinity;
  eachShoreSegment(x,z,polygons,(_px,_pz,gap)=>{ distance=Math.min(distance,gap); });
  return distance;
}

function eachShoreSegment(x,z,polygons,visit) {
  for (const polygon of polygons) for (let i=0;i<polygon.length;i++) {
    const [ax,az]=polygon[i], [bx,bz]=polygon[(i+1)%polygon.length];
    const dx=bx-ax,dz=bz-az;
    const length=dx*dx+dz*dz;
    if (!length) continue;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/length));
    const px=ax+t*dx,pz=az+t*dz;
    visit(px,pz,Math.hypot(x-px,z-pz));
  }
}

export function animalNearby(explorer) {
  if (explorer.outdoor.riding) return null;
  if (explorer.cityMap?.gooseShore) return { id:'geese', label:'Feed the geese' };
  const dog = explorer.nearbyDog ?? explorer.nearbyRivalDog ?? explorer.companionDog;
  return dog ? { id:dog, label:`Pet ${dog}` } : null;
}
