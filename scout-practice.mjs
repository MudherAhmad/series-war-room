const teams = [
  { id: 'northwind', name: 'Northwind', side: 'blue' },
  { id: 'redshift', name: 'Redshift', side: 'red' },
];

function practiceGame(index, first, locked = []) {
  const slots = ['B', 'R', 'B', 'R', 'B', 'R', 'B', 'R', 'R', 'B', 'B', 'R',
    'R', 'B', 'R', 'B', 'R', 'B', 'B', 'R'];
  return {
    series: 'practice-' + index, id: 'game-' + index, event: 'Fictional practice league',
    number: 3, format: 'best-of-5', patch: index < 3 ? 'Practice A' : 'Practice B',
    started: Date.UTC(2026, 9, 1 + index), teams,
    locks: [...locked, ...Array.from({ length: 20 - locked.length }, (_, i) => 'Reserve ' + (i + 1))],
    actions: slots.map((slot, i) => [
      i < 6 || (i >= 12 && i < 16) ? 'ban' : 'pick',
      teams[slot === 'B' ? 0 : 1].id,
      i === 6 ? 'Ashwarden' : i === 7 ? first : i === 0 ? 'Dunecloak' : 'Draft pick ' + (i + 1),
    ]),
    objectives: index === 1 ? {} : { blood: index % 2 ? 'northwind' : 'redshift', dragon: 'redshift' },
  };
}

export const scoutPractice = {
  source: 'practice',
  names: {},
  history: [
    practiceGame(0, 'Stoneguard'), practiceGame(1, 'Stoneguard'), practiceGame(2, 'Emberfox', ['Stoneguard']),
    practiceGame(3, 'Stoneguard'), practiceGame(4, 'Emberfox'), practiceGame(5, 'Ironbloom'),
    practiceGame(6, 'Emberfox', ['Stoneguard', 'Dawnweaver']),
  ],
};
