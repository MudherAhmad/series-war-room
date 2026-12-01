import { randomUUID } from 'node:crypto';
import { readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { seriesLockedChampions } from '../public/engine.mjs';
import { inspectFeed, parseCsv } from './validate_grid_sample.ts';

const { values } = parseArgs({
  options: { data: { type: 'string' }, out: { type: 'string' }, region: { type: 'string', default: 'north-america' } },
});
if (!values.data || !values.out || !['north-america', 'all'].includes(values.region!)) {
  throw new Error('Usage: npm run scout:grid -- --data <starter checkout> --out <local file> [--region north-america|all]');
}
const project = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const destination = resolve(values.out);
const parent = await realpath(dirname(destination));
const rootRelativePath = relative(project, parent);
if (!rootRelativePath || (!isAbsolute(rootRelativePath) && rootRelativePath !== '..'
  && !rootRelativePath.startsWith('..\\') && !rootRelativePath.startsWith('../'))) {
  throw new Error('Save the licensed scouting file outside the source and hosting trees.');
}

const source = resolve(values.data);
const load = async (path: string) => parseCsv(await readFile(join(source, path), 'utf8'));
const [index, games, rosters] = await Promise.all([load('lol/series.csv'), load('meta/games.csv'), load('meta/rosters.csv')]);
const allGames = Map.groupBy(games.filter(row => row.title === 'lol'), row => row.series_id);
const names = new Map(rosters.filter(row => row.title === 'lol' && row.character_id && row.character_name)
  .map(row => [row.character_id, row.character_name]));
const selected = index.filter(row => values.region === 'all' || /^(LCS|LTA North|LTA Cross-Conference) - /.test(row.event));
const history = [];
const audit = {
  indexedSeries: selected.length, streamsRead: 0, missingStreams: 0, rejectedStreams: 0,
  orderNotVerified: 0, invalidMetadata: 0, gamesIncluded: 0, lateGamesWithVerifiedLocks: 0,
};

for (const item of selected) {
  if (!/^lol\/events_\d+_grid\.jsonl\.zst$/.test(item.file)) throw new Error('Unexpected feed path.');
  const seriesGames = allGames.get(item.series_id) ?? [];
  let report;
  try {
    report = await inspectFeed(join(source, item.file), seriesGames);
    audit.streamsRead += 1;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') audit.missingStreams += 1;
    else audit.rejectedStreams += 1;
    continue;
  }
  audit.orderNotVerified += report.missingGameIds.length;
  const chronological = report.drafts.sort((a, b) => Number(a.metadata.game_number) - Number(b.metadata.game_number));
  const prefix: string[][] = [];
  const seenStartTimes: number[] = [];
  let usablePrefix = true;
  for (const draft of chronological) {
    const row = draft.metadata;
    const number = Number(row.game_number);
    const started = Date.parse(row.started_at);
    const sides = new Map([[row.team1_id, row.team1_side], [row.team2_id, row.team2_side]]);
    if (!draft.checkedOrder) {
      audit.orderNotVerified += 1;
      usablePrefix = false;
      continue;
    }
    if (!Number.isInteger(number) || number < 1 || number > 5 || !Number.isFinite(started)
      || !row.team1_id || !row.team2_id || !row.team1_name || !row.team2_name || !row.patch
      || new Set(sides.values()).size !== 2 || ![...sides.values()].every(side => ['blue', 'red'].includes(side))
      || draft.actions.some(action => !sides.has(action.team))) {
      audit.invalidMetadata += 1;
      usablePrefix = false;
      continue;
    }

    const picks = draft.actions.filter(action => action.action === 'pick').map(action => action.champion);
    let locks: string[] | null = null;
    if (usablePrefix && prefix.length === number - 1
      && (number === 1 || started > seenStartTimes.at(-1)!)) {
      try {
        const previous = seriesLockedChampions(prefix);
        if (!picks.some(champion => previous.has(champion))) locks = [...previous];
      } catch {
        // A repeat in the observed prefix cannot validate a Full Fearless replay.
      }
    }
    usablePrefix &&= locks !== null;
    prefix.push(picks);
    seenStartTimes.push(started);
    if (number > 1 && locks) audit.lateGamesWithVerifiedLocks += 1;
    const teams = [
      { id: row.team1_id, name: row.team1_name, side: row.team1_side },
      { id: row.team2_id, name: row.team2_name, side: row.team2_side },
    ];
    history.push({ series: item.series_id, id: draft.gameId, event: item.event, number, started,
      patch: row.patch, format: draft.format, teams, locks, objectives: draft.objectives,
      actions: draft.actions.map(action => [action.action, action.team, action.champion]),
    });
  }
}

audit.gamesIncluded = history.length;
if (!audit.gamesIncluded) throw new Error('No verified draft games were available. Check the local checkout.');
const temporary = join(parent, `.series-war-room-${randomUUID()}.tmp`);
try {
  await writeFile(temporary, JSON.stringify({
    version: 1, source: 'grid', region: values.region, audit, names: Object.fromEntries(names), history,
  }), { flag: 'wx' });
  await rename(temporary, join(parent, basename(destination)));
} finally {
  await rm(temporary, { force: true });
}
console.log(JSON.stringify(audit, null, 2));
