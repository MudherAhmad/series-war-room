# AI workflow evidence

## Work performed

Codex reviewed the published competition requirements, assessed competing workflows from their public pages, and implemented a local rehearsal, role-coverage engine, and sample validator. The development fixtures are fictional.

## JetBrains workflow evidence

WebStorm 2026.3.0.1 ran its offline code inspection on the baseline source snapshot. It identified implicit Node globals and inconsistent fixture inference in the compressed-feed test. We reviewed the findings, made targeted changes, and checked the project with the Node test suite and browser flow.

Codex assisted with implementation, selected the fixes, and verified the rehearsal. [WebStorm inspection evidence](review/WEBSTORM-INSPECTION.md) records the findings, actions and reproduction command. Junie and JetBrains Air were not used for these changes.

## Scouting verification

The next iteration reused the rehearsal's Full Fearless lock function while building the local GRID scouting file. The denominator for a first-pick signal became the number of earlier verified opportunities at that slot. Counting every game would include champions already banned, selected, or locked by the series. A focused test checks the difference and verifies that the reference series and later games are excluded.

`npm test` runs the fixture, continuity, availability and import checks. Browser runs at 1,440 and 390 pixels verified the fictional rehearsal, the fictional scout, a licensed local-file import, a real reference case, and the ban swap. The browser test recorded zero outbound requests during that flow. The [GRID audit](review/GRID-AUDIT.md) records the data coverage and the scope of the historical case.

GRID license restrictions apply to prompts, screenshots, caches and exports. Use fictional examples for public evidence.

## 9 December JetBrains Air workshop follow-up

The [Devpost workshop](https://luma.com/lxgczmrp) demonstrated reviewing an agent's changes in a JetBrains IDE and iterating on a specific issue. The Cloud9 Q&A emphasized giving coaches clear, actionable results. We applied those ideas to the Scout handoff by showing exactly which combination of ban and pick fixes the Game 5 plan.

Before the change, War Room showed coverage after the Scout ban swap. Codex implemented a two-by-two comparison from the same fictional reference. The original ban has a fixed Emberfox reply. The swapped ban has a fixed Stoneguard reply. Both branches use the same later picks and approved pool.

| Game 3 pick | Original ban, Emberfox reply | Swapped ban, Stoneguard reply |
|---|---|---|
| Ashwarden | 4/5. Jungle has no legal pick. | 4/5. Top and Mid share Ironbloom. |
| Dawnweaver | 4/5. Jungle has no legal pick. | 5/5. Each role has a distinct champion. |

During review we checked whether the swap alone solved the problem. The engine found that both Ashwarden branches cover four roles with different shortfalls. We kept both explanations visible and included the selected pick's two outcomes in the copied coach note. A regression test compares all four outcomes and checks that approving Wildstride applies to both pools without changing the scripted replies.

All 15 Node tests passed. Fresh Chromium sessions at 1440 × 940 and 390 × 844 verified the Scout handoff, the four cells, the reserve update, the copied note, and the original direct rehearsal. [Screenshot of the comparison](review/Zoom-Ban-Comparison.png).

The workshop informed the review. Codex was the implementation agent, and WebStorm 2026.3.0.1 inspected an isolated copy with the comparison implemented. We checked the template warnings against the rendered controls and the copied note. [Inspection follow-up](review/WEBSTORM-INSPECTION.md#9-december-workshop-follow-up).
