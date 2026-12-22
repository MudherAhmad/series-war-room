import { beginRehearsal, evaluateReply } from './engine.mjs';
import { roles, scenario as defaultScenario } from './scenario.mjs';
import { comparePracticeBans, readPracticeHandoff } from './scout-practice.mjs';

const root = document.querySelector('#room');
const status = document.querySelector('#status');
const handoff = readPracticeHandoff(window.location.search);
const scenario = handoff?.scenario ?? defaultScenario;
const original = scenario.picks[0];
let pick = original;
let commitment = handoff ? beginRehearsal(scenario, original) : null;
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

function score(evaluation) {
  const { coverage } = evaluation;
  return coverage ? Object.keys(coverage.assignments).length + '/' + roles.length : 'Reply closed';
}

function comparisonReason(evaluation) {
  if (evaluation.status === 'blocked') return evaluation.reason;
  const { conflict } = evaluation.coverage;
  if (!conflict) return 'Five distinct champions';
  const affected = conflict.roles.join(' and ');
  if (!conflict.options.length) {
    return affected + (conflict.roles.length === 1 ? ' has no legal pick' : ' have no legal picks');
  }
  return affected + ' share ' + conflict.options.join(', ');
}

function banComparison(eligible) {
  const rows = comparePracticeBans(handoff, eligible);
  return `<section class="ban-comparison" aria-labelledby="ban-comparison-title">
    <h3 id="ban-comparison-title">Game 3 ban and pick trade-off</h3>
    <p>Both plans use the same Game 5 pool and later picks. Each reply is fixed for this fictional exercise.</p>
    <table aria-labelledby="ban-comparison-title">
      <thead><tr>
        <th scope="col">Your pick</th>
        <th scope="col">Original ban<small>Ban ${handoff.previousBan}<br>Reply ${handoff.originalScenario.firstReply}</small></th>
        <th scope="col">Swapped ban<small>Ban ${handoff.nextBan}<br>Reply ${scenario.firstReply}</small></th>
      </tr></thead>
      <tbody>${rows.map(row => `<tr>
        <th scope="row">${row.pick}${row.pick === pick ? '<small class="current-pick">Current pick</small>' : ''}</th>
        ${[row.original, row.swapped].map(evaluation => `<td class="${evaluation.status}">
          <strong>${score(evaluation)}</strong><small>${comparisonReason(evaluation)}</small>
        </td>`).join('')}
      </tr>`).join('')}</tbody>
    </table>
  </section>`;
}

function result(label, evaluation, previous = null) {
  const { status, coverage, reason } = evaluation;
  if (status === 'blocked') {
    return `<div class="result blocked"><span class="label">${label}</span><strong>Reply closed</strong><p>${reason}</p></div>`;
  }
  const openRoles = roles.filter(role => !coverage.assignments[role]);
  const recovered = previous?.coverage && roles.filter(role =>
    !previous.coverage.assignments[role] && coverage.assignments[role]);
  let detail = '';
  if (coverage.feasible) {
    if (recovered?.length) {
      detail = '<p>' + recovered.map(role => `${role} gains ${coverage.assignments[role]}.`).join(' ') + '</p>';
    }
  } else {
    const conflict = coverage.conflict;
    const shared = conflict.roles.length === 2 && conflict.options.length === 1;
    const shownGap = conflict.roles.find(role => openRoles.includes(role));
    const other = conflict.roles.find(role => role !== shownGap);
    const replyBlocksRole = !conflict.options.length && conflict.roles.length === 1
      && scenario.pool[conflict.roles[0]].includes(evaluation.reply);
    const assignmentNote = shared && shownGap && other
      ? ` ${shownGap} is unfilled here. Assigning ${conflict.options[0]} there leaves ${other} unfilled.`
      : '';
    detail = `<p>${conflict.roles.join(' and ')} ${conflict.options.length
      ? 'share only ' + conflict.options.join(', ') + '. One champion cannot fill two roles.'
      : (conflict.roles.length === 1 ? 'has' : 'have') + ' no legal option in the approved pool.'}${replyBlocksRole
      ? ` ${evaluation.reply} is locked by this Game 3 reply.` : assignmentNote}</p>`;
  }
  return `<div class="result ${status}">
    <span class="label">${label}</span>
    <div class="coverage-heading"><strong>${score(evaluation)}</strong><span>roles covered</span></div>
    <dl class="lineup" aria-label="Game 5 lineup">
      ${roles.map(role => {
        const champion = coverage.assignments[role];
        const tone = champion ? (coverage.conflict?.roles.includes(role) ? ' shared' : '') : ' unfilled';
        return `<div class="lineup-slot${tone}"><dt>${role}</dt><dd>${champion || 'Unfilled'}</dd></div>`;
      }).join('')}
    </dl>
    ${detail}
  </div>`;
}

function reserveRepair(evaluation, eligible) {
  const conflict = evaluation.coverage?.conflict;
  return conflict?.roles.find(role => {
    const reserve = scenario.reserves[role];
    return !eligible[role].includes(reserve) && !evaluation.locked.has(reserve)
      && measure(pick, commitment.hidden, { ...eligible, [role]: [...eligible[role], reserve] }).status === 'covered';
  });
}

function outcomes() {
  if (!commitment) return `
    <section class="panel pending" aria-labelledby="outcome-title">
      <div class="heading"><span class="label">GAME 5 CHECK</span><span class="chip">Awaiting reply</span></div>
      <h2 tabindex="-1" id="outcome-title">Where does the plan break?</h2>
      <p>Commit a Game 3 pick to reveal Redshift’s reply and check if your Game 5 roles are still covered.</p>
    </section>`;
  const eligible = pool();
  const changed = pick !== commitment.pick || reserves.size > 0;
  const before = measure(commitment.pick, commitment.primary, scenario.pool);
  const after = measure(pick, commitment.primary, eligible);
  const repairPick = !pressure && after.status === 'shortage' && scenario.picks.find(candidate =>
    candidate !== pick && measure(candidate, commitment.primary, eligible).status === 'covered');
  const tested = pressure ? measure(pick, commitment.hidden, eligible) : null;
  const baseTest = pressure ? measure(pick, commitment.hidden, scenario.pool) : null;
  const repairRole = tested && reserveRepair(tested, eligible);
  const primaryOpen = root.querySelector('#primary-lineup')?.open;
  return `
    <section class="panel outcome" aria-labelledby="outcome-title">
      <h2 tabindex="-1" id="outcome-title">Game 5 coverage</h2>
      ${handoff ? `<p class="handoff-context"><strong>Draft Scout · Fictional ban swap</strong><br>
        Ban ${handoff.nextBan} in Game 3 and release ${handoff.previousBan}.
        Test ${handoff.previousBan} as the fixed reply.</p>` : ''}
      ${handoff ? banComparison(eligible) : ''}
      <p class="reply-line">Fixed Game 3 reply <strong>${commitment.primary}</strong></p>
      ${changed ? `<p class="coverage-shift">
        <span>${commitment.pick} <strong>${score(before)}</strong></span>
        <span aria-label="to">→</span>
        <span>${pick} <strong>${score(after)}</strong></span>
      </p>` : ''}
      ${!pressure ? result('GAME 3 PICK · ' + pick, after, before) : ''}
      ${repairPick ? `<button type="button" class="secondary wide" id="try-pick" data-pick="${repairPick}">Try ${repairPick}</button>` : ''}
      ${!pressure && after.status !== 'shortage' ? '<button type="button" class="secondary wide" id="pressure">Test the plan under pressure</button>' : ''}
      ${handoff && !pressure && after.status === 'covered' ? '<button type="button" id="copy" class="secondary">Copy coach note</button>' : ''}
      ${pressure ? `<details id="primary-lineup" ${primaryOpen ? 'open' : ''}>
        <summary>Lineup against ${commitment.primary} · ${score(after)}</summary>
        ${result('GAME 3 PICK · ' + pick, after, before)}
      </details><section class="pressure" aria-labelledby="pressure-title">
        <div class="heading"><span class="label">PRESSURE TEST</span><span class="chip">Fixed at first commit</span></div>
        <h3 tabindex="-1" id="pressure-title">Redshift’s alternative · ${commitment.hidden}</h3>
        ${tested.coverage && baseTest.coverage && score(tested) !== score(baseTest)
          ? `<p class="coverage-shift"><span>Original pool <strong>${score(baseTest)}</strong></span>
            <span aria-label="to">→</span><span>With reserves <strong>${score(tested)}</strong></span></p>` : ''}
        ${result('GAME 3 PICK · ' + pick, tested, baseTest)}
        ${repairRole ? `<button type="button" id="repair-reserve" class="secondary" data-role="${repairRole}">Approve ${scenario.reserves[repairRole]} for ${repairRole}</button>` : ''}
        <button type="button" id="copy" class="secondary">Copy coach note</button>
      </section>` : ''}
    </section>`;
}

function render(focusId) {
  const descriptions = ['Use your Mid reserve now', 'Keep Ashwarden for Game 5', 'Preserve Ashwarden and contest Jungle'];
  const wasOpen = root.querySelector('#scenario-rules')?.open;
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
    <details id="scenario-rules" ${wasOpen ? 'open' : ''}><summary>Scenario and rules</summary>
      <p>Both branches use the same Game 3 decision point. Later planned picks and the path to Game 5 are fixed. Full Fearless locks prior picks for both teams. Coverage requires one distinct available champion per role in the approved pool.</p>
      <p>${scenario.played.map((champions, i) => `<strong>Game ${i + 1} picks locked</strong> · ${champions.join(', ')}`).join('<br>')}</p>
      <dl>${roles.map(role => `<div><dt>${role}</dt><dd>${pool()[role].join(', ')}</dd></div>`).join('')}</dl>
    </details>`;
  if (focusId) {
    const target = document.getElementById(focusId);
    target?.focus({ preventScroll: true });
    if (target?.matches('h2, h3')) {
      target.scrollIntoView({ block: matchMedia('(max-width: 790px)').matches ? 'start' : 'nearest' });
    }
  }
}

function coachNote() {
  function describe(state) {
    if (state.status === 'blocked') return state.reason;
    if (state.status === 'shortage') return state.coverage.conflict.roles.join(' and ') + ' cannot be filled together.';
    return roles.map(role => role + ': ' + state.coverage.assignments[role]).join(' · ');
  }
  const note = ['Series War Room · Fictional practice'];
  if (handoff) {
    const row = comparePracticeBans(handoff, pool()).find(row => row.pick === pick);
    note.push(`Ban ${handoff.nextBan} in Game 3 to open ${handoff.previousBan}.`);
    if (row) note.push(
      `With ${pick} and the same approved pool, the original ban gives ${score(row.original)} against ${row.original.reply} (${comparisonReason(row.original)}). The swapped ban gives ${score(row.swapped)} against ${row.swapped.reply} (${comparisonReason(row.swapped)}).`);
  }
  note.push('Game 3 pick: ' + commitment.pick + ' → ' + pick,
    'Game 5 vs. ' + commitment.primary + ': ' + describe(measure(pick, commitment.primary)));
  if (pressure) note.push('Alternative reply ' + commitment.hidden + ': ' + describe(measure(pick, commitment.hidden)));
  return note.join('\n');
}

root.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.pick) {
    pick = button.dataset.pick;
    render(commitment ? (pressure ? 'pressure-title' : 'outcome-title') : button.id);
    status.textContent = 'Pick updated to ' + pick + '.';
  } else if (button.id === 'reveal') {
    commitment = beginRehearsal(scenario, pick);
    render('outcome-title');
    status.textContent = 'Opponent reply revealed.';
  } else if (button.dataset.role) {
    const role = button.dataset.role;
    if (reserves.has(role)) reserves.delete(role);
    else reserves.add(role);
    render(button.id === 'repair-reserve' ? 'pressure-title' : button.id);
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
  commitment = handoff ? beginRehearsal(scenario, original) : null;
  pressure = false;
  reserves.clear();
  render('pick-0');
  status.textContent = 'Rehearsal reset.';
});

render(handoff ? 'outcome-title' : undefined);
