# Series War Room

**Category 2 (LoL) — Macro Scouting & Draft Management System**

## One-line pitch

Rehearse a Full Fearless pick, fix a Game 5 coverage failure, and test the repair against a hidden reply.

## What it does

A coach can list a legal champion for every role and still have no legal lineup. In our practice series, the same flexible champion is the last option for Top and Mid. Series War Room lets a coach commit to a Game 3 pick, uncover the conflict after an opponent reply, revise the plan, and run a fixed pressure test. The result shows either a complete distinct lineup, the roles short of alternatives, or why the reply became unavailable.

Draft Scout helps the coach prepare for that decision. Pick an opponent and reference draft. The scout ranks observed first picks, shows how often each pick was available, and identifies choices already locked or taken. A ban swap shows which option the coach would close and which one the coach would give back.

## How it works

The browser runs the same deterministic rules for every branch. A one-to-one assignment checks the coach-approved role pools after accounting for picks locked across the series. In the local GRID workflow, 435 verified drafts across 174 North American series support a scoped scout. In one Cloud9 Game 3, a first pick seen in 3 of 9 earlier opportunities remained open, while another seen in 2 of 15 was already locked. The option the coach prepared for changed when the tool checked the reference state. The hosted demo opens with fictional inputs. Licensed GRID inputs can be generated and opened locally by eligible participants.

## JetBrains tools

We used WebStorm 2026.3.0.1's bundled code inspection on the rehearsal, local preview server and tests. The inspection identified implicit Node globals and incompatible inferred shapes in a synthetic data fixture. We reviewed the findings and verified the resulting changes. The workflow write-up links the inspection profile, findings and checks.

## Judge walkthrough

1. Open Draft Scout and test the Emberfox ban in the fictional Redshift reference. The swap opens Stoneguard.
2. Select **Send to Game 5 check**. Compare the Jungle shortage under the original ban with the Top/Mid conflict after the swap. Both Ashwarden rows cover four roles.
3. Try Dawnweaver and verify the swapped plan covers five distinct roles under the fixed Stoneguard reply. Copy the coach note to keep the conditions and result together.

The [methodology](../METHODOLOGY.md) explains the slot, cutoff and governing assumptions. The [build story](../AI_SHOWCASE.md) records how we used WebStorm and Codex and what the verification found.

## Submission links

- Working project — [Series War Room](https://mudherahmad.github.io/series-war-room/)
- Public source and MIT license — [GitHub](https://github.com/MudherAhmad/series-war-room)
- Demo video title — **Series War Room | Cloud9 × JetBrains — Category 2 (LoL)**. Add the public YouTube URL after upload.
- Methodology — [METHODOLOGY.md](https://github.com/MudherAhmad/series-war-room/blob/main/METHODOLOGY.md)
- JetBrains tooling and bonus workflow story — [AI_SHOWCASE.md](https://github.com/MudherAhmad/series-war-room/blob/main/AI_SHOWCASE.md)
