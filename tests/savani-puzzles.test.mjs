import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { savaniDays as days } from '../public/puzzles/savani.js';
import { puzzleSchedule } from '../public/puzzles/puzzle-schedule.js';
import { personalAnswer, personalGames } from '../public/puzzles/personal-games.js';
import { artistKey } from '../public/puzzles/artist-catalog.js';
import {
  alphabet, clueRuns, countryFeedback, crosswordEntries, encode, letters, mastermindScore,
  normal, pathIsValid, snakesValid, waffleStart, wordleScore,
} from '../public/puzzles/rules.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
const dictionary = new Set(read('puzzles/english-4-5.txt').trim().split(/\s+/));
const countries = new Map(JSON.parse(read('puzzles/countries.json')).map(country => [country[0], country]));

test('Savani uses all 24 common engines, pints, progressive hints, and assigned photos', () => {
  assert.deepEqual(Object.values(days).map(d => d.t), puzzleSchedule);
  assert.deepEqual(Object.values(days).map(d => d.pints), [2,4,3,4,2,3,3,5,4,3,3,2,3,2,3,3,3,3,3,3,4,3,3,4]);
  for (const day of Object.values(days)) {
    assert.equal(typeof personalGames[day.t], 'function');
    assert.ok(day.flipCaption && day.hints.length >= 2 && (day.t === 'airdraw' || personalAnswer(day)));
  }
  const photos = JSON.parse(read('data/savani-photos.json'));
  assert.deepEqual(photos, Object.fromEntries(Object.keys(days).map(n => [n, `memories/savani/day-${n.padStart(2, '0')}.jpg`])));
  for (const path of Object.values(photos)) {
    const image = readFileSync(new URL('../public/' + path, import.meta.url));
    assert.equal(image.readUInt16BE(0), 0xffd8, path);
  }
});

test('Wordle distinguishes repeated letters and Connections has four disjoint documented groups', () => {
  assert.equal(days[1].word, 'GHOST');
  assert.ok(dictionary.has(days[1].word));
  assert.equal(days[1].answerLabel, 'GHOST');
  assert.doesNotMatch([days[1].title, ...days[1].chatPreview].join(' '), /ghost/i);
  assert.deepEqual(wordleScore(days[1].word, 'GOOSE'), ['correct','absent','correct','correct','absent']);
  const expected = [
    ['BUTTER','FIRE','BLACK SWAN','IDOL'], ['SPIKE','PLASTICITY','REWARD','SYNAPSE'],
    ['TURN','DECK','DICE','TOKEN'], ['ALEXIS','CLAIRE','DAVID','FLEABAG'],
  ];
  assert.deepEqual(days[2].groups.map(group => group.words), expected);
  assert.equal(new Set(expected.flat()).size, 16);
  assert.ok(days[2].groups.every(group => group.name && group.explanation));
});

for (const day of [3,8]) {
  test(`Day ${day} has a single connected crossword with only intended numbered entries`, () => {
    const { grid, clues } = days[day];
    assert.ok(grid.every(row => row.length === grid[0].length));
    const entries = crosswordEntries(grid);
    assert.deepEqual(entries.map(entry => entry.word).sort(), Object.keys(clues).sort());
    assert.equal(new Set(entries.flatMap(entry => entry.cells)).size, letters(grid).filter(ch => ch !== '#').length);
    const visited = new Set([entries[0]]);
    for (const current of visited) {
      for (const next of entries) {
        if (current.axis !== next.axis && current.cells.some(cell => next.cells.includes(cell))) visited.add(next);
      }
    }
    assert.equal(visited.size, entries.length);
    assert.ok(entries.every(entry => entry.number > 0));
    if (day === 3) return;
    for (const [word, clue] of Object.entries(clues)) {
      assert.equal(clue, clue.toLowerCase());
      assert.ok(clue.endsWith(`(${word.length})`) && days[8].explanations[word]);
    }
    for (const [word, fodder] of [['VISION','television reruns'],['WANDA','saw and adored'],['LOKI','solo kiss']]) {
      assert.ok(normal(fodder).includes(word));
      assert.ok(normal(clues[word]).includes(normal(fodder)));
    }
    for (const [word, fodder] of [['STARK','karts'],['MARVEL','mr veal'],['SHIELD','lids he']]) {
      assert.equal([...normal(fodder)].sort().join(''), [...word].sort().join(''));
      assert.match(clues[word], new RegExp(fodder));
    }
    assert.equal('T' + 'HORN'.slice(0,-1), 'THOR');
    assert.match(clues.THOR, /time and horn cut short/);
  });
}

test('Memory has six deterministic vocabulary tiers and the scramble and dossier have their locked answers', () => {
  const { answer, vocabulary } = days[4];
  assert.equal(answer, 'MEMORY');
  assert.equal(vocabulary.length, 6);
  assert.equal(new Set(vocabulary.flat().map(normal)).size, 120);
  assert.ok(vocabulary[0].includes('RECALL') && vocabulary[1].includes('HIPPOCAMPUS') && vocabulary[5].includes('TRAVEL'));
  assert.ok(!vocabulary.flat().includes(answer) && !normal(days[4].title).includes(answer));
  assert.equal(days[5].answer, 'MASALA');
  assert.equal([...days[5].answer].sort().join(''), 'AAALMS');
  assert.doesNotMatch(days[5].publicTitle, /masala/i);
  assert.deepEqual([days[6].answer, ...days[6].alt], ['ANYA FORGER', 'ANYA']);
  assert.equal(days[6].hints.length, 5);
});

test('Spotle rosters seven comparable artists and resolves all requested aliases to RM', () => {
  const { artists, artistColumns, answer, spotifyTrack } = days[7];
  assert.ok(artists.every(artist => artist.length === artistColumns.length + 2));
  assert.deepEqual(Object.fromEntries(artists.map(([name,,,,birth]) => [name, birth])), {
    RM: 1994, Jin: 1992, SUGA: 1993, 'j-hope': 1994, Jimin: 1995, V: 1995, 'Jung Kook': 1997,
  });
  const mystery = artists.find(([name]) => name === answer);
  assert.deepEqual(mystery.slice(2), ['BTS','South Korea',1994,2013,'Indigo','Rapper']);
  const aliases = [mystery[0], ...mystery[1]].map(artistKey);
  assert.ok(['RM','KIM NAMJOON','NAMJOON'].every(alias => aliases.includes(artistKey(alias))));
  assert.equal(new Set(artists.map(artist => artist.slice(2).join('|'))).size, 7);
  assert.equal(spotifyTrack, '1AZjCZSGEjlxUufFQwSszF');
});

function verifyPaths({ grid, paths }, straight) {
  const board = letters(grid), width = grid[0].length, used = new Set();
  assert.ok(grid.every(row => row.length === width));
  const neighbors = board.map((_, i) => board.flatMap((_, j) => pathIsValid([i,j],width) ? [j] : []));
  for (const [word, expected] of Object.entries(paths)) {
    assert.ok(pathIsValid(expected,width,straight), word);
    assert.equal(expected.map(i => board[i]).join(''), word);
    assert.ok(expected.every(i => !used.has(i)), word);
    expected.forEach(i => used.add(i));
    const matches = [];
    function walk(path) {
      if (path.length === word.length) { matches.push(path); return; }
      for (const next of neighbors[path.at(-1)]) {
        const candidate = [...path, next];
        if (board[next] === word[path.length] && pathIsValid(candidate,width,straight)) walk(candidate);
      }
    }
    board.forEach((ch, i) => { if (ch === word[0]) walk([i]); });
    assert.deepEqual(matches, [expected], word);
  }
  return board.filter((_, i) => !used.has(i)).join('');
}

test('Maharashtrian Strands covers every square once and the sitcom search leaves FAMILY', () => {
  assert.deepEqual(Object.keys(days[9].paths), ['MAHARASHTRIAN','MISALPAV','POHA','MODAK','PURANPOLI','THALIPEETH','VADAPAV']);
  assert.equal(verifyPaths(days[9], false), '');
  const span = days[9].paths[days[9].spangram], width = days[9].grid[0].length;
  assert.equal(span[0], width * 3);
  assert.equal(span.at(-1) % width, width - 1);
  assert.equal(verifyPaths(days[23], true), 'FAMILY');
  assert.equal(days[23].answer, 'FAMILY');
  const otherWidth = days[23].grid[0].length;
  const steps = new Set(Object.values(days[23].paths).map(path => path[1]-path[0]));
  assert.ok(steps.has(1) && steps.has(-otherWidth) && steps.has(otherWidth+1));
});

test('The six meeple regions admit exactly one valid placement', () => {
  const { regions } = days[10];
  const found = [];
  function solve(cells) {
    if (cells.length === regions.length) {
      if (snakesValid(cells, regions)) found.push(cells);
      return;
    }
    for (let col = 0; col < regions.length; col++) {
      if (!cells.some(cell => cell % regions.length === col)) solve([...cells, cells.length * regions.length + col]);
    }
  }
  solve([]);
  assert.deepEqual(found, [[4,8,17,19,27,30]]);
});

test('The paw print is the only solution to its row and column clues', () => {
  const { grid } = days[11];
  const width = grid[0].length, height = grid.length;
  const clue = line => clueRuns([...line]).join();
  const options = length => Array.from({length: 2 ** length}, (_, i) => i.toString(2).padStart(length,'0'));
  const columns = Array.from({length: width}, (_, x) => grid.map(row => row[x]).join(''));
  const rowChoices = grid.map(row => options(width).filter(mask => clue(mask) === clue(row)));
  const colChoices = columns.map(col => options(height).filter(mask => clue(mask) === clue(col)));
  const found = [];
  function solve(board, choices) {
    if (board.length === height) { found.push(board); return; }
    for (const row of rowChoices[board.length]) {
      const remaining = choices.map((col, x) => col.filter(mask => mask[board.length] === row[x]));
      if (remaining.every(col => col.length)) solve([...board, row], remaining);
    }
  }
  solve([], colChoices);
  assert.deepEqual(found, [grid]);
});

test('The curly rebus and DATE to LOVE ladder have the required playable answers', () => {
  assert.equal(days[12].rebus, 'curls');
  assert.deepEqual(days[12].answers, ['BAD HAIR DAY', 'BADHAIRDAY']);
  const { start, end, maxMoves, referencePath } = days[13];
  assert.deepEqual([start, end], ['DATE','LOVE']);
  assert.deepEqual(referencePath, ['DATE','DOTE','DOVE','LOVE']);
  assert.ok(referencePath.length - 1 <= maxMoves);
  referencePath.forEach((word, i) => {
    assert.ok(dictionary.has(word));
    if (i) assert.equal([...word].filter((letter,j) => letter !== referencePath[i-1][j]).length, 1);
  });
});

test('Japan and Canada are valid map targets with measured distance and bearing', () => {
  const japan = countries.get(days[14].country), canada = countries.get(days[18].country);
  assert.equal(japan[1], 'Japan');
  assert.equal(canada[1], 'Canada');
  assert.ok(japan[4].length >= 3);
  assert.deepEqual(days[14].countryAliases, ['Nippon','Nihon','JPN']);
  assert.doesNotMatch(days[14].outlineLabel, /japan/i);
  assert.deepEqual(countryFeedback(countries.get('KOR'), japan), { km: 924, direction: 'E', proximity: 95 });
  assert.deepEqual(countryFeedback(countries.get('USA'), canada), { km: 2332, direction: 'N', proximity: 88 });
  assert.ok(countryFeedback(countries.get('USA'), canada).km < countryFeedback(countries.get('FRA'), canada).km);
});

test('The recipe uses four distinct ingredients and accurate exact and misplaced scoring', () => {
  const { code, colors } = days[15];
  assert.equal(new Set(code).size, 4);
  assert.deepEqual(code.map(index => colors[index][0]), ['Ginger','Tomato','Garlic','Basil']);
  assert.deepEqual(mastermindScore(code,[3,2,5,4]), { exact: 1, misplaced: 2 });
  assert.deepEqual(mastermindScore(code,code), { exact: 4, misplaced: 0 });
});

test('The board-game Sudoku has a unique solution across rows, columns, and 2 × 3 boxes', () => {
  const { givens, solution, symbols } = days[16];
  const width = solution.length, flat = letters(givens);
  const indexes = flat.map((_, i) => i);
  const row = i => Math.floor(i / width), col = i => i % width;
  const box = i => Math.floor(row(i) / 2) * 2 + Math.floor(col(i) / 3);
  const peers = indexes.map(i => indexes.filter(j => i !== j && (row(i) === row(j) || col(i) === col(j) || box(i) === box(j))));
  const found = [];
  function solve() {
    const cell = flat.indexOf('.');
    if (cell === -1) { found.push(flat.join('')); return; }
    const used = new Set(peers[cell].map(i => flat[i]));
    for (const digit of '123456') {
      if (used.has(digit)) continue;
      flat[cell] = digit; solve(); flat[cell] = '.';
    }
  }
  solve();
  assert.equal(new Set(symbols).size, width);
  assert.deepEqual(found, [solution.join('')]);
  const solved = letters(solution);
  assert.ok(solved.every((value, i) => !peers[i].some(j => solved[j] === value)));
});

test('The recipe cryptogram preserves repeated letters and the Song Guess track is configurable', () => {
  const { key, answer, publicTitle } = days[17];
  assert.equal([...key].sort().join(''), alphabet);
  assert.equal(answer, 'FOLD IN THE CHEESE');
  assert.doesNotMatch(publicTitle, /fold|cheese/i);
  const ciphertext = encode(answer,key);
  assert.deepEqual(ciphertext.split(' ').map(word => word.length), [4,2,3,6]);
  assert.equal(ciphertext.replace(/[A-Z]/g, ch => alphabet[key.indexOf(ch)]), answer);
  const song = days[19];
  assert.deepEqual([song.answer,song.artist,song.spotifyTrack,song.attempts], ['LAST NITE','The Strokes','3SUusuA9jH1v6PVwtYMbdv',6]);
  assert.ok(song.alt.includes('LAST NIGHT') && song.clues.length === 5);
});

test('The Bollywood bee has 103 legal unique words, multiple pangrams, and a nine-word goal', () => {
  const bee = days[20];
  assert.equal(new Set(bee.letters).size, 7);
  assert.equal(bee.center, 'A');
  const words = new Set(bee.words);
  assert.equal(words.size, 103);
  assert.equal(words.size, bee.words.length);
  assert.ok(bee.words.every(word => word.length >= 4 && word.includes(bee.center) && [...word].every(c => bee.letters.includes(c))));
  assert.deepEqual(bee.words.filter(word => new Set(word).size === 7), ['AMNESIAC','AMNESIC','CINEMAS']);
  assert.equal(bee.goal, 9);
  assert.ok(bee.exampleWords.every(word => words.has(word.split(' ')[0])));
});

test('The art waffle can be restored in ten swaps and the last clues and demo reward are configurable', () => {
  const { grid, scramble, maxSwaps } = days[21];
  const entries = crosswordEntries(grid);
  assert.deepEqual(entries.map(entry => entry.word).sort(), ['DRAWN','GRAIN','LINES','MIGHT','MODEL','TONES']);
  assert.ok(entries.every(entry => dictionary.has(entry.word)));
  const target = letters(grid), start = waffleStart(grid, scramble);
  assert.notDeepEqual(start,target);
  assert.ok(scramble.every(([a,b]) => target[a] && target[b] && target[a] !== '#' && target[b] !== '#'));
  assert.ok(scramble.length <= maxSwaps);
  for (const [a,b] of scramble.toReversed()) [start[a],start[b]] = [start[b],start[a]];
  assert.deepEqual(start,target);
  assert.deepEqual(days[22].answers, ['PUNE','POONA']);
  assert.equal(days[22].clues.length, 5);
  assert.doesNotMatch(days[22].publicTitle, /pune|poona/i);
  assert.equal(days[24].answer, 'INSIDE JOKE');
  assert.ok(days[24].a.includes(days[24].answer) && days[24].giftPending);
  assert.match(days[24].gift, /pending/i);
});
