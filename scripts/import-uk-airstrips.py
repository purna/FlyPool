#!/usr/bin/env python3
"""Import public UK fixed-wing candidates. No runtime network dependency or Firestore writes."""
import argparse, collections, csv, datetime, hashlib, io, json, math, os, re, sqlite3, subprocess, tempfile
from pathlib import Path
from urllib.parse import quote, urlparse
from urllib.request import Request, urlopen

URL = "https://davidmegginson.github.io/ourairports-data/airports.csv"
REGIONS = {"GB-ENG", "GB-SCT", "GB-WLS", "GB-NIR"}
REQUIRED = {"id","ident","type","name","latitude_deg","longitude_deg","iso_country","iso_region","municipality","scheduled_service"}
MILITARY = re.compile(r"^(?:RAF|RNAS|MOD|HMS|USAF)\b|\bmilitary\s+(?:base|airfield|aerodrome)\b", re.I)

def download():
    req = Request(URL, headers={"User-Agent":"FlyPool-airstrip-importer/1.0"})
    with urlopen(req, timeout=90) as response:
        return response.read()

def get_source(file):
    data = Path(file).read_bytes() if file else download()
    reader = csv.DictReader(io.StringIO(data.decode("utf-8-sig")))
    if not REQUIRED.issubset(reader.fieldnames or []):
        raise ValueError("Unexpected OurAirports CSV schema")
    return data, list(reader)

def norm(text):
    return re.sub(r"[^a-z0-9]", "", re.sub(r"\b(airfield|airport|aerodrome|airstrip)\b","",text.lower()))

def nearby(a,b):
    # Approximate local distances for duplicate screening, not flight navigation.
    dlat=(a[0]-b[0])*111.2
    dlon=(a[1]-b[1])*111.2*math.cos(math.radians((a[0]+b[0])/2))
    return math.hypot(dlat,dlon)

def module_records(root):
    module = (root/"web/src/private-airstrips.mjs").resolve().as_uri()
    catalog = (root/"web/src/catalog.mjs").resolve().as_uri()
    script = f'import {{privateAirstrips}} from {json.dumps(module)}; import {{airports}} from {json.dumps(catalog)}; console.log(JSON.stringify({{documented:privateAirstrips.filter(a=>a.size==="private_airstrip"),catalog:airports}}));'
    return json.loads(subprocess.check_output(["node","--input-type=module","-e",script],text=True))

def code(row):
    for key in ("icao_code","gps_code","ident"):
        value=row.get(key,"").strip().upper()
        if re.fullmatch(r"EG[A-Z]{2}",value): return value
    return "Not listed"

def generate(root, rows, existing, fixture=False):
    codes = {a["icao"] for a in existing["catalog"] + existing["documented"]}
    with (root/"data/caa-aerodromes.csv").open(newline="") as inp:
        codes.update(r["icao"].strip().upper() for r in csv.DictReader(inp))
    reference=[(norm(a["name"]), (a["lat"],a["lon"])) for a in existing["catalog"] + existing["documented"] if isinstance(a.get("lat"),(int,float)) and isinstance(a.get("lon"),(int,float))]
    candidates=[]; audit=collections.Counter(); seen=set()
    for row in rows:
        if row["iso_country"]!="GB": continue
        audit["GB source records"]+=1
        if row["iso_region"] not in REGIONS: audit["unrecognized region"]+=1; continue
        if row["type"] not in {"small_airport","medium_airport"}: audit["not small/medium fixed-wing"]+=1; continue
        if row["scheduled_service"].lower()=="yes": audit["scheduled service"]+=1; continue
        if MILITARY.search(row["name"]): audit["explicit military name"]+=1; continue
        ident=row["ident"].strip(); sid=row["id"].strip()
        if not ident or not sid.isdecimal(): audit["invalid identifier"]+=1; continue
        if code(row)!="Not listed" and code(row) in codes: audit["existing ICAO"]+=1; continue
        try: lat=float(row["latitude_deg"]); lon=float(row["longitude_deg"])
        except ValueError: audit["invalid coordinates"]+=1; continue
        if not (math.isfinite(lat) and math.isfinite(lon) and 49<=lat<=61 and -9<=lon<=3): audit["invalid coordinates"]+=1; continue
        name=row["name"].strip(); normalized=norm(name)
        if not name: audit["missing name"]+=1; continue
        if sid in seen: audit["duplicate source ID"]+=1; continue
        if any(nearby((lat,lon),pos)<=1.0 and normalized==nm for nm,pos in reference): audit["duplicate name and location"]+=1; continue
        # A code may be missing or historical; no status is inferred from it.
        seen.add(sid); reference.append((normalized,(lat,lon)))
        if code(row)!="Not listed": codes.add(code(row))
        town=row["municipality"].strip()
        homepage=row.get("home_link","").strip()
        if urlparse(homepage).scheme!="https" or not urlparse(homepage).netloc: homepage=None
        elevation=row.get("elevation_ft","").strip()
        record={"id":f"OA-{sid}","sourceId":sid,"sourceIdent":ident,"icao":code(row),"referenceIcao":code(row),"name":name,"catalogueName":name,"city":town,"town":town,"region":row["iso_region"],"lat":round(lat,3),"lon":round(lon,3),"elevationFt":int(elevation) if re.fullmatch(r"-?\d+",elevation) else None,
                "access":"Unverified — contact operator; do not assume public access","accessStatus":"unverified","website":homepage,"source":"https://ourairports.com/airports/"+quote(ident,safe="")+"/","size":"airstrip_candidate","sourceType":row["type"],"category":"directory_only","directoryOnly":True,"scheduled":False,"operationallyVerified":False,"commercialApproved":False}
        candidates.append(record)
    candidates.sort(key=lambda a:(a["region"],a["name"].casefold(),a["id"]))
    if not fixture and (audit["GB source records"]<300 or len(candidates)<100):
        raise ValueError("Source appears incomplete; existing database left unchanged")
    return candidates,audit

def write_outputs(root, data, candidates, documented, audit):
    stamp=datetime.datetime.now(datetime.timezone.utc).isoformat()
    docs=[dict(a,accessStatus="documented",commercialApproved=False) for a in documented]
    all_records=docs+candidates
    fields=["id","sourceId","sourceIdent","name","town","region","lat","lon","icao","size","sourceType","elevationFt","accessStatus","access","website","source","operationallyVerified","commercialApproved"]
    data_dir=root/"data"; data_dir.mkdir(exist_ok=True)
    meta={"source":URL,"source_sha256":hashlib.sha256(data).hexdigest(),"imported_at_utc":stamp,"documented":len(docs),"unverified_candidates":len(candidates),"coverage":dict(audit),"by_region":dict(collections.Counter(a["region"] for a in all_records))}
    with tempfile.TemporaryDirectory(dir=data_dir) as tmp:
        tmp=Path(tmp)
        csvpath=tmp/"uk-airstrips.csv"
        with csvpath.open("w",encoding="utf-8",newline="") as f:
            writer=csv.DictWriter(f,fieldnames=fields,extrasaction="ignore");writer.writeheader();writer.writerows(all_records)
        db=tmp/"uk-airstrips.sqlite"
        with sqlite3.connect(db) as con:
            columns=", ".join(f'"{k}" '+("REAL" if k in {"lat","lon"} else "INTEGER" if k in {"elevationFt","operationallyVerified","commercialApproved"} else "TEXT")+(" PRIMARY KEY" if k=="id" else "") for k in fields)
            con.execute(f"CREATE TABLE airstrips ({columns})")
            con.executemany("INSERT INTO airstrips VALUES ("+",".join("?" for _ in fields)+")",[[a.get(k) for k in fields] for a in all_records])
            con.execute("CREATE INDEX airstrips_region ON airstrips(region)")
            con.execute("CREATE INDEX airstrips_status ON airstrips(accessStatus)")
            con.execute("CREATE TABLE import_metadata (key TEXT PRIMARY KEY,value TEXT NOT NULL)")
            con.executemany("INSERT INTO import_metadata VALUES (?,?)",[(k,json.dumps(v)) for k,v in meta.items()])
            assert con.execute("PRAGMA integrity_check").fetchone()[0]=="ok"
        (tmp/"uk-airstrips.json").write_text(json.dumps(all_records,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        (tmp/"uk-airstrips-import.json").write_text(json.dumps(meta,indent=2)+"\n",encoding="utf-8")
        module=tmp/"private-airstrip-candidates.mjs"
        module.write_text("// Generated from OurAirports public-domain data. Access is unverified.\nexport const airstripCandidates = "+json.dumps(candidates,ensure_ascii=False,separators=(",",":"))+";\n",encoding="utf-8")
        for name in ("uk-airstrips.csv","uk-airstrips.sqlite","uk-airstrips.json","uk-airstrips-import.json"): os.replace(tmp/name,data_dir/name)
        os.replace(module,root/"web/src/private-airstrip-candidates.mjs")
    print(json.dumps(meta,indent=2))

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--project",type=Path,default=Path.cwd())
    p.add_argument("--csv",type=Path,help="Local OurAirports airports.csv instead of download")
    p.add_argument("--fixture",action="store_true",help=argparse.SUPPRESS)
    args=p.parse_args(); root=args.project.resolve()
    if not (root/"web/src/private-airstrip-candidates.mjs").is_file(): p.error("Apply the airstrip database patch first")
    data,rows=get_source(args.csv)
    existing=module_records(root)
    candidates,audit=generate(root,rows,existing,args.fixture)
    write_outputs(root,data,candidates,existing["documented"],audit)
if __name__=="__main__": main()
