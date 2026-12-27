#!/usr/bin/env python3
"""Join the existing directory to public OurAirports airport and runway reference data."""
import argparse, collections, csv, datetime, hashlib, json, math, re, subprocess, tempfile
from pathlib import Path
from urllib.parse import quote, urlparse

BASE = "https://davidmegginson.github.io/ourairports-data/"

def read_source(path, name, required):
    if path is None:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / name
            subprocess.run(["curl", "--fail", "--location", "--retry", "2", "--max-time", "120", BASE+name, "-o", str(path)], check=True)
            return read_source(path, name, required)
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        if not required.issubset(reader.fieldnames or []):
            raise ValueError(f"Unexpected {name} columns")
        rows = list(reader)
    return rows, hashlib.sha256(path.read_bytes()).hexdigest()

def integer(value):
    try: return int(value)
    except (ValueError, TypeError): return None

def positive(value):
    n = integer(value)
    return n if n is not None and n > 0 else None

def safe_link(value):
    u = urlparse(value or "")
    return value if u.scheme == "https" and u.hostname and not u.username and not u.password else None

def norm(value):
    return re.sub(r"[^a-z0-9]", "", re.sub(r"\b(airport|airfield|aerodrome|airstrip)\b", "", value.lower()))

def km(a, b):
    try:
        lat, lon = float(b["latitude_deg"]), float(b["longitude_deg"])
        return math.hypot((a["lat"]-lat)*111.2, (a["lon"]-lon)*111.2*math.cos(math.radians(lat)))
    except (ValueError, TypeError): return math.inf

def match(a, rows, by_id):
    if a["id"].startswith("OA-"):
        r = by_id.get(a.get("sourceId") or a["id"][3:])
        if r and r["iso_region"] == a["region"] and km(a,r) <= 3:
            return r, "source-id"
        return None, None
    candidates = [r for r in rows if r["iso_region"] == a["region"] and km(a,r) <= 3]
    code = a.get("icao")
    if code and re.fullmatch(r"EG[A-Z]{2}",code):
        hits = [r for r in candidates if code in (r.get("icao_code"),r.get("gps_code"),r["ident"])]
        if len(hits) == 1: return hits[0], "icao-and-location"
    hits = [r for r in candidates if norm(a["name"]) == norm(r["name"])]
    if len(hits) == 1: return hits[0], "name-and-location"
    return None, None

def runway(row):
    def flag(v):
        return True if v=="1" else False if v=="0" else None
    return {"lengthFt":positive(row["length_ft"]), "widthFt":positive(row["width_ft"]),
            "surface":row["surface"].strip()[:80] or None, "lighted":flag(row["lighted"]),
            "listedClosed":flag(row["closed"])}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--project",type=Path,default=Path.cwd())
    p.add_argument("--airports",type=Path)
    p.add_argument("--runways",type=Path)
    args=p.parse_args()
    root=args.project.resolve()
    directory=json.loads((root/"data/uk-airstrips.json").read_text())
    original=json.loads((root/"data/uk-airstrips-import.json").read_text())
    if len(directory)!=original["documented"]+original["unverified_candidates"] or len(directory)<100:
        raise ValueError("Missing or incomplete directory")
    airports, a_hash=read_source(args.airports,"airports.csv",{"id","ident","name","type","iso_country","iso_region","latitude_deg","longitude_deg","elevation_ft","municipality","home_link","wikipedia_link"})
    runways, r_hash=read_source(args.runways,"runways.csv",{"id","airport_ref","length_ft","width_ft","surface","lighted","closed","le_ident","he_ident"})
    gb=[r for r in airports if r["iso_country"]=="GB" and r["type"] in {"small_airport","medium_airport"}]
    if len(gb)<300 or len(runways)<10000:
        raise ValueError("Source appears incomplete; previous enrichment left unchanged")
    by_id={r["id"]:r for r in gb}
    by_runway=collections.defaultdict(list)
    for r in runways:
        if r["airport_ref"] not in by_id: continue
        # Explicitly labelled helicopter pads are not fixed-wing runway records.
        if any(re.fullmatch(r"H\d*",r[k].strip(),re.I) for k in ("le_ident","he_ident")): continue
        by_runway[r["airport_ref"]].append(runway(r))
    details={}
    for a in directory:
        r,method=match(a,gb,by_id)
        if r is None:
            details[a["id"]]={"matchMethod":None,"runways":[]}
            continue
        details[a["id"]]={"matchMethod":method,"sourceId":r["id"],"sourceUrl":"https://ourairports.com/airports/"+quote(r["ident"],safe="")+"/",
            "municipality":r["municipality"].strip() or None,"elevationFt":integer(r["elevation_ft"]),
            "localCode":r.get("local_code","").strip() or None,"website":safe_link(r["home_link"]),
            "wiki":safe_link(r["wikipedia_link"]),"runways":by_runway[r["id"]]}
    matched=sum(bool(d["matchMethod"]) for d in details.values())
    if matched < len(directory)*0.90: raise ValueError("Too few source matches; previous enrichment left unchanged")
    meta={"generatedAt":datetime.datetime.now(datetime.timezone.utc).isoformat(),
          "airportsSource":BASE+"airports.csv","runwaysSource":BASE+"runways.csv",
          "airportsSha256":a_hash,"runwaysSha256":r_hash,"directorySourceSha256":original["source_sha256"],
          "recordCount":len(details),"matched":matched,"withRunways":sum(bool(d["runways"]) for d in details.values()),
          "withRunwayLength":sum(any(r["lengthFt"] for r in d["runways"]) for d in details.values()),
          "withSurface":sum(any(r["surface"] for r in d["runways"]) for d in details.values()),
          "withWebsite":sum(bool(d.get("website")) for d in details.values()),
          "withWikipedia":sum(bool(d.get("wiki")) for d in details.values()),
          "withElevation":sum(d.get("elevationFt") is not None for d in details.values())}
    path=root/"web/src/airstrip-details-data.mjs"
    with tempfile.NamedTemporaryFile(mode="w",encoding="utf-8",dir=path.parent,delete=False) as f:
        f.write("// Generated reference data; not for flight planning or permission decisions.\n")
        f.write("export const airstripDetailsMetadata = "+json.dumps(meta,ensure_ascii=False)+";\n")
        f.write("export const airstripDetails = {\n")
        for key,value in sorted(details.items()): f.write(json.dumps(key)+":"+json.dumps(value,ensure_ascii=False,separators=(",",":"))+",\n")
        f.write("};\n")
        tmp=Path(f.name)
    tmp.replace(path)
    print(json.dumps(meta,indent=2))

if __name__=="__main__": main()
