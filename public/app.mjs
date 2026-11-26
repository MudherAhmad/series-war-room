import { beginRehearsal, evaluateReply } from './engine.mjs';
import { roles, scenario } from './scenario.mjs';

const root = document.querySelector('#room');
const status = document.querySelector('#status');
const original = scenario.picks[0];
let pick = original;
let commitment = null;
let pressure = false;
const reserves = new Set();

function pool() {
  return Object.fromEntries(roles.map(role => [
    role, [...scenario.pool[role], ...(reserves.has(role) ? [scenario.reserves[role]] : [])]
  ]));
}

function measure(champion, reply, eligible = pool()) {
  return evaluateReply(scenario, champion, reply, eligible);
}

function result(label, evaluation) {
  const { status, coverage, reason } = evaluation;
  let headline;
  let detail;
  if (status === 'blocked') {
    headline = 'Reply closed';
    detail = '<p>' + reason + '</p>';
  } else if (status === 'covered') {
    headline = 'All 5 roles can be filled';
    detail = '<dl>' + roles.map(role => `<div><dt>${role}</dt><dd>${coverage.assignments[role]}</dd></div>`).join('') + '</dl>';
  } else {
    headline = Object.keys(coverage.assignments).length + ' of 5 roles can be filled';
    const conflict = coverage.conflict;
    detail = `<p>${conflict.roles.join(' and ')} ${conflict.options.length
      ? 'share only ' + conflict.options.join(', ') + '. One champion cannot fill two roles.'
      : (conflict.roles.length === 1 ? 'has' : 'have') + ' no legal option in the approved pool.'}</p>`;
  }
  return `<div class="result ${status}"><span class="label">${label}</span><strong>${headline}</strong>${detail}</div>`;
}

function outcomes() {
  if (!commitment) return `
    <section class="panel pending" aria-labelledby="outcome-title">
      <div class="heading"><span class="label">GAME 5 CHECK</span><span class="chip">Awaiting reply</span></div>
      <h2 tabindex="-1" id="outcome-title">Where does the plan break?</h2>
      <div class="path-graphic" aria-hidden="true"><i></i><i></i><i></i><b></b></div>
      <p>Commit a Game 3 pick to reveal Redshift’s reply and check if your Game 5 roles are still covered.</p>
    </section>`;
  const changed = pick !== commitment.pick || reserves.size > 0;
  const before = measure(commitment.pick, commitment.primary, scenario.pool);
  const after = measure(pick, commitment.primary);
  return `
    <section class="panel outcome" aria-labelledby="outcome-title">
      <div class="heading"><span class="label">GAME 5 CHECK</span><span class="chip">Reply revealed</span></div>
      <h2 tabindex="-1" id="outcome-title">Redshift takes ${commitment.primary}</h2>
      <p>Both teams lose access to Game 3 and Game 4 picks in the decider.</p>
      ${result((changed ? 'STARTING PLAN · ' : 'CURRENT PLAN · ') + commitment.pick, before)}
      ${changed ? result('REVISED PLAN · ' + pick, after) : ''}
      ${!pressure && after.status !== 'shortage' ? '<button type="button" class="secondary wide" id="pressure">Test the plan under pressure</button>' : ''}
      ${pressure ? `<section class="pressure" aria-labelledby="pressure-title">
        <div class="heading"><span class="label">HIDDEN PRESSURE TEST</span><span class="chip">Fictional alternative</span></div>
        <h3 tabindex="-1" id="pressure-title">What if Redshift takes ${commitment.hidden} instead?</h3>
        <p>This alternative was legal before you changed the plan. Check whether it remains legal and what it leaves for Game 5.</p>
        ${result('PRESSURE TEST · ' + pick, measure(pick, commitment.hidden))}
        <button type="button" id="copy" class="secondary">Copy coach note</button>
      </section>` : ''}
    </section>`;
}

function render(focusId) {
  const descriptions = ['Use your Mid reserve now', 'Keep Ashwarden for Game 5', 'Preserve Ashwarden and contest Jungle'];
  const wasOpen = root.querySelector('details')?.open;
  root.innerHTML = `
    <div class="columns">
      <section class="panel" aria-labelledby="decision">
        <div class="heading"><span class="label">YOUR MOVE</span><span class="chip">Game 3 · Blue</span></div>
        <h2 id="decision">${commitment ? 'Adjust the pick' : 'Choose the next pick'}</h2>
        <p>${commitment ? 'Try another pick or approve a reserve below to repair the plan.' : 'What do you spend now, and what do you keep for Game 5?'}</p>
        <div class="choices" aria-label="Available decision picks">
          ${scenario.picks.map((name, i) => `<button class="choice" type="button" id="pick-${i}" data-pick="${name}" aria-pressed="${name === pick}"><span class="avatar" aria-hidden="true">${name.slice(0, 2).toUpperCase()}</span><span><strong>${name}</strong><small>${descriptions[i]}</small></span><i aria-hidden="true"></i></button>`).join('')}
        </div>
        ${commitment ? `<section class="reserve"><h3>Coach-approved Game 5 pool</h3><p>Approve a reserve to test it against the same reply.</p>
          <div class="reserve-options">${roles.map((role, i) => `<button type="button" id="reserve-${i}" data-role="${role}" aria-pressed="${reserves.has(role)}"><span>${role}</span><strong>${reserves.has(role) ? '✓ ' : '+ '}${scenario.reserves[role]}</strong></button>`).join('')}</div>
        </section>` : '<button type="button" class="primary wide" id="reveal">Commit pick &amp; reveal reply</button>'}
      </section>
      ${outcomes()}
    </div>
    <details ${wasOpen ? 'open' : ''}><summary>Scenario and rules</summary>
      <p>Both branches use the same Game 3 decision point. Later planned picks and the path to Game 5 are fixed. Full Fearless locks prior picks for both teams. Coverage requires one distinct available champion per role in the approved pool.</p>
      <dl>${roles.map(role => `<div><dt>${role}</dt><dd>${pool()[role].join(', ')}</dd></div>`).join('')}</dl>
    </details>`;
  if (focusId) {
    const target = document.getElementById(focusId);
    target?.focus({ preventScroll: true });
    if (target?.matches('h2, h3')) target.scrollIntoView({ block: 'nearest' });
  }
}

function coachNote() {
  function describe(state) {
    if (state.status === 'blocked') return state.reason;
    if (state.status === 'shortage') return state.coverage.conflict.roles.join(' and ') + ' cannot be filled together.';
    return roles.map(role => role + ': ' + state.coverage.assignments[role]).join(' · ');
  }
  return ['Series War Room · Fictional practice', 'Game 3 pick: ' + commitment.pick + ' → ' + pick,
    'Game 5 vs. ' + commitment.primary + ': ' + describe(measure(pick, commitment.primary)),
    'Alternative reply ' + commitment.hidden + ': ' + describe(measure(pick, commitment.hidden))].join('\n');
}

root.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.pick) {
    pick = button.dataset.pick;
    render(button.id);
    status.textContent = 'Pick updated to ' + pick + '.';
  } else if (button.id === 'reveal') {
    commitment = beginRehearsal(scenario, pick);
    render('outcome-title');
    status.textContent = 'Opponent reply revealed.';
  } else if (button.dataset.role) {
    const role = button.dataset.role;
    if (reserves.has(role)) reserves.delete(role);
    else reserves.add(role);
    render(button.id);
    status.textContent = role + ' approved pool updated.';
  } else if (button.id === 'pressure') {
    pressure = true;
    render('pressure-title');
    status.textContent = 'Hidden pressure test revealed.';
  } else if (button.id === 'copy') {
    const note = coachNote();
    try {
      await navigator.clipboard.writeText(note);
      if (!button.isConnected) return;
      document.getElementById('manual-coach-note')?.remove();
      button.textContent = 'Coach note copied';
      status.textContent = 'Coach note copied.';
    } catch {
      if (!button.isConnected) return;
      let field = document.getElementById('manual-coach-note');
      if (!field) {
        field = document.createElement('textarea');
        field.id = 'manual-coach-note';
        field.setAttribute('aria-label', 'Coach note');
        field.readOnly = true;
        button.after(field);
      }
      field.value = note;
      field.select();
      status.textContent = 'Coach note ready to copy manually.';
    }
  }
});

document.querySelector('#reset').addEventListener('click', () => {
  pick = original;
  commitment = null;
  pressure = false;
  reserves.clear();
  render('pick-0');
  status.textContent = 'Rehearsal reset.';
});

render();
