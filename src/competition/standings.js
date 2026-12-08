export const SEASON_MAX_POINTS = 2400;
export const playerNames = { upasana: 'Upasana', ramyani: 'Ramyani', priya: 'Priya', savani: 'Savani', shreya: 'Shreya' };
export const playerTokenNames = { upasana: 'Chef Hat', ramyani: 'Coffee', priya: 'Beagle', savani: 'Brain', shreya: 'Rock' };
const compare = (a, b) => b.points - a.points || b.completed - a.completed || a.hints - b.hints || a.elapsedMs - b.elapsedMs;

export function rankPlayers(players, includeBonus = false) {
  const rows = players.map(player => {
    const puzzlePoints = player.days.reduce((sum, day) => sum + day.points, 0);
    const bonusPoints = includeBonus ? (player.bonusPoints ?? 0) : 0;
    return {
      ...player, puzzlePoints, bonusPoints, points: puzzlePoints + bonusPoints,
      hints: player.days.reduce((sum, day) => sum + day.hints, 0),
      elapsedMs: player.days.reduce((sum, day) => sum + day.elapsedMs, 0),
      completed: player.days.length,
      best: player.days.reduce((best, day) => !best || day.points > best.points ? day : best, null),
    };
  }).sort((a, b) => compare(a, b) || a.name.localeCompare(b.name));
  let rank = 0;
  return rows.map((row, index) => {
    if (!index || compare(row, rows[index - 1]) !== 0) rank = index + 1;
    return { ...row, rank };
  });
}

export function formatActiveTime(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

export const demoBoard = {
  openDays: 24,
  players: Object.entries(playerNames).map(([slug, name], index) => ({
    slug, name,
    days: [1, 2, 3].slice(0, index === 4 ? 2 : 3).map(day => ({ day, points: 95 - index * 6 - day * 2, hints: (index + day) % 3, elapsedMs: (day + index + 1) * 43000 })),
  })),
};
