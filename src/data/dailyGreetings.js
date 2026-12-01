export const dailyGreetings = {
  upasana: [
    'Main character energy looks good on you. ✨',
    'Your K-drama episode starts now.',
    'Somewhere between Seoul and the stars...',
    'Alexa, play Spring Day. 💜',
    "Today's forecast: 100% delulu.",
    'A little mystery, a little magic.',
    'The universe has a puzzle for you. 🌙',
    'In your New York era, always. 🗽',
    "Even Medusa couldn't resist this one.",
    'Your daily dose of serotonin is here.',
  ],
  savani: [
    'No thoughts, just vibes. And puzzles.',
    'Your last two brain cells have a mission. 🧠',
    "This puzzle won't ghost you. Probably.",
    'Alexa, play something by BTS. 💜',
    'Anya knows the answer. Do you?',
    "It's giving main character with a PhD in memes.",
    'Fold in the clues, David! 🧀',
    "Today's episode of brain rot begins.",
    'Your neurons have entered the chat.',
    'Ew, David. Another puzzle?!',
  ],
  ramyani: [
    'Roll for initiative, bestie. 🎲',
    'Your daily side quest has arrived.',
    'Elementary, my dear Ramyani. 🔎',
    'This puzzle has zero spice. Probably. 🌶️',
    'The plot thickens. So does the coffee.',
    "It's giving indie movie protagonist.",
    'Another day, another critical hit.',
    'Sherlock called. He needs your help.',
    'A croissant and a conundrum? Oui. 🥐',
    'May your dice roll high today.',
  ],
  shreya: [
    'Another day, another intellectual crisis.',
    'Your PhD did not prepare you for this. 🔬',
    'One small step for Shreya...',
    "Plot twist: this isn't peer-reviewed.",
    'A new puzzle? Walk over here! 🚶‍♀️',
    'Time to climb the intellectual wall. 🧗‍♀️',
    'Your neurons deserve a coffee break.',
    'Research question of the day: Can you solve this?',
    "Today's experiment: mild chaos.",
    'No climbing shoes required. Just brain cells.',
  ],
  priya: [
    'Lights, camera, puzzle! 🎬',
    "Previously, on Priya's adventures...",
    'Your daily plot twist awaits.',
    'The beagles have a mystery for you. 🐶',
    'Coffee first. Clues second. ☕',
    "It's giving Oscar-worthy brainpower.",
    'Somewhere between Pune and NYC...',
    "You've entered your detective era.",
    "Today's episode has a surprise ending.",
    'Adventure is calling. Again. 🌍',
  ],
};

const easternDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

export function dailyGreetingFor(friend, date = new Date()) {
  const slug = typeof friend === 'string' ? friend.trim().toLowerCase() : '';
  if (!Object.hasOwn(dailyGreetings, slug)) return 'Welcome to the Advent Calendar.';
  const greetings = dailyGreetings[slug];
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) return greetings[0];

  const { year, month, day } = Object.fromEntries(easternDate.formatToParts(date)
    .map(({ type, value }) => [type, Number(value)]));
  if (year !== 2026 || month !== 12 || day > 24) return greetings[0];
  return greetings[(day - 1) % greetings.length];
}

export function readGreetingPreviewDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return undefined;
  // Noon UTC falls on the same Eastern calendar date year-round.
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value) return date;
  return undefined;
}
