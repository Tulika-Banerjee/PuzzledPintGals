const width = 960;
const height = 480;

export function createBroadcastCanvas(canvas = document.createElement('canvas')) {
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d');
}

function drawAnchor(ctx, time, moving) {
  const ellipse = (x,y,rx,ry,color) => {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.fill();
  };
  const polygon = (color,points) => {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach(point=>ctx.lineTo(...point));
    ctx.closePath();
    ctx.fill();
  };
  const studio=ctx.createLinearGradient(0,65,390,362);
  studio.addColorStop(0,'#132747');
  studio.addColorStop(1,'#3e6487');
  ctx.fillStyle=studio;
  ctx.fillRect(0,64,423,348);
  ctx.fillStyle='#84b2d056';
  for(let i=0;i<8;i++) ctx.fillRect(8+i*54,64,2,348);
  ctx.fillRect(0,244,423,2);
  ctx.fillStyle='#233550';
  for(let i=0;i<13;i++) ctx.fillRect(i*34,316-(i*37)%104,27,98+(i*37)%104);
  ctx.save();
  ctx.translate(209,246+(moving?Math.sin(time*2.8)*2:0));
  ellipse(0,-28,63,86,'#34202b');
  polygon('#171b39',[[-125,151],[-115,84],[-90,48],[-35,22],[39,22],[96,51],[121,89],[131,151]]);
  polygon('#62446e',[[-38,24],[-63,49],[-23,89],[0,148],[-71,95],[-62,68],[-83,56]]);
  polygon('#69496f',[[39,24],[61,49],[26,89],[4,148],[73,98],[61,71],[83,56]]);
  polygon('#e3d4bf',[[-27,25],[26,25],[17,74],[2,112],[-15,74]]);
  ellipse(0,17,22,35,'#a86a57');
  ellipse(-50,-39,8,13,'#c1836a');
  ellipse(50,-39,8,13,'#c1836a');
  ellipse(0,-42,49,62,'#d29577');
  polygon('#372530',[[-50,-25],[-62,-68],[-44,-107],[-12,-118],[26,-109],[53,-84],[50,-32],[36,-70],
    [11,-84],[-10,-83],[-26,-69],[-47,-63]]);
  ellipse(-49,-24,3.8,4.5,'#eacd92');
  ellipse(49,-24,3.8,4.5,'#eacd92');
  ellipse(-20,-48,10,2.4,'#684338');
  ellipse(20,-48,10,2.4,'#684338');
  const blink=moving && time%4.35>4.17;
  for(const x of [-20,20]) {
    ellipse(x,-39,7.3,blink ? 1.1 : 3.6,'#f6e3d1');
    if (!blink) ellipse(x,-39,3,3.3,'#302331');
  }
  polygon('#ad6d5d',[[2,-35],[-6,-17],[6,-16],[9,-20]]);
  const mouth=moving ? 2.7+5*Math.abs(Math.sin(time*11)*Math.sin(time*5.1)) : 2.2;
  ellipse(0,-7,12,mouth,'#6d3542');
  if (mouth>4) ellipse(0,-9,8,1.4,'#f5ded0');
  ctx.restore();
  ctx.fillStyle='#25304d';
  ctx.fillRect(0,385,425,28);
  ctx.fillStyle='#d9ac71';
  ctx.fillRect(0,385,425,3);
}

export function drawNewsBroadcast(ctx,{ edition,status,board,time=0,moving=false }) {
  const slideDuration = 3.6;
  const page = Math.floor(time/slideDuration)%(edition.segments.length+Number(!board));
  const slide = edition.segments[board ? page : page-1];
  function label(value,x,y,size,color,max=width-24) {
    ctx.font=`800 ${size}px system-ui`;
    ctx.fillStyle=color;
    ctx.fillText(value,x,y,max);
  }
  ctx.fillStyle='#0d172b';
  ctx.fillRect(0,0,width,height);
  drawAnchor(ctx,time,moving);
  ctx.fillStyle='#b02237';
  ctx.fillRect(0,0,width,66);
  label('CNN',26,49,53,'#fff8ed');
  label('PINT GAMES',167,48,40,'#fff8ed');
  ctx.fillStyle='#f8d689';
  ctx.fillRect(777,14,160,39);
  label(status==='live'?'LIVE':'BULLETIN',792,42,26,'#361e30',130);
  const x=454;
  if (slide) {
    const [segment, title, metric, detail] = slide;
    label(segment,x,117,30,'#b9d3ff',474);
    label(title,x,200,68,'#fff8ef',472);
    label(metric,x,306,83,'#ffda89',468);
    label(detail,x,376,31,'#e0ecff',471);
  } else {
    label('PINT BOARD',x,145,44,'#fff8ef',477);
    label(status==='offline'?'Score feed offline':'Loading scores…',x,221,39,'#ffda89',475);
  }
  const wireX = 161;
  ctx.fillStyle='#f3ca84';
  ctx.fillRect(0,413,width,67);
  ctx.fillStyle='#26364f';
  ctx.fillRect(0,413,wireX,67);
  label('PINT WIRE',15,456,25,'#fff8ef',131);
  ctx.save();
  ctx.beginPath();
  ctx.rect(wireX+12,413,width-wireX-22,67);
  ctx.clip();
  const ticker = status==='offline' ? [board ? 'Last loaded standings' : 'Score feed offline',...edition.ticker] : edition.ticker;
  if (moving) {
    ctx.font='800 32px system-ui';
    const line = ticker.join('    ◆    ')+'    ◆    ';
    const lineWidth = ctx.measureText(line).width;
    const left = wireX+18-(time*115)%lineWidth;
    ctx.fillStyle='#202039';
    ctx.fillText(line,left,456);
    ctx.fillText(line,left+lineWidth,456);
  } else {
    label(ticker[0],wireX+18,456,34,'#202039',width-wireX-32);
  }
  ctx.restore();
}
