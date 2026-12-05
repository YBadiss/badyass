#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# ///
"""Refresh the Transfermarkt snapshot that footble is built from.

Reads Transfermarkt's own app API (tmapi-alpha.transfermarkt.technology) and
writes a trimmed, diffable snapshot to snapshot/{players,clubs}.json.

For each player it keeps the profile, the transfer history and, from the game log,
the games and minutes played per club.

Candidate players = everyone already in the snapshot (or, on a first run,
everyone in ../public/players.json) + the current squads of every club in a
top league. Inactive players (no transfer in the last INACTIVE_YEARS) keep
their cached history and appearances unless --full is given.

Extra candidates (e.g. every past top-league player, once) can be added with
--ids FILE (one Transfermarkt player id per line). Those are kept only if their
highest market value reaches MIN_NEW_PLAYER_VALUE; after that they are part of
the snapshot and refreshed like everyone else.

Usage: ./fetch.py [--full] [--ids FILE] [--workers N]
"""

import argparse
import gzip
import json
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path

from common import TOP_LEAGUES

API = "https://tmapi-alpha.transfermarkt.technology"
USER_AGENT = "Mozilla/5.0 (compatible; footble-data-refresh)"
BATCH = 100  # ids per batch request (players, clubs)
INACTIVE_YEARS = 3
REFETCH_AFTER_DAYS = 7  # skip histories fetched recently (makes reruns/resumes cheap)
MIN_NEW_PLAYER_VALUE = 1_000_000

ROOT = Path(__file__).parent
SNAPSHOT = ROOT / "snapshot"


def get(path: str, retries: int = 6) -> dict:
    url = f"{API}/{path}"
    for attempt in range(retries):
        try:
            headers = {"User-Agent": USER_AGENT, "Accept": "*/*", "Accept-Encoding": "gzip"}
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=60) as resp:
                raw = resp.read()
                if resp.headers.get("Content-Encoding") == "gzip":  # ~10x smaller game logs
                    raw = gzip.decompress(raw)
            body = json.loads(raw)
            if not body.get("success"):
                raise RuntimeError(f"{url}: {body.get('message')}")
            return body["data"]
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
            if attempt == retries - 1:
                raise
            wait = 5 * 2**attempt  # 5s … 80s: the API throttles bursts with 406/429
            print(f"  retry in {wait}s ({url}: {e})", file=sys.stderr)
            time.sleep(wait)
    raise AssertionError("unreachable")


def batched(ids: list[str], endpoint: str) -> list[dict]:
    out = []
    for i in range(0, len(ids), BATCH):
        query = "&".join(f"ids[]={x}" for x in ids[i : i + BATCH])
        out.extend(get(f"{endpoint}?{query}"))
        print(f"  {endpoint}: {min(i + BATCH, len(ids))}/{len(ids)}", end="\r")
    print()
    return out


def trim_player(p: dict) -> dict:
    attrs = p.get("attributes") or {}
    pos = attrs.get("position") or {}
    nats = (p.get("nationalityDetails") or {}).get("nationalities") or {}
    mv = p.get("marketValueDetails") or {}
    return {
        "id": p["id"],
        "slug": (p.get("relativeUrl") or "").split("/")[1] if p.get("relativeUrl") else "",
        "name": p["name"],
        "portrait": (p.get("portraitUrl") or "").split("/")[-1],
        "date_of_birth": (p.get("lifeDates") or {}).get("dateOfBirth"),
        "nationality_ids": [n for n in (nats.get("nationalityId"), nats.get("secondNationalityId")) if n],
        "position": pos.get("shortName"),
        "position_group": attrs.get("positionGroup"),
        "highest_market_value": ((mv.get("highest") or {}).get("value")) or 0,
    }


def trim_transfers(history: dict) -> list[dict]:
    rows = []
    for t in history["history"]["terminated"] + history["history"]["pending"]:
        src, dst, d = t["transferSource"], t["transferDestination"], t["details"]
        if not d["date"]:  # a few old transfers are undated: they cannot be placed in the path
            continue
        rows.append(
            {
                "date": d["date"][:10],
                "from": src["clubId"],
                "from_comp": src["competitionId"],
                "to": dst["clubId"],
                "to_comp": dst["competitionId"],
                "market_value": d["marketValue"]["value"] or 0,
                "fee": (d.get("fee") or {}).get("value") or 0,  # recorded long before market values (~2004)
                "pending": d["isPending"],
            }
        )
    return sorted(rows, key=lambda r: r["date"])


def trim_appearances(perf: dict) -> dict:
    """Games played and minutes per club (as listed, reserve sides separate), from the game log.

    National-team games are skipped. game_seasons lists every season with at least one
    logged game, so build.py can tell "never played for that club" from "no data that far back".
    """
    apps: dict[str, list[int]] = {}
    seasons = set()
    for g in perf["performance"]:
        info = g["gameInformation"]
        if info["isNationalGame"]:
            continue
        seasons.add(info["seasonId"])
        stats = g["statistics"]
        if stats["generalStatistics"]["participationState"] != "played":
            continue
        club = apps.setdefault(g["clubsInformation"]["club"]["clubId"], [0, 0])
        club[0] += 1
        club[1] += stats["playingTimeStatistics"]["playedMinutes"] or 0
    return {"appearances": apps, "game_seasons": sorted(seasons)}


def trim_club(c: dict) -> dict:
    b = c["baseDetails"]
    return {
        "id": c["id"],
        "name": c["name"],
        "short_name": b.get("shortName") or c["name"],  # "PSG", "Man City": used in share texts
        "main_club_id": b["mainClubId"],
        "competition_id": b["primaryCompetitionId"],
    }


def load(name: str) -> dict:
    path = SNAPSHOT / f"{name}.json"
    return {x["id"]: x for x in json.loads(path.read_text())} if path.exists() else {}


def dump(name: str, rows: dict) -> None:
    SNAPSHOT.mkdir(exist_ok=True)
    items = sorted(rows.values(), key=lambda x: int(x["id"]))
    # one record per line: small, greppable diffs between refreshes
    body = ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in items)
    (SNAPSHOT / f"{name}.json").write_text(f"[\n{body}\n]\n")


def is_active(player: dict) -> bool:
    cutoff = f"{date.today().year - INACTIVE_YEARS}"
    return any(t["date"] >= cutoff for t in player.get("transfers", []))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--full", action="store_true", help="refetch every transfer history, even recent ones")
    parser.add_argument("--ids", type=Path, help="file of extra player ids to consider")
    parser.add_argument("--workers", type=int, default=2)
    args = parser.parse_args()

    players = load("players")
    clubs = load("clubs")

    seed = set(players)
    if not seed:
        seed = {p["id"] for p in json.loads((ROOT.parent / "public/players.json").read_text())}
    print(f"{len(seed)} players from the previous snapshot")

    print("Current top-league squads")
    league_clubs = set()
    for comp in TOP_LEAGUES:
        for table in get(f"competition/{comp}/table")["tables"]:
            league_clubs.update(c["clubId"] for c in table["clubs"])
    squad_ids = set()
    for club_id in sorted(league_clubs):
        squad_ids.update(m["playerId"] for m in get(f"club/{club_id}/squad")["squad"])
    print(f"  {len(league_clubs)} clubs, {len(squad_ids)} players, {len(squad_ids - seed)} new")
    extra = set(args.ids.read_text().split()) - seed - squad_ids if args.ids else set()
    if extra:
        print(f"  {len(extra)} extra candidates from {args.ids}")
    ids = sorted(seed | squad_ids | extra, key=int)

    print("Player profiles")
    dropped = 0
    for p in batched(ids, "players"):
        if p["id"] in extra and trim_player(p)["highest_market_value"] < MIN_NEW_PLAYER_VALUE:
            dropped += 1
            continue
        players[p["id"]] = {**players.get(p["id"], {}), **trim_player(p)}
    if dropped:
        print(f"  {dropped} extra candidates below €{MIN_NEW_PLAYER_VALUE:,} skipped")

    recent = (date.today() - timedelta(days=REFETCH_AFTER_DAYS)).isoformat()

    def needs_history(i: str) -> bool:
        p = players[i]
        if args.full or "transfers" not in p:
            return True
        if p.get("fetched", "") >= recent:
            return False
        return is_active(p) or i in squad_ids

    todo = [i for i in ids if i in players and needs_history(i)]
    print(f"Transfer histories: {len(todo)} to fetch, {len(ids) - len(todo)} cached")

    def fetch_history(pid: str) -> tuple[str, list[dict]]:
        return pid, trim_transfers(get(f"transfer/history/player/{pid}"))

    with ThreadPoolExecutor(args.workers) as pool:
        for n, (pid, transfers) in enumerate(pool.map(fetch_history, todo), 1):
            players[pid]["transfers"] = transfers
            players[pid]["fetched"] = date.today().isoformat()
            if n % 100 == 0 or n == len(todo):
                print(f"  {n}/{len(todo)}", end="\r")
                dump("players", players)  # checkpoint so a crash keeps progress
    print()
    dump("players", players)

    def needs_appearances(i: str) -> bool:
        p = players[i]
        if args.full or "appearances" not in p:
            return True
        if p.get("appearances_fetched", "") >= recent:
            return False
        return is_active(p) or i in squad_ids

    todo = [i for i in ids if i in players and needs_appearances(i)]
    print(f"Appearances: {len(todo)} to fetch, {len(ids) - len(todo)} cached")

    def fetch_appearances(pid: str) -> tuple[str, dict]:
        return pid, trim_appearances(get(f"player/{pid}/performance-game"))

    with ThreadPoolExecutor(args.workers) as pool:
        for n, (pid, apps) in enumerate(pool.map(fetch_appearances, todo), 1):
            players[pid].update(apps, appearances_fetched=date.today().isoformat())
            if n % 100 == 0 or n == len(todo):
                print(f"  {n}/{len(todo)}", end="\r")
                dump("players", players)
    print()
    dump("players", players)

    club_ids = {c for p in players.values() for t in p.get("transfers", []) for c in (t["from"], t["to"])} - {"", "0"}
    # Also refetch clubs saved before short_name was kept.
    missing = sorted((club_ids - set(clubs)) | {c for c in clubs if "short_name" not in clubs[c]}, key=int)
    print(f"Clubs: {len(missing)} to fetch")
    for c in batched(missing, "clubs") if missing else []:
        clubs[c["id"]] = trim_club(c)
    # mainClubIds can point to clubs we have not seen yet
    parents = sorted({c["main_club_id"] for c in clubs.values()} - set(clubs) - {"0"}, key=int)
    for c in batched(parents, "clubs") if parents else []:
        clubs[c["id"]] = trim_club(c)
    dump("clubs", clubs)
    print(f"Snapshot: {len(players)} players, {len(clubs)} clubs")


if __name__ == "__main__":
    main()
