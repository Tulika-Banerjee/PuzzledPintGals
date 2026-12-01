import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { priyaDays as days } from '../public/puzzles/priya.js';
import { puzzleSchedule } from '../public/puzzles/puzzle-schedule.js';
import { personalAnswer, personalGames } from '../public/puzzles/personal-games.js';
import { puzzleProgress } from '../public/puzzles/puzzle-progress.js';
import {
  alphabet, clueRuns, countryFeedback, crosswordEntries, encode, letters, mastermindScore,
  normal, pathIsValid, snakesValid, waffleStart, wordleScore,
} from '../public/puzzles/rules.js';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
const dictionary = new Set(read('puzzles/english-4-5.txt').trim().split(/\s+/));
const countries = new Map(JSON.parse(read('puzzles/countries.json')).map(country => [country[0], country]));

test('Priya uses the common schedule, supported engines, pints, and 24 assigned photos', () => {
  assert.deepEqual(Object.values(days).map(d => d.t), puzzleSchedule);
  assert.deepEqual(Object.values(days).map(d => d.pints), [2,4,3,4,2,3,3,5,4,3,3,2,3,2,3,3,3,3,3,3,4,3,3,4]);
  for (const day of Object.values(days)) {
    assert.equal(typeof personalGames[day.t], 'function');
    assert.ok(day.flipCaption && day.hints.length >= 2 && (day.t === 'airdraw' || personalAnswer(day)));
  }
  const photos = JSON.parse(read('data/priya-photos.json'));
  assert.deepEqual(photos, Object.fromEntries(Object.keys(days).map(n => [n, `memories/priya/day-${n.padStart(2, '0')}.jpg`])));
  for (const path of Object.values(photos)) {
    const image = readFileSync(new URL('../public/' + path, import.meta.url));
    assert.equal(image.readUInt16BE(0), 0xffd8, path);
  }
});

test('Day 1 accepts SCENE and accounts for duplicate letters separately', () => {
  assert.equal(days[1].word, 'SCENE');
  assert.ok(dictionary.has(days[1].word));
  assert.ok(!normal(days[1].title).includes(days[1].word));
  assert.equal(days[1].answerLabel, days[1].word);
  assert.deepEqual(wordleScore(days[1].word, 'SENSE'), ['correct','present','present','absent','correct']);
});

test('Day 2 contains the exact four requested groups and no repeated tiles', () => {
  const expected = [['SHOT','FILTER','ROAST','BREW'],['STAY','HEEL','SIT','COME'],
    ['BAKER','VIOLIN','PIPE','STUDY'],['CRUISE','WALK','DRIVE','FLY']];
  assert.deepEqual(days[2].groups.map(group => group.words), expected);
  assert.equal(new Set(expected.flat()).size, 16);
  assert.match(days[2].success, /A Study in Scarlet/);
});

for (const n of [3,8]) {
  test('Day ' + n + ' has numbered, fully connected, correctly clued entries', () => {
    const { grid, clues } = days[n];
    const entries = crosswordEntries(grid);
    assert.deepEqual(entries.map(e => e.word).sort(), Object.keys(clues).sort());
    assert.equal(new Set(entries.flatMap(e => e.cells)).size, letters(grid).filter(letter => letter !== '#').length);
    const visited = new Set([entries[0]]);
    for (const entry of visited)
      for (const candidate of entries)
        if (entry.axis !== candidate.axis && entry.cells.some(i => candidate.cells.includes(i))) visited.add(candidate);
    assert.equal(visited.size, entries.length);
    for (const entry of entries) assert.ok(entry.number >= 1 && clues[entry.word]);
    if (n === 3) {
      assert.ok(entries.some(e => e.word === 'CBSE') && entries.some(e => e.word === 'PUNE'));
    } else {
      for (const [word, clue] of Object.entries(clues)) {
        assert.equal(clue, clue.toLowerCase());
        assert.ok(clue.endsWith('(' + word.length + ')') && days[n].explanations[word]);
      }
      assert.ok(normal('disc energy').includes('SCENE') && normal('stolen sketch').includes('LENS'));
      for (const [word, fodder] of [['STAR','RATS'],['FRAME','FARME'],['FADE','DEAF'],['CAST','ACTS']])
        assert.deepEqual([...word].sort(), [...fodder].sort());
    }
  });
}

test('Days 4–7 use the locked targets, a broad ranked vocabulary, and a distinguishable artist roster', () => {
  const { answer, vocabulary } = days[4];
  assert.equal(answer, 'NOSTALGIA');
  assert.ok(vocabulary.flat().length >= 90);
  assert.equal(new Set(vocabulary.flat().map(normal)).size, vocabulary.flat().length);
  assert.ok(vocabulary[0].includes('REMINISCENCE') && vocabulary.at(-1).includes('TRAVEL'));
  assert.ok(!vocabulary.flat().includes(answer) && !normal(days[4].title).includes(answer));
  assert.equal(days[5].answer, 'CHARCUTERIE');
  assert.equal([...days[5].answer].sort().join(''), 'ACCEEHIRRTU');
  assert.equal(days[6].answer, 'DANIEL SLOSS');
  assert.deepEqual(days[6].alt, ['SLOSS']);
  assert.equal(days[6].hints.length, 5);
  const { artists, artistColumns } = days[7];
  const chris = artists.find(([name]) => normal(name) === normal(days[7].answer));
  assert.deepEqual(chris.slice(2), ['United Kingdom',1977,'Coldplay',2000,'Rock','Band','Lead vocalist']);
  assert.equal(new Set(artists.map(row => JSON.stringify(row.slice(2)))).size, artists.length);
  assert.ok(artists.every(row => row.length === artistColumns.length + 2));
  assert.doesNotMatch(days[7].artistInstructions + days[7].title, /coldplay|chris martin/i);
});

function verifyPaths(d, straight) {
  const board = letters(d.grid), width = d.grid[0].length, used = new Set();
  assert.ok(d.grid.every(row => row.length === width));
  const neighbors = board.map((_, i) => board.flatMap((_, j) => pathIsValid([i,j],width) ? [j] : []));
  for (const [word, expected] of Object.entries(d.paths)) {
    assert.ok(pathIsValid(expected, width, straight), word);
    assert.equal(expected.map(i => board[i]).join(''), word);
    assert.ok(expected.every(i => !used.has(i)), word);
    expected.forEach(i => used.add(i));
    const matches = [];
    function walk(path) {
      if (path.length === word.length) { matches.push(path); return; }
      for (const next of neighbors[path.at(-1)]) {
        const candidate = [...path, next];
        if (board[next] === word[path.length] && pathIsValid(candidate, width, straight)) walk(candidate);
      }
    }
    board.forEach((c, i) => { if (c === word[0]) walk([i]); });
    assert.deepEqual(matches, [expected], word);
  }
  return board.filter((_, i) => !used.has(i)).join('');
}

test('Day 9 Gujarati dishes have unique paths, full coverage, and a side-to-side spangram', () => {
  const day = days[9];
  assert.equal(verifyPaths(day, false), '');
  assert.equal(day.displayWords[day.spangram], 'GUJARATI THALI');
  const span = day.paths[day.spangram];
  const width = day.grid[0].length;
  assert.equal(span[0], 3 * width);
  assert.equal(span.at(-1) % width, width - 1);
});

function permutations(values) {
  if (!values.length) return [[]];
  return values.flatMap(value => permutations(values.filter(n => n !== value)).map(rest => [value, ...rest]));
}

test('Day 10 has one non-touching ghost per row, column, and region', () => {
  const { figure, regions } = days[10];
  assert.equal(figure, 'ghost');
  const n = regions.length;
  const answers = permutations(Array.from({ length: n }, (_, i) => i))
    .map(columns => columns.map((col, row) => row * n + col))
    .filter(cells => snakesValid(cells, regions));
  assert.deepEqual(answers, [[3,7,17,18,28,32]]);
});

test('Day 11 row and column clues uniquely reconstruct the colored dog silhouette', () => {
  const { grid, pictureColors } = days[11];
  const width = grid[0].length, height = grid.length;
  for (const [i,row] of grid.entries()) assert.equal(pictureColors[i].replace(/[bwk]/g, '1').replace(/\./g, '0'), row);
  const clue = line => clueRuns([...line]).join();
  const options = length => Array.from({length:2**length}, (_, i) => i.toString(2).padStart(length,'0'));
  const columns = Array.from({length:width}, (_, i) => grid.map(row => row[i]).join(''));
  const rows = grid.map(row => options(width).filter(mask => clue(mask) === clue(row)));
  const possible = columns.map(col => options(height).filter(mask => clue(mask) === clue(col)));
  const answers = [];
  function solve(board, choices) {
    if (board.length === height) { answers.push(board); return; }
    for (const row of rows[board.length]) {
      const reduced = choices.map((choices, i) => choices.filter(col => col[board.length] === row[i]));
      if (reduced.every(col => col.length)) solve([...board, row], reduced);
    }
  }
  solve([], possible);
  assert.deepEqual(answers, [grid]);
});

test('Days 12 and 13 keep PLOT TWIST and a reachable BEAN to BREW route', () => {
  assert.equal(normal(days[12].answer), normal('Plot-twist!'));
  assert.doesNotMatch(days[12].publicTitle, /plot twist/i);
  const {start,end,referencePath,maxMoves} = days[13];
  assert.deepEqual([start,end], ['BEAN','BREW']);
  assert.ok(referencePath.length - 1 <= maxMoves);
  for (const [i,word] of referencePath.entries()) {
    assert.ok(dictionary.has(word));
    if (i) assert.equal([...word].filter((letter,j) => letter !== referencePath[i-1][j]).length, 1);
  }
});

test('Days 14, 15 and 18 use correct countries and one-to-one Mastermind feedback', () => {
  const iceland = countries.get(days[14].country);
  const vietnam = countries.get(days[18].country);
  assert.equal(iceland[1], 'Iceland');
  assert.ok(iceland[4].flat().some(([,lat]) => lat > 66));
  const near = countryFeedback(countries.get('GBR'), iceland);
  assert.equal(near.direction, 'NW');
  assert.ok(near.km > 1000 && near.km < 2000);
  assert.equal(vietnam[1], 'Vietnam');
  assert.ok(countryFeedback(countries.get('THA'), vietnam).km < countryFeedback(iceland, vietnam).km);
  assert.equal(new Set(days[15].code).size, 4);
  assert.deepEqual(mastermindScore(days[15].code, [3,4,1,5]), {exact:1,misplaced:2});
});

test('Day 16 has six cinema symbols and exactly one valid 6×6 Sudoku solution', () => {
  const { givens, solution, symbols } = days[16];
  const values = ['1','2','3','4','5','6'];
  assert.equal(new Set(symbols).size, 6);
  const state = letters(givens), results = [];
  const peers = state.map((_,i) => state.flatMap((_,j) => {
    const x = i%6, y = Math.floor(i/6), xx = j%6, yy = Math.floor(j/6);
    return i !== j && (x === xx || y === yy || (Math.floor(y/2) === Math.floor(yy/2) && Math.floor(x/3) === Math.floor(xx/3))) ? [j] : [];
  }));
  function solve() {
    const index = state.indexOf('.');
    if (index === -1) { results.push(state.join('')); return; }
    for (const symbol of values)
      if (!peers[index].some(i => state[i] === symbol)) {
        state[index] = symbol;
        solve();
        state[index] = '.';
      }
  }
  solve();
  assert.deepEqual(results, [solution.join('')]);
});

test('Days 17 and 19 preserve cipher punctuation, requested song, and six guesses', () => {
  const {key,answer} = days[17], cipher = encode(answer,key);
  assert.equal(answer, "GIG 'EM, AGGIES!");
  assert.equal(new Set(key).size, 26);
  assert.deepEqual(cipher.match(/[^A-Z]/g), answer.match(/[^A-Z]/g));
  assert.equal(encode(cipher, [...alphabet].map(letter => alphabet[key.indexOf(letter)]).join('')), answer);
  assert.equal(days[19].answer, 'VIVA LA VIDA');
  assert.equal(days[19].spotifyTrack, '1mea3bSkSGXuIRvnydlB5b');
  assert.equal(days[19].attempts, 6);
});

test('Days 20 and 21 have a usable center letter, genuine pangrams, and a six-word reachable Waffle', () => {
  const bee = days[20];
  assert.equal(new Set(bee.letters).size, 7);
  assert.ok(bee.words.length >= 30 && bee.words.every(word => word.includes(bee.center) && word.length >= 4 && [...word].every(c => bee.letters.includes(c))));
  assert.ok(bee.exampleWords.every(word => bee.words.includes(word)));
  assert.ok(bee.exampleWords.some(word => new Set(word).size === 7));
  const { grid, scramble, maxSwaps } = days[21];
  assert.deepEqual([0,2,4].map(i => grid[i]), ['TRAMS','LIGHT','STEPS']);
  assert.deepEqual([0,2,4].map(i => grid.map(row => row[i]).join('')), ['TOLLS','ANGLE','SITES']);
  const target = letters(grid), state = waffleStart(grid, scramble);
  assert.ok(scramble.length <= maxSwaps && scramble.every(([i,j]) => state[i] !== '#' && state[j] !== '#'));
  assert.notDeepEqual(state, target);
  for (const [i,j] of scramble.toReversed()) [state[i],state[j]] = [state[j],state[i]];
  assert.deepEqual(state, target);
});

test('Days 22–24 accept Pune aliases, recover the travel message, and label the demo', () => {
  assert.deepEqual(days[22].answers, ['PUNE','POONA']);
  assert.equal(days[22].clues.length, 5);
  assert.doesNotMatch(days[22].publicTitle, /pune/i);
  assert.equal(verifyPaths(days[23], true), 'THEREISAWORLDOUTTHERE');
  assert.equal(normal(days[23].answer), 'THEREISAWORLDOUTTHERE');
  assert.ok(days[24].a.includes('REPLAY'));
  assert.match(days[24].invitation, /demo finale/i);
  assert.match(days[24].gift, /pending/i);
});

test('Day-level attempts and hints persist and reset independently by friend and date', () => {
  const saved = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value:{
    getItem: key => saved.get(key) ?? null,
    setItem: (key,value) => saved.set(key,value),
    removeItem: key => saved.delete(key),
  }});
  try {
    const priya = puzzleProgress('priya', 1);
    priya.write('game',['SENSE']);
    priya.write('hints',1);
    assert.deepEqual(puzzleProgress('priya', 1).read('game',[]), ['SENSE']);
    assert.equal(puzzleProgress('priya', 1).read('hints',0), 1);
    assert.equal(puzzleProgress('priya', 2).read('hints',0), 0);
    assert.equal(puzzleProgress('ramyani', 1).read('hints',0), 0);
    priya.clear();
    assert.equal(puzzleProgress('priya', 1).read('hints',0), 0);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});
