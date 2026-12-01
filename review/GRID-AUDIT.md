# GRID sample audit

Run on 26 November 2026 with Node.js 24.12.0. The sample was the eight newest series in the official League of Legends index whose team text includes Cloud9. The compressed inputs and metadata are stored outside the project directory.

```powershell
node scripts/validate_grid_sample.ts --data (Join-Path $env:LOCALAPPDATA 'SeriesWarRoom/grid-sample')
```

| Check | Result |
|---|---:|
| Series streamed | 8 |
| Finished games with ordered draft snapshots | 24 |
| Games with matching snapshot and event order | 24 |
| Draft actions that could not be matched to a game | 0 |
| Explicit role fields recognized on draft actions | 0 |

This establishes that the audited ordered drafts can be reconstructed. The role count is limited to the fields checked on draft actions. It does not characterize every possible role field in the source data. The rehearsal therefore computes coverage against the approved pool rather than inferring roles from pick order.

## Game 3 carryover

The same command now checks whether the observed picks in Games 1–3 are consistent with the rehearsal's Full Fearless carryover. It needs one independently cross-checked draft for each game and increasing game start times. It applies the rehearsal's shared series-lock function to the ten picks from both teams in each of Games 1 and 2, then compares the result with Game 3's picks. Bans alone never enter the lock.

The 1 December 2026 run found **5 of 5 eligible series consistent with Full Fearless carryover**. Three of the eight series did not meet the verified Games 1–3 requirement. This checks observed picks against the rehearsal rule. Broader rule compliance and historical opponent-reply selection would each require separate evidence.

The audit did not establish a comparison cohort for a historical alternative reply. The published-facing rehearsal uses fictional inputs. A future historical example needs its own lock rule, as-of cutoff, action index, eligible cohort, and a check of the data license for display.

## North American scouting run

The local scouting build was generated from the LCS, LTA North and LTA Cross-Conference portions of the official starter index, revision `af2355877299e99b27e247951415e6fb5a40fc82`.

| Check | Result |
|---|---:|
| Series streamed | 174 / 174 |
| Verified drafts included | 435 |
| Drafts excluded for unverified order | 6 |
| Later games with verified Full Fearless-compatible locks | 258 |
| Verified drafts involving Cloud9 | 140 |
| Cloud9 Game 3 drafts with verified carryover | 27 |
| Unique first-blood, dragon, grubs and Herald attribution, respectively | 435, 391, 434, 430 |

In one Cloud9 Game 3 reference, a review of 20 earlier Game 3 drafts against the selected opponent across both sides and all available patches found a champion first-picked in 3 of 9 verified opportunities that remained open. Another first-pick candidate appeared in 2 of 15 opportunities and was locked by a prior pick. The coach could test a ban swap on the open option and see which option it freed. The case illustrates how historical frequency and current availability can produce different coaching decisions. The cited fractions describe the supplied observations. The same-side Game 3 sample alone did not support two candidates with repeated first picks of this type. Match records stay in the separately licensed local data file.

Reproduce the dataset with the [local Scout command](../README.md#scout-with-local-grid-data). Compare the same decision point with the opposing side and patch filters enabled to see how coverage changes.
