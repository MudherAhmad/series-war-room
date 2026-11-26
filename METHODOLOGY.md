# Methodology

## Coaching decision

When a Game 3 pick takes a champion out of the remaining Full Fearless pool, a team can lose the ability to cover Game 5 even though every role still has a name listed. The rehearsal asks the coach to commit to a pick, respond to the first opponent reply, and verify a revised plan against a second reply fixed at commitment.

## Reproducible coverage

The starting position comes from two finished games in a fictional best-of-five. Each completed game consumes ten distinct champions for both teams. The demo fixes the remaining Game 3 and Game 4 picks and evaluates Game 5 conditional on the series reaching it.

The coach supplies eligible champions per role. The engine removes unavailable champions, then finds a one-to-one assignment between roles and champions. A full assignment is an inspectable lineup. A shortfall shows a smallest set of roles whose combined options cannot fill every slot. The result measures coverage under these inputs. It does not infer proficiency, opponent intent, team composition strength, or win probability.

The initial and revised plans face the same fixed reply where legal. The hidden alternative is selected from declared candidates before the coach sees the primary reply. If a revision makes the alternative unavailable, the engine reports that the response was closed. If it stays legal, the engine recomputes coverage. The app identifies the alternative as fictional.

## GRID audit and validation

The local [GRID audit](review/GRID-AUDIT.md) checked eight selected series. The event order and draft snapshot agreed on 24 games. The audited draft actions exposed no recognized explicit role fields. That result applies to this sample and these fields. The public rehearsal uses fictional inputs and includes no licensed match records.

Run `npm test` with Node.js 24 to check the assignment, diagnostic, repeatability, locked picks, and feed parsing. The complete rehearsal was also verified at desktop and mobile widths. A comparison with coaches or competitive players remains a planned evaluation. The task is to diagnose the coverage conflict and produce a valid revision under an alternative reply. An equivalent spreadsheet case uses the same information. Score correct diagnosis, valid revision and time with case order varied.
