const museumLot = [1.96,.44,.96];
export const museumRamp = { top:.178, foot:.338, width:.085 };
const museumPoint = (x,z) => [museumLot[0]+x*museumLot[2],museumLot[1]+z*museumLot[2]];
export const museumRampTop = museumPoint(0,museumRamp.top+.010);
export const museumRampFoot = museumPoint(0,museumRamp.foot);
export const museumFrontDoor = museumPoint(.125,.167);

// Lots in the walking view. Building positions preserve the districts while
// leaving clearance between geometry, roads, sidewalks, and the globe rim.
const lots = {
  "1100 Peachtree": [1.46, 0.52, 1],
  "1180 Peachtree": [1.74, 1.26, 0.96],
  "191 Peachtree Tower": [-1.56, -0.06, 0.96],
  "AT&T Midtown Center": [0.0, -0.92, 1],
  "Bank of America Plaza": [-0.14, -0.22, 0.96],
  "Fox Theatre": [0.055, 0.4, 1],
  "Georgia Tech Tower": [-0.08, -1.6, 0.72],
  "Georgia-Pacific Tower": [-2.12, -0.26, 0.92],
  "High Museum of Art": museumLot,
  "McCamish Pavilion": [0.82, -1.54, 0.96],
  "Mercedes-Benz Stadium": [-0.94, -1.6, 0.72],
  "One Atlantic Center": [1.9, -0.54, 1],
  "Promenade Tower": [1.98, 0.02, 1],
  "Truist Plaza": [-0.92, -0.48, 0.96],
  "Westin Peachtree Plaza": [-1.4, -0.68, 0.92],
  "Background 0": [-2.08, -0.7, 1],
  "Background 1": [-1.74, 0.42, 1],
  "Background 10": [0.58, 1.2, 0.86],
  "Background 11": [1.5, -1.36, 0.93],
  "Background 12": [0.98, 0.095, 0.79],
  "Background 13": [1.02, -0.22, 1],
  "Background 14": [1.088, 0.572, 1],
  "Background 15": [1.38, -0.14, 0.86],
  "Background 16": [1.66, -1.04, 0.86],
  "Background 17": [0.68, 0.058, 0.93],
  "Background 18": [1.5, 0.10, 0.79],
  "Background 19": [0.614, 0.61, 0.79],
  "Background 2": [-1.22, 0.4, 1],
  "Background 20": [-1.18, 1.21, 0.93],
  "Background 21": [-0.82, 0.62, 1],
  "Background 22": [0.76, 1.48, 1],
  "Background 3": [-1.08, 0.0, 0.93],
  "Background 4": [-1.54, -1.64, 0.79],
  "Background 5": [-0.54, -0.82, 0.79],
  "Background 6": [-0.68, 1.2, 1],
  "Background 7": [-0.38, 0.48, 1],
  "Background 8": [-0.72, 0.02, 1],
  "Background 9": [0.662, -0.46, 0.93],
};

export function moveBuildingsToLots(city) {
  const skyline=city.getObjectByName('Atlanta skyline');
  let background=0;
  const defaults=[];
  const place=(object,name)=>{
    const lot=lots[name];
    if(!object || !lot) return;
    const [x,z,scale]=lot;
    defaults.push([object,object.position.clone(),object.scale.clone()]);
    object.position.x=x;
    object.position.z=z;
    object.scale.multiplyScalar(scale);
  };
  for(const object of skyline.children) {
    place(object,object.name || 'Background '+background++);
  }
  for(const name of ['Fox Theatre','McCamish Pavilion','Georgia Tech Tower','Mercedes-Benz Stadium','High Museum of Art']) {
    place(city.getObjectByName(name),name);
  }
  city.updateWorldMatrix(true,true);
  return ()=>{
    for(const [object,position,scale] of defaults) {
      object.position.copy(position);
      object.scale.copy(scale);
    }
    city.updateWorldMatrix(true,true);
  };
}

export const walkPines = [
  [-2.1,0.62,0.38],[-1.81,1.18,0.46],[-1.70,1.38,0.3],[-1.68,1.22,0.28],
  [-2.2,0.046,0.31],[-1.33,1.64,0.32],[-.36,1.72,0.33],
  [-0.8,2.01,0.41],[-1.098,0.774,0.32],[-0.12,1.78,0.38],[0.12,2.01,0.37],
  [0.47,1.79,0.43],[0.61,1.91,0.3],[0.896,1.789,0.39],[1.97,1.13,0.34],
  [1.896,-1.12,0.38],[1.38,-1.13,0.29],
  [1.418,-1.606,0.35],[0.63,-2.14,0.34],[0.10,-2.26,0.46],[-0.406,-2.0,0.37],
  [-0.59,-2.134,0.31],[-2.085,-1.0,0.38],[0.00,1.73,0.41],
];
