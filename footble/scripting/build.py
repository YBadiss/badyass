#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# ///
"""Build footble's public JSON from the snapshot written by fetch.py.

Inputs:  snapshot/{players,clubs}.json  (fetch.py)
         seed/top_clubs.json            (hand-maintained list of historically big clubs)
         seed/countries.json            (Transfermarkt nationality id -> country + ISO alpha2)
Outputs: ../public/{players,top_players,clubs}.json
"""

import json
from collections import defaultdict
from pathlib import Path

from common import TOP_LEAGUES

ROOT = Path(__file__).parent
PUBLIC = ROOT.parent / "public"

# A player's "value" is the highest of: their peak market value, their market value
# at a move, and the fee paid at a move. Fees go back much further than market values
# (Transfermarkt only has market values from ~2004), so they stand in for older careers.

# Guessable players (players.json), which is also the pool for club challenges:
MIN_MOVES = 2
MIN_TOP_LEAGUE_MOVES = 1
MIN_VALUE = 2_000_000
# Daily players (top_players.json): well-known, well-travelled, mostly in top leagues.
DAILY_MIN_MOVES = 4
DAILY_MIN_TOP_LEAGUE_RATE = 0.75
DAILY_MIN_DISTINCT_TOP_CLUBS = 2
DAILY_MIN_PEAK_VALUE = 40_000_000
DAILY_CAREER_START = "1998-01-01"
# Careers that started before market values existed qualify on transfer fee instead.
DAILY_OLD_CAREER_BEFORE = "2005-01-01"
DAILY_OLD_CAREER_MIN_FEE = 15_000_000

# Kept from the original data source so similarity scoring does not change.
POSITION_GROUPS = {"GOALKEEPER": "Defense", "DEFENDER": "Defense", "MIDFIELDER": "Midfield", "FORWARD": "Attack"}


def read(path: Path) -> list:
    return json.loads(path.read_text())


def write(name: str, rows: list) -> None:
    (PUBLIC / name).write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")))
    print(f"  {name}: {len(rows)}")


def main() -> None:
    players = read(ROOT / "snapshot/players.json")
    clubs = {c["id"]: c for c in read(ROOT / "snapshot/clubs.json")}
    top_clubs = {c["id"] for c in read(ROOT / "seed/top_clubs.json")}
    countries = read(ROOT / "seed/countries.json")

    def main_club(club_id: str) -> str | None:
        club = clubs.get(club_id)
        if not club or club["main_club_id"] == "0":  # "Retired", "Unknown", "Career break"…
            return None
        return club["main_club_id"] if club["main_club_id"] in clubs else club_id

    # Clubs that have played in a top league at some point (as in the original dataset,
    # this is "has been a top-league club", not "was in a top league at the time").
    top_league_clubs = {
        main_club(t[club])
        for p in players
        for t in p.get("transfers", [])
        for club, comp in (("from", "from_comp"), ("to", "to_comp"))
        if t[comp] in TOP_LEAGUES
    } - {None}

    def career(p: dict) -> tuple[list[str], list[dict]]:
        """Club path (first-team clubs, consecutive duplicates merged) and the moves along it."""
        path, moves = [], []
        for t in p.get("transfers", []):
            # A side only counts while it plays in a competition Transfermarkt tracks: this
            # drops youth sides, amateur clubs and "Without Club"/"Retired", while reserve
            # teams (which do play in leagues) fold into their first team.
            src = main_club(t["from"]) if t["from_comp"] else None
            dst = main_club(t["to"]) if t["to_comp"] else None
            if not path and src:
                path.append(src)
            if not dst or (path and dst == path[-1]):
                continue
            if path:
                moves.append({**t, "to": dst})
            path.append(dst)
        return path, moves

    unknown_countries = defaultdict(int)

    def citizenship(p: dict) -> list[dict]:
        out = []
        for nid in p["nationality_ids"]:
            c = countries.get(str(nid))
            if c is None:
                unknown_countries[nid] += 1
            elif c not in out:
                out.append(c)
        return out

    public, daily = [], []
    club_players = defaultdict(list)
    for p in players:
        path, moves = career(p)
        if not moves:
            continue
        top_league = sum(m["to"] in top_league_clubs for m in moves)
        distinct_top_clubs = len({m["to"] for m in moves if m["to"] in top_clubs})
        peak = max(p["highest_market_value"], *(m["market_value"] for m in moves))
        fee = max(m["fee"] for m in moves)
        if len(moves) < MIN_MOVES or top_league < MIN_TOP_LEAGUE_MOVES or max(peak, fee) < MIN_VALUE:
            continue
        if p["portrait"] in ("", "default.jpg"):  # the end screen shows the answer's portrait
            continue

        row = {
            "id": p["id"],
            "slug": p["slug"],
            "name": " ".join(p["name"].split("(")[0].split()),  # TM has stray double spaces
            "image": p["portrait"],
            "citizenship": citizenship(p),
            "position": {"short_name": p["position"], "group": POSITION_GROUPS.get(p["position_group"])},
            "date_of_birth": p["date_of_birth"],
            "club_ids": path,
        }
        public.append(row)
        for club_id in dict.fromkeys(path):
            club_players[club_id].append(p["id"])

        start = moves[0]["date"]
        if (
            len(moves) >= DAILY_MIN_MOVES
            and top_league / len(moves) >= DAILY_MIN_TOP_LEAGUE_RATE
            and distinct_top_clubs >= DAILY_MIN_DISTINCT_TOP_CLUBS
            and start >= DAILY_CAREER_START
            and (
                peak >= DAILY_MIN_PEAK_VALUE
                or (start < DAILY_OLD_CAREER_BEFORE and fee >= DAILY_OLD_CAREER_MIN_FEE)
            )
        ):
            daily.append(row)

    # Clubs offered for "club challenges": every top-league club with a guessable player.
    club_rows = [
        {"id": cid, "name": clubs[cid]["name"].split("(")[0].strip(), "players": club_players[cid]}
        for cid in sorted(top_league_clubs, key=int)
        if club_players[cid]
    ]

    print("Writing public data")
    write("players.json", public)
    write("top_players.json", daily)
    write("clubs.json", club_rows)
    if unknown_countries:
        print(f"Unmapped nationality ids (add them to seed/countries.json): {dict(unknown_countries)}")


if __name__ == "__main__":
    main()
