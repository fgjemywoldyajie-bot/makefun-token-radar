# Launch Radar — token-radar-01 entry

[![make.fun](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/fgjemywoldyajie-bot/makefun-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/fgjemywoldyajie-bot/makefun-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

make.fun bounty entry for @jemy-woldy-ajie — [Bounty page](https://make.fun/bounty/token-radar-01).

A token launch radar (model radar-2) for the make.fun bounty "Build the best token launch
radar" ($1,325). It reads the sealed DefiLlama snapshot, ranks the protocols that record no
token by what their launch would be worth, and hands in a static dashboard a reader can use:
a sortable, filterable board, a detail view for every protocol with its farm plan, and a
separate view of the protocols whose token already trades.

## The model (radar-2)

Implied value = TVL x market multiple x growth factor x maturity factor x breadth factor.

- **Market multiple**: the median market-cap-to-TVL ratio of the snapshot's own live-token
  protocols, clamped to 0.08–1.50. On this snapshot it is 0.223: a dollar of TVL is priced at
  the market's own going rate, read off the same data, never fixed by hand.
- **Growth factor**: seven-day TVL change, clamped to -50%…+150%, weighted 0.6.
- **Maturity factor**: 0.7 + (age in days, capped at 1,460) / 1,460 x 0.3; unknown listing date
  counts as 365 days.
- **Breadth factor**: 1 + 0.03 per extra chain beyond the first, up to four.

No protocol name is special-cased. The same four factors score every row, and each row's
detail view prints its own four factors so the arithmetic can be checked.

## The board

240 rows: all 40 watchlist protocols, plus the 200 pre-token protocols below the $50M floor
with the most TVL. Every row carries seven farm steps, generated from the protocol's own
category, chains, TVL and age, each with a cost and a time. The 24 largest live-token
protocols are shown apart, at the market's own values, never mixed into the ranking.

## Run it

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Reads `/input/snapshot.json` by default, writes `board.json`, `data.js`, `dashboard/`,
`screenshots/` and `dossier.json` to the output directory. Runs twice with identical bytes.

## Layout

- `main.ts` — entrypoint: snapshot in, board + dashboard + dossier out.
- `lib/model.ts` — the radar-2 model, farm plans, and snapshot parsing.
- `vendor/makefun-board.ts` — make.fun's dossier library, byte for byte from the kit.
- `dashboard/` — the static page: `index.html`, `app.css`, `app.js` (no network, no framework).
- `screenshots/` — the board, a protocol detail view, and a filtered view (1440x900 JPEG).
