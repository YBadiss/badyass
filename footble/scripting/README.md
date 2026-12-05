# Footble data pipeline

Two steps, standard library only (Python ≥ 3.12):

```sh
cd footble/scripting
./fetch.py      # Transfermarkt API -> snapshot/{players,clubs}.json  (~25 min first run)
./build.py      # snapshot + seed  -> ../public/{players,top_players,clubs}.json  (seconds)
```

Commit `snapshot/` together with `public/`. The snapshot is the source of truth
and is one record per line, so a refresh produces a readable diff.

## Source

Transfermarkt's own app API, `https://tmapi-alpha.transfermarkt.technology`
(unofficial, undocumented, may change). Endpoints used:

| Endpoint | Used for |
|---|---|
| `competition/{GB1,ES1,IT1,L1,FR1}/table` | current top-league clubs |
| `club/{id}/squad` | discover players who joined a top league since the last refresh |
| `players?ids[]=…` (100 per call) | name, slug, portrait, birth date, nationality ids, position, highest market value |
| `transfer/history/player/{id}` | career moves, with each club's competition **at the time of the transfer** |
| `player/{id}/performance-game` | every game the player was involved in; kept as games and minutes played per club |
| `clubs?ids[]=…` (100 per call) | club name, `mainClubId` (folds reserve/youth teams into the first team), current competition |

The API throttles bursts with HTTP 406/429; `fetch.py` backs off and retries,
with 2 workers by default. It works from a home connection. GitHub Actions
runners are likely blocked (the public mirrors below died that way).

`fetch.py` asks for gzip: game logs are ~1–4 MB of JSON per player but ~0.15 MB
compressed. A first run takes about 1.5 hours.

Incremental refreshes only refetch transfer histories and game logs of players
who moved in the last 3 years or are in a current top-league squad. Pass
`--full` to refetch everything.

## Seeds (edited by hand)

- `seed/top_clubs.json`: the historically big clubs. A move to one of these is a
  "top club move". It was computed once from the old dataset: ≥ 10 top-league
  seasons since 1990 and ≥ 10 % of them finished in the top 3 to 5. Edit it freely.
- `seed/countries.json`: Transfermarkt nationality id → `{country, alpha2}`.
  It comes from `https://www.transfermarkt.com/quickselect/countries`. The UK home
  nations (`GB-ENG`, `GB-SCT`, `GB-WLS`, `GB-NIR`) and the British territories keep
  their own flag, since they play as separate teams. Other overseas territories are
  folded into their sovereign state, and historical states into their successor. `build.py` lists any unmapped id.

## Selection rules (`build.py`)

- **Club path**: the clubs a player moved through, in order, with consecutive
  duplicates merged. A side only counts while it plays in a competition
  Transfermarkt tracks: youth sides, amateur clubs and "Without Club"/"Retired"
  are dropped, and reserve teams fold into their first team. Then every club the
  player never played a first-team game for is removed (reserve and youth games
  do not count), e.g. Kubo's loan spells away from a Real Madrid he never played
  for. A club is only removed when the game log covers the player's time there,
  so older careers with thin data keep their clubs.
- **Paper moves**: in the path players see, a spell shorter than a week is
  skipped (a loan ending on 30 June and the next deal signed on 1 July), so
  Luque's "Ajax → Málaga → Ajax → Málaga" shows as "Ajax → Málaga". The rules
  below still count those moves, which keeps the daily list unchanged.
- **Top-league club**: any club that has played in the Premier League, LaLiga,
  Serie A, Bundesliga or Ligue 1 at some point (not necessarily at the time of
  the move). **Top club**: listed in `seed/top_clubs.json`.
- **Value** and **first move** use the whole career, before clubs are removed.
- **Value**: the highest of the player's peak market value, their market value at
  a move and the fee paid at a move. Transfermarkt has market values only from
  about 2004, but fees go back much further.
- **Guessable** (`players.json`): a top-league club in the path, value ≥ €2M and
  a portrait on Transfermarkt, however few moves (so Wirtz can be typed in).
- **Daily** (`top_players.json`): ≥ 4 moves, ≥ 75 % of them to top-league clubs,
  ≥ 2 different top clubs, first move in 1998 or later, and either a peak market
  value ≥ €40M or, for careers that started before 2005, a fee ≥ €15M at a move.
- **Club challenges** (`clubs.json`): answers are guessable players with ≥ 2
  moves, ≥ 1 of them to a top-league club. Every top-league club with at least
  one answer is offered.

Changing `top_players.json` in any way changes the daily puzzle (see
`src/models/GameState.ts`), so deploy a refresh with that in mind.

## Previous sources (no longer used)

- `salimt/football-datasets` (GitHub/Kaggle): the original source. A one-off
  scrape frozen in Oct 2025.
- `dcaribou/transfermarkt-datasets`: updates paused since July 2026 (see its
  discussion #383), and transfers are missing for about half of footble's players.
