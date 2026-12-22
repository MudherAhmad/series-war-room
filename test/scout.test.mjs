import assert from 'node:assert/strict';
import test from 'node:test';
import { readScoutFile, scoutWindow, summarizeScout, tradeoff } from '../public/scout-model.mjs';
import { comparePracticeBans, practiceHandoff, readPracticeHandoff, scoutPractice } from '../public/scout-practice.mjs';
import { beginRehearsal, evaluateReply } from '../public/engine.mjs';

test('only earlier other-series observations with selectable options enter the reply denominator', () => {
  const history = structuredClone(scoutPractice.history);
  const reference = history.at(-1);
  const repeatedSeries = { ...history[0], series: reference.series };
  const sameDay = { ...history[1], started: reference.started + 1 };
  const unverified = { ...history[3], locks: null };
  const observation = scoutWindow([...history, repeatedSeries, sameDay, unverified], {
    team: 'redshift', side: 'red', number: 3, patch: '', before: reference.started,
    excludedSeries: reference.series,
  });
  const { firstPicks, objectives } = summarizeScout(observation, 'redshift');
  assert.equal(observation.length, 7);
  assert.deepEqual(firstPicks[0], { champion: 'Stoneguard', picked: 3, opportunity: 5 });
  assert.deepEqual(objectives.find(item => item.key === 'dragon'), {
    key: 'dragon', label: 'First dragon', won: 6, recorded: 6,
  });
  assert.equal(tradeoff(history[2], 'redshift', 'Stoneguard'), 'series-locked');
  assert.equal(tradeoff(reference, 'redshift', 'Stoneguard'), 'ban');
  assert.equal(tradeoff(reference, 'redshift', 'Ashwarden'), 'pick');
  assert.equal(tradeoff(reference, 'redshift', 'Dunecloak'), 'ban');
  assert.equal(tradeoff(reference, 'redshift', 'Emberfox'), 'open');
  assert.equal(tradeoff(unverified, 'redshift', 'Emberfox'), 'unverified');
});

test('the practice ban swap sends the same locks and reply into the 4/5 to 5/5 repair', () => {
  const game = scoutPractice.history.at(-1);
  const handoff = practiceHandoff(game, 'redshift', 'Emberfox');
  assert.deepEqual(readPracticeHandoff(handoff.link), handoff);
  const { scenario } = handoff;
  assert.deepEqual(scenario.played.flat(), game.locks);
  assert.equal(handoff.previousBan, scenario.firstReply);
  assert.equal(tradeoff(game, 'redshift', handoff.previousBan), 'ban');
  assert.equal(tradeoff(game, 'redshift', handoff.nextBan), 'open');
  const commit = beginRehearsal(scenario, 'Ashwarden');
  assert.equal(commit.primary, 'Stoneguard');
  assert.equal(commit.hidden, 'Nightbow');
  const before = evaluateReply(scenario, 'Ashwarden', commit.primary);
  assert.equal(Object.keys(before.coverage.assignments).length, 4);
  assert.deepEqual(before.coverage.conflict, { roles: ['Top', 'Mid'], options: ['Ironbloom'] });
  const after = evaluateReply(scenario, 'Dawnweaver', commit.primary);
  assert.equal(after.status, 'covered');
  assert.equal(after.coverage.assignments.Mid, 'Ashwarden');
  assert.equal(after.coverage.assignments.Jungle, 'Emberfox');
  assert.equal(evaluateReply(scenario, 'Dawnweaver', 'Emberfox').status, 'blocked');
  assert.throws(() => beginRehearsal(scenario, 'Emberfox'), /Illegal starting pick/);
});

test('only the declared fictional case and intended ban swap can open a rehearsal', () => {
  const game = scoutPractice.history.at(-1);
  assert.equal(practiceHandoff(structuredClone(game), 'redshift', 'Emberfox'), null);
  assert.equal(practiceHandoff(game, 'northwind', 'Emberfox'), null);
  assert.equal(practiceHandoff(game, 'redshift', 'Ironbloom'), null);
  assert.equal(readPracticeHandoff('?rehearse=scout-ban&reply=Anything'), null);
});

test('ban comparison isolates the pick change and applies a reserve to both branches', () => {
  const handoff = readPracticeHandoff('?rehearse=scout-ban');
  const { originalScenario, scenario } = handoff;
  assert.deepEqual(originalScenario.played, scenario.played);
  assert.deepEqual(originalScenario.remainingGame3Picks, scenario.remainingGame3Picks);
  assert.deepEqual(originalScenario.game4Picks, scenario.game4Picks);
  const [ashwarden, dawnweaver] = comparePracticeBans(handoff, scenario.pool);
  assert.equal(ashwarden.pick, 'Ashwarden');
  assert.equal(dawnweaver.pick, 'Dawnweaver');
  for (const row of [ashwarden, dawnweaver]) {
    assert.equal(row.original.reply, 'Emberfox');
    assert.equal(row.swapped.reply, 'Stoneguard');
    assert.equal(Object.keys(row.original.coverage.assignments).length, 4);
    assert.deepEqual(row.original.coverage.conflict, { roles: ['Jungle'], options: [] });
  }
  assert.equal(Object.keys(ashwarden.swapped.coverage.assignments).length, 4);
  assert.deepEqual(ashwarden.swapped.coverage.conflict, { roles: ['Top', 'Mid'], options: ['Ironbloom'] });
  assert.equal(dawnweaver.swapped.status, 'covered');
  assert.equal(new Set(Object.values(dawnweaver.swapped.coverage.assignments)).size, 5);
  assert.equal(dawnweaver.swapped.coverage.assignments.Mid, 'Ashwarden');

  const withWildstride = { ...scenario.pool, Jungle: [...scenario.pool.Jungle, scenario.reserves.Jungle] };
  const [, withReserve] = comparePracticeBans(handoff, withWildstride);
  assert.equal(withReserve.original.status, 'covered');
  assert.equal(withReserve.original.coverage.assignments.Jungle, 'Wildstride');
  assert.equal(withReserve.swapped.status, 'covered');
});

test('scouting import rejects duplicate games and contradictory series locks', () => {
  const file = { ...structuredClone(scoutPractice), version: 1, source: 'grid' };
  assert.equal(readScoutFile(JSON.stringify(file)).history.length, 7);
  file.history[0].locks[0] = 'Stoneguard';
  assert.throws(() => readScoutFile(JSON.stringify(file)), /incomplete or duplicate/);
  file.history.shift();
  file.history.push(file.history[0]);
  assert.throws(() => readScoutFile(JSON.stringify(file)), /incomplete or duplicate/);
});
