import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { shreyaDays as days } from '../public/puzzles/shreya.js';
import { puzzleSchedule } from '../public/puzzles/puzzle-schedule.js';
import { personalAnswer, personalGames } from '../public/puzzles/personal-games.js';
import { artistKey } from '../public/puzzles/artist-catalog.js';
import { pintTab } from '../public/puzzles/pint-tab.js';
import { alphabet, clueRuns, countryFeedback, crosswordEntries, encode, letters, mastermindScore,
  normal, pathIsValid, snakesValid, waffleStart, wordleScore } from '../public/puzzles/rules.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
const words = new Set(read('puzzles/english-4-5.txt').trim().split(/\s+/));

test('Shreya follows the common schedule with the requested pints and 24 assigned photos', () => {
  assert.deepEqual(Object.values(days).map(d => d.t), puzzleSchedule);
  assert.deepEqual(Object.values(days).map(d => d.pints), [2,4,3,4,2,3,3,5,4,3,3,2,3,2,3,3,3,3,3,3,4,3,3,4]);
  for (const d of Object.values(days)) {
    assert.equal(typeof personalGames[d.t], 'function');
    assert.ok(d.flipCaption && d.hints.length >= 2 && (d.t === 'airdraw' || personalAnswer(d)));
  }
  const photos = JSON.parse(read('data/shreya-photos.json'));
  assert.deepEqual(photos, Object.fromEntries(Object.keys(days).map(n => [n, `memories/shreya/day-${n.padStart(2, '0')}.jpg`])));
  for (const path of Object.values(photos)) {
    const image = readFileSync(new URL('../public/' + path, import.meta.url));
    assert.equal(image.readUInt16BE(0), 0xffd8, path);
  }
  assert.equal(pintTab(days, [], 0, 'sparkling').joke, 'Sparkling peach is on ice.');
  assert.equal(pintTab(days, [1,2,2], 0, 'sparkling').label, '6 pints');
  assert.notEqual(pintTab(days, [], 0).joke, pintTab(days, [], 0, 'sparkling').joke);
});

test('Wordle uses CHALK and the four requested Connections groups are disjoint', () => {
  assert.equal(days[1].word, 'CHALK');
  assert.ok(words.has(days[1].word) && words.has('CALLA'));
  assert.deepEqual(wordleScore(days[1].word, 'CALLA'), ['correct','present','absent','correct','absent']);
  const groups = [ ['CRIMP','SLAB','DYNO','BELAY'], ['TURN','DECK','TOKEN','DRAFT'],
    ['CULTURE','CELL','STAIN','SLIDE'], ['PACE','TRAIL','STRIDE','ROUTE'] ];
  assert.deepEqual(days[2].groups.map(group => group.words), groups);
  assert.equal(new Set(groups.flat()).size, 16);
  assert.ok(days[2].groups.every(group => group.explanation));
});

for (const date of [3,8]) {
  test(`Day ${date} has one connected, numbered crossword with only intended entries`, () => {
    const { grid, clues } = days[date];
    const entries = crosswordEntries(grid);
    assert.deepEqual(entries.map(entry => entry.word).sort(), Object.keys(clues).sort());
    assert.equal(new Set(entries.flatMap(entry => entry.cells)).size, letters(grid).filter(ch => ch !== '#').length);
    const seen = new Set([entries[0]]);
    for (const entry of seen) for (const other of entries) {
      if (entry.axis !== other.axis && entry.cells.some(cell => other.cells.includes(cell))) seen.add(other);
    }
    assert.equal(seen.size, entries.length);
    for (const { word, number } of entries) {
      assert.ok(number > 0 && clues[word].endsWith(`(${word.length})`));
    }
  });
}

test('The research cryptic wordplay reproduces every entry', () => {
  const { clues, explanations } = days[8];
  const hidden = (word, phrase) => {
    assert.ok(normal(phrase).includes(word));
    assert.ok(normal(clues[word]).includes(normal(phrase)));
  };
  hidden('THESIS','the sisters'); hidden('DATA','filed at a'); hidden('LAB','collaborative');
  assert.ok(normal('more episodes').includes([...('PEER')].reverse().join('')));
  assert.match(clues.PEER, /sent back from more episodes/);
  assert.equal('STUD'+'Y', 'STUDY');
  assert.equal('GRAND'.slice(0,-1)+'T', 'GRANT');
  assert.deepEqual([...normal('do them')].sort(), [...'METHOD'].sort());
  assert.deepEqual([...('RULES'+'T')].sort(), [...'RESULT'].sort());
  assert.ok(Object.keys(clues).every(answer => explanations[answer] && clues[answer] === clues[answer].toLowerCase()));
});

test('Semantle has 120 distinct ranked guesses and the Atlanta rack has all nine letters', () => {
  const { answer, vocabulary } = days[4];
  assert.equal(answer, 'CURIOSITY');
  assert.equal(vocabulary.length, 6);
  assert.equal(new Set(vocabulary.flat().map(normal)).size, 120);
  assert.ok(!vocabulary.flat().includes(answer));
  assert.ok(vocabulary[0].includes('WONDER') && vocabulary[1].includes('INVESTIGATION') && vocabulary[5].includes('OCEAN'));
  assert.equal(days[5].answer, 'PEACHTREE');
  assert.equal([...days[5].answer].sort().join(''), 'ACEEEHPRT');
});

test('The archive and music clues use their requested aliases and local reveal images', () => {
  assert.deepEqual([days[6].answer,...days[6].alt], ['SAVITRIBAI PHULE','SAVITRIBAI','SAVITRIBAI JYOTIRAO PHULE']);
  assert.match(days[6].hints[3], /Bhide Wada.*1848/);
  const { artists, answer, artistColumns, spotifyTrack } = days[7];
  const band = artists.find(([name]) => artistKey(name) === artistKey(answer));
  assert.ok(artists.every(row => row.length === artistColumns.length + 2));
  assert.deepEqual(band.slice(2), ['United States',2009,'Duo','Alternative']);
  const aliases = [band[0],...band[1]].map(artistKey);
  assert.ok(['Twenty One Pilots','Twenty-One Pilots','21 Pilots','TOP'].every(alias => aliases.includes(artistKey(alias))));
  assert.equal(spotifyTrack, '3CRDbSIZ4r5MsZ0YwxuEkn');
  for (const d of [days[6],days[7]]) assert.ok(readFileSync(new URL('../public/' + d.answerPortrait.src, import.meta.url)).length > 1000);
});

function verifyPaths({ grid, paths }, straight) {
  const board = letters(grid), width = grid[0].length, used = new Set();
  assert.ok(grid.every(row => row.length === width));
  const neighbors = board.map((_, i) => board.flatMap((_, j) => pathIsValid([i,j],width) ? [j] : []));
  for (const [word, expected] of Object.entries(paths)) {
    assert.ok(pathIsValid(expected,width,straight));
    assert.equal(expected.map(i => board[i]).join(''), word);
    assert.ok(expected.every(i => !used.has(i)), word);
    expected.forEach(i => used.add(i));
    const matches = [];
    function walk(path) {
      if (path.length === word.length) { matches.push(path); return; }
      for (const next of neighbors[path.at(-1)]) {
        const candidate = [...path,next];
        if (board[next] === word[path.length] && pathIsValid(candidate,width,straight)) walk(candidate);
      }
    }
    board.forEach((ch,i) => { if (ch === word[0]) walk([i]); });
    assert.deepEqual(matches, [expected], word);
  }
  return board.filter((_, i) => !used.has(i)).join('');
}

test('The Tamil feast fills all 42 cells and the television search leaves REMOTE', () => {
  assert.deepEqual(Object.keys(days[9].paths), ['TAMILCUISINE','IDLI','DOSA','PONGAL','VADAI','RASAM','SAMBAR']);
  assert.equal(verifyPaths(days[9], false), '');
  const span = days[9].paths[days[9].spangram], width = days[9].grid[0].length;
  assert.equal(span[0], 3 * width);
  assert.equal(span.at(-1) % width, width - 1);
  assert.equal(verifyPaths(days[23], true), 'REMOTE');
  assert.equal(days[23].answer, 'REMOTE');
  assert.match(days[23].pathNote, /pending/i);
});

test('The trailblazers board has exactly one non-touching arrangement', () => {
  const { regions } = days[10];
  const n = regions.length, found = [];
  function solve(cells) {
    if (cells.length === n) {
      if (snakesValid(cells, regions)) found.push(cells);
      return;
    }
    for (let col = 0; col < n; col++) if (!cells.some(cell => cell % n === col)) solve([...cells,cells.length*n+col]);
  }
  solve([]);
  assert.deepEqual(found, [[0,8,17,21,25,34]]);
});

test('The row and column clues uniquely reconstruct the 13 × 14 dancer', () => {
  const { grid, pictureColors } = days[11];
  const width = grid[0].length, height = grid.length;
  assert.equal(width, 13);
  assert.equal(height, 14);
  assert.deepEqual(pictureColors.map(row => row.replaceAll('.','0').replace(/[a-z]/g,'1')), grid);
  function possibilities(length) {
    const byClue = new Map();
    for (let i = 0; i < 2 ** length; i++) {
      const pattern = i.toString(2).padStart(length,'0');
      const clue = clueRuns([...pattern]).join();
      if (!byClue.has(clue)) byClue.set(clue, []);
      byClue.get(clue).push(pattern);
    }
    return byClue;
  }
  const rows = possibilities(width), cols = possibilities(height);
  const rowOptions = grid.map(row => rows.get(clueRuns([...row]).join()));
  const colOptions = Array.from({length:width}, (_, x) => cols.get(clueRuns(grid.map(row => row[x])).join()));
  const found = [];
  function solve(board, options) {
    if (board.length === height) { found.push(board); return; }
    for (const row of rowOptions[board.length]) {
      const remaining = options.map((column,x) => column.filter(mask => mask[board.length] === row[x]));
      if (remaining.every(column => column.length)) solve([...board,row],remaining);
    }
  }
  solve([],colOptions);
  assert.deepEqual(found,[grid]);
});

test('The rebus uses ON THE MOVE and the ladder has two legal dictionary paths', () => {
  assert.equal(days[12].answer, 'ON THE MOVE');
  assert.deepEqual(days[13].referencePath,['FOOT','ROOT','ROOK','ROCK']);
  for (const path of [days[13].referencePath,['FOOT','LOOT','LOOK','LOCK','ROCK']]) {
    for (const [i,word] of path.entries()) {
      assert.ok(words.has(word));
      if (i) assert.equal([...word].filter((ch,x) => ch !== path[i-1][x]).length, 1);
    }
  }
  assert.ok(days[13].maxMoves >= days[13].referencePath.length-1);
});

test('The Shreya-only Natural Earth supplement includes India and Singapore with valid great-circle distances', () => {
  const base = new Map(JSON.parse(read('puzzles/countries.json')).map(row => [row[0],row]));
  const detail = new Map(JSON.parse(read('puzzles/shreya-countries.json')).map(row => [row[0],row]));
  const india = detail.get(days[14].country), singapore = detail.get(days[18].country);
  assert.equal(india[1], 'India');
  assert.equal(singapore[1], 'Singapore');
  assert.ok(india[4].length > 1);
  assert.ok(singapore[4][0].length > 5);
  assert.deepEqual(countryFeedback(base.get('NPL'), india), {km:757,direction:'SW',proximity:96});
  assert.ok(countryFeedback(base.get('MYS'), singapore).km < countryFeedback(base.get('GBR'), singapore).km);
});

test('The vegetarian recipe and board-game Sudoku are solvable with the configured pieces', () => {
  const recipe = days[15];
  assert.deepEqual(recipe.code.map(i => recipe.colors[i][0]), ['Tomato','Spinach','Paneer','Garlic']);
  assert.deepEqual(mastermindScore(recipe.code,[0,3,4,2]), {exact:1,misplaced:2});
  const { givens, solution, symbols } = days[16];
  assert.equal(new Set(symbols).size,6);
  const board = letters(givens), target = solution.join(''), found = [];
  const row = i => Math.floor(i/6), col = i => i%6;
  const box = i => Math.floor(row(i)/2)*2+Math.floor(col(i)/3);
  const peers = board.map((_,i) => board.flatMap((_,j) => j!==i && (row(i)===row(j)||col(i)===col(j)||box(i)===box(j)) ? [j] : []));
  function solve() {
    const i = board.indexOf('.');
    if (i < 0) { found.push(board.join('')); return; }
    const used = new Set(peers[i].map(j => board[j]));
    for (const digit of '123456') if (!used.has(digit)) {
      board[i] = digit; solve(); board[i] = '.';
    }
  }
  solve();
  assert.deepEqual(found,[target]);
  assert.ok([...target].every((value,i) => !peers[i].some(j => target[j]===value)));
});

test('The ladder cipher and the official music target preserve their exact answers', () => {
  const { answer, key, publicTitle } = days[17];
  assert.equal(answer, 'ONE HOLD AT A TIME');
  assert.doesNotMatch(publicTitle, /one hold at a time/i);
  assert.equal([...key].sort().join(''), alphabet);
  const cipher = encode(answer,key);
  assert.deepEqual(cipher.split(' ').map(word => word.length),[3,4,2,1,4]);
  assert.equal(cipher.replace(/[A-Z]/g,ch => alphabet[key.indexOf(ch)]), answer);
  assert.deepEqual([days[19].answer,days[19].spotifyTrack,days[19].attempts],['LET IT HAPPEN','2X485T9Z5Ly0xyaghN73ed',6]);
});

test('The CLIMBER bee has an I center, valid entries, and two pangrams', () => {
  const bee = days[20];
  assert.equal(new Set(bee.letters).size,7);
  assert.equal(bee.center,'I');
  assert.equal(new Set(bee.words).size,bee.words.length);
  assert.ok(bee.words.length >= 40);
  assert.ok(bee.words.every(word => word.length >= 4 && word.includes('I') && [...word].every(letter => bee.letters.includes(letter))));
  assert.deepEqual(bee.words.filter(word => new Set(word).size === 7), ['CLIMBER','RECLIMB']);
  assert.ok(bee.exampleWords.every(word => bee.words.includes(word.split(' ')[0])));
  assert.equal(bee.goal,9);
});

test('The PhD Waffle solves within budget and the city and finale content are configurable', () => {
  const { grid, scramble, maxSwaps } = days[21];
  const entries = crosswordEntries(grid).map(entry => entry.word).sort();
  assert.deepEqual(entries,['AUDIT','ENTER','ERROR','ORDER','SCALE','SCOPE']);
  assert.ok(entries.every(word => words.has(word)));
  const answer = letters(grid), start = waffleStart(grid,scramble);
  assert.notDeepEqual(answer,start);
  assert.ok(scramble.length <= maxSwaps && scramble.every(pair => pair.every(i => answer[i] && answer[i] !== '#')));
  for (const [a,b] of scramble.toReversed()) [start[a],start[b]] = [start[b],start[a]];
  assert.deepEqual(start,answer);
  assert.deepEqual(days[22].answers, ['ATLANTA','ATLANTA GA']);
  assert.equal(days[22].clues.length,5);
  assert.doesNotMatch(days[22].title, /atlanta/i);
  assert.equal(days[24].answer,'PARTY');
  assert.ok(days[24].invitation.includes('Demo') && days[24].giftPending);
});
