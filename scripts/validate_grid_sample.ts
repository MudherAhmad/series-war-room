import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { join, resolve } from 'node:path';
import { createZstdDecompress } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { seriesLockedChampions } from '../public/engine.mjs';

type Row = Record<string, string>;
type Action = { action: string; team: string; champion: string };
type Objective = 'blood' | 'dragon' | 'grubs' | 'herald';
type Draft = { gameId: string; metadata: Row; actions: Action[]; explicitRoles: number; checkedOrder: boolean;
  objectives: Partial<Record<Objective, string>>; format: string };

export function parseCsv(text: string): Row[] {
  const lines: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === ',' && !quoted) {
      row.push(value);
      value = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      lines.push([...row, value]);
      row = [];
      value = '';
    } else {
      value += char;
    }
  }
  if (quoted) throw new Error('Unclosed quote in CSV.');
  if (row.length || value) lines.push([...row, value]);
  const headers = lines.shift()?.map(header => header.replace(/^\uFEFF/, '')) ?? [];
  return lines.filter(fields => fields.some(Boolean)).map(fields => {
    if (fields.length !== headers.length) throw new Error('Malformed CSV row.');
    return Object.fromEntries(headers.map((header, i) => [header, fields[i]]));
  });
}

function asDraftAction(item): Action | null {
  const raw = String(item.type ?? item.action ?? '').toLowerCase();
  const action = raw.includes('ban') ? 'ban' : raw.includes('pick') ? 'pick' : '';
  const team = item.team?.id ?? item.teamId ?? item.actor?.id ?? item.drafter?.id ?? item.drafterId;
  const champion = item.character?.id ?? item.characterId ?? item.target?.id ?? item.draftable?.id ?? item.draftableId;
  if (!action || team == null || champion == null) return null;
  return { action, team: String(team), champion: String(champion) };
}

function isOrderedDraft(actions: Action[]) {
  if (actions.length !== 20 || new Set(actions.map(x => x.champion)).size !== 20) return false;
  const phases = [...Array(6).fill('ban'), ...Array(6).fill('pick'), ...Array(4).fill('ban'), ...Array(4).fill('pick')];
  const teams = new Set(actions.map(action => action.team));
  return teams.size === 2 && actions.every((item, index) => item.action === phases[index])
    && [...teams].every(team => actions.filter(item => item.team === team && item.action === 'pick').length === 5);
}

export async function inspectFeed(feed: string, rows: Row[]) {
  const reasons = new Set<string>();
  const snapshots = new Map<string, unknown[]>();
  const eventActions = new Map<string, Action[]>();
  const completedGames = new Map<string, { objectives: Draft['objectives']; format: string }>();
  const open = createReadStream(feed);
  const decoded = createZstdDecompress();
  open.on('error', error => decoded.destroy(error));
  open.pipe(decoded);
  const reader = createInterface({ input: decoded, crlfDelay: Infinity });
  let sequence = 0;
  let sessions = 1;
  let unmappedEvents = 0;

  for await (const line of reader) {
    if (!line.trim()) continue;
    const envelope = JSON.parse(line);
    if (envelope.sequenceNumber === 1 && sequence > 0) sessions += 1;
    else if (!Number.isInteger(envelope.sequenceNumber) || envelope.sequenceNumber <= sequence) {
      reasons.add('Envelope sequence could not be verified.');
    }
    sequence = envelope.sequenceNumber;
    for (const event of envelope.events ?? []) {
      const games = event.seriesState?.games ?? [];
      if (event.includesFullState) {
        for (const game of games) {
          if (Array.isArray(game.draftActions) && game.draftActions.length) {
            snapshots.set(String(game.id), game.draftActions);
          }
          if (game.finished && !game.forfeited) {
            completedGames.set(String(game.id), {
              objectives: readFirstObjectives(game.teams ?? []), format: String(event.seriesState.format ?? ''),
            });
          }
        }
      }
      if (!/^team-!?((picked)|(banned))-character$/.test(event.type)) continue;
      const game = event.gameId ?? event.seriesStateDelta?.games?.[0]?.id
        ?? (games.length === 1 ? games[0].id : null);
      const entry = asDraftAction(event);
      if (game == null || !entry) {
        unmappedEvents += 1;
        continue;
      }
      const actions = eventActions.get(String(game)) ?? [];
      if (event.type.includes('!')) {
        const index = actions.findLastIndex(item => item.action === entry.action
          && item.champion === entry.champion && item.team === entry.team);
        if (index >= 0) actions.splice(index, 1);
        else reasons.add('Unmatched reversal in draft events.');
      } else {
        actions.push(entry);
      }
      eventActions.set(String(game), actions);
    }
  }

  if (sessions > 1) reasons.add('Multiple feed sessions require explicit session reconciliation.');
  const drafts: Draft[] = [];
  const missingGameIds: string[] = [];
  const valid = value => String(value).toLowerCase() === 'true' || value === '1';
  for (const row of rows.filter(row => valid(row.finished) && valid(row.session_valid))) {
    const gameId = row.game_id;
    const raw = snapshots.get(gameId) ?? [];
    const snapshotsParsed = raw.map(asDraftAction).filter(Boolean) as Action[];
    const events = eventActions.get(gameId) ?? [];
    const both = isOrderedDraft(snapshotsParsed) && isOrderedDraft(events);
    const same = both && snapshotsParsed.every((item, i) => item.action === events[i].action
      && item.team === events[i].team && item.champion === events[i].champion);
    if (both && !same) reasons.add('Snapshot and events disagree on ordered actions.');
    if (sessions > 1 || reasons.has('Envelope sequence could not be verified.')
      || (both && !same) || !isOrderedDraft(snapshotsParsed)) {
      missingGameIds.push(gameId);
      continue;
    }
    const explicitRoles = raw.filter(item => {
      const record = item as { role?: string; position?: string };
      return /^(top|jungle|mid|middle|bot|adc|support)$/i.test(record.role ?? record.position ?? '');
    }).length;
    const completed = completedGames.get(gameId);
    drafts.push({ gameId, metadata: row, actions: snapshotsParsed, explicitRoles, checkedOrder: same,
      objectives: completed?.objectives ?? {}, format: completed?.format ?? '' });
  }

  return { drafts, missingGameIds, unmappedEvents, reasons: [...reasons] };
}

function readFirstObjectives(teams): Draft['objectives'] {
  if (teams.length !== 2 || new Set(teams.map(team => String(team.id))).size !== 2
    || teams.some(team => team.id == null)) return {};
  const objectives: Draft['objectives'] = {};
  if (teams.every(team => typeof team.firstKill === 'boolean')) {
    const first = teams.filter(team => team.firstKill);
    if (first.length === 1) objectives.blood = String(first[0].id);
  }
  if (teams.some(team => !Array.isArray(team.objectives))) return objectives;
  const types = { dragon: 'slayDragon', grubs: 'slayVoidGrub', herald: 'slayRiftHerald' } as const;
  for (const [key, type] of Object.entries(types) as [Exclude<Objective, 'blood'>, string][]) {
    const first = teams.filter(team => team.objectives.some(objective =>
      objective.type === type && objective.completedFirst === true && objective.completionCount > 0));
    if (first.length === 1) objectives[key] = String(first[0].id);
  }
  return objectives;
}

export function checkGameThreeCarryover(drafts: Draft[]) {
  const early = drafts.filter(draft => [1, 2, 3].includes(Number(draft.metadata.game_number)))
    .sort((a, b) => Number(a.metadata.game_number) - Number(b.metadata.game_number));
  const times = early.map(draft => Date.parse(draft.metadata.started_at));
  if (early.length !== 3 || !early.every((draft, index) => draft.checkedOrder
    && Number(draft.metadata.game_number) === index + 1
    && Number.isFinite(times[index]) && (index === 0 || times[index] > times[index - 1]))) {
    return 'unverified';
  }
  const picks = early.map(draft => draft.actions.filter(action => action.action === 'pick')
    .map(action => action.champion));
  try {
    const locked = seriesLockedChampions(picks.slice(0, 2));
    return picks[2].some(champion => locked.has(champion)) ? 'repeat' : 'consistent';
  } catch {
    return 'repeat'; // The verified Game 1 and Game 2 picks already overlap.
  }
}

async function main() {
  const { values } = parseArgs({
    options: { data: { type: 'string' }, limit: { type: 'string', default: '8' },
      team: { type: 'string', default: 'Cloud9' } }
  });
  const dir = values.data ?? process.env.STL_DATA_DIR;
  const limit = Number(values.limit);
  if (!dir || !Number.isInteger(limit) || limit < 1 || limit > 30) {
    throw new Error('Usage: npm run validate:grid -- --data <starter checkout> [--team Cloud9] [--limit 8]');
  }
  const input = resolve(dir);
  const load = async (path: string) => parseCsv(await readFile(join(input, path), 'utf8'));
  const [index, games] = await Promise.all([load('lol/series.csv'), load('meta/games.csv')]);
  const allGames = Map.groupBy(games.filter(row => row.title === 'lol'), row => row.series_id);
  const sample = index.filter(row => row.teams.toLowerCase().includes(values.team!.toLowerCase()))
    .sort((a, b) => b.scheduled_start.localeCompare(a.scheduled_start)).slice(0, limit);
  const results = [];
  for (const series of sample) {
    if (!/^lol\/events_\d+_grid\.jsonl\.zst$/.test(series.file)) throw new Error('Unexpected feed path.');
    try {
      const audited = await inspectFeed(join(input, series.file), allGames.get(series.series_id) ?? []);
      results.push({ seriesId: series.series_id, scheduled: series.scheduled_start, ...audited });
    } catch (error) {
      results.push({ seriesId: series.series_id, scheduled: series.scheduled_start,
        drafts: [], missingGameIds: [], unmappedEvents: 0,
        reasons: [error instanceof Error ? error.message : String(error)] });
    }
  }

  const ordered = results.flatMap(result => result.drafts);
  const carryover = Map.groupBy(results, result => checkGameThreeCarryover(result.drafts));
  // Before an evidence-backed reply can be selected, a single decision
  // needs a declared opponent, exact action index and frozen historical cutoff.
  const aggregate = {
    scope: { teamFilter: values.team, seriesLimit: limit, seriesRead: results.length },
    orderedSnapshots: ordered.length,
    snapshotAndEventOrderAgreement: ordered.filter(draft => draft.checkedOrder).length,
    explicitDraftRoleFields: ordered.reduce((total, draft) => total + draft.explicitRoles, 0),
    gameThreeCarryover: {
      verifiedSeries: (carryover.get('consistent')?.length ?? 0) + (carryover.get('repeat')?.length ?? 0),
      consistentWithFullFearless: carryover.get('consistent')?.length ?? 0,
      withRepeatPick: carryover.get('repeat')?.length ?? 0,
      excludedWithoutVerifiedGamesOneThroughThree: carryover.get('unverified')?.length ?? 0,
    },
    note: 'Feed-specific field mapping is intentionally conservative. No role is inferred from pick order.',
    hiddenReplyStatus: 'No historical reply certified by this report. First select a verified decision point and a pre-decision evidence cohort.',
    series: results.map(({ drafts, ...rest }) => ({ ...rest,
      orderedGameIds: drafts.map(draft => draft.gameId),
      explicitRoleFields: drafts.reduce((total, draft) => total + draft.explicitRoles, 0) }))
  };
  console.log(JSON.stringify(aggregate, null, 2));
  if (!results.length || !ordered.length) process.exitCode = 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
