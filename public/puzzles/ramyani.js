import { scheduleDays } from './puzzle-schedule.js';

const entry = (title, theme, pints, flipCaption, hints, details) => ({
  title, theme, pints, flipCaption, hints, ...details,
});

export const ramyaniDays = scheduleDays({
  1: entry('First, Coffee', 'coffee', 2, 'The first sip of the day', [
    'Think of something you could order at a café.',
    'This drink pairs espresso with a generous pour of steamed milk.',
  ], { word: 'LATTE' }),
  2: entry('know thyself', 'game-night', 5, 'One more round, surely', [
    'A word can suggest a literal object while doing a different job as a title.',
    'Four entries are shortened story titles from the same collection.',
  ], { success: 'One last round of Ticket to Ride? We both know it won’t be the last.', groups: [
    { name: 'Tabletop Game Titles', words: ['AZUL', 'CANVAS', 'COUP', 'PATCHWORK'] },
    { name: 'Cocktails', words: ['LAST WORD', 'PAPER PLANE', 'SIDECAR', 'WHITE LADY'] },
    { name: 'Stories in The Adventures of Sherlock Holmes', words: ['BLUE CARBUNCLE', 'FIVE ORANGE PIPS', 'RED-HEADED LEAGUE', 'SPECKLED BAND'] },
    { name: 'Paint Application Techniques', words: ['DRY BRUSH', 'GLAZE', 'SCUMBLE', 'WASH'] },
  ] }),
  3: entry('a benadryl cabbagepatch affair', 'screen', 4, 'A night at the movies', [
    'Two entries share a journey into Middle-earth, and another circles the same moment in time.',
    'The mathematician’s first name crosses the surgeon’s surname.',
  ], {
    grid: ['##SMAUG', '##H#L##', '##E#A##', 'STRANGE', '##L####', '#HOBBIT', '##C####', '##K####'],
    success: 'Tonight’s double bill features Cumberbatch and Chris Evans.',
    clues: {
      SHERLOCK: 'Detective who took the Reichenbach fall at St. Bart’s',
      STRANGE: 'surgeon who turns a time loop into a bargaining chip',
      SMAUG: 'The Lonely Mountain’s unwelcome tenant, who missed a spot in his armor',
      HOBBIT: 'One introduced by a hole in Tolkien’s opening line',
      ALAN: 'mathematician who opened a 1950 paper by asking whether machines can think',
    },
  }),
  4: entry('A Study in Color', 'paint-studio', 3, 'A painter’s eye for design', [
    'Think of an attribute that can set the mood in a painting or a digital interface.',
    'A hue, shade, tint, and tone are all ways of describing it.',
  ], {
    publicTitle: 'A Study in Hues',
    answer: 'COLOR',
    answers: ['COLOUR'],
    vocabulary: [
      'HUE SHADE TINT PIGMENT PALETTE CHROMA SATURATION TONE SPECTRUM RAINBOW',
      'PAINT SWATCH DYE INK GAMUT WAVELENGTH RGB CMYK PRIMARY CONTRAST GRADIENT',
      'RED BLUE YELLOW GREEN MAGENTA CYAN ORANGE LAVENDER INDIGO PRISM LIGHTNESS BRIGHTNESS',
      'MONOCHROME DESIGN BRANDING ACCESSIBILITY ILLUSTRATION PAINTING PRINTING VISUAL APPEARANCE TEXTURE',
      'LAYOUT UI DRAWING SKETCH CANVAS BRUSH ART TYPOGRAPHY STYLE INTERFACE SCREEN IMAGE',
      'MUSIC PENCIL PAPER COFFEE TABLE CITY CAMERA GARDEN SNOW BUILDING TRAIN',
    ].map(tier => tier.split(' ')),
  }),
  5: entry('A Flaky Situation', 'pastry', 2, 'Breakfast in a Paris café', [
    'Think of a pastry you could dip into coffee.',
    'A buttery French pastry made from laminated dough.',
  ], { answer: 'CROISSANT' }),
  6: entry('The Mystery Artist', 'paint-studio', 3, 'A studio full of splashes', [
    'My work challenged traditional ideas of what a painting should look like.',
    'I became a leading figure in a major American art movement during the twentieth century.',
    'I often worked with large canvases laid flat on the floor.',
    'My distinctive technique involved pouring, dripping, and splattering paint.',
    'I was an American Abstract Expressionist painter whose first name was Jackson.',
  ], {
    answer: 'JACKSON POLLOCK',
    alt: ['POLLOCK'],
    answerPortrait: {
      name: 'Jackson Pollock', src: './reveal-portraits/jackson-pollock.jpg', alt: 'Black-and-white portrait of a young Jackson Pollock',
      credit: { label: 'Public domain portrait', source: 'https://commons.wikimedia.org/wiki/File:Jackson_Pollock.jpg' },
    },
    guessLabel: 'Artist’s name',
    instructions: 'Open the studio clues one at a time and name the artist whenever you’re ready.',
  }),
  7: entry('Behind the Spotlight', 'pop', 3, 'From boy band to center stage', [
    'Start by comparing the original group, birth year, and solo debut.',
    'His first solo single was “Sign of the Times.”',
  ], {
    answer: 'HARRY STYLES',
    spotifyTrack: '5Ohxk2dO5COHF1krpoPigN',
    artistReward: 'Harry Styles · Sign of the Times',
    answerPortrait: {
      name: 'Harry Styles', src: './reveal-portraits/harry-styles.jpg', alt: 'Harry Styles holding a microphone onstage at Wembley',
      credit: { label: 'Raph_PHL', source: 'https://commons.wikimedia.org/wiki/File:HarryStyles2023.jpg', license: 'https://creativecommons.org/licenses/by-sa/4.0/' },
    },
    artistInstructions: 'Guess the mystery pop artist. Compare group, birth country, birth year, first solo album year, and broad genre.',
    artistColumns: ['Group', 'Birth country', 'Birth year', 'First solo album', 'Genre'],
    artists: [
      ['Harry Styles', ['Harry'], 'One Direction', 'England', 1994, 2017, 'Pop'],
      ['Niall Horan', ['Niall'], 'One Direction', 'Ireland', 1993, 2017, 'Pop'],
      ['Zayn Malik', ['Zayn'], 'One Direction', 'England', 1993, 2016, 'R&B / pop'],
      ['Louis Tomlinson', ['Louis'], 'One Direction', 'England', 1991, 2020, 'Pop'],
      ['Liam Payne', ['Liam'], 'One Direction', 'England', 1993, 2019, 'Pop'],
      ['Camila Cabello', ['Camila'], 'Fifth Harmony', 'Cuba', 1997, 2018, 'Pop'],
    ],
  }),
  8: entry('Between the Lines', 'library', 5, 'One more chapter', [
    'The definition usually sits at one end of the clue.',
    '“Hidden” or “concealed” points to consecutive letters. “Scatter” signals an anagram and a “head” can be an initial.',
  ], {
    grid: ['##POET', '##R###', 'PLOT##', '##S##V', '#GENRE', '###O#R', '###V#S', '###E#E', 'FABLE#'],
    clues: {
      NOVEL: 'book hidden in a piano velour cover (5)',
      PROSE: 'non-verse writing when spores lose their tail and scatter (5)',
      PLOT: 'story’s outline hidden in a map lot number (4)',
      FABLE: 'moral tale from fox’s head and capable (5)',
      POET: 'verse writer hidden in a typo etching (4)',
      VERSE: 'poetry concealed in over-sensitive reviews (5)',
      GENRE: 'category from green mixed up (5)',
    },
    explanations: {
      NOVEL: 'A book is the definition. Find piaNO VELour.',
      PROSE: 'Non-verse writing is the definition. Remove the last letter of “spores”, then rearrange what’s left.',
      PLOT: 'The story’s outline is the definition. Find maP LOT.',
      FABLE: 'A moral tale is the definition. Take the first letter of “fox” and add “able”, meaning capable.',
      POET: 'A verse writer is the definition. Find tyPO ETching.',
      VERSE: 'Poetry is the definition. The answer runs across the hyphen in “over-sensitive”.',
      GENRE: 'A category is the definition. Rearrange GREEN.',
    },
  }),
  9: entry('Rivals on Ice', 'ice-rink', 4, 'Two rivals, one rink', [
    'Start with the players’ first names or a word for the sport they play.',
    'There are eight entries. The long title connects the left and right edges.',
  ], {
    grid: ['ALSSEC', 'VRHARE', 'IYOYRT', 'ECLINO', 'IKAEMA', 'NTKASH', 'GESENY', 'THDVCR', 'AERIAL'],
    paths: {
      HEATEDRIVALRY: [43,49,48,42,37,44,50,51,45,52,53,47,41], SHANE: [34,35,29,22,27],
      ILYA: [21,20,15,9], HOCKEY: [8,14,19,25,18,13], RIVALS: [7,12,6,0,1,2],
      SECRET: [3,4,5,10,11,17], ROMANCE: [16,23,28,33,40,46,39], SKATING: [38,32,26,31,24,30,36],
    },
    spangram: 'HEATEDRIVALRY',
    displayWords: { HEATEDRIVALRY: 'Heated Rivalry' },
    pathInstructions: 'Trace rink-side words through neighboring cells, including diagonals. Drag or tap, then check the path. The spangram reaches both side edges.',
  }),
  10: entry('The Amazon’s Challenge', 'amazon', 3, 'A golden Amazon shield', [
    'Check the smallest regions first and cross off neighboring cells.',
    'Region A is confined to the first two columns and first two rows.',
  ], { figure: 'warrior', regions: ['AABBBB', 'AABBBB', 'CCCEBB', 'DDEEBB', 'DEEEFB', 'DDEEFF'] }),
  11: entry('Paint Outside the Lines', 'paint-studio', 3, 'A cheerful paint spill', [
    'Find the two consecutive rows with a long run and use their overlap.',
    'Eight filled squares in a ten-square row leave its middle six filled.',
  ], { pictureLabel: 'Paint bucket and splashes', pictureArt: 'paint',
    grid: ['1100000010','0011000100','0001110101','0010001000','0111111110','0111111110','0011111100','0011001100','0011111100','0001111000'] }),
  12: entry('A Little Too Hot', 'spice', 2, 'When mild means mild', [
    'Notice what the hand wants to do and what makes it hesitate.',
    'The answer is a familiar expression for something you can’t safely pick up.',
  ], { answer: 'TOO HOT TO HANDLE', answers: ['TOO HOT TO HANDLE'], rebus: 'chili' }),
  13: entry('From Mild to Fire', 'spice', 3, 'A very cautious spice ladder', [
    'Starting from the first word, try changing its last letter.',
    'A unit of distance is one good first step.',
  ], { start: 'MILD', end: 'FIRE', maxMoves: 7, referencePath: ['MILD','MILE','MIRE','FIRE'] }),
  14: entry('The Unstamped Postcard', 'pastry', 2, 'A pastry tour of Europe', [
    'Look for the peninsula jutting into the Atlantic and an island in the southeast.',
    'Its mainland looks roughly like a six-sided shape.',
  ], {
    country: 'FRA', answer: 'FRANCE', outlineBounds: [-7, 41, 11, 52],
    outlineLabel: 'An unlabeled western European mainland outline with a Mediterranean island to the southeast',
  }),
  15: entry('The Secret Rum Recipe', 'cocktail', 3, 'A seat at the cocktail bar', [
    'Test four different ingredients to learn which ones appear in the recipe.',
    'When you find an ingredient in the right place, keep it fixed and rotate the others.',
  ], {
    ingredientCode: true, code: [0, 3, 1, 5], maxGuesses: 10,
    colors: [['Rum','#b67345'],['Lime','#98bb72'],['Mint','#68a181'],['Pineapple','#e7bb55'],['Coconut','#f2debe'],['Bitters','#a95a56']],
  }),
  16: entry('Roll for Initiative', 'tabletop', 3, 'Dice at the ready', [
    'Check each outlined room as well as its rows and columns.',
    'The upper-left box needs every missing symbol in the first row and in the blank directly below it.',
  ], {
    givens: ['......', '.236.5', '.....6', '23.4..', '..23..', '.6....'],
    solution: ['645123', '123645', '451236', '236451', '512364', '364512'],
    symbols: ['D20 die', 'Dragon', 'Sword', 'Shield', 'Potion', 'Spellbook'],
    celebration: 'Natural 20!',
  }),
  17: entry('The Game Is Afoot', 'detective', 3, 'A case on Baker Street', [
    'The four words have lengths 3, 4, 2, and 5.',
    'The first three-letter word is a common English article.',
  ], { publicTitle: 'A New Case File', answer: 'THE GAME IS AFOOT', key: 'MNBVCXZLKJHGFDSAPOIUYTREWQ' }),
  18: entry('Around the World', 'atlas', 3, 'Across the map and back', [
    'If a guess in northwestern Europe is hot, look across the water.',
    'Its only land border is with another country on a shared island.',
  ], { country: 'GBR', answer: 'UNITED KINGDOM' }),
  19: entry('Name That Tune', 'indie', 3, 'A late-night indie queue', [
    'The recording opens with a prominent bass line.',
    'The title sounds like someone would prefer to stay in the dark about a relationship.',
  ], {
    answer: 'THE LESS I KNOW THE BETTER',
    answerLabel: 'The Less I Know the Better',
    artist: 'Tame Impala',
    spotifyTrack: '6K4t31amVTZDgR3sKmwUJJ',
    attempts: 6,
    clues: [
      'Picture a danceable psychedelic pop song about an unwanted love triangle.',
      'It appears on a 2015 album that leans into synths and disco rhythms.',
      'The album is Currents.',
      'The Australian project behind it is Tame Impala.',
      'The first words of the title are “The Less.”',
    ],
  }),
  20: entry('The Artist’s Alphabet', 'paint-studio', 3, 'Letters on the palette', [
    'Every word needs an A. Look for small words hidden inside longer ones.',
    'A person who works with brushes can use all seven letters.',
  ], {
    letters: 'PAINTER', center: 'A', goal: 9, dictionary: 'bee-painter.txt',
    exampleWords: ['PAINT','PANE','PARENT','TAPER','PEAR','PARE','TEAR','RAIN','PAINTER'],
  }),
  21: entry('Pixels and Prototypes', 'design', 4, 'A tidy design canvas', [
    'Think about the building blocks of an illustration and how a finished design reaches paper.',
    'Gold means the tile belongs somewhere else in one of its intersecting words.',
  ], {
    grid: ['PATHS','R#R#C','IMAGE','N#C#N','THEME'],
    scramble: [[0,10],[1,2],[3,7],[4,11],[5,14],[9,15],[12,20],[13,21],[17,23],[19,24]],
    maxSwaps: 13,
  }),
  22: entry('The Garden City', 'garden-city', 3, 'A walk through the gardens', [
    'The city’s elevation helps explain its milder weather.',
    'Look for a state capital in southern India.',
  ], {
    clues: [
      'I am known for a particularly pleasant climate compared with many nearby cities.',
      'My history includes a strong association with gardens and parks.',
      'I am home to prominent technology companies and a major startup ecosystem.',
      'Lalbagh and Cubbon Park are two of my famous green spaces.',
      'I am the capital of Karnataka, also commonly called Bangalore.',
    ],
    answer: 'BENGALURU', answers: ['BENGALURU','BANGALORE'],
    success: 'Here’s to a long walk and a good coffee in the Garden City.',
  }),
  23: entry('Indie After Hours', 'indie', 3, 'A late-night setlist', [
    'A four-letter artist starts in the second column from the right and reads diagonally up and left.',
    'When every artist is marked, read the nine unused letters left to right, one row at a time.',
  ], {
    grid: [
      'SSEKORTSEHT', 'YLTRITKLPLB', 'EAAEEKSCOAE', 'KNMSRVSIEWA',
      'NOEFYUITEBC', 'OIILEACNIFH', 'MTMWOIVEOMH', 'CAPREPHVHBO',
      'INAUYERTLTU', 'TELLITZEGAS', 'CHABNOWETIE', 'RTCIRTEMRNB',
      'ASNAILMAILI',
    ],
    paths: {
      ARCTICMONKEYS: [132,121,110,99,88,77,66,55,44,33,22,11,0],
      TAMEIMPALA: [13,24,35,46,57,68,79,90,101,112],
      THESTROKES: [10,9,8,7,6,5,4,3,2,1],
      BEACHHOUSE: [21,32,43,54,65,76,87,98,109,120],
      ALVVAYS: [108,96,84,72,60,48,36],
      BECK: [53,41,29,17],
      BIGTHIEF: [131,119,107,95,83,71,59,47],
      BLUR: [113,102,91,80],
      BONIVER: [86,74,62,50,38,26,14],
      FEIST: [64,52,40,28,16],
      INTERPOL: [142,130,118,106,94,82,70,58],
      LOW: [18,30,42],
      METRIC: [128,127,126,125,124,123],
      MITSKI: [75,63,51,39,27,15],
      SNAILMAIL: [133,134,135,136,137,138,139,140,141],
      THECURE: [97,85,73,61,49,37,25],
      THENATIONAL: [122,111,100,89,78,67,56,45,34,23,12],
      WEEZER: [69,81,93,105,117,129],
    },
    displayWords: {
      ARCTICMONKEYS: 'Arctic Monkeys', TAMEIMPALA: 'Tame Impala', THESTROKES: 'The Strokes', BEACHHOUSE: 'Beach House',
      ALVVAYS: 'Alvvays', BECK: 'Beck', BIGTHIEF: 'Big Thief', BLUR: 'Blur', BONIVER: 'Bon Iver', FEIST: 'Feist',
      INTERPOL: 'Interpol', LOW: 'Low', METRIC: 'Metric', MITSKI: 'Mitski', SNAILMAIL: 'Snail Mail',
      THECURE: 'The Cure', THENATIONAL: 'The National', WEEZER: 'Weezer',
    },
    searchWordKind: 'artists',
    pathInstructions: 'Find the artists across, down, or diagonally in either direction. Ignore spaces. Drag or tap consecutive letters, then check the word. The unused letters hide one last message.',
    answer: 'PLAY IT NOW',
  }),
  24: entry('One Last Adventure', 'tabletop', 3, 'The party’s last quest', [
    'Think of the object you pick up before a skill check.',
    'Count the faces on the shape with twenty possible results.',
  ], {
    invitation: 'An unsigned note waits at the tavern. The final chest opens when the party names the object described below.',
    answer: 'D20',
    a: ['D20','A D20','20 SIDED DIE','A 20 SIDED DIE','TWENTY SIDED DIE','D20 DIE'],
    q: 'Twenty faces, yet I cannot see.\nA single throw decides the party’s fate.\nOn my highest face the table cheers.\nWhat am I?',
    success: 'Quest complete, adventurer. You unlocked the Christmas chest!',
    gift: 'The demo quest is complete. Ramz’s personal Christmas message is pending.',
    giftPending: true,
  }),
});
