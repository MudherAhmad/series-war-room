import assert from 'node:assert/strict';
import test from 'node:test';
import { beginRehearsal, coverRoles, evaluateReply } from '../public/engine.mjs';
import { roles, scenario } from '../public/scenario.mjs';

test('a flex champion cannot fill two separate roles in the same game', () => {
  const result = evaluateReply(scenario, 'Ashwarden', scenario.firstReply);
  assert.equal(result.status, 'shortage');
  assert.equal(Object.keys(result.coverage.assignments).length, 4);
  assert.equal(result.coverage.assignments.Top, 'Ironbloom');
  assert.equal(result.coverage.assignments.Mid, undefined);
  assert.deepEqual(result.coverage.choices.Mid, ['Ironbloom']);
  assert.deepEqual(result.coverage.conflict, {
    roles: ['Top', 'Mid'], options: ['Ironbloom']
  });
});

test('preserving Ashwarden yields a checkable distinct lineup', () => {
  const result = evaluateReply(scenario, 'Dawnweaver', scenario.firstReply);
  assert.equal(result.status, 'covered');
  assert.equal(Object.keys(result.coverage.assignments).length, roles.length);
  assert.equal(new Set(Object.values(result.coverage.assignments)).size, roles.length);
  assert.equal(result.coverage.assignments.Mid, 'Ashwarden');
});

test('the frozen reply can expose a different weak role after repair', () => {
  const session = beginRehearsal(scenario, 'Ashwarden');
  const tested = evaluateReply(scenario, 'Dawnweaver', session.hidden);
  assert.equal(session.hidden, 'Emberfox');
  assert.equal(tested.status, 'shortage');
  assert.deepEqual(tested.coverage.conflict, { roles: ['Jungle'], options: [] });
  assert.equal(tested.coverage.assignments.Jungle, undefined);

  const pool = { ...scenario.pool, Jungle: ['Emberfox', scenario.reserves.Jungle] };
  const repaired = evaluateReply(scenario, 'Dawnweaver', session.hidden, pool);
  assert.equal(repaired.reply, tested.reply);
  assert.equal(repaired.status, 'covered');
  assert.equal(repaired.coverage.assignments.Jungle, 'Wildstride');
});

test('a revised pick can close the originally fixed reply', () => {
  const session = beginRehearsal(scenario, 'Ashwarden');
  assert.ok(Object.isFrozen(session));
  assert.equal(evaluateReply(scenario, 'Emberfox', session.hidden).status, 'blocked');
  assert.equal(session.hidden, 'Emberfox');
  assert.equal(beginRehearsal(scenario, 'Emberfox').hidden, 'Nightbow');
});

test('switching picks and reserves repeatedly evaluates the original hidden reply', () => {
  const session = beginRehearsal(scenario, 'Ashwarden');
  const withJungleReserve = {
    ...scenario.pool,
    Jungle: [...scenario.pool.Jungle, scenario.reserves.Jungle]
  };
  const revisions = [
    { pick: 'Dawnweaver', pool: scenario.pool, expected: 'shortage' },
    { pick: 'Dawnweaver', pool: withJungleReserve, expected: 'covered' },
    { pick: 'Emberfox', pool: withJungleReserve, expected: 'blocked' },
    { pick: 'Dawnweaver', pool: scenario.pool, expected: 'shortage' }
  ];

  for (const { pick, pool, expected } of revisions) {
    const result = evaluateReply(scenario, pick, session.hidden, pool);
    assert.equal(result.reply, 'Emberfox');
    assert.equal(result.status, expected);
  }
});

test('matching can reassign an earlier role to retain coverage', () => {
  const result = coverRoles({ Top: ['Flex', 'Top reserve'], Mid: ['Flex'] }, new Set());
  assert.deepEqual(result.assignments, { Mid: 'Flex', Top: 'Top reserve' });
});

test('rejects invalid decision picks and duplicate series picks', () => {
  assert.throws(() => beginRehearsal(scenario, 'Unknown'), /Illegal starting pick/);
  const illegal = { ...scenario, game4Picks: scenario.played[0] };
  assert.throws(() => evaluateReply(illegal, 'Dawnweaver', scenario.firstReply), /already series-locked/);
});
