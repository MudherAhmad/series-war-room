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

The audit did not establish a comparison cohort for a historical alternative reply. The published-facing rehearsal uses fictional inputs. A future historical example needs its own lock rule, as-of cutoff, action index, eligible cohort, and a check of the data license for display.
