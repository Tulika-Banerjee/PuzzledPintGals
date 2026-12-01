export const puzzleSchedule = Object.freeze([
  'wordle', 'connections', 'crossword', 'semantle', 'scramble', 'hints',
  'spotle', 'cryptic', 'strands', 'queens', 'nonogram', 'rebus',
  'wordladder', 'worldle', 'mastermind', 'sudoku', 'cryptogram', 'globle',
  'songguess', 'spellingbee', 'waffle', 'pinpoint', 'mysterysearch', 'airdraw',
]);

export function scheduleDays(detailsByDate) {
  return Object.fromEntries(puzzleSchedule.map((t, index) => {
    const day = index + 1;
    return [day, t === 'airdraw'
      ? { ...detailsByDate[day], publicTitle: 'AirDraw', t }
      : { ...detailsByDate[day], t }];
  }));
}
