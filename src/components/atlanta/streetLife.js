export const scooterSite = { id: 'scooters', label: 'Lime scooter stand', point: [.25, -1.975] };
export const scooterRack = [.25, -2.017];
export const scooterRackSize = [.100,.044];

export const neighbors = [
  { name: 'Nina', gender: 'woman', role: 'student', outfit: 'puffer', hair: '#302624', pants: '#303c49', coat: '#ac606a', skin: '#b77958', hat: '#eed4ad', fact: 'Georgia Tech opened in 1888 with just 84 students. Tech Tower was one of the two original buildings.', source: 'https://www.gatech.edu/about/history-traditions' },
  { name: 'Jordan', gender: 'man', outfit: 'coat', hair: '#262322', pants: '#414c52', bag: '#6b4531', coat: '#48637a', skin: '#835244', hat: '#c6a063', fact: 'The Georgia Bulldogs and Auburn played each other in Piedmont Park in 1892. The field is now the Active Oval.', source: 'https://piedmontpark.org/category/history-of-the-park/' },
  { name: 'Maya', gender: 'woman', outfit: 'trench', hair: '#332522', pants: '#4a393b', bag: '#482b37', coat: '#966a45', skin: '#d6a080', hat: '#603c52', fact: 'Piedmont Park hosted a major international exposition in 1895, before it became a city park.', source: 'https://piedmontpark.org/park-history/' },
  { name: 'Ellis', gender: 'man', outfit: 'quilted', hair: '#36282b', pants: '#414049', coat: '#5c7061', skin: '#855649', hat: '#d9d4c2', fact: 'Two Pritzker Prize winners designed the High Museum’s buildings. Richard Meier designed the original white wing, and Renzo Piano matched it with a white aluminum exterior.', source: 'https://high.org/history-of-the-high-museum/' },
  { name: 'June', gender: 'woman', outfit: 'coat', hair: '#724235', pants: '#373b4c', bag: '#746748', coat: '#7c597e', skin: '#d6ac92', hat: '#bbc5a6', fact: 'The High Museum has been collecting photography since 1973.', source: 'https://high.org/history-of-the-high-museum/' },
  { name: 'Dev', gender: 'man', outfit: 'trench', hair: '#17191d', pants: '#343c43', coat: '#787d86', skin: '#ad785c', hat: '#92694d', fact: 'The illuminated letters on Tech Tower spell TECH on all four sides.', source: 'https://news.gatech.edu/news/2018/05/21/tech-tower-gets-new-letters' },
  { name: 'Alex', gender: 'woman', outfit: 'quilted', hair: '#683129', pants: '#404352', bag: '#805b38', coat: '#786055', skin: '#b97e69', hat: '#c6b6a2', fact: 'The nickname Ramblin’ Wreck caught on in the 1920s, when Georgia Tech graduates built makeshift vehicles in South America.', source: 'https://www.gatech.edu/about/history-traditions' },
  { name: 'Sam', gender: 'man', outfit: 'puffer', hair: '#5d4033', pants: '#323d4d', bag: '#503936', coat: '#a3794d', skin: '#cc987c', hat: '#4b5e5b', fact: 'The High Museum’s original white wing, designed by Richard Meier, opened in 1983.', source: 'https://high.org/history-of-the-high-museum/' },
  { name: 'Avery', gender: 'woman', outfit: 'trench', hair: '#3e3027', pants: '#433938', coat: '#537c77', skin: '#8a5845', hat: '#b99391', fact: 'Piedmont Park hosted its first Piedmont Exposition in 1887, eight years before the Cotton States and International Exposition.', source: 'https://piedmontpark.org/park-history/' },
  { name: 'Noelle', gender: 'woman', role: 'student', outfit: 'puffer', coat: '#a23b4a', skin: '#c58e68', hat: '#e2c89e', hair: '#3d2c22', pants: '#404855', greeting: 'Merry Christmas! I’m trying to show the squirrels what a snow angel looks like. They’re deeply unimpressed.' },
  { name: 'Marcus', gender: 'man', outfit: 'coat', coat: '#47576a', skin: '#96654d', hat: '#dcb171', hair: '#292428', pants: '#454d4c', greeting: 'Happy holidays! I’m on my way to the aquarium. I hope the fish got their stockings up in time.' },
  { name: 'Imani', gender: 'woman', outfit: 'trench', coat: '#8a5268', skin: '#84513d', hat: '#dbad6e', hair: '#211e21', pants: '#3e3d4d', greeting: 'Merry Christmas! There’s something about a blue aquarium and a snowy street that makes the whole block glow.' },
  { name: 'Lucas', gender: 'man', outfit: 'quilted', coat: '#807c59', skin: '#ba886c', hat: '#875455', hair: '#3d312d', pants: '#3d4651', greeting: 'Happy holidays. I’ve got a cup of coffee in each hand and no intention of sharing either.' },
  { name: 'Greta', gender: 'woman', outfit: 'coat', coat: '#527467', skin: '#e6b99b', hat: '#bd7061', hair: '#815839', pants: '#464354', greeting: 'Merry Christmas! If you’re heading to the café, the terrace lights are especially lovely after dark.' },
  { name: 'Clara', gender: 'woman', role: 'shopper', outfit: 'puffer', coat: '#c09561', skin: '#dbac84', hat: '#76546d', hair: '#624234', pants: '#444756', greeting: 'Happy holidays! My very serious plan for today is cake first, errands second.' },
  { name: 'Theo', gender: 'man', outfit: 'coat', coat: '#47493e', skin: '#ba7e63', hat: '#b9a57e', hair: '#241f24', pants: '#38434c', greeting: 'Merry Christmas! I’ve been looking for a tree small enough for my apartment. Nothing in this globe seems to qualify.' },
  { name: 'Fiona', gender: 'woman', outfit: 'quilted', coat: '#89657a', skin: '#dbb196', hat: '#d6bca4', hair: '#783b29', pants: '#40434f', greeting: 'Merry Christmas! I came out for a short walk and somehow ended up looking at every set of lights.' },
  { name: 'Mateo', gender: 'man', role: 'shopper', outfit: 'trench', coat: '#795d50', skin: '#ae7657', hat: '#a9b093', hair: '#211d21', pants: '#445058', greeting: 'Happy holidays! My family is making tamales tonight, and I’m in charge of getting home before the good ones disappear.' },
  { name: 'Tessa', gender: 'woman', outfit: 'puffer', coat: '#805263', skin: '#9b654d', hat: '#e7cca0', hair: '#352826', pants: '#4a4050', greeting: 'Merry Christmas! I’m taking the scenic route. The city only looks like this once a year.' },
  { name: 'Priyanka', gender: 'woman', outfit: 'trench', coat: '#b17c55', skin: '#aa7759', hat: '#6d576f', hair: '#252125', pants: '#4b493f', greeting: 'Happy holidays! A gallery, a walk, and a hot chocolate sounds like a pretty good afternoon to me.' },
  { name: 'Omar', gender: 'man', outfit: 'quilted', coat: '#567483', skin: '#9b654b', hat: '#b59465', hair: '#241c20', pants: '#40454e', greeting: 'Merry Christmas! I’ve wrapped exactly one present. It’s the big one, so I’m giving myself extra credit.' },
];

export const streetDogs = {
  Nina: { name: 'Biscuit', fur: '#8f6744', chest: '#e6c6a2', ear: '#523b32', leash: '#6d8a76', size: .054 },
  Ellis: { name: 'Pepper', fur: '#473b39', chest: '#c4b2a4', ear: '#30292c', leash: '#a04145', size: .044 },
};

export const pedestrianWalks = [
  [[-.26,-1.921],[.12,-1.921]],
  [[.62,.817],[1.22,.817]],
  null,
  [[1.55,.837],[1.83,.837],[1.92,.816]],
  null,
  [[.66,-.84],[1.23,-.84]],
  [[-1.13,1.522],[-.65,1.522]],
  [[.453,.388],[.453,.79]],
  [[1.81,1.053],[1.00,1.053]],
  [[.11,-1.978],[-.20,-1.978]],
  [[-1.27,1.359],[-.92,1.359]],
  [[-1.20,1.499],[-.60,1.499]],
  [[.325,-.54],[.325,.17]],
  [[.465,-.633],[.465,.155]],
  [[.522,.382],[.743,.382]],
  [[.906,.45],[.906,.776]],
  [[.151,1.570],[.365,1.57]],
  [[-1.700,-.76],[-1.700,-.545]],
  [[-1.54,-1.001],[-1.145,-1.001]],
  [[1.51,1.044],[1.90,1.053]],
  [[1.355,-.65],[1.355,-.377]],
];

export const walkingPairs = [
  ['Imani','Maya'],
  ['Fiona','June'],
];

export const cafeTables = [[.457,1.395],[.554,1.414],[.482,1.501]];
export const cafeGuests = [
  { name:'Holly', gender:'woman', outfit:'coat', coat:'#904b5d', skin:'#bb805d', hair:'#382a23', hat:'#daceb4', pants:'#434755',
    greeting:'Merry Christmas! I’m making this hot chocolate last as long as the Christmas lights.' },
  { name:'Liam', gender:'man', outfit:'quilted', coat:'#536c63', skin:'#deb395', hair:'#70513d', hat:'#ac896d', pants:'#3f4650',
    greeting:'Happy holidays! We agreed to split the cake. I’m pretty sure my half was the smaller one.' },
  { name:'Sofia', gender:'woman', outfit:'trench', coat:'#966c50', skin:'#c38768', hair:'#302628', hat:'#445d59', pants:'#5f4d54',
    greeting:'Merry Christmas! Sit under the lights for five minutes. The rest of your to-do list will survive.' },
  { name:'Andre', gender:'man', outfit:'coat', coat:'#535f7e', skin:'#84513e', hair:'#241e23', hat:'#94734f', pants:'#44454a',
    greeting:'Happy holidays! There’s a perfectly good seat here if you need a break from walking.' },
  { name:'Lena', gender:'woman', outfit:'puffer', coat:'#6a607a', skin:'#e3b79a', hair:'#765244', hat:'#c69362', pants:'#48454f',
    greeting:'Merry Christmas! The snow is getting into my coffee. I’ve decided that makes it a winter special.' },
  { name:'Kai', gender:'man', outfit:'trench', coat:'#846258', skin:'#ae765d', hair:'#211c22', hat:'#b3a579', pants:'#424b4b',
    greeting:'Happy holidays! My gloves are on the table somewhere underneath all these dessert plates.' },
].map((guest,index) => {
  const [x,z] = cafeTables[Math.floor(index/2)];
  const side = index%2 ? 1 : -1;
  return { ...guest, talkIndex:neighbors.length+index, at:[x,z+side*.032], yaw:side > 0 ? 0 : Math.PI };
});

export function streetInteraction(walker, nearby) {
  if (walker.riding) return 'ride';
  if (Math.hypot(walker.x - scooterSite.point[0], walker.z - scooterSite.point[1]) < .065) return 'rent';
  return nearby;
}

export function nearestPavedPoint(x, z, walkable, surface) {
  for (const radius of [0,.021,.042,.063,.084,.105]) {
    const count = radius ? 16 : 1;
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count;
      const point = [x + Math.cos(angle) * radius, z + Math.sin(angle) * radius];
      if (!walkable(...point)) continue;
      const kind = surface(...point);
      if (kind === 'sidewalk' || kind === 'crosswalk') return point;
    }
  }
  return null;
}
