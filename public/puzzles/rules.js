export const normal = value => String(value).normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g,'');
export const letters = grid => [...grid.join('')];

export function wordleScore(answer, guess) {
  const result = Array(answer.length).fill('absent');
  const unused = [...answer];
  for (let i=0; i<answer.length; i++) {
    if (guess[i]===answer[i]) { result[i]='correct'; unused[i]=null; }
  }
  for (let i=0; i<answer.length; i++) {
    if (result[i]==='correct') continue;
    const spot=unused.indexOf(guess[i]);
    if (spot>=0) { result[i]='present'; unused[spot]=null; }
  }
  return result;
}

export function crosswordEntries(grid) {
  const open = (r,c) => Boolean(grid[r]?.[c] && grid[r][c]!=='#');
  const entries=[];
  let number=0;
  for (let r=0;r<grid.length;r++) for(let c=0;c<grid[r].length;c++) {
    if (!open(r,c)) continue;
    const axes=[[0,1,'Across'],[1,0,'Down']].filter(([dy,dx])=>!open(r-dy,c-dx)&&open(r+dy,c+dx));
    if(!axes.length)continue;
    number++;
    for(const [dy,dx,axis] of axes){
      const cells=[];
      for(let y=r,x=c;open(y,x);y+=dy,x+=dx) cells.push(y*grid[0].length+x);
      entries.push({number,axis,cells,word:cells.map(i=>grid[Math.floor(i/grid[0].length)][i%grid[0].length]).join('')});
    }
  }
  return entries;
}

export function pathIsValid(path, width, straight = false) {
  if (!path.length || new Set(path).size!==path.length) return false;
  const steps=path.slice(1).map((cell,i)=>[Math.floor(cell/width)-Math.floor(path[i]/width),cell%width-path[i]%width]);
  return steps.every(([r,c])=>Math.max(Math.abs(r),Math.abs(c))===1
    && (!straight || r===steps[0][0] && c===steps[0][1]));
}

export function snakesValid(cells, regions) {
  const n=regions.length;
  const coords=cells.map(i=>[Math.floor(i/n),i%n]);
  return coords.length===n
    && new Set(coords.map(([r])=>r)).size===n
    && new Set(coords.map(([,c])=>c)).size===n
    && new Set(coords.map(([r,c])=>regions[r][c])).size===n
    && coords.every(([r,c],i)=>coords.slice(i+1).every(([s,t])=>Math.abs(r-s)>1||Math.abs(c-t)>1));
}

export const clueRuns = line => (line.join('').match(/1+/g) || []).map(run=>run.length);

export function mastermindScore(code, guess) {
  const exact=code.filter((value,i)=>value===guess[i]).length;
  const shared=[...new Set(code)].reduce((sum,value)=>sum+Math.min(code.filter(c=>c===value).length,guess.filter(c=>c===value).length),0);
  return {exact, misplaced:shared-exact};
}

export const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const encode = (message,key) => message.replace(/[A-Z]/g,ch=>key[alphabet.indexOf(ch)]);

export function countryFeedback(from, to) {
  const radians=Math.PI/180;
  const a=from[3]*radians,b=to[3]*radians,lon=(to[2]-from[2])*radians;
  const haversine=Math.sin((b-a)/2)**2+Math.cos(a)*Math.cos(b)*Math.sin(lon/2)**2;
  const distance=6371*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,haversine))));
  const bearing=Math.atan2(Math.sin(lon)*Math.cos(b),Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(lon));
  const direction=['N','NE','E','SE','S','SW','W','NW'][Math.round((bearing/radians+360)/45)%8];
  return {km:Math.round(distance), direction, proximity:Math.max(0,Math.round(100*(1-distance/(Math.PI*6371))))};
}

export function waffleStart(grid, swaps) {
  const cells=letters(grid);
  for(const [a,b] of swaps) [cells[a],cells[b]]=[cells[b],cells[a]];
  return cells;
}
