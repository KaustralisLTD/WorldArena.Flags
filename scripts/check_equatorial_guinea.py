"""Guard the capital change declared by Equatorial Guinea's Decree-Law 1/2026."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NAME = "Ciudad de la Paz"
LOCAL = dict(ru="Сьюдад-де-ла-Пас", en=NAME, es=NAME, uk="Сьюдад-де-ла-Пас", ca=NAME, zh="拉帕斯")


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def single(values):
    value, = values
    return value


def check(root, flags):
    for site in (["web", "capital"] if flags else ["capital"]):
        catalog = read(root / site / "public/data/countries.json")
        assert single(c for c in catalog if c["code"] == "GQ")["capital"] == [NAME], site
    assert read(root / "capital/src/lib/capitalNames.json")["GQ"] == LOCAL
    server = read(root / "ios-capitals/Server/lifecycle-countries.json")
    assert single(c for c in server if c["code"] == "GQ")["capital"] == NAME
    apps = [root / "ios-capitals/World Arena. Capitals"]
    if flags:
        apps.append(root / "World Arena. Flags")
    for app in apps:
        data = app / "Resources"
        game = read(data / "game_countries.json")
        assert single(c for c in game if c["cca3"] == "GNQ")["capital"] == [NAME], app
        rows = (c for part in data.glob("countries_part*.json") for c in read(part))
        row = single(c for c in rows if c["en"]["code"] == "GQ")
        for lang, capital in LOCAL.items():
            assert row[lang]["capital"] == capital, (app, lang)
        photos = data / "capital-photos.json"
        if photos.exists():
            photo = read(photos).get("GNQ")
            assert photo is None or (photo["capital"] == NAME and "Malabo" not in photo["articleURL"])
    print("GQ / GNQ OK", root.name)


if __name__ == "__main__":
    check(ROOT, (ROOT / "web").is_dir())
    if (ROOT / "Capitals.Repository/ios-capitals").is_dir():
        check(ROOT / "Capitals.Repository", False)
