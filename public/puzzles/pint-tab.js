const rounds = [
  [0, [
    'First one’s on the house.',
    'What’ll it be?',
    'I saved you a seat.',
  ]],
  [7, [
    'I’ll start a tab.',
    'So much for just one.',
    'Do you want a coaster, or are we past that?',
  ]],
  [19, [
    'I’m just going to leave the pitcher here.',
    'You said one more about three puzzles ago.',
    'I’ve stopped clearing your glass.',
  ]],
  [39, [
    'I had to turn the napkin over.',
    'Your stool’s got an indentation now.',
    'I brought another pencil. You looked busy.',
  ]],
  [59, [
    'We’re putting your name on the stool.',
    'You mind watching the bar for a minute?',
    'At this point we should split the rent.',
  ]],
  [Infinity, [
    'Here are the keys. Lock up when you’re done.',
    'I’m putting you on the staff rota.',
    'Your tab just asked for a tab.',
  ]],
];

const sparklingRounds = [
  [0, ['Sparkling peach is on ice.', 'The first sip is waiting.', 'Ready when you are, Shreyaaa.']],
  [10, ['The first holds are always the hardest.', 'One more step is a very short walk.', 'There’s room for another slice of peach.']],
  [29, ['We can totally walk there.', 'Half the fun is taking the longer route.', 'This counts as a small win for the lab notebook.']],
  [59, ['The office jigsaw is getting nervous.', 'At this rate, the scenic route is the main route.', 'A fresh refill for a very determined puzzler.']],
  [Infinity, ['The good fizz belongs on the top shelf.', 'That’s a great place to stop for a view.', 'Surely there’s time for one more side quest.']],
];

export function pintTotals(days, solved) {
  let total = 0;
  let solvedCount = 0;
  for (const day of new Set(solved)) {
    if (Number.isInteger(day) && day >= 1 && day <= 24 && Object.hasOwn(days, day)) {
      total += days[day]?.pints ?? 0;
      solvedCount++;
    }
  }
  const capacity = Object.values(days).reduce((sum, day) => sum + (day.pints ?? 0), 0);
  return { total, capacity, solvedCount };
}

export function pintTab(days, solved, visit = 0, style) {
  const { total, capacity } = pintTotals(days, solved);
  const [, jokes] = (style === 'sparkling' ? sparklingRounds : rounds).find(([limit]) => total <= limit);
  const label = total + (total === 1 ? ' pint' : ' pints');
  return { label, fill: capacity ? total / capacity : 0, joke: jokes[visit % jokes.length] };
}
