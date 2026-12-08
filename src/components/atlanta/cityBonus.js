export const bonusPoints = 100;
export const giftStops = [
  { id:1, title:'The hidden gift', location:'Georgia Aquarium', point:[-1.200,1.811],
    clue:'an ocean indoors' },
  { id:2, title:'The Missing T', location:'Tech Tower', point:[.045,-1.964],
    clue:'four faces, four letters' },
  { id:3, title:'The lakeside gift', location:'Piedmont Park footbridge',
    clue:'A feathered crossing' },
];

export function activeGiftStop(solved) {
  return Number.isInteger(solved) ? giftStops[solved]?.id ?? 0 : 0;
}

// Keep the original IDs for the deployed solve_city_gift function.
export const giftPenguins = [
  { id:'star', label:'Waffles', scarf:'#a75d43' },
  { id:'mug', label:'Mochi', scarf:'#647bab' },
  { id:'candle', label:'Pip', scarf:'#b95568' },
  { id:'bell', label:'Pickles', scarf:'#4e8b71' },
  { id:'mitten', label:'Bean', scarf:'#89669c' },
];

export const penguinClues = [
  'Pip floats immediately to the left of Bean.',
  'Mochi floats exactly two spots to the left of Waffles.',
  'Pickles floats somewhere to the right of Bean.',
  'Waffles is farther from Pip than from Pickles.',
];

export const giftHuntRules = [
  'Find three hidden gifts around Atlanta. The first clue gets you started.',
  'Solve each gift to uncover the next location. The journal keeps the clues you’ve earned.',
  `Finish all three gifts to earn ${bonusPoints} points in the final standings.`,
];

export const giftSolutions = [
  ['candle','mitten','mug','bell','star'],
  ['0:0','1:0','2:0','3:0','4:0','5:0'],
  ['aquarium','tech','bridge','cheers'],
];

export function solvesCityBonus(order, stop=1) {
  return order.join(',') === giftSolutions[stop-1]?.join(',');
}
