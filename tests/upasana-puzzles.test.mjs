import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';
import { upasanaDays as days } from '../public/puzzles/upasana.js';
import { personalAnswer, personalGames } from '../public/puzzles/personal-games.js';
import { pintTab, pintTotals } from '../public/puzzles/pint-tab.js';
import {
  alphabet, clueRuns, countryFeedback, crosswordEntries, encode, letters,
  mastermindScore, normal, pathIsValid, snakesValid, waffleStart, wordleScore,
} from '../public/puzzles/rules.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const asset = name => read('../public/puzzles/' + name);
const dictionary = new Set(asset('english-4-5.txt').trim().split(/\s+/));
const countries = new Map(JSON.parse(asset('countries.json')).map(row => [row[0], row]));
const sorted = value => [...value].sort().join('');
const distance = (a, b) => [...a].filter((letter, i) => letter !== b[i]).length;

test('24 distinct titled games have registered engines, difficulty, and progressive hints', () => {
  const all = Object.values(days);
  assert.deepEqual(Object.keys(days).map(Number), Array.from({ length: 24 }, (_, i) => i + 1));
  assert.equal(new Set(all.map(day => day.t)).size, 24);
  assert.equal(new Set(all.map(day => day.title)).size, 24);
  assert.deepEqual(all.map(day => day.pints), [2, 3, 3, 4, 2, 3, 3, 5, 4, 3, 3, 2, 4, 3, 3, 3, 3, 4, 2, 3, 4, 3, 3, 3]);
  for (const day of all) {
    assert.equal(typeof personalGames[day.t], 'function');
    assert.ok(day.t === 'airdraw' || personalAnswer(day), day.title);
    assert.ok(day.theme && day.hints.length >= 2);
    const hiddenAnswer = day.word || day.answer;
    if (hiddenAnswer?.length > 2 && day.t !== 'wordladder') {
      assert.ok([day.title, ...day.hints].every(text => !normal(text).includes(normal(hiddenAnswer))), day.title);
    }
  }
});

test('each photo flip has a short, unique theme caption without the puzzle answer', () => {
  const captions = new Set();
  for (const day of Object.values(days)) {
    const caption = normal(day.flipCaption);
    assert.ok(day.flipCaption?.trim(), day.title);
    assert.ok(!captions.has(caption), day.title);
    captions.add(caption);
    const answers = [day.word, day.answer, day.answerLabel, day.start, day.end];
    if (day.grid && ['crossword', 'cryptic'].includes(day.t)) answers.push(...Object.keys(day.clues));
    for (const answer of answers.filter(answer => answer?.length > 2)) {
      assert.ok(!caption.includes(normal(answer)), day.title);
    }
  }
  assert.equal(captions.size, 24);
});

test('the pint tab sums solved difficulty once per date and rotates jokes for the total', () => {
  const empty = pintTab(days, []);
  const one = pintTab(days, [5]);
  const round = pintTab(days, [1, 2, 8, 8, '24', 0, 25]);
  assert.equal(empty.label, '0 pints');
  assert.equal(one.label, '2 pints');
  assert.equal(round.label, '10 pints');
  assert.deepEqual(pintTotals(days, [1, 2, 8, 8, '24', 0, 25]), { total: 10, capacity: 75, solvedCount: 3 });
  assert.equal(pintTab(days, Object.keys(days).map(Number)).label, '75 pints');
  assert.equal(empty.fill,0);
  assert.equal(round.fill,10/75);
  assert.equal(pintTab(days, Object.keys(days).map(Number)).fill,1);
  assert.notEqual(empty.joke, round.joke);
  assert.notEqual(pintTab(days, [1, 2, 8], 1).joke, round.joke);
  assert.equal(pintTab(days, [1, 2, 8], 3).joke, round.joke);
  assert.equal(pintTab({1: days[1]}, [1, 2]).label, '2 pints');
});

test('the legacy and React photo manifests agree for all 24 original dates', () => {
  const manifest = JSON.parse(read('../src/data/photos.json')).upasana;
  const inline = read('../public/legacy.html').match(/upasana:\{name:.*?photos:\{([\s\S]*?)\n {2}\},days:upasanaDays/)[1];
  assert.equal(Object.keys(manifest).length, 24);
  for (let day = 1; day <= 24; day++) {
    const path = 'memories/upasana/day-' + String(day).padStart(2, '0') + '.jpg';
    assert.equal(manifest[day], path);
    assert.ok(inline.includes(day + ":'./" + path + "'"));
    assert.ok(existsSync(new URL('../public/' + path, import.meta.url)));
  }
});

test('Day 1 includes the target in the dictionary and scores duplicates once', () => {
  assert.equal(days[1].word, 'BAGEL');
  assert.ok(dictionary.has(days[1].word));
  assert.deepEqual(wordleScore('BAGEL', 'BELLE'), ['correct', 'present', 'present', 'absent', 'absent']);
  assert.deepEqual(wordleScore('BAGEL', 'BAGEL'), Array(5).fill('correct'));
  assert.deepEqual(wordleScore('APPLE', 'ALLEY'), ['correct', 'present', 'absent', 'present', 'absent']);
});

test('Day 2 has four disjoint groups of four exact entries', () => {
  const groups = days[2].groups;
  assert.equal(groups.length, 4);
  assert.equal(new Set(groups.map(group => group.name)).size, 4);
  assert.ok(groups.every(group => group.words.length === 4));
  assert.equal(new Set(groups.flatMap(group => group.words)).size, 16);
});

for (const day of [3, 8]) {
  test('Day ' + day + ' crossword is connected, correctly numbered, and fully clued', () => {
    const { grid, clues } = days[day];
    assert.ok(grid.every(row => row.length === grid[0].length));
    const entries = crosswordEntries(grid);
    const tiles = letters(grid);
    assert.deepEqual(entries.map(entry => entry.word).sort(), Object.keys(clues).sort());
    assert.equal(new Set(entries.flatMap(entry => entry.cells)).size, tiles.filter(letter => letter !== '#').length);
    const visited = new Set([entries[0]]);
    while (true) {
      const shared = new Set([...visited].flatMap(entry => entry.cells));
      const crossing = entries.find(entry => !visited.has(entry) && entry.cells.some(i => shared.has(i)));
      if (!crossing) break;
      visited.add(crossing);
    }
    assert.equal(visited.size, entries.length);
    for (const entry of entries) {
      assert.equal(entry.cells.map(i => tiles[i]).join(''), entry.word);
      assert.ok(entries.some(other => other.axis !== entry.axis && other.cells.some(i => entry.cells.includes(i))));
      const numberOfStarts = new Set(entries.filter(other => other.cells[0] < entry.cells[0]).map(other => other.cells[0])).size;
      assert.equal(entry.number, numberOfStarts + 1);
    }
  });
}

test('Day 8 cryptic wordplay reproduces all six answers', () => {
  const anagrams = { SEOUL: 'SOULE', SPRING: 'RINGSP', PURPLE: 'PUPIL'.replace('I', '') + 'RE', TAEHYUNG: 'THEYAGUN' };
  for (const [answer, fodder] of Object.entries(anagrams)) assert.equal(sorted(answer), sorted(fodder));
  assert.ok(normal('florid old portrait').includes('IDOL'));
  assert.ok(normal('war myth').includes('ARMY'));
  assert.deepEqual(Object.keys(days[8].explanations).sort(), Object.keys(days[8].clues).sort());
});

test('Days 4–7 use stable rankings, a solvable rack, and unambiguous aliases', () => {
  const words = days[4].vocabulary.flat().map(normal);
  assert.ok(words.length >= 65);
  assert.equal(new Set(words).size, words.length);
  assert.ok(days[4].vocabulary[0].includes('FLORENCE'));
  assert.ok(!words.includes('RENAISSANCE'));
  assert.equal(sorted(days[5].answer), 'AIIMRSTU');
  assert.deepEqual(days[6].alt.map(normal), ['PRADOSHCHANDRAMITTER', 'PRADOSHCMITTER']);
  const names = days[7].artists.flatMap(([name, aliases]) => [...new Set([name, ...aliases].map(normal))]);
  assert.equal(new Set(names).size, names.length);
  const artist = days[7].artists.find(entry => entry[0] === days[7].answer);
  assert.deepEqual(artist.slice(2), ['BTS', 'South Korea', 1995, 2013, 'Layover']);
});

function checkPaths(day, straight) {
  const width = day.grid[0].length;
  const cells = letters(day.grid);
  const used = new Set();
  for (const [word, path] of Object.entries(day.paths)) {
    assert.ok(pathIsValid(path, width, straight), word);
    assert.equal(path.map(i => cells[i]).join(''), word);
    for (const i of path) {
      assert.ok(i >= 0 && i < cells.length && !used.has(i), word);
      used.add(i);
    }
  }
  return cells.filter((_, i) => !used.has(i)).join('');
}

test('Day 9 Strands paths cover the board and the spangram spans both sides', () => {
  const day = days[9];
  const width = day.grid[0].length;
  const cells = letters(day.grid);
  assert.equal(checkPaths(day, false), '');
  const columns = day.paths[day.spangram].map(i => i % width);
  assert.ok(columns.includes(0) && columns.includes(width - 1));
  const neighbors = cells.map((_, i) => cells.flatMap((_, j) => pathIsValid([i, j], width) ? [j] : []));
  for (const [word, answer] of Object.entries(day.paths)) {
    const paths = [];
    function follow(path) {
      if (path.length === word.length) { paths.push(path); return; }
      for (const i of neighbors[path.at(-1)]) {
        if (!path.includes(i) && cells[i] === word[path.length]) follow([...path, i]);
      }
    }
    cells.forEach((letter, i) => { if (letter === word[0]) follow([i]); });
    assert.deepEqual(paths, [answer], word);
  }
});

test('Day 10 snake regions are contiguous and exactly one arrangement fits', () => {
  const { regions } = days[10];
  const size = regions.length;
  const flat = letters(regions);
  assert.equal(new Set(flat).size, size);
  for (const region of new Set(flat)) {
    const positions = flat.flatMap((name, i) => name === region ? [i] : []);
    const visited = new Set(positions.slice(0, 1));
    let changed = true;
    while (changed) {
      changed = false;
      for (const i of positions.filter(i => !visited.has(i))) {
        if ([...visited].some(j => Math.abs(Math.floor(i / size) - Math.floor(j / size)) + Math.abs(i % size - j % size) === 1)) {
          visited.add(i);
          changed = true;
        }
      }
    }
    assert.equal(visited.size, positions.length);
  }
  const solutions = [];
  function enumerate(columns) {
    if (columns.length === size) {
      const cells = columns.map((col, row) => row * size + col);
      if (snakesValid(cells, regions)) solutions.push(cells);
      return;
    }
    for (let col = 0; col < size; col++) if (!columns.includes(col)) enumerate([...columns, col]);
  }
  enumerate([]);
  assert.deepEqual(solutions, [[3, 11, 13, 22, 26, 30]]);
});

test('Day 11 nonogram clues have exactly one complementary set of rows and columns', () => {
  const { grid } = days[11];
  const height = grid.length;
  const width = grid[0].length;
  const counts = line => clueRuns([...line]).join();
  const masks = size => Array.from({ length: 2 ** size }, (_, i) => i.toString(2).padStart(size, '0'));
  const rowOptions = grid.map(row => masks(width).filter(mask => counts(mask) === counts(row)));
  const columns = Array.from({ length: width }, (_, col) => grid.map(row => row[col]).join(''));
  const columnOptions = columns.map(col => masks(height).filter(mask => counts(mask) === counts(col)));
  const solutions = [];
  function search(rows, options) {
    if (rows.length === height) { solutions.push(rows); return; }
    for (const nextRow of rowOptions[rows.length]) {
      const compatible = options.map((list, col) => list.filter(line => line[rows.length] === nextRow[col]));
      if (compatible.every(list => list.length)) search([...rows, nextRow], compatible);
    }
  }
  search([], columnOptions);
  assert.deepEqual(solutions, [grid]);
});

test('Days 12–13 normalize the rebus and accept multiple dictionary-checked ladders', () => {
  assert.deepEqual(new Set(days[12].answers.map(normal)), new Set(['STARRYEYED']));
  const { start, end, maxMoves } = days[13];
  assert.equal(maxMoves, 6);
  const chains = [[start, 'CORD', 'CARD', 'WARD', end], [start, 'CORD', 'WORD', 'WORM', end]];
  for (const chain of chains) {
    assert.ok(chain.length - 1 <= maxMoves);
    assert.ok(chain.every((word, i) => dictionary.has(word) && (!i || distance(word, chain[i - 1]) === 1)));
  }
  assert.ok(distance(start, end) > 1);
});

test('Days 14 and 18 identify real countries and report credible distance and bearing', () => {
  const korea = countries.get(days[14].country);
  const greece = countries.get(days[18].country);
  assert.equal(countries.size, 176);
  assert.equal(korea[1], 'South Korea');
  assert.equal(greece[1], 'Greece');
  assert.ok(korea[4].length >= 2);
  const japan = countries.get('JPN');
  const italy = countries.get('ITA');
  const nearby = countryFeedback(japan, korea);
  const distant = countryFeedback(italy, korea);
  assert.ok(nearby.km > 800 && nearby.km < 1080);
  assert.equal(nearby.direction, 'W');
  assert.ok(nearby.proximity > distant.proximity);
  assert.ok(countryFeedback(italy, greece).km < countryFeedback(japan, greece).km);
  assert.deepEqual(countryFeedback([null, null, 0, 0], [null, null, 90, 0]), { km: 10008, direction: 'E', proximity: 50 });
});

test('Day 15 gives exact and misplaced scores without double counting', () => {
  const { code, colors } = days[15];
  assert.equal(new Set(code).size, 4);
  assert.ok(code.every(i => colors[i]));
  assert.deepEqual(mastermindScore(code, [2, 3, 0, 5]), { exact: 1, misplaced: 2 });
  assert.deepEqual(mastermindScore([2, 2, 1, 3], [2, 1, 2, 2]), { exact: 1, misplaced: 2 });
  assert.deepEqual(mastermindScore(code, code), { exact: 4, misplaced: 0 });
});

test('Day 16 decorative Sudoku has one valid solution with 2 × 3 regions', () => {
  const { givens, solution } = days[16];
  const grid = givens.map(line => [...line]);
  const symbols = [...'123456'];
  const solutions = [];
  function solve() {
    if (solutions.length > 1) return;
    const row = grid.findIndex(line => line.includes('.'));
    if (row === -1) { solutions.push(grid.map(line => line.join(''))); return; }
    const col = grid[row].indexOf('.');
    const top = Math.floor(row / 2) * 2;
    const left = Math.floor(col / 3) * 3;
    const used = new Set([...grid[row], ...grid.map(line => line[col]), ...grid.slice(top, top + 2).flatMap(line => line.slice(left, left + 3))]);
    for (const value of symbols.filter(value => !used.has(value))) {
      grid[row][col] = value;
      solve();
      grid[row][col] = '.';
    }
  }
  solve();
  assert.deepEqual(solutions, [solution]);
  for (const line of [...solution, ...symbols.map((_, i) => solution.map(row => row[i]))]) assert.equal(sorted(line), '123456');
  for (const row of [0, 2, 4]) for (const col of [0, 3]) {
    assert.equal(sorted(solution.slice(row, row + 2).map(line => line.slice(col, col + 3)).join('')), '123456');
  }
});

test('Day 17 cipher consistently represents and reverses the complete motto', () => {
  const { answer, key } = days[17];
  assert.equal(answer, 'LEARN. LEAP. LEAD.');
  assert.equal(sorted(key), alphabet);
  const cipher = encode(answer, key);
  assert.notEqual(cipher, answer);
  assert.deepEqual(cipher.match(/[^A-Z]/g), answer.match(/[^A-Z]/g));
  assert.equal(cipher.replace(/[A-Z]/g, letter => alphabet[key.indexOf(letter)]), answer);
});

test('Days 19–20 have an official post-solve link and nine playable recipes including a pangram', () => {
  assert.equal(days[19].answer, 'BAARISHEIN');
  assert.equal(new URL(days[19].reference).hostname, 'www.youtube.com');
  assert.equal(days[19].clues.length, 4);
  const day = days[20];
  assert.equal(new Set(day.letters).size, 7);
  const allowed = new Set(asset('bee-words.txt').trim().split(/\s+/));
  const recipe = ['ACRE', 'AREA', 'CAME', 'CARE', 'CREAM', 'LACE', 'RACE', 'SEAL', 'CARAMELS'];
  assert.equal(recipe.length, day.goal);
  assert.ok(recipe.every(word => allowed.has(word) && word.length >= 4 && word.includes(day.center) && [...word].every(letter => day.letters.includes(letter))));
  assert.equal(new Set(recipe.at(-1)).size, 7);
});

test('Day 21 Waffle uses six dictionary words and can be restored under budget', () => {
  const { grid, scramble, maxSwaps } = days[21];
  const target = letters(grid);
  for (const i of [0, 2, 4]) {
    assert.ok(dictionary.has(grid[i]));
    assert.ok(dictionary.has(grid.map(row => row[i]).join('')));
  }
  assert.ok(scramble.flat().every(i => target[i] !== '#'));
  const start = waffleStart(grid, scramble);
  assert.notDeepEqual(start, target);
  assert.ok(scramble.length <= maxSwaps);
  for (const [a, b] of scramble.toReversed()) [start[a], start[b]] = [start[b], start[a]];
  assert.deepEqual(start, target);
});

test('Day 22 clues resolve to either accepted spelling for the hometown', () => {
  assert.equal(days[22].clues.length, 5);
  assert.deepEqual(days[22].answers.map(normal), ['JAMSHEDPUR', 'TATANAGAR']);
  assert.equal(days[22].success, 'Some places always stay with us.');
});

test('Day 23 has unique straight-line words and the unused cells spell the message', () => {
  const day = days[23];
  assert.equal(checkPaths(day, true), normal(day.answer));
  assert.equal(day.answer, 'SPRING DAY');
  const width = day.grid[0].length;
  const height = day.grid.length;
  for (const [word, path] of Object.entries(day.paths)) {
    const matches = [];
    for (let r = 0; r < height; r++) for (let c = 0; c < width; c++) {
      for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) {
        if (!dy && !dx) continue;
        const indices = [...word].map((_, i) => (r + dy * i) * width + c + dx * i);
        const result = [...word].map((_, i) => day.grid[r + dy * i]?.[c + dx * i]).join('');
        if (result === word) matches.push(indices);
      }
    }
    assert.deepEqual(matches, [path], word);
  }
});

test('Day 24 is AirDraw and keeps the earlier riddle and personal gift', () => {
  assert.equal(days[24].t, 'airdraw');
  assert.equal(days[24].publicTitle, 'AirDraw');
  assert.equal(personalAnswer(days[24]), '');
  assert.match(days[24].q, /One guest comes in and suddenly there are two/);
  assert.doesNotMatch(days[24].q, /mirror/i);
  assert.deepEqual(days[24].a.map(normal), ['MIRROR', 'AMIRROR']);
  assert.match(days[24].gift, /To Upasana/);
});
