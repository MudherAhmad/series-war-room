import { evaluateReply } from './engine.mjs';
import { scenario } from './scenario.mjs';
import { tradeoff } from './scout-model.mjs';

const teams = [
  { id: 'northwind', name: scenario.home, side: 'blue' },
  { id: 'redshift', name: scenario.opponent, side: 'red' },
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

// The linked Game 3 starts from the same prior picks as the rehearsal.
const reference = practiceGame(6, scenario.pressureReplies[0], scenario.played.flat());
reference.actions[4][2] = scenario.firstReply;
const laterPicks = scenario.remainingGame3Picks.values();
for (const action of reference.actions.slice(8)) {
  if (action[0] === 'pick') action[2] = laterPicks.next().value;
}
const previousBan = reference.actions[4][2];
const nextBan = reference.actions[7][2];
const link = '?rehearse=scout-ban';

function practiceScenario(actions, firstReply) {
  const game3Bans = actions.filter(([action]) => action === 'ban').map(([, , champion]) => champion);
  return {
    ...scenario, firstReply, game3Bans,
    picks: scenario.picks.filter(pick => !game3Bans.includes(pick)),
  };
}

export const scoutPractice = {
  source: 'practice',
  names: {},
  history: [
    practiceGame(0, 'Stoneguard'), practiceGame(1, 'Stoneguard'), practiceGame(2, 'Emberfox', ['Stoneguard']),
    practiceGame(3, 'Stoneguard'), practiceGame(4, 'Emberfox'), practiceGame(5, 'Ironbloom'),
    reference,
  ],
};

export function practiceHandoff(game, team, champion) {
  if (game !== reference || team !== teams[1].id || champion !== nextBan) return null;
  const actions = reference.actions.map((action, index) =>
    index === 4 ? [action[0], action[1], nextBan] : action);
  const revised = { ...reference, actions };
  if (tradeoff(revised, team, previousBan) !== 'open' || tradeoff(revised, team, nextBan) !== 'ban') return null;
  return {
    link, previousBan, nextBan,
    originalScenario: practiceScenario(reference.actions, nextBan),
    scenario: practiceScenario(actions, previousBan),
  };
}

export function readPracticeHandoff(search) {
  return search === link ? practiceHandoff(reference, teams[1].id, nextBan) : null;
}

export function comparePracticeBans({ originalScenario, scenario }, eligible) {
  return scenario.picks.filter(pick => originalScenario.picks.includes(pick)).map(pick => ({
    pick,
    original: evaluateReply(originalScenario, pick, originalScenario.firstReply, eligible),
    swapped: evaluateReply(scenario, pick, scenario.firstReply, eligible),
  }));
}
