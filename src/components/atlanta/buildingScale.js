import { streetMeters } from './walkingMotion.js';

const firstFloorMeters = 3.85;
const upperFloorMeters = 3.16;
const doorMeters = 2.19;
const doorWidthMeters = 1.82;

export function neighborhoodFacade(width, depth, height) {
  const floor = firstFloorMeters*streetMeters;
  const frontWidth = (width+depth)/2;
  return {
    rows: Math.max(1,Math.round((height-floor)/(upperFloorMeters*streetMeters))),
    cols: Math.max(2,Math.round(frontWidth/(2.85*streetMeters))),
    groundRatio: floor/height,
    doorRatio: doorMeters/firstFloorMeters,
    doorWidth: doorWidthMeters*streetMeters/frontWidth,
  };
}
