import { readScoutFile, scoutWindow, summarizeScout, tradeoff } from './scout-model.mjs';
import { practiceHandoff, scoutPractice } from './scout-practice.mjs';

const byId = id => document.getElementById(id);
const team = byId('team');
const reference = byId('reference');
const patch = byId('patch');
const results = byId('scout-results');
const fileInput = byId('grid-file');
const escape = input => String(input).replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const day = time => new Date(time).toISOString().slice(0, 10);
const statusText = {
  open: 'Open at first pick', 'series-locked': 'Locked by earlier game',
  ban: 'Already banned', pick: 'Already picked', unverified: 'Series lock unavailable',
};
let data = scoutPractice;
let loadingFile = null;
let removedChampion = null;

function name(id) {
  return Object.hasOwn(data.names, id) && typeof data.names[id] === 'string' ? data.names[id] : id;
}

function options(element, items, selected) {
  element.replaceChildren(...items.map(([value, label]) => new Option(label, value, false, value === selected)));
}

function loadScout(next) {
  data = next;
  const teams = new Map(data.history.flatMap(game => game.teams.map(item => [item.id, item.name])));
  const sorted = [...teams].sort((a, b) => a[1].localeCompare(b[1]));
  const firstOpponent = data.history.filter(game => game.teams.some(entry => /cloud9/i.test(entry.name)))
    .sort((a, b) => b.started - a.started)[0]?.teams.find(entry => !/cloud9/i.test(entry.name));
  options(team, sorted, data.source === 'practice' ? 'redshift' : firstOpponent?.id);
  const count = data.history.length;
  byId('source-status').textContent = data.source === 'grid'
    ? 'Local GRID file loaded · ' + count + ' verified drafts. This browser reads the file on this device.'
    : 'Fictional practice. GRID scouting files are read in this browser.';
  byId('practice').hidden = data.source !== 'grid';
  byId('scout-error').textContent = '';
  updateReferences();
}

function updateReferences() {
  const games = data.history.filter(game => game.teams.some(entry => entry.id === team.value))
    .sort((a, b) => b.started - a.started);
  const preferred = games.find(game => game.number >= 3 && game.locks !== null) ?? games[0];
  options(reference, games.map(game =>
    [game.id, day(game.started) + ' · Game ' + game.number + ' · ' + game.teams.find(entry => entry.id !== team.value).name]),
  preferred.id);
  const patches = [...new Set(games.map(game => game.patch))];
  options(patch, [['', 'All patches'], ...patches.map(version => [version, version])], '');
  removedChampion = null;
  render();
}

function gameView(game, teamId) {
  const selectedTeam = game.teams.find(entry => entry.id === teamId);
  const firstPick = game.actions.findIndex(action => action[0] === 'pick' && action[1] === teamId);
  const prefix = game.actions.slice(0, firstPick);
  const opposingBan = prefix.findLast(action => action[0] === 'ban' && action[1] !== teamId);
  const cutoffLabel = day(game.started);
  const cohort = scoutWindow(data.history, {
    team: teamId, before: Date.parse(cutoffLabel), excludedSeries: game.series, patch: patch.value,
    side: byId('side').value ? selectedTeam.side : '',
    number: byId('game-number').value ? game.number : undefined,
  });
  return { selectedTeam, prefix, opposingBan, cutoffLabel, cohort };
}

function render() {
  const game = data.history.find(candidate => candidate.id === reference.value);
  const { selectedTeam, prefix, opposingBan, cutoffLabel, cohort } = gameView(game, team.value);
  const stats = summarizeScout(cohort, team.value);
  const open = stats.firstPicks.find(candidate => tradeoff(game, team.value, candidate.champion) === 'open' && candidate.picked >= 2);
  const maxVisible = 8;
  const visible = stats.firstPicks.slice(0, maxVisible);
  if (open && !visible.includes(open)) visible[maxVisible - 1] = open;
  const scoped = cohort.length + ' earlier game' + (cohort.length === 1 ? '' : 's');
  const frequency = rows => rows.slice(0, 5).map(([id, count]) =>
    '<li><span>' + escape(name(id)) + '</span><strong>' + count + '/' + cohort.length + '</strong></li>').join('');

  results.innerHTML = `
    <section class="panel scout-preview" aria-labelledby="slot-heading">
      <div class="heading"><span class="label">REFERENCE DRAFT</span><span class="chip">${escape(game.patch)}</span></div>
      <h2 id="slot-heading">Before ${escape(selectedTeam.name)}’s first pick</h2>
      <p>${escape(game.event)} · Game ${game.number} · ${escape(selectedTeam.side)} side · ${escape(cutoffLabel)}</p>
      <p>${game.locks === null ? 'Series lock unavailable for this reference. Choose a verified draft to test a ban.'
        : game.locks.length + ' prior picks locked for both teams under the selected Full Fearless rule.'}</p>
      <details class="scout-details">
        <summary>Show prior locks and draft actions</summary>
        ${game.locks?.length ? '<p>' + escape(game.locks.map(name).sort().join(', ')) + '</p>' : ''}
        <ol>${prefix.map(([action, id, champion]) => '<li>' + escape(game.teams.find(entry => entry.id === id).side)
          + ' ' + escape(action) + ' · ' + escape(name(champion)) + '</li>').join('')}</ol>
      </details>
    </section>
    <section class="panel scout-evidence" aria-labelledby="evidence-heading">
      <div class="heading"><span class="label">OPPONENT TENDENCIES</span><span class="chip">${scoped}</span></div>
      <h2 id="evidence-heading">First-pick options to prepare for</h2>
      <p>Evidence window ends before ${escape(cutoffLabel)} UTC. A first-pick count is divided by the verified games where the champion was still selectable at that slot.</p>
      ${visible.length ? `
        <div class="scout-candidates">
          ${visible.map(({ champion, picked, opportunity }) => {
            const state = tradeoff(game, team.value, champion);
            return `<div class="scout-candidate">
              <span><strong>${escape(name(champion))}</strong><small>${picked} of ${opportunity} opportunities${opportunity < 5 ? ' · small sample' : ''}</small></span>
              <span class="chip">${statusText[state]}</span>
              ${state === 'open' && opposingBan ? `<button class="secondary" type="button" data-ban="${escape(champion)}" aria-pressed="${removedChampion === champion}">Test ban</button>` : ''}
            </div>`;
          }).join('')}
        </div>
        ${open ? `<p class="scout-brief">Prepare a draft line that accounts for <strong>${escape(name(open.champion))}</strong>. It remains open and was first-picked in ${open.picked}/${open.opportunity} eligible games in this window.</p>` : ''}
        <div id="ban-result" aria-live="polite"></div>`
        : '<p class="scout-brief">No first-pick observations with verified availability in this window. Try both sides, a wider patch window or a later reference.</p>'}
    </section>
    ${cohort.length ? `<section class="panel scout-overview" aria-labelledby="overview-heading">
      <h2 id="overview-heading">Pick, ban and macro context</h2>
      <div class="scout-breakdown">
        <div><h3>Most picked</h3><ul>${frequency(stats.picks)}</ul></div>
        <div><h3>Most banned</h3><ul>${frequency(stats.bans)}</ul></div>
        <div><h3>First objectives</h3><ul>${stats.objectives.map(({ label, won, recorded }) =>
          '<li><span>' + label + '</span><strong>' + (recorded ? won + '/' + recorded : 'Unrecorded') + '</strong></li>').join('')}</ul></div>
      </div>
      <p>Objective denominators use only games with an identified first team. These describe the cohort independently of the draft options above.</p>
    </section>` : ''}
  `;
}

results.addEventListener('click', event => {
  const button = event.target.closest('button[data-ban]');
  if (!button) return;
  const game = data.history.find(candidate => candidate.id === reference.value);
  const { opposingBan } = gameView(game, team.value);
  const champion = button.dataset.ban;
  if (!opposingBan || tradeoff(game, team.value, champion) !== 'open') return;
  removedChampion = champion;
  for (const option of results.querySelectorAll('button[data-ban]')) {
    option.setAttribute('aria-pressed', String(option === button));
  }
  const note = document.createElement('p');
  note.className = 'scout-brief';
  const revised = { ...game, actions: game.actions.map(action =>
    action === opposingBan ? [action[0], action[1], champion] : action) };
  const newState = tradeoff(revised, team.value, champion);
  const reopened = tradeoff(revised, team.value, opposingBan[2]) === 'open';
  note.textContent = 'Swap your ban on ' + name(opposingBan[2]) + ' for ' + name(champion) + '. '
    + name(champion) + ': ' + statusText[newState].toLowerCase() + '. '
    + (reopened ? name(opposingBan[2]) + ' becomes selectable at this slot.' : name(opposingBan[2]) + ' remains unavailable at this slot.');
  byId('ban-result').replaceChildren(note);
  const handoff = practiceHandoff(game, team.value, champion);
  if (handoff) {
    const link = document.createElement('a');
    link.className = 'secondary scout-handoff';
    link.href = './index.html' + handoff.link;
    link.textContent = 'Send to Game 5 check';
    byId('ban-result').append(link);
  } else if (data.source === 'grid') {
    const scope = document.createElement('p');
    scope.textContent = 'This check ends at the recorded draft slot. A Game 5 rehearsal requires a series continuation and coach-approved role pools.';
    byId('ban-result').append(scope);
  }
});

team.addEventListener('change', updateReferences);
for (const control of [reference, patch, byId('side'), byId('game-number')]) {
  control.addEventListener('change', () => {
    removedChampion = null;
    render();
  });
}
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  loadingFile = file;
  try {
    if (file.size > 24 * 1024 * 1024) throw new Error('Choose a scouting file under 24 MB.');
    const next = readScoutFile(await file.text());
    if (loadingFile === file) loadScout(next);
  } catch (error) {
    if (loadingFile === file) {
      byId('scout-error').textContent = error instanceof SyntaxError
        ? 'This file is not valid JSON.' : error.message;
    }
  } finally {
    if (loadingFile === file) fileInput.value = '';
  }
});
byId('practice').addEventListener('click', () => {
  loadingFile = null;
  fileInput.value = '';
  loadScout(scoutPractice);
});
loadScout(scoutPractice);
