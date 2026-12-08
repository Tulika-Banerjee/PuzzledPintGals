import React from 'react';

const artwork = `${import.meta.env.BASE_URL}art/gift-hunt-notebook.png`;
const sheet = { width:1536, height:1024 };
const sketches = [
  [795,37,582,279],
  [790,329,577,308],
  [780,642,616,320],
];

function ArtworkCrop({ rect, className, description }) {
  const [x,y,width,height]=rect;
  const style={
    aspectRatio:`${width} / ${height}`,
    backgroundImage:`url("${artwork}")`,
    backgroundSize:`${sheet.width/width*100}% ${sheet.height/height*100}%`,
    backgroundPosition:`${x/(sheet.width-width)*100}% ${y/(sheet.height-height)*100}%`,
  };
  return <div className={className} style={style} role="img" aria-label={description}/>;
}

export function HuntSketch({ index, description }) {
  return <ArtworkCrop rect={sketches[index]} className="walk-hunt-sketch" description={description}/>;
}

export function ArchiveSketch({ index, description }) {
  const cell=index%8;
  const firstSheet=index<8;
  const image=`${import.meta.env.BASE_URL}art/journal-atlanta-${firstSheet ? 1 : 2}.webp`;
  return <div className="walk-hunt-sketch scrap-atlanta-sketch" role={description ? 'img' : undefined}
    aria-label={description} aria-hidden={description ? undefined : true} style={{
      backgroundImage:`url("${image}")`,
      backgroundSize:firstSheet ? '300% 300%' : '300% 200%',
      backgroundPosition:`${(cell%3)*50}% ${Math.floor(cell/3)*(firstSheet ? 50 : 100)}%`,
    }}/>;
}
