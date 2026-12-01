import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import test from 'node:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { zstdCompressSync } from 'node:zlib';
import { checkGameThreeCarryover, inspectFeed, parseCsv } from '../scripts/validate_grid_sample.ts';

test('parses quoted CSV, Windows newlines and a BOM', () => {
  assert.deepEqual(parseCsv('\uFEFFid,name\r\n1,"North, Inc."\r\n2,"A ""quote"""'), [
    { id: '1', name: 'North, Inc.' }, { id: '2', name: 'A "quote"' }
  ]);
});

test('compares a synthetic, compressed snapshot to the ordered event feed', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'war-room-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'sample.zst');
  const phases = [...Array(6).fill('ban'), ...Array(6).fill('pick'), ...Array(4).fill('ban'), ...Array(4).fill('pick')];
  const actions = phases.map((action, i) => ({
    action, teamId: String(i % 2), characterId: 'champ-' + i
  }));
  const actionEnvelopes = actions.map((action, i) => ({
    sequenceNumber: i + 1,
    events: [{
      type: action.action === 'pick' ? 'team-picked-character' : 'team-banned-character',
      actor: { id: action.teamId }, target: { id: action.characterId }, gameId: 'demo-1'
    }]
  }));
  const finalEnvelope = { sequenceNumber: 21, events: [{
    type: 'grid-ended-feed', includesFullState: true,
    seriesState: { games: [{ id: 'demo-1', draftActions: actions }] }
  }] };
  const events = [...actionEnvelopes, finalEnvelope];
  await writeFile(file, zstdCompressSync(Buffer.from(events.map(e => JSON.stringify(e)).join('\n'))));
  const result = await inspectFeed(file, [{ game_id: 'demo-1', finished: 'true', session_valid: 'true' }]);
  assert.equal(result.drafts.length, 1);
  assert.equal(result.drafts[0].checkedOrder, true);
  assert.equal(result.drafts[0].explicitRoles, 0);
});

test('checks prior picks from both teams against verified chronological Game 3 picks', () => {
  const games = Array.from({ length: 3 }, (_, index) => ({
    metadata: { game_number: String(index + 1), started_at: `2026-01-01T12:0${index}:00Z` },
    checkedOrder: true,
    actions: Array.from({ length: 10 }, (_, pick) => ({
      action: 'pick', team: String(pick % 2), champion: `${index}-${pick}`
    })),
  }));
  games[0].actions.push({ action: 'ban', team: '0', champion: '2-0' });
  assert.equal(checkGameThreeCarryover([...games].reverse()), 'consistent');

  games[2].actions[0].champion = games[1].actions[1].champion;
  assert.equal(checkGameThreeCarryover(games), 'repeat');

  games[1].checkedOrder = false;
  assert.equal(checkGameThreeCarryover(games), 'unverified');
});
