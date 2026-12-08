import { formatActiveTime, playerNames, rankPlayers } from '../../competition/standings.js';

export const bulletinPoint = [.254,1.348];
export const bulletinSite = { id:'news', label:'CNN · Pint Games', point:bulletinPoint, outdoorOnly:true };

export function bulletinEdition(board) {
  const ranked=board ? rankPlayers(board.players,board.finalScores === true) : [];
  const results = ranked.flatMap(player=>player.days.map(result=>({ ...result, name:player.name })));
  const round = results.reduce((latest,result)=>Math.max(latest,result.day),0);
  const contenders = ranked.filter(player=>player.completed || player.points);
  const leader=contenders[0], runnerUp=contenders[1];
  const latestResults=results.filter(result=>result.day===round);
  const topSolve=[...latestResults].sort((a,b)=>b.points-a.points || a.elapsedMs-b.elapsedMs)[0];
  const timed=latestResults.filter(result=>result.elapsedMs>0);
  const fastest=[...timed].sort((a,b)=>a.elapsedMs-b.elapsedMs)[0];
  const headline = !leader ? 'The contenders are warming up'
    : runnerUp?.rank === leader.rank ? 'A dead heat at the top!'
    : `${leader.name} leads the Pint Games`;
  const chase = !leader ? 'The first confirmed solve puts a name on the podium.'
    : !runnerUp ? `${leader.name} posts ${leader.points} points. Who’s chasing?`
    : runnerUp.rank === leader.rank ? `${leader.name} and ${runnerUp.name} share the lead at ${leader.points} points.`
    : leader.points === runnerUp.points ? `${leader.name} leads on the Pint Board tiebreak.`
    : `${runnerUp.name} is ${leader.points-runnerUp.points} points off the lead.`;
  const total=results.length;
  const segments = [];
  if (leader) segments.push([
    runnerUp?.rank===leader.rank ? 'JOINT LEAD' : 'OVERALL LEADER', leader.name,
    `${leader.points} PTS`, `${leader.completed} solved · ${chase}`,
  ]);
  if (topSolve) segments.push([
    `DEC ${round} ROUND HIGH`, topSolve.name, `${topSolve.points} PTS`, `${latestResults.length} finished this round`,
  ]);
  if (fastest) segments.push([
    `DEC ${round} FASTEST SOLVE`, fastest.name, formatActiveTime(fastest.elapsedMs), 'Active puzzle time',
  ]);
  if (board) segments.push(['ACROSS ALL CALENDARS', 'Scoreboard check', `${total} SOLVED`,
    `${ranked.filter(player=>player.completed).length} of ${ranked.length} players on the board`]);
  for (const player of ranked) {
    const latest=player.days.reduce((newest,day)=>!newest || day.day>newest.day ? day : newest,null);
    const detail=latest ? `${player.completed} solved · Dec ${latest.day}: ${latest.points} pts`
      : player.points ? `${player.bonusPoints} bonus points` : 'First solve pending';
    segments.push(['PLAYER SPOTLIGHT',player.name,`${player.points} PTS`,detail]);
  }
  const rankedSlugs = new Set(ranked.map(player=>player.slug));
  for (const [slug,name] of Object.entries(playerNames)) {
    if (!rankedSlugs.has(slug)) segments.push(['PLAYER SPOTLIGHT',name,'PINT GAMES','Waiting on the score feed']);
  }
  segments.push(['AROUND THE CITY', 'Rival watch', 'GAME ON', 'The café has run out of humble pie.']);
  const ticker = [
    ...(board ? [headline, chase, `${total} puzzles solved across all five calendars`] : []),
    ...(topSolve ? [`Dec ${round} high score · ${topSolve.name} posted ${topSolve.points} points`] : []),
    'Ramyani “I’m going to mop the floor with everyone. I brought my own espresso.”',
    'BREAKING · Intermezzo introduces a one-espresso limit for anyone refreshing the Pint Board.',
    'Upasana “I’ve already iced the victory cake. That’s a lot of pressure for everybody else.”',
    'Priya “Ollie has reviewed the standings. He’d like to know why there are no points for sitting.”',
    'TRAFFIC · A Waymo yielded to Ollie. He is now campaigning for right of way everywhere.',
    'Savani “I explained my strategy to the aquarium penguins. They’re under NDA.”',
    'Shreya “If the leaderboard has a top, I’m climbing it.”',
    'ARTS · The High Museum has declined to hang anyone’s screenshots of the standings.',
    'WEATHER · Snow expected all evening. The forecast for bragging remains unchecked.',
    'SPORTS DESK · Celebratory pints remain optional. Bragging appears to be compulsory.',
  ];
  return { ranked, round, headline, chase, topSolve, total, segments, ticker };
}

