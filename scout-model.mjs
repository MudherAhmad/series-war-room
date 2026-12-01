export const objectiveLabels = { blood: 'First blood', dragon: 'First dragon', grubs: 'First Void Grubs', herald: 'First Herald' };

export function readScoutFile(text) {
  const data = JSON.parse(text);
  if (data?.version !== 1 || data.source !== 'grid' || !Array.isArray(data.history)
    || !data.history.length || data.history.length > 10000 || !data.names || typeof data.names !== 'object') {
    throw new Error('Choose a Series War Room GRID file generated with npm run scout:grid.');
  }
  const validText = value => typeof value === 'string' && value.length > 0 && value.length < 200;
  const gameIds = new Set();
  for (const game of data.history) {
    if (![game?.series, game?.id, game?.event, game?.patch].every(validText)
      || !Number.isInteger(game.number) || game.number < 1 || game.number > 5
      || !Number.isFinite(game.started) || !Number.isFinite(new Date(game.started).getTime())
      || gameIds.has(game.id) || !Array.isArray(game.teams) || game.teams.length !== 2
      || !game.teams.every(team => [team?.id, team?.name].every(validText) && ['red', 'blue'].includes(team.side))
      || new Set(game.teams.map(team => team.id)).size !== 2 || new Set(game.teams.map(team => team.side)).size !== 2
      || !Array.isArray(game.actions) || game.actions.length !== 20
      || !game.actions.every(action => Array.isArray(action) && action.length === 3
        && ['pick', 'ban'].includes(action[0]) && game.teams.some(team => team.id === action[1]) && validText(action[2]))
      || !game.teams.every(team => game.actions.filter(action => action[0] === 'pick' && action[1] === team.id).length === 5)
      || new Set(game.actions.map(action => action[2])).size !== 20
      || (game.locks !== null && (!Array.isArray(game.locks) || game.locks.length !== 10 * (game.number - 1)
        || !game.locks.every(validText) || new Set(game.locks).size !== game.locks.length
        || game.actions.some(action => action[0] === 'pick' && game.locks.includes(action[2]))))
      || !game.objectives || Object.entries(game.objectives).some(([key, value]) =>
        !Object.hasOwn(objectiveLabels, key) || !game.teams.some(team => team.id === value))) {
      throw new Error('The scouting file contains an incomplete or duplicate draft.');
    }
    gameIds.add(game.id);
  }
  return data;
}

export function tradeoff(game, team, champion) {
  if (game.locks === null) return 'unverified';
  if (game.locks.includes(champion)) return 'series-locked';
  const firstPick = game.actions.findIndex(action => action[0] === 'pick' && action[1] === team);
  if (firstPick < 0) return 'unverified';
  return game.actions.slice(0, firstPick).find(action => action[2] === champion)?.[0] ?? 'open';
}

export function scoutWindow(history, { team, side, patch, number, before, excludedSeries }) {
  return history.filter(game => game.started < before && game.series !== excludedSeries
    && (!number || game.number === number) && (!patch || game.patch === patch)
    && game.teams.some(entry => entry.id === team && (!side || side === entry.side)));
}

function ranked(counts) {
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function summarizeScout(cohort, team) {
  const picks = new Map();
  const bans = new Map();
  const firstPicks = new Map();
  const objectives = Object.entries(objectiveLabels).map(([key, label]) => ({
    key, label, won: 0, recorded: 0,
  }));
  for (const game of cohort) {
    const own = game.actions.filter(action => action[1] === team);
    for (const [action, , champion] of own) {
      const counts = action === 'pick' ? picks : bans;
      counts.set(champion, (counts.get(champion) ?? 0) + 1);
    }
    const candidate = own.find(action => action[0] === 'pick')?.[2];
    if (candidate && tradeoff(game, team, candidate) === 'open') {
      firstPicks.set(candidate, (firstPicks.get(candidate) ?? 0) + 1);
    }
    for (const objective of objectives) {
      if (game.objectives[objective.key]) {
        objective.recorded += 1;
        if (game.objectives[objective.key] === team) objective.won += 1;
      }
    }
  }
  return { picks: ranked(picks), bans: ranked(bans), objectives, firstPicks: ranked(firstPicks).map(([champion, picked]) => {
    const opportunity = cohort.filter(game => tradeoff(game, team, champion) === 'open').length;
    return { champion, picked, opportunity };
  }) };
}
