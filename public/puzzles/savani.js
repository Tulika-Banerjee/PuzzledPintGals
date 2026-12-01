import { scheduleDays } from './puzzle-schedule.js';

const entry = (title, theme, pints, flipCaption, hints, details) => ({
  title, theme, pints, flipCaption, hints, ...details,
});

export const savaniDays = scheduleDays({
  1: entry('Left on Read', 'savani-dating', 2, 'The typing bubble never came back', [
    'It can show up in a haunted house or disappear from a dating app.',
    'The five-letter word starts with G.',
  ], {
    word: 'GHOST', answerLabel: 'GHOST', rewardAnswer: true,
    chatPreview: ['I think this is going well?', 'Seen'],
    success: 'A whole K-drama subplot, resolved in five letters.',
  }),
  2: entry('Brain Rot & Board Games', 'stage', 4, 'Sixteen tabs open in the brain', [
    'Try reading a few tiles as titles before reading them literally.',
    'One kind of reward can change which actions you’re likely to repeat.',
  ], {
    groups: [
      { name: 'BTS Songs', words: ['BUTTER', 'FIRE', 'BLACK SWAN', 'IDOL'], explanation: 'Four titles from the BTS discography.' },
      { name: 'Neuroscience Terms', words: ['SPIKE', 'PLASTICITY', 'REWARD', 'SYNAPSE'], explanation: 'Neural firing, change, reinforcement, and the junction between cells.' },
      { name: 'Board Game Terms', words: ['TURN', 'DECK', 'DICE', 'TOKEN'], explanation: 'When you act, what you draw from, what you roll, and what you move.' },
      { name: 'Sitcom References', words: ['ALEXIS', 'CLAIRE', 'DAVID', 'FLEABAG'], explanation: 'Two Roses, a Dunphy, and a woman who looks straight into the camera.' },
    ],
  }),
  3: entry('It’s All in Your Head', 'savani-neuro', 3, 'A few connections worth keeping', [
    'Look for both parts of a nerve cell and terms for how cells communicate.',
    'The long right-hand Down entry is a neurotransmitter involved in reward learning.',
  ], {
    grid: ['#C#####D', '#O###A#O', '#R###X#P', '#T#B#O#A', 'NEURON#M', '#X#A###I', '###I###N', '#SYNAPSE'],
    clues: {
      NEURON: 'The signaling cell that gives a neural network its name',
      SYNAPSE: 'A junction where one cell passes a signal to another',
      CORTEX: 'Outer layer of the cerebrum, named for the Latin word for bark',
      DOPAMINE: 'Neurotransmitter involved in learning from unexpected rewards',
      AXON: 'The long projection that carries signals away from a neuron’s cell body',
      BRAIN: 'Organ that is solving this puzzle about itself',
    },
  }),
  4: entry('Remember When?', 'savani-neuro', 4, 'What sticks after the moment passes', [
    'A familiar smell can bring back something you thought was gone.',
    'It can change a little each time you call it up.',
    'The hippocampus helps form certain kinds of it. Computers have it too.',
  ], {
    answer: 'MEMORY',
    vocabulary: [
      ['RECALL','RECOLLECTION','REMEMBER','RETENTION','REMEMBRANCE','RETRIEVAL','REMEMBERING','RECOLLECT','RECALLING','FORGETTING','RECOGNITION','REMIND','REMINISCENCE','FLASHBACK','MEMORIES','MEMORIZATION','MNEMONIC','MEMENTO','AMNESIA','NOSTALGIA'],
      ['LEARNING','ENCODING','STORAGE','CONSOLIDATION','HIPPOCAMPUS','WORKING MEMORY','EPISODIC','SEMANTIC MEMORY','SHORT TERM','LONG TERM','PROCEDURAL','AUTOBIOGRAPHICAL','COGNITION','PAST','REHEARSAL','CUE','REMINDER','FAMILIARITY','RETROSPECTION','RECONSTRUCTION'],
      ['CHILDHOOD','EXPERIENCE','HABIT','PRACTICE','ASSOCIATION','NEUROSCIENCE','BRAIN','ATTENTION','CONCENTRATION','PLASTICITY','CONDITIONING','KNOWLEDGE','DEMENTIA','SYNAPSE','RECORD','HISTORY','ARCHIVE','REPLAY','JOURNAL','DIARY'],
      ['SLEEP','DREAM','SENSE','SMELL','STORY','PERSONALITY','CONSCIOUSNESS','LANGUAGE','THOUGHT','PERCEPTION','EMOTION','NARRATIVE','SENTIMENT','REPETITION','PATTERN','REMNANT','HEIRLOOM','PHOTOGRAPH','TIME CAPSULE','FLASH DRIVE'],
      ['CREATIVITY','IMAGINATION','INTELLIGENCE','FOCUS','MOOD','TIME','CHANGE','FUTURE','SCHOOL','NOTES','READING','ALBUM','FRIENDSHIP','GRIEF','NERVE','REWARD','DISCOVERY','EXAM','MUSIC','COMPUTER'],
      ['BREAKFAST','DINNER','COFFEE','ANIME','GAMES','TRAVEL','HOLIDAY','PUNE','PICTURE','CONCERT','GUITAR','PAINTING','MOVIE','DOG','KITCHEN','CRUISE','ICE','WINTER','MATCH','SCIENCE'],
    ],
  }),
  5: entry('A Little Masala', 'savani-kitchen', 2, 'Something fragrant on the stove', [
    'Think of a spice blend that can transform a dish.',
    'The three As alternate with three different consonants.',
  ], { publicTitle: 'A Pinch of Something', answer: 'MASALA', illustration: 'spice-tray' }),
  6: entry('Operation: Guess Who', 'detective', 3, 'A dossier full of secrets', [
    'Being small means people tend to talk freely around me.',
    'I sometimes react to things nobody has said out loud.',
    'I know what the adults in my family are hiding. They don’t know what I’m hiding.',
    'I’m a schoolgirl in an anime about a family brought together for a secret mission.',
    'I have pink hair, love peanuts, and live with a spy and an assassin.',
  ], {
    answer: 'ANYA FORGER', alt: ['ANYA'], guessLabel: 'Name the character',
    answerPortrait: { name: 'Anya Forger', src: './reveal-portraits/anya-forger.jpg', alt: 'Illustration of Anya Forger with pink hair and her black and gold hair clips' },
    instructions: 'Open the dossier one clue at a time. You can submit your suspect at any point.',
    success: 'Operation complete. Peanuts all round.',
  }),
  7: entry('Behind the Spotlight', 'record-shop', 3, 'One familiar voice on the record', [
    'Look at the role as well as the birth year. Two people in this lineup share both.',
    'His first official solo album shares a name with a shade of blue.',
  ], {
    answer: 'RM', answerLabel: 'RM (Kim Namjoon)',
    artistColumns: ['Group', 'Nationality', 'Birth year', 'Group debut', 'Selected solo project', 'Role'],
    artistInstructions: 'Guess the mystery performer. Group debut means the act’s first year. The solo project column compares one selected release.',
    artists: [
      ['RM', ['Kim Namjoon', 'Kim Nam-joon', 'Namjoon'], 'BTS', 'South Korea', 1994, 2013, 'Indigo', 'Rapper'],
      ['Jin', ['Kim Seokjin'], 'BTS', 'South Korea', 1992, 2013, 'Happy', 'Vocalist'],
      ['SUGA', ['Min Yoongi', 'Agust D'], 'BTS', 'South Korea', 1993, 2013, 'D-DAY', 'Rapper'],
      ['j-hope', ['Jung Hoseok'], 'BTS', 'South Korea', 1994, 2013, 'Jack In The Box', 'Rapper'],
      ['Jimin', ['Park Jimin'], 'BTS', 'South Korea', 1995, 2013, 'FACE', 'Vocalist'],
      ['V', ['Kim Taehyung'], 'BTS', 'South Korea', 1995, 2013, 'Layover', 'Vocalist'],
      ['Jung Kook', ['Jungkook', 'Jeon Jungkook'], 'BTS', 'South Korea', 1997, 2013, 'GOLDEN', 'Vocalist'],
    ],
    artistReward: 'RM · Wild Flower (with youjeen)', spotifyTrack: '1AZjCZSGEjlxUufFQwSszF',
    answerPortrait: {
      name: 'RM (Kim Namjoon)', src: './reveal-portraits/rm-kim-namjoon.jpg', alt: 'RM of BTS in a checked shirt in Las Vegas',
      credit: { label: 'Dispatch', source: 'https://commons.wikimedia.org/wiki/File:RM_for_Dispatch_in_Las_Vegas,_May_2019_%282%29.png', license: 'https://creativecommons.org/licenses/by/3.0/', licenseLabel: 'CC BY 3.0' },
    },
  }),
  8: entry('The Marvelous Mystery', 'savani-comics', 5, 'A crossover in the margins', [
    'A clue’s definition usually sits at one end.',
    '“Hiding” or “concealed” points to consecutive letters. “Cut short” removes the last letter.',
  ], {
    grid: ['#S###W##', '#H###A##', 'VISION#L', '#E###D#O', '#L#STARK', '#D##H##I', '####O###', '##MARVEL'],
    clues: {
      VISION: 'synthezoid concealed in television reruns (6)',
      STARK: 'pepper’s partner rebuilt karts (5)',
      MARVEL: 'comics publisher, mr veal in disguise (6)',
      SHIELD: 'spy agency from lids he scrambled (6)',
      WANDA: 'westview’s sitcom architect appears in what we saw and adored (5)',
      LOKI: 'mobius’s field partner hidden in a solo kiss (4)',
      THOR: 'one-eyed avenger from time and horn cut short (4)',
    },
    explanations: {
      VISION: 'A synthezoid is the definition. The last six letters of teleVISION give the name.',
      STARK: 'Pepper Potts’s partner is Tony Stark. “Rebuilt” rearranges KARTS.',
      MARVEL: 'The publisher is the definition. “In disguise” rearranges MR VEAL.',
      SHIELD: 'The fictional spy agency is the definition. “Scrambled” rearranges LIDS HE.',
      WANDA: 'Wanda creates Westview’s sitcom reality. Her name runs through saW AND Adored.',
      LOKI: 'Loki works with Mobius at the TVA. soLO KIss hides the name.',
      THOR: 'Thor loses an eye in Ragnarok. T for time plus HOR, HORN without its last letter.',
    },
  }),
  9: entry('A Taste of Maharashtra', 'savani-kitchen', 4, 'A brass plate full of favorites', [
    'Look for a sweet dumpling, a stuffed flatbread, and a spicy snack served with bread.',
    'The thirteen-letter spangram starts on the left edge of row four. Follow it down before crossing the board.',
  ], {
    illustration: 'maharashtra-thali',
    grid: ['ETISAIL', 'EHMLNOM', 'PAPRAPO', 'MIVPUDN', 'ALATAIA', 'HARHKRA', 'AVASHTH', 'DAPAVPO'],
    paths: {
      MAHARASHTRIAN: [21,28,35,36,37,44,45,46,47,40,33,34,27],
      MISALPAV: [9,2,3,4,10,16,15,23], POHA: [54,55,48,41], MODAK: [13,20,26,32,39],
      PURANPOLI: [24,25,17,18,11,19,12,6,5], THALIPEETH: [31,38,30,29,22,14,7,0,1,8],
      VADAPAV: [43,42,49,50,51,52,53],
    },
    spangram: 'MAHARASHTRIAN',
    displayWords: { MISALPAV: 'MISAL PAV', PURANPOLI: 'PURAN POLI', VADAPAV: 'VADA PAV' },
  }),
  10: entry('The Game Night Challenge', 'savani-games', 3, 'Everyone gets one seat at the table', [
    'Start near the right edge, where the smallest region is tucked in.',
    'There is a meeple in the last column of row three.',
  ], {
    figure: 'meeple', figureLabel: 'meeple',
    regions: ['BBBBAA', 'BBBBAA', 'FBBBAC', 'FDDECC', 'FFDEEE', 'FFFFEE'],
  }),
  11: entry('Paws and Clues', 'savani-games', 3, 'One very good visitor left a mark', [
    'The first row is empty. The pattern is mirrored left to right.',
    'Four small shapes near the top give the big shape below its meaning.',
  ], {
    pictureLabel: 'A dog’s paw print', pictureArt: 'paw',
    grid: ['0000000000','0011001100','1011001101','1011001101','1100000011','0001111000','0011111100','0111111110','0111111110','0011111100'],
  }),
  12: entry('The Curl Struggle', 'savani-curls', 2, 'When the weather has opinions', [
    'Read the forecast card and the calendar tab as part of the picture.',
    'Say what kind of day this is, using the tangled word in the middle.',
  ], {
    answer: 'BAD HAIR DAY', answers: ['BAD HAIR DAY', 'BADHAIRDAY'], rebus: 'curls',
    success: 'One day of chaos. A lifetime of excellent curls.',
  }),
  13: entry('From Date to Love', 'savani-dating', 3, 'One small change at a time', [
    'To show someone a little too much affection, change the second letter.',
    'A bird famously associated with peace is one step from the goal.',
  ], {
    start: 'DATE', end: 'LOVE', maxMoves: 6, referencePath: ['DATE', 'DOTE', 'DOVE', 'LOVE'],
  }),
  14: entry('Anime Around the World', 'atlas', 2, 'An island postcard', [
    'Look for an island chain off the east coast of Asia.',
    'The largest island is Honshu.',
  ], {
    country: 'JPN', answer: 'JAPAN', countryAliases: ['Nippon', 'Nihon', 'JPN'],
    outlineLabel: 'An unlabeled island chain curving from northeast to southwest',
  }),
  15: entry('The Secret Recipe', 'savani-kitchen', 3, 'Four ingredients in just the right order', [
    'Two of the ingredients grow underground.',
    'Ginger goes first. The herb goes last.',
  ], {
    code: [3, 0, 2, 5], maxGuesses: 10, ingredientCode: true, checkLabel: 'Check recipe',
    colors: [['Tomato','#bc5556'], ['Chili','#97444b'], ['Garlic','#d7bc8f'], ['Ginger','#c58d46'], ['Onion','#a57da3'], ['Basil','#719569']],
  }),
  16: entry('Board Game Brain', 'savani-games', 3, 'The board pieces have a seating chart', [
    'The top-left square can be resolved using the givens in its column and box.',
    'The only piece that fits that square is the hourglass.',
  ], {
    givens: ['.5....', '1.3.5.', '.4.2..', '2.6..1', '4.23..', '36...2'],
    solution: ['654123', '123654', '541236', '236541', '412365', '365412'],
    symbols: ['Die', 'Meeple', 'Card', 'Chess pawn', 'Token', 'Hourglass'],
  }),
  17: entry('Fold in the Cheese', 'savani-recipe', 3, 'One very unhelpful recipe card', [
    'The four-letter instruction starts with a verb you also use when doing laundry.',
    'The ingredient at the end has three instances of the same vowel.',
  ], {
    publicTitle: 'A Recipe for Chaos', answer: 'FOLD IN THE CHEESE', key: 'QWERTYUIOPASDFGHJKLZXCVBNM',
    success: 'Instructions deciphered. The cook is still entitled to ask how.',
  }),
  18: entry('The Great Northern Adventure', 'savani-cruise', 3, 'A little farther up the coast', [
    'Look at the countries near the northern end of the Pacific Ocean.',
    'The target borders Alaska and includes British Columbia and the Yukon.',
  ], { country: 'CAN', answer: 'CANADA', illustration: 'glacier-postcard' }),
  19: entry('Name That Tune', 'record-shop', 3, 'One side of the old indie playlist', [
    'The title sounds like a time in the recent past, with a deliberate spelling shortcut.',
    'The first word is LAST.',
  ], {
    answer: 'LAST NITE', answerLabel: 'Last Nite', alt: ['LAST NIGHT'], artist: 'The Strokes',
    spotifyTrack: '3SUusuA9jH1v6PVwtYMbdv', attempts: 6,
    clues: [
      'A clipped guitar riff and dry drums pull this toward garage rock, a different corner of indie from Tame Impala.',
      'The band came out of New York, and the lead vocal has a deliberately rough, distant sound.',
      'It appears on the 2001 album Is This It.',
      'The artist is The Strokes.',
      'The two-word title trades the usual spelling of its second word for a four-letter version.',
    ],
  }),
  20: entry('Bollywood Buzz', 'savani-bollywood', 3, 'A marquee made of seven letters', [
    'Try the name of the place where you watch a film, then its plural.',
    'A word about forgetting can use all seven letters, too.',
  ], {
    letters: 'CINEMAS', center: 'A', goal: 9,
    words: [
      'ACACIA','ACCESS','ACCESSES','ACES','ACME','ACNE','AMASS','AMASSES','AMEN','AMISS','AMNESIA','AMNESIAC',
      'AMNESIC','ANEMIA','ANEMIC','ANIME','ANISE','ASANA','ASININE','ASSASSIN','ASSESS','ASSESSES','CAIMAN',
      'CAME','CAMES','CAMS','CANCAN','CANE','CANES','CANINE','CANINES','CASE','CASEIN','CASES','CEASE','CEASES',
      'CINEMA','CINEMAS','EASE','EASES','EASINESS','ENCASE','ENCASES','ENEMA','ENEMAS','IMAM','IMAMS','INANE',
      'INSANE','INSEAM','INSEAMS','MACE','MACES','MAIM','MAIMS','MAIN','MAINS','MANE','MANES','MANIA','MANIAS',
      'MANIAC','MANIACS','MANIC','MANNA','MANSE','MANSES','MASS','MASSES','MEAN','MEANNESS','MEANS','MENACE',
      'MENACES','MESA','MESAS','MIASMA','MIASMAS','MICA','NAME','NAMES','NIACIN','SAME','SAMENESS',
      'SANE','SANENESS','SASS','SASSES','SCAM','SCAMS','SCAN','SCANS','SEAM','SEAMAN','SEAMEN','SEAMS',
      'SEANCE','SEANCES','SENNA','SESAME','SIENNA','SIMIAN','SIMIANS',
    ],
    exampleWords: ['ANIME', 'ANISE', 'ANEMIA', 'CAME', 'CANE', 'CASE', 'CINEMA', 'MACE', 'MASS', 'CINEMAS (pangram)', 'AMNESIAC (pangram)'],
  }),
  21: entry('The Art of Rearranging', 'paint-studio', 4, 'A few marks in the sketchbook', [
    'Across entries suggest someone posing, the texture of a surface, and shades of color.',
    'The top word is what an artist might ask to sit still.',
  ], {
    grid: ['MODEL', 'I#R#I', 'GRAIN', 'H#W#E', 'TONES'], maxSwaps: 13,
    scramble: [[0,22],[3,12],[1,15],[9,21],[2,14],[4,19],[10,13],[5,20],[11,23],[7,24]],
  }),
  22: entry('Back to Pune', 'savani-kitchen', 3, 'A familiar pin on the map', [
    'The old name for the city counts as well.',
    'It’s a major city in Maharashtra, inland from Mumbai.',
  ], {
    publicTitle: 'A Familiar Pin on the Map', answer: 'PUNE', answers: ['PUNE', 'POONA'],
    clues: [
      'My history is closely connected to the Maratha Empire.',
      'A fortified eighteenth-century Peshwa palace stands here.',
      'My universities help make this an important center for students and education.',
      'Shaniwar Wada and Aga Khan Palace are among my landmarks.',
      'I’m a city in Maharashtra sometimes called the Oxford of the East.',
    ],
  }),
  23: entry('The Sitcom Cinematic Universe', 'savani-bollywood', 3, 'The cast list has one last credit', [
    'Some names read up or diagonally. Start with one of the longer ones.',
    'Once the cast is found, read only the uncovered letters from left to right, starting from the top.',
  ], {
    searchWordKind: 'character names', answer: 'FAMILY',
    grid: ['ASDAVID', 'RTAAFNM', 'IELIEOA', 'OVERRRR', 'MIXOIET', 'BEILAMI', 'AOSGLAN', 'MIOLCCY'],
    paths: {
      CAMERON: [54,47,40,33,26,19,12], ALEXIS: [9,16,23,30,37,44], STEVIE: [1,8,15,22,29,36],
      CLAIRE: [53,46,39,32,25,18], MARTIN: [13,20,27,34,41,48], GLORIA: [45,38,31,24,17,10],
      MOIRA: [28,21,14,7,0], DAVID: [2,3,4,5,6], BOO: [35,43,51],
    },
    success: 'The cast is assembled and the hidden credit is in.',
    celebration: 'Starring Savs · Guest appearance by the group chat · Roll credits',
  }),
  24: entry('The Final Episode', 'savani-bollywood', 4, 'One last scene before the credits', [
    'The first word is where you go when you step out of the snow.',
    'The second word is what Daniel Sloss hopes will land.',
  ], {
    invitation: 'Demo finale · Previously on: the group chat lost all context.',
    q: 'I get funnier every time you repeat me, until someone new walks in.\nI’ve crossed the group chat as a badly cropped image and survived three retellings.\nThe more you explain me, the less I work. What am I?',
    answer: 'INSIDE JOKE', a: ['INSIDE JOKE', 'AN INSIDE JOKE'],
    success: 'You found the running gag. Your final memory is ready!',
    gift: 'Demo finale · Savani’s personal Christmas message is pending.',
    giftPending: true,
  }),
});
