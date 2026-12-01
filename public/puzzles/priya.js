import { scheduleDays } from './puzzle-schedule.js';

const entry = (title, theme, pints, flipCaption, hints, details) => ({
  title, theme, pints, flipCaption, hints, ...details,
});

export const priyaDays = scheduleDays({
  1: entry('Roll the Film', 'priya-cinema', 2, 'Just before the lights go down', [
    'Think of a small part of a much longer story.',
    'The five-letter word has a repeated vowel.',
  ], { word: 'SCENE', answerLabel: 'SCENE', rewardAnswer: true }),
  2: entry('A Case of Mixed Interests', 'detective', 4, 'Four threads on the evidence board', [
    'Read each tile in more than one sense before committing to a group.',
    'For one group, think about a person’s address, hobbies, and a title from their first case.',
  ], {
    groups: [
      { name: 'Coffee terms', words: ['SHOT', 'FILTER', 'ROAST', 'BREW'] },
      { name: 'Dog training commands', words: ['STAY', 'HEEL', 'SIT', 'COME'] },
      { name: 'Sherlock Holmes associations', words: ['BAKER', 'VIOLIN', 'PIPE', 'STUDY'] },
      { name: 'Verbs for getting around', words: ['CRUISE', 'WALK', 'DRIVE', 'FLY'] },
    ],
    success: 'Study points to A Study in Scarlet, the first novel to feature Holmes.',
  }),
  3: entry('The School Days Crossword', 'priya-school', 3, 'Between the library and the lunch bell', [
    'Two crossings point directly to Delhi Public School Pune.',
    'The school’s examining board is an initialism.',
  ], {
    grid: ['BELL#P##', 'O#U#QUIZ', 'O#N##N##', 'K#CBSE##', '##H#####'],
    clues: {
      BELL: 'What makes a classroom look up at the same moment',
      BOOK: 'Something you might check out with a library card',
      LUNCH: 'The scheduled break with a packed audience, and often a packed box',
      PUNE: 'City named in the full title of this Delhi Public School',
      QUIZ: 'A short test that can arrive without an announcement',
      CBSE: 'Examining board named on the school’s affiliation certificate, briefly',
    },
  }),
  4: entry('Echoes of Yesterday', 'library', 4, 'An old photograph between the pages', [
    'Think of the feeling a familiar smell or an old film can bring back.',
    'It mixes affection for what was with a wish to revisit it.',
  ], {
    answer: 'NOSTALGIA',
    vocabulary: [
      ['WISTFULNESS','REMINISCENCE','SENTIMENTALITY','LONGING','YEARNING','LOOKING BACK','SWEET SORROW','BITTERSWEET','ROSE TINTED','MISSING HOME','FOND MEMORY','SENTIMENT','HOMESICKNESS','RECOLLECTION','REMEMBRANCE'],
      ['MEMORY','CHILDHOOD','YESTERYEAR','OLD TIMES','PAST','GOOD OLD DAYS','GROWING UP','FAMILIARITY','REFLECTION','RECALL','FONDNESS','MEMENTO','NOSTALGIC','MEMORIES','HOME','SENTIMENTAL'],
      ['KEEPSAKE','FAMILY ALBUM','OLD FRIENDS','SCHOOL DAYS','HOME TOWN','PHOTOGRAPH','REUNION','FLASHBACK','RETROSPECT','YOUTH','FAMILY STORIES','FORGETTING','AFTERGLOW','OLD MOVIES','CHILDHOOD HOME'],
      ['DIARY','LETTERS','STORY','BOOKS','CINEMA','REREAD','REWATCH','RETRO','VINTAGE','ARCHIVE','TIME CAPSULE','OLD SONG','SCRAPBOOK','TRADITION','HISTORY'],
      ['HOPE','SADNESS','HAPPINESS','MELANCHOLY','LOVE','REGRET','CHANGE','BELONGING','COMFORT','ATTACHMENT','WARMTH','PASSAGE OF TIME','IMAGINATION','DAYDREAM','GROWTH'],
      ['MOVIE','READING','SCHOOL','TRAVEL','TEXAS','PUNE','FAMILY','FRIENDSHIP','PLACE','HOLIDAY','JOURNEY','COFFEE','PORTRAIT','PAINTING','SOUNDTRACK'],
    ],
  }),
  5: entry('Girl Dinner, Obviously', 'priya-snacks', 2, 'A little of everything for dinner', [
    'Think of the cured meats on a snack board.',
    'Look for two Cs, two Rs, and two Es.',
  ], { answer: 'CHARCUTERIE', illustration: 'priya-snack-board' }),
  6: entry('The Mystery Comedian', 'stage', 3, 'The mic is on', [
    'My performances often move from uncomfortable truths to unexpected punchlines.',
    'My stand-up has toured internationally and is known for its dark humor.',
    'I am a Scottish stand-up comedian.',
    'My Netflix specials include Dark and Jigsaw.',
    'My first name is Daniel and my surname rhymes with floss.',
  ], {
    answer: 'DANIEL SLOSS', alt: ['SLOSS'], guessLabel: 'Comedian’s name',
    answerPortrait: {
      name: 'Daniel Sloss', src: './reveal-portraits/daniel-sloss.jpg', alt: 'Daniel Sloss at the Edinburgh Festival Fringe',
      credit: {
        label: 'Photo by Bryan Berlin',
        source: 'https://commons.wikimedia.org/wiki/File:Daniel_Sloss_at_the_2025_Edinburgh_Festival_Fringe-15.jpg',
        license: 'https://creativecommons.org/licenses/by-sa/4.0/',
      },
    },
    instructions: 'Open clues from the stage notes and name the comedian.',
    success: 'Daniel Sloss takes the final bow.',
  }),
  7: entry('Behind the Spotlight', 'priya-records', 3, 'One voice among the records', [
    'The main act debuted with a studio album at the turn of the millennium.',
    'Look for the lead voice and pianist of a British band.',
  ], {
    answer: 'CHRIS MARTIN',
    artistColumns: ['Nationality', 'Birth year', 'Group', 'Debut album year', 'Genre', 'Recording focus', 'Role'],
    artistInstructions: 'Guess the performer. For the suggested artists, the debut year refers to the listed act’s first studio album. Recording focus describes that act.',
    artists: [
      ['Chris Martin', [], 'United Kingdom', 1977, 'Coldplay', 2000, 'Rock', 'Band', 'Lead vocalist'],
      ['Jonny Buckland', [], 'United Kingdom', 1977, 'Coldplay', 2000, 'Rock', 'Band', 'Guitarist'],
      ['Thom Yorke', [], 'United Kingdom', 1968, 'Radiohead', 1993, 'Alternative rock', 'Band', 'Lead vocalist'],
      ['Brandon Flowers', [], 'United States', 1981, 'The Killers', 2004, 'Rock', 'Band', 'Lead vocalist'],
      ['Kevin Parker', ['Tame Impala'], 'Australia', 1986, 'Tame Impala', 2010, 'Psychedelic rock', 'Solo project', 'Lead vocalist'],
    ],
    artistReward: 'Chris Martin · Coldplay',
    spotifyTrack: '1mea3bSkSGXuIRvnydlB5b',
    answerPortrait: {
      name: 'Chris Martin', src: './reveal-portraits/chris-martin.jpg', alt: 'Coldplay’s Chris Martin singing and playing guitar onstage',
      credit: { label: 'Zach Klein', source: 'https://commons.wikimedia.org/wiki/File:Chris_Martin.jpg', license: 'https://creativecommons.org/licenses/by/2.5/', licenseLabel: 'CC BY 2.5' },
    },
  }),
  8: entry('The Silver Screen', 'priya-cinema', 5, 'Wordplay after the credits', [
    'Some clues hide the answer across a word boundary.',
    '“Wild,” “unsettled,” and “remixed” signal that nearby letters change order.',
  ], {
    grid: ['#SCENE', '#T####', '#A##L#', 'FRAME#', 'A###N#', 'D#CAST', 'E#####'],
    clues: {
      SCENE: 'part of a film hidden in disc energy (5)',
      STAR: 'celebrity with rats running wild (4)',
      LENS: 'optical element in a stolen sketch (4)',
      FRAME: 'film still from farm and east, unsettled (5)',
      FADE: 'gradual transition with deaf remixed (4)',
      CAST: 'actors from acts performed differently (4)',
    },
    explanations: {
      SCENE: 'Part of a film is the definition. diSC ENErgy hides the answer.',
      STAR: 'Celebrity is the definition. Rearrange RATS, signaled by “running wild.”',
      LENS: 'Optical element is the definition. stoLEN Sketch hides the answer.',
      FRAME: 'Film still is the definition. Rearrange FARM and E, the abbreviation for east.',
      FADE: 'Gradual transition is the definition. Rearrange DEAF.',
      CAST: 'Actors is the definition. Rearrange ACTS.',
    },
  }),
  9: entry('A Taste of Gujarat', 'priya-snacks', 4, 'A plate full of Gujarati favorites', [
    'Look for a steamed snack, a spiced flatbread, a winter vegetable dish, and a sweet.',
    'The thirteen-letter spangram starts at the left edge of the fourth row and ends at the right edge.',
  ], {
    grid: ['APRHGA', 'TAIAKL', 'RJATHO', 'GURIAH', 'HNATLD', 'AVDYUI', 'ODIALT', 'UNHPEH'],
    paths: {
      GUJARATITHALI: [18,19,13,14,20,26,27,21,15,16,22,28,35],
      DHOKLA: [29,23,17,10,11,5], THEPLA: [41,47,46,45,40,39],
      UNDHIYU: [42,43,37,44,38,33,34], HANDVO: [24,30,25,32,31,36],
      PATRA: [1,0,6,12,7], GHARI: [4,3,9,2,8],
    },
    spangram: 'GUJARATITHALI',
    displayWords: { GUJARATITHALI: 'GUJARATI THALI' },
  }),
  10: entry('The Haunted House', 'priya-haunted', 3, 'Six ghosts, six places to haunt', [
    'The smallest rooms have the fewest places to put a ghost.',
    'Room B occupies just two squares in the second column.',
  ], { figure: 'ghost', regions: ['DBAACC', 'DBEECC', 'DDEEEC', 'DFEEEC', 'FFFEEE', 'FFFFFF'] }),
  11: entry('Who’s a Good Girl?', 'priya-beagle', 3, 'A very good study in pixel art', [
    'The row with a run of ten fills all its squares.',
    'The finished image is symmetrical. Check both outer columns when you reach the ears.',
  ], {
    pictureLabel: 'A floppy-eared beagle', pictureArt: 'beagle',
    grid: ['0011111100','0111001110','1111111111','1110110111','1100110011','1101111011','1100000011','0100110010','0011111100','0001111000'],
    pictureColors: ['..bbwwbb..','.bbb..bbb.','bbbwwwwbbb','bbb.ww.bbb','bb..kk..bb','bb.wwww.bb','bb......bb','.b..kk..b.','..wwwwww..','...wwww...'],
  }),
  12: entry('Plot Twist', 'priya-cinema', 2, 'The story takes a turn', [
    'Look at the way the letters are arranged.',
    'It’s what you call an outcome a story led you to believe wouldn’t happen.',
  ], { publicTitle: 'An Unexpected Turn', answer: 'PLOT TWIST', rebus: 'twist' }),
  13: entry('From Bean to Brew', 'coffee', 3, 'From the bag to the mug', [
    'A part of a grain is one good first step.',
    'A small nail and a word for “raised” can bridge the middle.',
  ], { start: 'BEAN', end: 'BREW', maxMoves: 7, referencePath: ['BEAN','BRAN','BRAD','BRED','BREW'] }),
  14: entry('Somewhere Magical', 'atlas', 2, 'An island postcard', [
    'Look to the North Atlantic between Greenland and mainland Europe.',
    'The outline’s deeply indented northwest is a good place to look.',
  ], { country: 'ISL', answer: 'ICELAND', outlineLabel: 'An unlabeled island with an indented peninsula at the northwest' }),
  15: entry('The Perfect Palette', 'paint-studio', 3, 'Four colors on the mixing table', [
    'Try four different colors to discover which ones are in the palette.',
    'Keep a known position fixed and rotate your other colors.',
  ], {
    code: [3, 0, 4, 1], maxGuesses: 10, paletteStyle: 'swatches',
    colors: [['Burgundy','#833e54'],['Mustard','#d6a33d'],['Sage','#9aad8d'],['Lavender','#a99bc9'],['Cobalt','#41679f'],['Coral','#e3887b']],
  }),
  16: entry('At the Movies', 'priya-cinema', 3, 'The whole film crew in six symbols', [
    'Only one object is missing from the top-left box.',
    'The bottom-left box is missing the camera, ticket, and film reel.',
  ], {
    givens: ['246..1','.31...','4.5.1.','31.46.','653...','...6.3'],
    solution: ['246531','531246','465312','312465','653124','124653'],
    symbols: ['Camera', 'Ticket', 'Popcorn', 'Film reel', 'Clapperboard', 'Projector'],
  }),
  17: entry('Once an Aggie...', 'priya-aggie', 3, 'A note in maroon and white', [
    'The first and third letters are the same.',
    'The last word is what Texas A&M students and alumni call themselves.',
  ], {
    answer: "GIG 'EM, AGGIES!", key: 'QWERTYUIOPASDFGHJKLZXCVBNM',
    success: 'At Texas A&M, Gig ’em is a cheer and a thumbs-up sign of approval.',
  }),
  18: entry('Around the World', 'atlas', 3, 'A long coast on the map', [
    'Look on the mainland of Southeast Asia.',
    'The country curves along the eastern coast of the Indochinese peninsula.',
  ], { country: 'VNM', answer: 'VIETNAM' }),
  19: entry('Name That Tune', 'priya-records', 3, 'One track worth turning up', [
    'Pay attention to the sound of the arrangement described in the clues.',
    'The title is a short Spanish phrase.',
  ], {
    answer: 'VIVA LA VIDA', answerLabel: 'Viva La Vida', artist: 'Coldplay',
    spotifyTrack: '1mea3bSkSGXuIRvnydlB5b', attempts: 6,
    clues: [
      'The arrangement is driven by strings and a steady, processional beat.',
      'Its narrator remembers having power and then losing it.',
      'It shares part of its name with an album from 2008.',
      'The song is by Coldplay.',
      'The three-word title begins with an expression meaning “long live.”',
    ],
  }),
  20: entry('The Creative Alphabet', 'paint-studio', 3, 'Letters on the sketchbook page', [
    'Look for what a pencil can do before looking for longer words.',
    'Making that action continuous gives you a word that uses all seven letters.',
  ], {
    letters: 'DRAWING', center: 'A', goal: 9,
    words: [
      'ADDING','AGAIN','AGING','AIDING','AIRING','ARID','AWARD','AWARDING','AWNING',
      'DARING','DAWN','DAWNING','DRAIN','DRAINING','DRAW','DRAWING','DRAWN','GAIN','GAINING',
      'GNAW','GNAWING','GRAD','GRADING','GRAIN','GRAND','RAIN','RAINING','RANG','RANGING',
      'RAID','RAIDING','WAND','WARD','WARDING','WARNING','WARRING',
    ],
    exampleWords: ['DRAW','DRAWN','DRAIN','GRAIN','GRAND','RAIN','DAWN','AWNING','DRAWING'],
  }),
  21: entry('Coast to Coast', 'priya-city', 4, 'Street level, from coast to coast', [
    'Think about ways to get around a city and details you might notice from the sidewalk.',
    'Some streets charge a fee to cross, and others have tracks down the middle.',
  ], {
    grid: ['TRAMS','O#N#I','LIGHT','L#L#E','STEPS'],
    scramble: [[0,10],[1,2],[3,7],[4,11],[5,14],[9,15],[12,20],[13,21],[17,23],[19,24]],
    maxSwaps: 13,
  }),
  22: entry('Back to Pune', 'priya-city', 3, 'A city with many chapters', [
    'One of the historic landmarks in the clues was a seat of Peshwa power.',
    'The city is sometimes called the Oxford of the East.',
  ], {
    publicTitle: 'A City with Many Chapters', answer: 'PUNE', answers: ['PUNE','POONA'],
    clues: [
      'My history is closely connected with the Maratha Empire.',
      'Shaniwar Wada was built as a stronghold and seat of the Peshwas.',
      'My universities and colleges help make me a center of education.',
      'Aga Khan Palace is one of my landmarks.',
      'I am a major city in Maharashtra, often called the Oxford of the East.',
    ],
  }),
  23: entry('Passport to Everywhere', 'atlas', 3, 'A pocketful of destinations', [
    'Read in both diagonal directions as well as across and down.',
    'After marking every entry, read the unused letters left to right, starting at the top.',
  ], {
    grid: ['ATIHEARDY','ELIOUSNSE','AAORNAWUL','OMODLARBL','LROENDHWO','AOCRUOTAR','TIHEREGYT','SUROHPSOB'],
    paths: {
      AURORA: [5,13,21,29,37,45], GONDOLA: [60,50,40,30,20,10,0],
      BOSPHORUS: [71,70,69,68,67,66,65,64,63], HANOI: [42,32,22,12,2],
      ICELAND: [55,47,39,31,23,15,7], TROLLEY: [62,53,44,35,26,17,8],
      SUBWAY: [16,25,34,43,52,61], ROMA: [48,38,28,18],
    },
    searchWordKind: 'travel words', answer: 'THERE IS A WORLD OUT THERE',
  }),
  24: entry('The Final Scene', 'priya-cinema', 4, 'One more scene before the credits', [
    'The two parts make one word of six letters.',
    'Look at what a player lets you do to a scene you’ve already watched.',
  ], {
    invitation: 'Demo finale · The projectionist has left one instruction split across three cue cards.',
    q: 'A director calls for a second take. Keep the two-letter prefix for doing something again.\nA film is paused just before its favorite moment. Keep the four-letter control that makes it move.\nJoin the two parts to bring a scene back to the screen.',
    answer: 'REPLAY', a: ['REPLAY'],
    success: 'That’s a wrap! Your final memory is ready.',
    gift: 'Demo finale · Priya’s personal Christmas message is pending.',
    giftPending: true,
  }),
});
