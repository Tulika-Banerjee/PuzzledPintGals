import { scheduleDays } from './puzzle-schedule.js';

const entry = (title, theme, pints, flipCaption, hints, details) => ({
  title, theme, pints, flipCaption, hints, ...details,
});

const dancer = [
  '......h......', '.....hhh.....', '.....sss.....', '......g......',
  's....rrr.....', '.ssssrrr....s', '....rrrggsss.', '.....rrr.....',
  '....rggrr....', '...rggggrr...', '..rrr.g.rrr..', '..ss.....ss..',
  '...gg...gg...', '..sss...sss..',
];

export const shreyaDays = scheduleDays({
  1: entry('Get a Grip', 'shreya-climbing', 2, 'One more go on the wall', [
    'Think of something you carry to the wall in a small bag.',
    'It helps dry your hands before the first hold.',
  ], {
    word: 'CHALK', answerLabel: 'CHALK', rewardAnswer: true, illustration: 'climbing-wall',
    success: 'Five letters, one clean send.',
  }),
  2: entry('Strength in Numbers', 'shreya-climbing', 4, 'Four ways to get from here to there', [
    'A route can take you across town or up a wall. Look for the four most specific terms first.',
    'Some of the most ordinary words on the board have a second life under a microscope.',
  ], {
    groups: [
      { name: 'Rock climbing terms', words: ['CRIMP','SLAB','DYNO','BELAY'], explanation: 'A grip, a wall angle, a dynamic move, and a way to manage the rope.' },
      { name: 'Board game terms', words: ['TURN','DECK','TOKEN','DRAFT'], explanation: 'Taking an action, drawing cards, moving a piece, and choosing from a shared pool.' },
      { name: 'Biology lab terms', words: ['CULTURE','CELL','STAIN','SLIDE'], explanation: 'What you grow, what you examine, what adds contrast, and what holds the sample.' },
      { name: 'Walking and hiking terms', words: ['PACE','TRAIL','STRIDE','ROUTE'], explanation: 'How fast, along what path, with what step, and by which way.' },
    ],
  }),
  3: entry('It’s All in the Genes', 'shreya-lab', 3, 'A little life under the lens', [
    'The longest across entry is what happens across generations.',
    'Think of two different words for a stretch of DNA and one of its possible versions.',
  ], {
    grid: ['#DNA#GENE','###L###E#','CELL#M#U#','###E#I#R#','EVOLUTION','###E#O#N#','#####S###','PROTEIN##','#####S###'],
    clues: {
      DNA: 'Double-helical molecule that carries most organisms’ hereditary information, briefly (3)',
      GENE: 'Unit of heredity whose sequence can produce a functional RNA or protein (4)',
      CELL: 'Basic structural unit of living organisms (4)',
      EVOLUTION: 'Change in heritable traits of a population across generations (9)',
      PROTEIN: 'Biological molecule made of one or more chains of amino acids (7)',
      ALLELE: 'One version of a DNA sequence at a particular locus (6)',
      NEURON: 'Specialized cell that transmits information through electrical and chemical signals (6)',
      MITOSIS: 'Nuclear division that separates duplicated chromosomes into two daughter nuclei (7)',
    },
  }),
  4: entry('The Curious Mind', 'shreya-lab', 4, 'The question that became another question', [
    'Think about exploration before the experiment even begins.',
    'It’s the urge that makes you want to know what happens if you change one variable.',
  ], {
    answer: 'CURIOSITY',
    vocabulary: [
      ['INQUISITIVENESS','WONDER','INTEREST','FASCINATION','NOSINESS','WANTING TO KNOW','INQUISITIVE','WONDERING','EAGERNESS','INQUIRY','QUESTIONING','EXPLORATION','INTRIGUE','DISCOVERY','OPEN MINDEDNESS','SENSE OF WONDER','WONDERMENT','PROBING','ASKING','QUESTION'],
      ['INVESTIGATION','RESEARCH','LEARNING','EXPERIMENT','SEARCH','KNOWLEDGE','OBSERVATION','INVESTIGATE','SEEKING','EXPLORING','INSIGHT','ATTENTION','MOTIVATION','UNDERSTANDING','EXAMINATION','CURIOSITIES','QUESTION MARK','DISCOVER','INVESTIGATIVE','ADVENTURE'],
      ['SCIENCE','HYPOTHESIS','IMAGINATION','PUZZLE','MYSTERY','UNFAMILIAR','NOVELTY','SURPRISE','INGENUITY','CREATIVITY','THOUGHT','INTELLECT','INTELLIGENCE','ANALYSIS','SOLVE','WHY','WHAT IF','RIDDLE','EXPERIENCE','SCHOLARSHIP'],
      ['SKEPTICISM','DOUBT','PREDICTION','METHOD','REASON','SYSTEM','THEORY','DATA','EVIDENCE','FIELDWORK','LAB','BOOK','LIBRARY','DISCUSSION','DEBATE','CHALLENGE','TRIAL','STUDY','EFFORT','PLAY'],
      ['PHD','THESIS','DEGREE','CAMPUS','LECTURE','NOTES','TRAVEL','HIKING','WALKING','MAP','BOARD GAME','BIOLOGY','JOURNAL','WORK','TIME','AIM','FOCUS','PERSISTENCE','SURVEY','SUCCESS'],
      ['MUSIC','KITCHEN','PEACH','CITY','CHRISTMAS','SNOW','CAKE','TRAIN','DINNER','WINTER','ORANGE','NOTEBOOK','CANDLE','HOUSE','PAPER','WATER','CLIMB','SINGAPORE','OCEAN','SLEEP'],
    ],
  }),
  5: entry('A Peach of a Puzzle', 'shreya-atlanta', 2, 'Somewhere on yet another Peachtree', [
    'You’ll find this name all over a certain Southern city.',
    'It appears in the names of many Atlanta streets.',
  ], { answer: 'PEACHTREE', illustration: 'atlanta-skyline' }),
  6: entry('A Trailblazer’s Story', 'shreya-archive', 3, 'A classroom that opened doors', [
    'I challenged entrenched social barriers through education.',
    'I became a leading figure in nineteenth-century Indian social reform.',
    'I worked to expand educational opportunities for girls and for communities excluded by caste.',
    'I taught at a girls’ school at Bhide Wada in Pune, which opened in 1848.',
    'My fellow educator and collaborator was Jyotirao Phule.',
  ], {
    answer: 'SAVITRIBAI PHULE', alt: ['SAVITRIBAI','SAVITRIBAI JYOTIRAO PHULE'], guessLabel: 'Name the educator',
    instructions: 'Open the archive cards one at a time. Guess whenever you’re ready.',
    answerPortrait: {
      name: 'Savitribai Phule', src: './reveal-portraits/savitribai-phule.jpg', alt: 'Statue of Savitribai Phule at Maharashtra Sadan in New Delhi',
      credit: { label: 'Ashish Bhatnagar', source: 'https://commons.wikimedia.org/wiki/File:Savitribai_Phule_statue,_Maharashtra_sadan,_New_Delhi.jpg', license: 'https://creativecommons.org/licenses/by-sa/3.0/', licenseLabel: 'CC BY-SA 3.0' },
    },
  }),
  7: entry('Behind the Spotlight', 'shreya-festival', 3, 'A spot near the festival stage', [
    'An independently released, self-titled album counts as a debut.',
    'The act is now known as a duo from Columbus, Ohio.',
  ], {
    answer: 'TWENTY ONE PILOTS',
    artistColumns: ['Country','Debut album year','Act type','Genre'],
    artistInstructions: 'Guess the mystery act. Debut year counts its first full-length studio album. The act type refers to the lineup best known for performing under that name.',
    artists: [
      ['Twenty One Pilots',['Twenty-One Pilots','21 Pilots','TOP'],'United States',2009,'Duo','Alternative'],
      ['Tame Impala',['Kevin Parker'],'Australia',2010,'Solo project','Psychedelic rock'],
      ['The Strokes',['Strokes'],'United States',2001,'Band','Garage rock'],
      ['The Killers',['Killers'],'United States',2004,'Band','Alternative rock'],
      ['Paramore',[],'United States',2005,'Band','Alternative rock'],
      ['Foals',[],'United Kingdom',2008,'Band','Indie rock'],
    ],
    artistReward: 'Twenty One Pilots · Stressed Out', spotifyTrack: '3CRDbSIZ4r5MsZ0YwxuEkn',
    answerPortrait: {
      name: 'Twenty One Pilots', src: './reveal-portraits/twenty-one-pilots.jpg', alt: 'Twenty One Pilots performing in Denver in 2021',
      credit: { label: 'Lizbeth Vega', source: 'https://commons.wikimedia.org/wiki/File:Twenty_One_Pilots_in_Denver_-_September_25,_2021.jpg', license: 'https://creativecommons.org/licenses/by-sa/4.0/' },
    },
  }),
  8: entry('Publish or Perish', 'shreya-lab', 5, 'A finding worth a footnote', [
    'Some entries are hidden across word boundaries. One runs backwards.',
    'A letter can stand for time, and “unfinished” removes the last letter.',
  ], {
    grid: ['########S','M#P#GRANT','E#E##E##U','THESIS##D','H#R##U##Y','O####LAB#','DATA#T###'],
    clues: {
      THESIS: 'dissertation found in the sisters’ notes (6)',
      STUDY: 'research fastener followed by an unknown (5)',
      METHOD: 'do them over to find a procedure (6)',
      DATA: 'observations filed at a glance, in part (4)',
      GRANT: 'funding from grand unfinished, with time added (5)',
      PEER: 'colleague sent back from more episodes (4)',
      RESULT: 'outcome when rules change and time is added (6)',
      LAB: 'research room in a collaborative project (3)',
    },
    explanations: {
      THESIS: 'Dissertation is the definition. THE SISters contains the answer.',
      STUDY: 'Research is the definition. STUD is a fastener and Y is an unknown.',
      METHOD: 'Procedure is the definition. “Over” tells you to rearrange DO THEM.',
      DATA: 'Observations is the definition. fileD AT A contains the answer.',
      GRANT: 'Funding is the definition. Remove the last letter of GRAND and add T for time.',
      PEER: 'Colleague is the definition. Read the hidden letters moRE EPisodes backwards.',
      RESULT: 'Outcome is the definition. Rearrange RULES, then add T for time.',
      LAB: 'Research room is the definition. colLABorative contains the answer.',
    },
  }),
  9: entry('A Tamil Feast', 'shreya-tamil', 4, 'Something good on every part of the leaf', [
    'Look for a steamed rice cake, a crisp crepe, and a peppery soup.',
    'The twelve-letter spangram starts on the left edge of row four and ends at the right edge.',
  ], {
    illustration: 'tamil-leaf',
    grid: ['IDVAAS','AARBME','AMCUIN','TILISA','SAONGL','AMPDSD','RILIAO'],
    paths: {
      TAMILCUISINE: [18,12,13,19,20,14,15,21,22,16,17,11],
      IDLI: [39,33,38,37], DOSA: [35,41,34,40], PONGAL: [32,26,27,28,23,29],
      VADAI: [2,7,1,6,0], RASAM: [36,30,24,25,31], SAMBAR: [5,4,10,9,3,8],
    },
    spangram: 'TAMILCUISINE', displayWords: { TAMILCUISINE: 'TAMIL CUISINE' },
  }),
  10: entry('The Trailblazers’ Challenge', 'shreya-trailblazers', 3, 'Make room for the women who led the way', [
    'Start with the region that contains only one square.',
    'The second star goes in column three of row two.',
  ], {
    figure: 'star', figureLabel: 'star',
    regions: ['AACCCC','AABCCC','EEECCC','EEDDDD','EEDFFF','EEEFFF'],
    success: 'For the women who led the way, and the ones making room for others to follow.',
  }),
  11: entry('Rhythm in Pixels', 'shreya-dance', 3, 'A moment held between two beats', [
    'Work from the longest horizontal run near the middle.',
    'The lower half mirrors the bent legs. The arms make the upper half asymmetric.',
  ], {
    pictureLabel: 'A Bharatanatyam dancer', pictureArt: 'bharatanatyam',
    grid: dancer.map(row => row.replaceAll('.', '0').replace(/[a-z]/g, '1')),
    pictureColors: dancer,
  }),
  12: entry('Always Going Somewhere', 'shreya-climbing', 2, 'Walking distance is a flexible concept', [
    'The same word is changing position across the frames.',
    'Read the sign above the path before you describe what the word is doing.',
  ], { answer: 'ON THE MOVE', rebus: 'move' }),
  13: entry('Back on Your Feet', 'shreya-climbing', 3, 'A little farther, one step at a time', [
    'Start with a part of a plant that anchors it in place.',
    'A chess piece is one letter away from the target.',
  ], { start: 'FOOT', end: 'ROCK', maxMoves: 6, referencePath: ['FOOT','ROOT','ROOK','ROCK'] }),
  14: entry('Back to the Motherland', 'shreya-atlas', 2, 'A postcard from familiar ground', [
    'Look for a country with a high mountain range to its north and two seas on either side of its peninsula.',
    'The country contains Karnataka, whose capital is Bengaluru.',
  ], {
    country: 'IND', answer: 'INDIA', countryAliases: ['Bharat','Republic of India'], countryMapSupplement: 'shreya-countries.json',
    outlineLabel: 'An unlabeled South Asian country with a southern peninsula and offshore islands',
  }),
  15: entry('The Secret Vegetarian Recipe', 'shreya-tamil', 3, 'Something warming is on the stove', [
    'One leafy vegetable goes immediately before the firm cheese.',
    'Tomato is first and garlic is last.',
  ], {
    code: [0,2,1,4], maxGuesses: 10, ingredientCode: true, checkLabel: 'Check recipe',
    ingredientArt: ['tomato','paneer','spinach','onion','garlic','potato'],
    colors: [['Tomato','#b85248'],['Paneer','#f3dca8'],['Spinach','#4f7950'],['Onion','#a46b8b'],['Garlic','#ddd0b3'],['Potato','#bb894f']],
  }),
  16: entry('Board Game Brain', 'savani-games', 3, 'A little warm-up for the office jigsaw', [
    'The third square of row three has only one candidate when you check its row, column, and box.',
    'Put the meeple in row three, column three.',
  ], {
    givens: ['.13.5.','...6..','1...4.','.46...','..5..1','461.25'],
    solution: ['613254','254613','132546','546132','325461','461325'],
    symbols: ['Die','Meeple','Card','Token','Chess pawn','Hourglass'],
    success: 'One board down. The office jigsaw can have the table back.',
  }),
  17: entry('One Hold at a Time', 'shreya-climbing', 3, 'The next hold is enough', [
    'The single-letter word is A. The two-letter word right before it starts with that same letter.',
    'The second word is a grip on a climbing wall.',
  ], { publicTitle: 'The Climber’s Cipher', answer: 'ONE HOLD AT A TIME', key: 'QWERTYUIOPASDFGHJKLZXCVBNM', illustration: 'climbing-wall' }),
  18: entry('Somewhere Across the World', 'shreya-atlas', 3, 'A small point on a big map', [
    'Start in Southeast Asia, near the southern tip of the Malay Peninsula.',
    'Tamil is one of this island country’s four official languages.',
  ], { country: 'SGP', answer: 'SINGAPORE', countryMapSupplement: 'shreya-countries.json' }),
  19: entry('Festival Flashback', 'shreya-festival', 3, 'The long way home from the stage', [
    'The three-word title sounds like advice to stop trying to control things.',
    'The title begins with LET.',
  ], {
    answer: 'LET IT HAPPEN', answerLabel: 'Let It Happen', artist: 'Tame Impala',
    spotifyTrack: '2X485T9Z5Ly0xyaghN73ed', attempts: 6,
    clues: [
      'Listen for a dance pulse and layers of synths. The full recording runs nearly eight minutes.',
      'Partway through, the music seems to get stuck in a loop before breaking free.',
      'It opens the 2015 album Currents.',
      'The recording is by Tame Impala.',
      'The title is three words and invites you to let go of control.',
    ],
  }),
  20: entry('Climb Your Way Up', 'shreya-climbing', 3, 'Seven holds, one route at a time', [
    'The central I can sit near the front of a word about a route up the wall.',
    'The seven-letter pangram is the person attempting that route.',
  ], {
    letters: 'CLIMBER', center: 'I', goal: 9,
    words: [
      'BILE','BILL','BRIBE','BRIBER','BRIE','BRIER','BRIM','CIRCLE','CLERIC','CLIMB','CLIMBER','CLIME',
      'CRIB','CRIME','EERIE','EMIC','EMIR','ICICLE','ICIER','IMBECILE','LIBEL','LIBELLER','LICE','LIMB',
      'LIME','LIMBIC','LIMBER','LIRE','MICE','MILER','MILE','MILL','MILLER','MIME','MIMIC','MIRE','RECLIMB',
      'RELIC','RICE','RICER','RILE','RILL',
    ],
    exampleWords: ['BILE','BILL','BRIBE','BRIM','CIRCLE','CLIMB','CRIME','EERIE','ICICLE','CLIMBER (pangram)','RECLIMB (pangram)'],
  }),
  21: entry('The PhD Puzzle', 'shreya-lab', 4, 'Peer review, now with letter tiles', [
    'Across entries describe a project’s boundaries, a check of the process, and a mistake.',
    'A measure with units starts the first down entry.',
  ], {
    grid: ['SCOPE','C#R#N','AUDIT','L#E#E','ERROR'], maxSwaps: 13,
    scramble: [[0,13],[1,23],[2,15],[3,22],[4,10],[5,24],[7,20],[9,12],[11,17],[14,19]],
  }),
  22: entry('A City of Peaches', 'shreya-atlanta', 3, 'Another walk with a skyline view', [
    'Think of the city that grew around the end of a railroad line.',
    'Midtown, Downtown, and a Beltline connect the places in this puzzle.',
  ], {
    answer: 'ATLANTA', answers: ['ATLANTA','ATLANTA GA'], illustration: 'atlanta-skyline',
    clues: [
      'I grew from a railroad terminus into a major metropolitan center.',
      'I was a center of the American civil rights movement and am home to the historic Ebenezer Baptist Church.',
      'My skyline includes a tall skyscraper capped with a gold-colored spire.',
      'Georgia Tech and the Georgia Aquarium both call me home.',
      'I’m the capital of Georgia, sometimes nicknamed the Big Peach.',
    ],
  }),
  23: entry('Previously On…', 'shreya-festival', 3, 'A few loose ends before the credits', [
    'Some words run upward. The shortest one runs diagonally.',
    'Read the leftover letters left to right, starting at the top.',
  ], {
    pathNote: 'Demo puzzle · Shreya’s favorite TV shows are pending.', searchWordKind: 'television terms', answer: 'REMOTE',
    grid: ['RESMFEO','TDSSIPN','ANECNIE','SOIRASE','CSRILOR','EAEPEDC','NESTEES','ESRECAP'],
    paths: {
      EPISODE: [5,12,19,26,33,40,47], SERIES: [44,37,30,23,16,9], SEASON: [50,43,36,29,22,15],
      FINALE: [4,11,18,25,32,39], SCREEN: [48,41,34,27,20,13], SCRIPT: [10,17,24,31,38,45],
      SCENE: [21,28,35,42,49], RECAP: [51,52,53,54,55], ADS: [14,8,2],
    },
    celebration: 'Roll credits · The remote was here the whole time.',
  }),
  24: entry('The Ultimate Side Quest', 'shreya-atlanta', 4, 'The best part was who came along', [
    'Think of what a group of adventurers is called at a game table.',
    'The same word names something you can throw for your friends when the results finally come in.',
  ], {
    invitation: 'Demo finale · One player set out for a short walk. Somehow the whole crew came along.',
    q: 'At a game table I have a shared objective and an alarming number of dice.\nI make the long walk feel shorter and cheer for the next hold from the base of the wall.\nIn a lab I’m what you throw when the experiment finally works.\nWhat one word fits all three?',
    answer: 'PARTY', a: ['PARTY','A PARTY'],
    success: 'Side quest complete. Your final memory is ready!',
    gift: 'Demo finale · Shreya’s personal Christmas message is pending.', giftPending: true,
  }),
});
