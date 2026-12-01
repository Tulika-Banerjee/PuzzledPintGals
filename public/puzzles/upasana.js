import { scheduleDays } from './puzzle-schedule.js';

const entry = (title,theme,pints,hints,details) => ({title,theme,pints,hints,...details});

export const upasanaDays = scheduleDays({
  1: entry('A Bite of the Big Apple','bakery',2,[
    'Think of an order you could make at breakfast.','It is boiled before it is baked.',
  ],{flipCaption:'New York bakery mornings',word:'BAGEL',answerLabel:'BAGEL',success:'New York looks good on you! 🥯'}),
  2: entry('A Little Bit of Everything','eclectic',3,[
    'Some tiles belong in more than one conversation. Look for sets of four.','One group is made of boroughs, districts, or landmarks. Check the word that could also be a song title.',
  ],{flipCaption:'A few favorite things',groups:[
    {name:'Baking ingredients',words:['FLOUR','BUTTER','CREAM','VANILLA']},
    {name:'BTS references',words:['V','ARMY','BUTTERFLY','SPRING DAY']},
    {name:'NYC places',words:['CHELSEA','SOHO','FLATIRON','QUEENS']},
    {name:'Interior design terminology',words:['ACCENT','TRIM','MOULDING','FINISH']},
  ]}),
  3: entry("The Baker’s Notebook",'bakery',3,[
    'Some clues use a word’s other meaning. Let the crossings settle which one.',
    'The five-letter Down entry that crosses the first Across is something sweet from the pantry.',
  ],{
    flipCaption:'Aprons & handwritten recipes',
    grid:['##YEAST','#####U#','##DOUGH','#####A#','#FLOUR#','W##V###','H##E###','ICING##','S######','K######'],
    clues:{
      OVEN:'It takes a while to warm up to a batch of cookies',
      FLOUR:'What a baker uses to dust a bench',
      ICING:'The figurative bonus on top of a good thing',
      DOUGH:'Bread that might be saved or left to rise',
      WHISK:'Give a bowlful a quick beating',
      SUGAR:'Something that can be granulated or used as a term of endearment',
      YEAST:'The living part of a recipe that may need proof',
    },
  }),
  4: entry('Echoes of the Past','renaissance',4,[
    'Think of a change in how people saw the world, centuries ago.','It was a period of European art, inquiry, and new ideas.','Picture workshops in Florence and a renewed interest in classical learning.',
  ],{
    flipCaption:'Art in old Florence',
    answer:'RENAISSANCE',answerLabel:'RENAISSANCE',
    vocabulary:[
      ['REBIRTH REVIVAL FLORENCE HUMANISM MICHELANGELO LEONARDO DA-VINCI BOTTICELLI RAPHAEL MEDICI QUATTROCENTO ITALIAN-RENAISSANCE'],
      ['ARTIST PAINTING FRESCO PERSPECTIVE SCULPTURE ITALY TUSCANY PATRONAGE CLASSICISM CLASSICAL-ANTIQUITY DONATELLO BRUNELLESCHI TITIAN'],
      ['ART DRAWING PORTRAIT WORKSHOP ANATOMY ARCHITECTURE PRINTING LITERATURE SCHOLARSHIP EUROPE REMBRANDT SHAKESPEARE COPERNICUS EARLY-MODERN'],
      ['HISTORY CULTURE CIVILIZATION ANTIQUITY INVENTION DISCOVERY SCIENCE PHILOSOPHY BOOKS EUROPEAN MUSEUM CULTURAL-MOVEMENT'],
      ['RENAISSANCE-MAN BAROQUE MEDIEVAL MIDDLE-AGES ENLIGHTENMENT REFORMATION GOTHIC REVOLUTION CENTURY KINGDOM EMPIRE PAST ERA'],
      ['WINTER CAKE OCEAN PLANET MUSIC POP COUNTRY QUEEN FRIEND SCHOOL CITY NIGHT CHRISTMAS'],
    ].flat().map(group=>group.split(' ')),
  }),
  5: entry('Something Sweet','bakery',2,[
    'Time to rest is an important part of getting the layers right.','This Italian dessert is layered with coffee.',
  ],{flipCaption:'Dessert at a corner café',answer:'TIRAMISU'}),
  6: entry('The Case of the Hidden Identity','detective',3,[
    'A little detail that everyone else overlooks is often where I start.',
    'An unfamiliar city in India has been the starting point for more than one of my cases.',
    'A younger relative comes along and tells the story afterward.',
    'My adventures were written by Satyajit Ray.',
    'Topshe tells my stories, and Jatayu often comes along.',
  ],{
    flipCaption:'Bengali mysteries',answer:'FELUDA',alt:['PRADOSH CHANDRA MITTER','PRADOSH C MITTER'],
    answerPortrait:{name:'Feluda',src:'./reveal-portraits/feluda.jpg',alt:'Illustration of Feluda holding a notebook beneath a sandstone arch'},
  }),
  7: entry('Behind the Spotlight','stage',3,[
    'Compare group and debut year before narrowing the field.','Think of the performer who released Layover.',
  ],{
    flipCaption:'Under the K-pop lights',
    answer:'V',answerLabel:'V (Kim Taehyung)',spotifyTrack:'5h1BN75CEh8wdSwE1xrbSe',artistReward:'V · Slow Dancing',
    answerPortrait: {
      name: 'V (Kim Taehyung)', src: './reveal-portraits/v-kim-taehyung.jpg', alt: 'V of BTS in a patterned shirt at an airport departure',
      credit: { label: 'TV Ten', source: 'https://commons.wikimedia.org/wiki/File:220624_%EB%B0%A9%ED%83%84%EC%86%8C%EB%85%84%EB%8B%A8_%EB%B7%94%282%29.jpg', license: 'https://creativecommons.org/licenses/by/3.0/', licenseLabel: 'CC BY 3.0' },
    },
    artists:[
      ['V',['Kim Taehyung','Kim Tae-hyung'],'BTS','South Korea',1995,2013,'Layover'],
      ['Jimin',['Park Jimin'],'BTS','South Korea',1995,2013,'FACE'],
      ['Jung Kook',['Jungkook','Jeon Jungkook'],'BTS','South Korea',1997,2013,'GOLDEN'],
      ['RM',['Kim Namjoon'],'BTS','South Korea',1994,2013,'Indigo'],
      ['Jin',['Kim Seokjin'],'BTS','South Korea',1992,2013,'Happy'],
      ['SUGA',['Min Yoongi','Agust D'],'BTS','South Korea',1993,2013,'D-DAY'],
      ['j-hope',['Jung Hoseok'],'BTS','South Korea',1994,2013,'Jack In The Box'],
      ['Yeonjun',[],'TOMORROW X TOGETHER','South Korea',1999,2019,'NO LABELS: PART 01'],
      ['Hueningkai',[],'TOMORROW X TOGETHER','United States',2002,2019,null],
    ],
  }),
  8: entry('Hidden in the Music','stage',5,[
    'Each clue contains a definition and wordplay. They are usually at opposite ends.','“Concealed” signals consecutive letters. “Remixed” or “in a whirl” signals rearrangement.',
  ],{
    flipCaption:'A little BTS wordplay',
    grid:['#####T####','#####ARMY#','#####E####','#####H####','#####Y###S','####PURPLE','#####N###O','SPRING###U','######IDOL'],
    clues:{
      SEOUL:'Capital from SOUL and E rearranged (5)',
      SPRING:'Leap as RINGS and P go in a whirl (6)',
      IDOL:'Adored figure concealed in a florid old portrait (4)',
      ARMY:'BTS fans concealed in a war myth (4)',
      PURPLE:'BTS color from PUPIL without I and RE, shaken (6)',
      TAEHYUNG:'V from THEY and A GUN remixed (8)',
    },
    explanations:{
      SEOUL:'Capital is the definition. Rearrange the letters of SOUL + E.',
      SPRING:'Leap is the definition. Rearrange RINGS + P.',
      IDOL:'Adored figure is the definition. Look inside florID OLd.',
      ARMY:'BTS fans is the definition. Look inside wAR MYth.',
      PURPLE:'BTS color is the definition. Remove I from PUPIL, add RE, then rearrange.',
      TAEHYUNG:'V is the definition. Rearrange THEY + A GUN.',
    },
  }),
  9: entry('The Last Bell Rings','school',4,[
    'Imagine a normal school day turning into a fight to stay alive.','One word describes separating those who might be sick. The long answer names the setting and touches both side edges.',
  ],{
    flipCaption:'K-drama after dark',
    grid:['FILAYO','NEDHVS','CEINAI','TGMHVS','HOBRUK','ZUEIAE','RAQSOR','AENUTB','NIBICA','TARRED'],
    paths:{
      OUTBREAK:[40,45,46,47,41,35,34,29],SURVIVAL:[23,28,27,22,17,10,3,2],INFECTED:[1,6,0,7,12,18,13,8],
      HYOSANHIGH:[9,4,5,11,16,15,21,14,19,24],ZOMBIES:[30,25,20,26,33,32,39],
      QUARANTINE:[38,31,37,36,42,48,54,49,44,43],BARRICADE:[50,55,56,57,51,52,53,59,58],
    },
    spangram:'HYOSANHIGH',displayWords:{HYOSANHIGH:'Hyosan High'},answerLabel:'HYOSAN HIGH',
  }),
  10: entry('The Serpent’s Crown','medusa',3,[
    'Try placing snakes in the smallest regions first and check adjacent rows.','Region F is confined to column 1, so every other square in column 1 is empty.',
  ],{flipCaption:'Medusa’s golden court',regions:['AAAABB','CBBBBB','CCBBBB','FEEDDD','FEEDDD','FEDDDD']}),
  11: entry('Written in the Stars','celestial',3,[
    'Start with any line that can be filled or crossed out with certainty.','The longest row run covers seven cells in a ten-cell line. Its middle four cells must be filled.',
  ],{flipCaption:'A pocket of night sky',pictureLabel:'Crescent moon and stars',pictureArt:'moon',grid:['0001110000','0011100010','0111000111','1110000010','1110000000','1110000000','1111000000','0111100010','0011111110','0001111100']}),
  12: entry('Head in the Clouds','celestial',2,[
    'Notice what replaces the pupils.','Think of a phrase for someone who looks at the world with dreamy optimism.',
  ],{flipCaption:'Rom-com daydreams',answer:'STARRY-EYED',answers:['STARRY EYED','STARRY-EYED','STARRYEYED']}),
  13: entry('Cold Hands, Warm Heart','winter',4,[
    'Look for a route that keeps two or three useful letters from the target.','Your first change could turn the starting word into a kind of string.',
  ],{flipCaption:'Cozy December rituals',start:'COLD',end:'WARM',maxMoves:6,answerLabel:'COLD → WARM'}),
  14: entry('A Postcard Between Seas','atlas',3,[
    'Look closely at the peninsula and the island off its southern coast.','The capital is across the Han River.',
  ],{flipCaption:'A K-drama getaway',country:'KOR',answer:'SOUTH KOREA',success:'From Jeju’s coast to the lights of Seoul, this one is for your next K-drama night.'}),
  15: entry('The Secret Frosting Recipe','bakery',3,[
    'Try four different colors to learn which colors are present.','Lock in known positions and swap the other colors to separate the two kinds of matches.',
  ],{flipCaption:'Cupcakes in pastel',code:[3,2,0,4],maxGuesses:10,colors:[
    ['Strawberry pink','#dc829e'],['Vanilla cream','#f5deb0'],['Chocolate brown','#8d5948'],
    ['Pistachio green','#98bb82'],['Blueberry purple','#947ac5'],['Lemon yellow','#e4b94c'],
  ]}),
  16: entry('The Perfectly Designed Room','interior',3,[
    'Read every row, column and 2 × 3 room independently.','In the upper-right room, the second row must contain the three symbols missing from the first.',
  ],{flipCaption:'Cozy corners by design',givens:['...456','......','.3...1','5.....','3...12','..2...'],
    solution:['123456','456123','234561','561234','345612','612345']}),
  17: entry('The College Years','college',3,[
    'Think back to the message your undergraduate campus wanted students to take with them.','All three words start with the same three decoded letters.',
  ],{flipCaption:'Campus days at SRM',answer:'LEARN. LEAP. LEAD.',key:'QWERTYUIOPASDFGHJKLZXCVBNM',success:'Here’s to the college years and to everything you’ve done since.'}),
  18: entry('Land of Legends','medusa',4,[
    'Follow the warmer guesses toward the Mediterranean.','The country has a long mainland coastline and many Aegean islands.',
  ],{flipCaption:'Myths by the Aegean',country:'GRC',answer:'GREECE',success:'A land of olive groves, Aegean islands, and myths that still travel.'}),
  19: entry('A Song for a Rainy Day','monsoon',2,[
    'The title is a Hindi word for something you can hear against a window.','The singer-songwriter also released Alag Aasmaan.',
  ],{flipCaption:'Rainy days with Anuv Jain',answer:'BAARISHEIN',answerLabel:'Baarishein',spotifyTrack:'3WLJ7D5kh44K5eJ1NqZQ6W',alt:['BARISHEIN','BAARISHEN'],clues:[
    'Imagine an intimate acoustic song on a rainy evening.',
    'The studio recording was the artist’s first studio single.',
    'He wrote, composed, and sang it himself.',
    'The artist is Anuv Jain.',
  ],success:'You found Baarishein, Anuv Jain’s first studio single.',reference:'https://www.youtube.com/watch?v=PJWemSzExXs'}),
  20: entry('The Baker’s Alphabet','bakery',3,[
    'Letters can be reused. Try short verbs and their longer forms.','A sugar-based topping in its plural form can use all seven letters.',
  ],{flipCaption:'Letters from the kitchen',letters:'ACELMRS',center:'A',goal:9}),
  21: entry('A Room of Your Own','interior',4,[
    'Read the three complete rows and three complete columns. The four gaps are fixed.','A gold-colored tile belongs somewhere else in its own row or column.',
  ],{
    flipCaption:'A little tilework',
    grid:['STEMS','H#X#T','ENTRY','L#R#L','FRAME'],
    scramble:[[0,10],[1,2],[3,7],[4,11],[5,14],[9,15],[12,20],[13,21],[17,23],[19,24]],
    maxSwaps:13,
  }),
  22: entry('Where It All Began','city',3,[
    'Think of cities whose building and growth were tied to a major industrial family.',
    'The two rivers in the second clue locate it in eastern India.',
  ],{flipCaption:'A hometown by two rivers',clues:[
    'I am a city shaped by an industrial dream.',
    'Two rivers, the Subarnarekha and Kharkai, meet here.',
    'One of my beloved green spaces is Jubilee Park.',
    'I am closely associated with Tata Steel and nicknamed the Steel City.',
    'I am a city in Jharkhand, also known as Tatanagar.',
  ],answer:'JAMSHEDPUR',answers:['JAMSHEDPUR','TATANAGAR'],success:'Some places always stay with us.'}),
  23: entry('The Day Spring Returns','blossom',3,[
    'Read straight in either direction. Many song titles take up most of a line.','Once all seven songs are crossed out, scan the unused letters row by row from the top left.',
  ],{
    flipCaption:'BTS and first blossoms',
    grid:['ETIMANYDS','PRINGIDOL','NAWSKCALB','AMICDROPD','NAIROHPUE','DABUTTERY'],answer:'SPRING DAY',
    paths:{BLACKSWAN:[26,25,24,23,22,21,20,19,18],DYNAMITE:[7,6,5,4,3,2,1,0],EUPHORIA:[44,43,42,41,40,39,38,37],
      MICDROP:[28,29,30,31,32,33,34],BUTTER:[47,48,49,50,51,52],IDOL:[14,15,16,17],DNA:[45,36,27]},
    displayWords:{BLACKSWAN:'Black Swan',MICDROP:'Mic Drop'},
  }),
  24: entry('The Final Little Mystery','finale',3,[
    'What you see changes as you move, even when the object stands still.','A polished surface gives back the light that reaches it.',
  ],{
    flipCaption:'Christmas, with love',
    answer:'MIRROR',a:['MIRROR','A MIRROR'],tryAgain:'Think about something that changes with your point of view.',
    q:'An empty room can fill me without taking up space.\nOne guest comes in and suddenly there are two.\nI never keep a visitor after they leave.\nIn the dark, I have nothing to show.\nWhat am I?',
    success:'Merry Christmas, Upasana. Here’s to all the ways you make the world more beautiful.',
    gift:'To Upasana, for the songs, stories, familiar places, and new worlds we got to share this December. Merry Christmas, with love.',
  }),
});
