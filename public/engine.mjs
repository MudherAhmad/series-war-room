export function coverRoles(pool, unavailable) {
  const roleNames = Object.keys(pool);
  const choices = Object.fromEntries(roleNames.map(role => [
    role, [...new Set(pool[role])].filter(champion => !unavailable.has(champion))
  ]));
  const order = [...roleNames].sort((a, b) => choices[a].length - choices[b].length);
  const assignedChampion = new Map();

  function assign(role, visited) {
    for (const champion of choices[role]) {
      if (visited.has(champion)) continue;
      visited.add(champion);
      const incumbent = assignedChampion.get(champion);
      if (incumbent === undefined || assign(incumbent, visited)) {
        assignedChampion.set(champion, role);
        return true;
      }
    }
    return false;
  }

  for (const role of order) assign(role, new Set());
  const assignments = Object.fromEntries(
    [...assignedChampion].map(([champion, role]) => [role, champion])
  );
  if (assignedChampion.size === roleNames.length) {
    return { feasible: true, assignments, choices, conflict: null };
  }

  // With five roles the complete set of subsets has only 31 entries.
  // Show the smallest set of roles which cannot all be filled.
  let conflict = null;
  for (let mask = 1; mask < 2 ** roleNames.length; mask += 1) {
    const group = roleNames.filter((_, index) => mask & (1 << index));
    if (conflict && group.length >= conflict.roles.length) continue;
    const options = [...new Set(group.flatMap(role => choices[role]))];
    if (options.length < group.length) conflict = { roles: group, options };
  }

  return { feasible: false, assignments, choices, conflict };
}

function addGame(locked, champions) {
  if (champions.length !== 10 || new Set(champions).size !== 10) {
    throw new Error('Each completed game needs ten distinct champions.');
  }
  for (const champion of champions) {
    if (locked.has(champion)) throw new Error(champion + ' was already series-locked.');
    locked.add(champion);
  }
}

export function seriesLockedChampions(played) {
  const locked = new Set();
  for (const game of played) addGame(locked, game);
  return locked;
}

export function evaluateReply(scenario, pick, reply, pool = scenario.pool) {
  if (!scenario.picks.includes(pick)) throw new Error('Unknown decision pick.');
  const locked = seriesLockedChampions(scenario.played);
  if (locked.has(pick)) throw new Error('The decision pick was already series-locked.');
  if (scenario.game3Bans?.includes(reply)) {
    return { status: 'blocked', reply, reason: 'The opponent cannot select this Game 3 ban.' };
  }
  if (locked.has(reply) || pick === reply) {
    return { status: 'blocked', reply, reason: pick === reply
      ? 'Your pick removes this champion from the opponent’s choices in Game 3.'
      : 'The champion was picked earlier in the series.' };
  }
  addGame(locked, [pick, reply, ...scenario.remainingGame3Picks]);
  addGame(locked, scenario.game4Picks);
  const coverage = coverRoles(pool, locked);
  return { status: coverage.feasible ? 'covered' : 'shortage', reply, coverage, locked };
}

export function beginRehearsal(scenario, pick) {
  const locks = new Set(scenario.played.flat());
  if (!scenario.picks.includes(pick) || locks.has(pick)) throw new Error('Illegal starting pick.');
  // Use only supplied, ordered candidates. No recommendation or likelihood
  // calculation runs after the coach sees the primary reply.
  const hidden = scenario.pressureReplies.find(
    reply => reply !== scenario.firstReply && reply !== pick && !locks.has(reply)
      && !scenario.game3Bans?.includes(reply)
      && !scenario.remainingGame3Picks.includes(reply) && !scenario.game4Picks.includes(reply)
  );
  if (!hidden) throw new Error('The scenario has no legal pressure reply.');
  return Object.freeze({ pick, primary: scenario.firstReply, hidden });
}
