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
