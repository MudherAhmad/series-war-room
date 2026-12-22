# Methodology

## Coaching decision

When a Game 3 pick takes a champion out of the remaining Full Fearless pool, a team can lose the ability to cover Game 5 even though every role still has a name listed. The rehearsal asks the coach to commit to a pick, respond to the first opponent reply, and verify a revised plan against a second reply fixed at commitment.

## Reproducible coverage

The starting position comes from two finished games in a fictional best-of-five. Each completed game consumes ten distinct champions for both teams. The demo fixes the remaining Game 3 and Game 4 picks and evaluates Game 5 conditional on the series reaching it.

The coach supplies eligible champions per role. The engine removes unavailable champions, then finds a one-to-one assignment between roles and champions. A full assignment is an inspectable lineup. A shortfall shows a smallest set of roles whose combined options cannot fill every slot. The result measures coverage under these inputs. It does not infer proficiency, opponent intent, team composition strength, or win probability.

The initial and revised plans face the same fixed reply where legal. The hidden alternative is selected from declared candidates before the coach sees the primary reply. If a revision makes the alternative unavailable, the engine reports that the response was closed. If it stays legal, the engine recomputes coverage. The app identifies the alternative as fictional.

## GRID audit and validation

The [GRID audit](review/GRID-AUDIT.md) first checked eight selected series. The full North American run then processed 174 series and accepted 435 games with matching event order and draft snapshots. Earlier picks lock only when all earlier games are verified in sequence and their observed picks are consistent with the shared Full Fearless rule. Availability is unknown when that history cannot be verified. Coaches specify playable roles. Both experiences open with fictional inputs. The coach can load the licensed GRID scouting file on their own device.

Draft Scout scopes its evidence to the selected opponent and to other series from before the reference draft's UTC date. The coach can restrict game number, side and patch. Each first-pick numerator counts that team's observed first pick. Its denominator includes verified games where that pick was still open at the same team's first-pick slot, accounting for prior games and the actions already taken. A ban swap replaces the coach team's last ban before that slot and recomputes which two choices open or close. It keeps prior actions fixed. It makes no claim about how the opponent would subsequently adapt.

The linked fictional reference shares the rehearsal's Games 1–2 picks and fixed continuation. Replacing the Stoneguard ban with Emberfox makes Stoneguard selectable at the reference slot. The rehearsal fixes Stoneguard as a hypothetical reply, carries the Game 3 ban through that draft, and calculates Game 5 coverage for coach-approved roles. A Game 3 ban alone consumes no champion in the series pool. Imported historical drafts support the slot-level check and lack a supplied Game 5 continuation or approved pools.

The comparison tests each pick that is legal under both ban plans. Both plans share the same prior games, later picks, and approved Game 5 pool, including any approved reserves. Each uses its own scripted legal reply. This exposes different shortfalls even when the totals match. With the default pool, Ashwarden yields 4/5 in both plans, through a Jungle shortage in the original plan and a Top/Mid conflict in the swap. Dawnweaver reaches 5/5 under the swapped plan. These outputs are role-coverage checks under the stated assumptions.

Pick and ban frequencies count mentions per verified game in the filtered window. First blood comes from an unambiguous `firstKill` flag. First dragon, Void Grubs and Herald use uniquely attributable `completedFirst` entries with positive completion counts in the final game snapshot. Missing or ambiguous outcomes stay out of each objective denominator. These are descriptive scouting signals. The response rates and objective counts do not estimate win odds or the effect of a pick on an objective.

Run `npm test` with Node.js 24 to check the assignment, diagnostic, repeatability, locked picks, and feed parsing. The complete rehearsal was also verified at desktop and mobile widths. A comparison with coaches or competitive players remains a planned evaluation. The task is to diagnose the coverage conflict and produce a valid revision under an alternative reply. An equivalent spreadsheet case uses the same information. Score correct diagnosis, valid revision and time with case order varied.
