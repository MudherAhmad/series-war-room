# Series War Room

A Full Fearless draft rehearsal for League of Legends coaches. Commit a Game 3 pick, review the first opponent reply, repair the Game 5 plan, and retest against a fixed alternative.

Open **Draft Scout** to review previous pick and ban tendencies, check each recurring first pick against a reference draft, and test which option a ban swap closes or reopens.

[Open the judge demo](https://mudherahmad.github.io/series-war-room/).

## Run locally

Requires Node.js 24. No package install is needed.

```sh
npm run dev
npm test
```

Open http://127.0.0.1:43942. The public directory is the static website. It contains only fictional teams, champions, and plans.

## Judge walkthrough

1. Commit Ashwarden. Redshift chooses Stoneguard. Top and Mid share Ironbloom, so only four roles can be filled.
2. Select Dawnweaver instead. Top keeps Ironbloom and Mid keeps Ashwarden.
3. Choose **Test the plan under pressure**. Emberfox becomes unavailable, exposing Jungle. Approve Wildstride to restore coverage. The reply does not change.
4. Switch to Emberfox to see why it cannot be selected as the opponent reply now. Copy a coach note or reset the rehearsal.

This is a fixed continuation, conditional on the series reaching Game 5. The roster is coach-approved scenario input. An independent one-to-one allocation verifies that a champion can only fill one role. The stress reply is fixed at commitment, evaluated under the revised plan and shown as illustrative. The result says whether a lineup fits the declared pools and rules. It estimates neither opponent intent nor win probability.

## GRID sample audit

Use only a licensed local checkout provided for the registered entrant. Keep it separate from application source and hosting.

```sh
npm run validate:grid -- --data <starter-checkout> --team Cloud9 --limit 8
```

The audit streams compressed feeds, checks ordered draft snapshots, and counts cross-checks against draft actions and explicit role fields. Ambiguous series or actions can reduce coverage. The initial licensed sample reconstructed 24 drafts from eight Cloud9 series. The [audit report](review/GRID-AUDIT.md) records the scope, reproduction steps and limits. The practice example uses fictional replies.

### Scout with local GRID data

```powershell
$gridRoot = Join-Path $env:LOCALAPPDATA 'SeriesWarRoom'
npm run scout:grid -- --data (Join-Path $gridRoot 'grid-sample') --out (Join-Path $gridRoot 'series-war-room-grid.json')
```

Set `--data` to your own licensed GRID starter checkout. The default examines North American events in the starter index. Pass `--region all` for the whole League of Legends index. In the app, open **Draft Scout** and select the generated file. The browser reads it locally. Keep the file outside the source and hosting directories. The build ships a separate fictional scouting example for immediate evaluation.

## Competition evidence

See [Methodology](METHODOLOGY.md) for rule assumptions, decision checks and evaluation design.

The target usability task is to discover a broken role allocation and produce a valid revision under a new reply. For a comparison, use equivalent cases, the same available inputs in the app and spreadsheet, and vary their order. Record correct diagnosis, valid revision and time. Thirty seconds is a design target.

See [AI_SHOWCASE.md](AI_SHOWCASE.md) for tool evidence and [the GRID audit](review/GRID-AUDIT.md) for the recorded scouting case.

## License

The original source and fictional practice scenario are available under the [MIT license](LICENSE). GRID source data remains subject to [the organizer's separate license](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter/blob/main/LICENSE.md).
