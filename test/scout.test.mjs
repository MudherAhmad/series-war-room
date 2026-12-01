import assert from 'node:assert/strict';
import test from 'node:test';
import { readScoutFile, scoutWindow, summarizeScout, tradeoff } from '../public/scout-model.mjs';
import { scoutPractice } from '../public/scout-practice.mjs';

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
  assert.equal(tradeoff(reference, 'redshift', 'Stoneguard'), 'series-locked');
  assert.equal(tradeoff(reference, 'redshift', 'Ashwarden'), 'pick');
  assert.equal(tradeoff(reference, 'redshift', 'Dunecloak'), 'ban');
  assert.equal(tradeoff(reference, 'redshift', 'Emberfox'), 'open');
  assert.equal(tradeoff(unverified, 'redshift', 'Emberfox'), 'unverified');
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
