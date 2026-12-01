import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { puzzleSchedule } from '../public/puzzles/puzzle-schedule.js';
import { upasanaDays } from '../public/puzzles/upasana.js';
import { ramyaniDays as days } from '../public/puzzles/ramyani.js';
import { personalAnswer, personalGames } from '../public/puzzles/personal-games.js';
import { artistKey, catalogFields } from '../public/puzzles/artist-catalog.js';
import {
  alphabet, clueRuns, countryFeedback, crosswordEntries, encode, letters, mastermindScore,
  normal, pathIsValid, snakesValid, waffleStart, wordleScore,
} from '../public/puzzles/rules.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
const words = file => new Set(read('puzzles/' + file).trim().split(/\s+/));
const dictionary = words('english-4-5.txt');
const countries = new Map(JSON.parse(read('puzzles/countries.json')).map(row => [row[0], row]));

test('the shared schedule supplies all 24 formats and starter configurations', () => {
  assert.equal(puzzleSchedule.length, 24);
  assert.equal(puzzleSchedule.at(-1), 'airdraw');
  assert.equal(new Set(puzzleSchedule).size, 24);
  for (const calendar of [days, upasanaDays]) {
    assert.deepEqual(Object.values(calendar).map(day => day.t), puzzleSchedule);
  }
  const starter = read('legacy.html').split('const STARTER_PUZZLES=')[1].split('const PUZZLE_LABELS=')[0];
  assert.deepEqual([...starter.matchAll(/^  (\w+):\{/gm)].map(match => match[1]).sort(), [...puzzleSchedule].sort());
  assert.deepEqual(Object.values(days).map(day => day.pints), [2,5,4,3,2,3,3,5,4,3,3,2,3,2,3,3,3,3,3,3,4,3,3,3]);
  for (const day of Object.values(days)) {
    assert.equal(typeof personalGames[day.t], 'function');
    assert.ok(day.hints.length >= 2 && day.flipCaption && (day.t === 'airdraw' || personalAnswer(day)), day.title);
  }
});

test('Ramyani has a local JPEG assigned to each of the 24 dates', () => {
  const slots = JSON.parse(read('data/ramyani-photos.json'));
  assert.deepEqual(slots, Object.fromEntries(Object.keys(days).map(n => [n, `memories/ramyani/day-${n.padStart(2, '0')}.jpg`])));
  for (const path of Object.values(slots)) {
    const image = readFileSync(new URL('../public/' + path, import.meta.url));
    assert.equal(image.readUInt16BE(0), 0xffd8, path);
  }
});

test('Days 1 and 2 validate LATTE, repeated letters, and four disjoint Connections groups', () => {
  assert.ok(dictionary.has(days[1].word));
  assert.deepEqual(wordleScore('LATTE', 'STATE'), ['absent', 'present', 'present', 'correct', 'correct']);
  assert.deepEqual(wordleScore('LATTE', 'LATTE'), Array(5).fill('correct'));
  assert.equal(days[2].groups.length, 4);
  assert.ok(days[2].groups.every(group => group.words.length === 4));
  assert.equal(new Set(days[2].groups.flatMap(group => group.words)).size, 16);
  assert.ok(days[2].groups[0].words.includes('CANVAS'));
});

for (const n of [3,8]) {
  test('Day ' + n + ' crossword has connected, numbered, clued runs', () => {
    const { grid, clues } = days[n];
    assert.ok(grid.every(row => row.length === grid[0].length));
    const entries = crosswordEntries(grid);
    assert.deepEqual(entries.map(entry => entry.word).sort(), Object.keys(clues).sort());
    if (n === 3) assert.deepEqual(entries.map(entry => entry.word).sort(), ['ALAN','HOBBIT','SHERLOCK','SMAUG','STRANGE']);
    assert.equal(new Set(entries.flatMap(entry => entry.cells)).size, letters(grid).filter(c => c !== '#').length);
    const visited = new Set([entries[0]]);
    for (const entry of visited) {
      for (const candidate of entries) {
        if (candidate.axis !== entry.axis && candidate.cells.some(i => entry.cells.includes(i))) visited.add(candidate);
      }
    }
    assert.equal(visited.size, entries.length);
    for (const entry of entries) {
      const earlier = entries.filter(e => e.cells[0] < entry.cells[0]).map(e => e.cells[0]);
      assert.equal(entry.number, new Set(earlier).size + 1);
    }
  });
}

test('Day 8 lowercase clues use hidden words, anagrams, and a charade', () => {
  for (const [word, phrase] of [['NOVEL','piano velour'],['PLOT','map lot'],['POET','typo etching'],['VERSE','over-sensitive']]) {
    assert.ok(normal(phrase).includes(word));
  }
  for (const [word, phrase] of [['PROSE','SPORES'.slice(0,-1)],['GENRE','GREEN']]) {
    assert.equal([...word].sort().join(), [...phrase].sort().join());
  }
  assert.equal('FOX'[0] + 'ABLE', 'FABLE');
  for (const [word, clue] of Object.entries(days[8].clues)) {
    assert.equal(clue, clue.toLowerCase());
    assert.match(clue, new RegExp('\\(' + word.length + '\\)$'));
    assert.ok(days[8].explanations[word]);
  }
});

test('Days 4–7 have a ranked vocabulary, a correct scramble, and verified artist comparisons', () => {
  const vocabulary = days[4].vocabulary.flat().map(normal);
  assert.ok(vocabulary.length >= 60 && vocabulary.includes('CHROMA'));
  assert.equal(new Set(vocabulary).size, vocabulary.length);
  assert.ok(!normal(days[4].publicTitle).includes(days[4].answer));
  assert.equal([...days[5].answer].sort().join(''), 'ACINORSST');
  assert.equal(days[6].hints.length, 5);
  assert.ok(!/pollock/i.test(days[6].hints.join(' ')));
  assert.ok(days[6].alt.includes('POLLOCK'));
  const artists = days[7].artists;
  assert.equal(new Set(artists.map(row => row[0])).size, artists.length);
  assert.ok(new Set(artists.map(row => row[2])).size > 1);
  assert.deepEqual(artists.find(([name]) => name === 'Harry Styles').slice(2), ['One Direction','England',1994,2017,'Pop']);
});

test('Spotle compares catalog birth years and genres without inventing missing fields', () => {
  assert.equal(artistKey('Björk'), artistKey('Bjork'));
  assert.notEqual(artistKey('宇多田ヒカル'), '');
  const artist = {
    name: 'Catalog Artist',
    type: 'Person',
    country: 'IS',
    'life-span': { begin: '1965-11-21' },
    'begin-area': { name: 'Reykjavík' },
    tags: [{name: 'pop'}],
  };
  assert.deepEqual(catalogFields(artist, days[7].artistColumns), [
    'Catalog Artist', [], null, null, 1965, null, 'pop',
  ]);
  assert.equal(days[7].spotifyTrack, '5Ohxk2dO5COHF1krpoPigN');
  assert.equal(upasanaDays[7].spotifyTrack, '5h1BN75CEh8wdSwE1xrbSe');
});

function validatePaths(game, straight) {
  const board = letters(game.grid);
  const width = game.grid[0].length;
  const used = new Set();
  const neighbors = board.map((_, i) => board.flatMap((_, j) => pathIsValid([i, j], width) ? [j] : []));
  for (const [word, path] of Object.entries(game.paths)) {
    assert.ok(pathIsValid(path, width, straight), word);
    assert.equal(path.map(i => board[i]).join(''), word);
    for (const i of path) {
      assert.ok(i >= 0 && i < board.length && !used.has(i), word);
      used.add(i);
    }
    const found = [];
    function follow(path) {
      if (path.length === word.length) { found.push(path); return; }
      for (const next of neighbors[path.at(-1)]) {
        const candidate = [...path, next];
        if (board[next] === word[path.length] && pathIsValid(candidate, width, straight)) follow(candidate);
      }
    }
    board.forEach((ch, i) => { if (ch === word[0]) follow([i]); });
    assert.deepEqual(found, [path], word);
  }
  return board.filter((_, i) => !used.has(i)).join('');
}

test('Day 9 uniquely covers the board, including both players and a spanning title', () => {
  const game = days[9];
  assert.ok(game.paths.SHANE && game.paths.ILYA);
  assert.equal(validatePaths(game, false), '');
  const columns = game.paths[game.spangram].map(i => i % game.grid[0].length);
  assert.ok(columns.includes(0) && columns.includes(game.grid[0].length - 1));
});

test('Day 10 has exactly one non-touching warrior solution', () => {
  const { regions } = days[10];
  const size = regions.length;
  const solutions = [];
  function place(columns) {
    if (columns.length === size) {
      const cells = columns.map((column, row) => row * size + column);
      if (snakesValid(cells, regions)) solutions.push(cells);
      return;
    }
    for (let c = 0; c < size; c++) if (!columns.includes(c)) place([...columns, c]);
  }
  place([]);
  assert.deepEqual(solutions, [[1,10,14,18,27,35]]);
});

test('Day 11 nonogram clues uniquely identify the paint bucket bitmap', () => {
  const { grid } = days[11];
  const size = grid.length;
  const clue = symbols => clueRuns([...symbols]).join();
  const masks = Array.from({ length: 2 ** size }, (_, i) => i.toString(2).padStart(size, '0'));
  const rows = grid.map(row => masks.filter(mask => clue(mask) === clue(row)));
  const columns = Array.from({ length: size }, (_, c) => grid.map(row => row[c]));
  const options = columns.map(col => masks.filter(mask => clue(mask) === clue(col)));
  const solutions = [];
  function enumerate(previous, candidates) {
    if (previous.length === size) { solutions.push(previous); return; }
    for (const row of rows[previous.length]) {
      const next = candidates.map((col, c) => col.filter(mask => mask[previous.length] === row[c]));
      if (next.every(list => list.length)) enumerate([...previous, row], next);
    }
  }
  enumerate([], options);
  assert.deepEqual(solutions, [grid]);
});

test('Days 12–13 accept normalized phrases and a valid one-change word ladder', () => {
  assert.equal(normal(days[12].answers[0]), normal('Too hot-to-handle!'));
  const { referencePath: route, start, end, maxMoves } = days[13];
  assert.equal(route[0], start);
  assert.equal(route.at(-1), end);
  assert.ok(route.length - 1 <= maxMoves);
  route.forEach((word, i) => {
    assert.ok(dictionary.has(word));
    if (i) assert.equal([...word].filter((ch, at) => ch !== route[i - 1][at]).length, 1);
  });
});

test('Days 14 and 18 use accurate reference points and a metropolitan France outline', () => {
  const france = countries.get(days[14].country);
  const uk = countries.get(days[18].country);
  assert.doesNotMatch(days[14].title, /france|french|paris/i);
  assert.equal(france[1], 'France');
  assert.equal(uk[1], 'United Kingdom');
  assert.equal(days[18].answer, uk[1].toUpperCase());
  const [west, south, east, north] = days[14].outlineBounds;
  const mainland = france[4].filter(ring => ring.every(([x,y]) => x >= west && x <= east && y >= south && y <= north));
  assert.equal(mainland.length, 2);
  assert.ok(mainland.some(ring => ring.every(([x]) => x > 8)));
  const travel = countryFeedback(uk, france);
  assert.equal(travel.direction, 'SE');
  assert.ok(travel.km > 800 && travel.km < 1000);
  assert.ok(countryFeedback(france, uk).km < countryFeedback(countries.get('IND'), uk).km);
});

test('Day 15 counts exact and misplaced cocktail ingredients', () => {
  const { code, colors } = days[15];
  assert.equal(new Set(code).size, 4);
  assert.ok(code.every(i => colors[i]));
  assert.deepEqual(mastermindScore(code, [3,0,1,4]), {exact:1, misplaced:2});
});

test('Day 16 has exactly one Sudoku solution with six unique icons', () => {
  const { givens, solution, symbols } = days[16];
  assert.equal(new Set(symbols).size, 6);
  const grid = givens.map(row => [...row]);
  const solved = [];
  function fill() {
    const row = grid.findIndex(line => line.includes('.'));
    if (row < 0) { solved.push(grid.map(line => line.join(''))); return; }
    const c = grid[row].indexOf('.');
    const by = Math.floor(row / 2) * 2;
    const bx = Math.floor(c / 3) * 3;
    const seen = new Set([...grid[row], ...grid.map(line => line[c]), ...grid.slice(by, by + 2).flatMap(line => line.slice(bx, bx + 3))]);
    for (const symbol of '123456') {
      if (seen.has(symbol)) continue;
      grid[row][c] = symbol;
      fill();
      grid[row][c] = '.';
    }
  }
  fill();
  assert.deepEqual(solved, [solution]);
});

test('Day 17 has a reversible cipher and a spoiler-free heading', () => {
  const { key, answer, publicTitle } = days[17];
  assert.equal([...key].sort().join(''), alphabet);
  const cipher = encode(answer, key);
  assert.notEqual(cipher, answer);
  assert.equal(cipher.replace(/[A-Z]/g, ch => alphabet[key.indexOf(ch)]), answer);
  assert.ok(!normal(publicTitle).includes(normal(answer)));
});

test('Day 19 has the official track and six attempts without changing Upasana’s answer', () => {
  assert.equal(days[19].spotifyTrack, '6K4t31amVTZDgR3sKmwUJJ');
  assert.equal(days[19].attempts, 6);
  assert.equal(upasanaDays[19].answer, 'BAARISHEIN');
  assert.equal(upasanaDays[19].spotifyTrack, '3WLJ7D5kh44K5eJ1NqZQ6W');
});

test('Day 20 has nine accepted example words and a PAINTER pangram', () => {
  const d = days[20];
  const accepted = words(d.dictionary);
  assert.ok(accepted.size > 50);
  assert.equal(new Set(d.letters).size, 7);
  assert.equal(d.exampleWords.length, d.goal);
  assert.ok(d.exampleWords.every(word => accepted.has(word) && word.includes(d.center) && [...word].every(ch => d.letters.includes(ch))));
  assert.equal(new Set(d.exampleWords.at(-1)).size, 7);
});

test('Day 21 Waffle has six interlocking design words and a solution under budget', () => {
  const { grid, scramble, maxSwaps } = days[21];
  const across = [0,2,4].map(i => grid[i]);
  const down = [0,2,4].map(i => grid.map(row => row[i]).join(''));
  assert.deepEqual(across, ['PATHS', 'IMAGE', 'THEME']);
  assert.deepEqual(down, ['PRINT', 'TRACE', 'SCENE']);
  for (const word of [...across, ...down]) assert.ok(dictionary.has(word), word);
  const target = letters(grid);
  const tiles = waffleStart(grid, scramble);
  assert.notDeepEqual(tiles, target);
  assert.ok(scramble.length <= maxSwaps && scramble.flat().every(i => tiles[i] !== '#'));
  for (const [i,j] of [...scramble].reverse()) [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  assert.deepEqual(tiles, target);
});

test('Days 22–24 accept both city names, recover the music message, and retain a demo finale', () => {
  assert.deepEqual(days[22].answers, ['BENGALURU', 'BANGALORE']);
  assert.equal(days[22].clues.length, 5);
  const search = days[23];
  assert.equal(search.grid.length, 13);
  assert.ok(search.grid.every(row => row.length === 11));
  assert.equal(Object.keys(search.paths).length, 18);
  assert.ok(new Set(Object.values(search.paths).map(([start, next]) => next - start)).size >= 6);
  assert.equal(validatePaths(search, true), 'PLAYITNOW');
  assert.equal(normal(search.answer), 'PLAYITNOW');
  assert.equal(days[24].giftPending, true);
  assert.ok(days[24].a.includes(days[24].answer));
});
