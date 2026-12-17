"""Import vetted Catalog.csv files from StudySpark ZIP exports. No PDF bodies are stored."""
import csv
import io
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit
from zipfile import ZipFile

hosts = {
    '237exams.com', 'archive.org', 'cameroongcerevision.com', 'camgceb.org', 'cnamsmd.com',
    'edumedia-depot.gei.de', 'estudyuniverse.com', 'files.minesec.gov.cm', 'minesec.schoolfaqs.net',
    'pmt.physicsandmathstutor.com', 'prepclasscom.wordpress.com', 'raw.githubusercontent.com',
    'resources.saylor.org', 'sat-educationonline.com', 'shortstoryamerica.com',
    'www.cameroongcerevision.com', 'www.minesec.gov.cm', 'www.siyavula.com',
}
rows = {}
backup_candidates = set()
urls = set()
for filename in sys.argv[1:]:
    with ZipFile(filename) as archive, archive.open("Catalog.csv") as stream:
        for item in csv.DictReader(io.TextIOWrapper(stream, encoding="utf-8-sig")):
            url = item["Original PDF URL"]
            parsed = urlsplit(url)
            if (parsed.scheme != "https" or parsed.netloc.lower() not in hosts
                    or parsed.fragment or url in urls
                    or (parsed.query and parsed.netloc not in {"files.minesec.gov.cm", "sat-educationonline.com"})):
                raise ValueError(f"Check source for {item['Title']}")
            digest = item["SHA256"]
            if not re.fullmatch("[0-9a-f]{64}", digest) or digest[:10] in rows:
                raise ValueError("Duplicate or invalid PDF identity")
            path = item["Local file"]
            level = int(path[:2])-1
            size = archive.getinfo(path).file_size
            if not (0 <= level <= 7 and size == int(item["Bytes"]) and 0 < size <= 50_000_000):
                raise ValueError(path)
            urls.add(url)
            rows[digest[:10]] = [digest, item['Title'], level, item['Subject'], item['Resource type'],
                item['Year from source'], int(item['Pages']), size, item['Source'], url]
    with ZipFile(filename) as archive:
        if "Duplicate-sources.csv" in archive.namelist():
            with archive.open("Duplicate-sources.csv") as stream:
                for entry in csv.DictReader(io.TextIOWrapper(stream, encoding="utf-8-sig")):
                    if entry["Reason"] == "identical bytes":
                        backup_candidates.add((entry["Retained file ID"], entry["Retained URL"],
                                               entry["Duplicate URL"]))
if not rows:
    sys.exit("Pass the reviewed StudySpark ZIP archives as arguments")
# Several archives carry the same report. Offer one alternative per work,
# preferring another publisher when the source owns multiple copies.
backups = {}
for key, original, other in sorted(backup_candidates):
    if key not in rows:
        continue
    parsed = urlsplit(other)
    if (rows[key][-1] != original or other in urls or parsed.scheme != "https"
            or parsed.netloc not in hosts | {"prepclasscom.files.wordpress.com"}
            or parsed.query or parsed.fragment):
        raise ValueError(f"Check backup for {key}")
    if key not in backups or parsed.hostname != urlsplit(original).hostname:
        backups[key] = other
target = Path("src/lib/gce/catalog.ndjson")
target.write_text("".join(json.dumps(rows[k], ensure_ascii=False, separators=(',', ':'))+'\n'
                          for k in sorted(rows)), encoding="utf8")
target.with_name("backups.json").write_text(
    json.dumps(backups, indent=2, ensure_ascii=False, sort_keys=True) + "\n", encoding="utf8")
print(len(rows), 'unique resources and', len(backups), 'backup links')
