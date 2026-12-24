"""Builds countries.json: time zone -> country, and a point on the map for each country.
The source is the public domain tz database that macOS and Linux keep in /usr/share/zoneinfo.
Usage: python3 scripts/build_countries.py"""
import json, re
from pathlib import Path

source = Path('/usr/share/zoneinfo')
# Countries whose first listed zone is a poor place for the dot.
BEST = {'AU': 'Australia/Sydney', 'BR': 'America/Sao_Paulo', 'CA': 'America/Toronto', 'RU': 'Europe/Moscow', 'CL': 'America/Santiago',
        'PT': 'Europe/Lisbon', 'ES': 'Europe/Madrid', 'NZ': 'Pacific/Auckland', 'ID': 'Asia/Jakarta', 'US': 'America/Chicago', 'AQ': 'Antarctica/McMurdo'}

def degrees(text):
    sign, digits = text[0], text[1:]
    whole = len(digits) - (4 if len(digits) > 5 else 2)
    value = int(digits[:whole]) + int(digits[whole:whole + 2]) / 60
    return round(-value if sign == '-' else value, 1)

zones, places = {}, {}
for line in (source / 'zone.tab').read_text().splitlines():
    if line.startswith('#'):
        continue
    code, where, zone = line.split('\t')[:3]
    zones[zone] = code
    if code not in places or BEST.get(code) == zone:
        places[code] = [degrees(part) for part in re.findall(r'[+-]\d+', where)]
# Older names that browsers still report, such as Asia/Calcutta.
links = [line.split()[1:3] for line in (source / 'tzdata.zi').read_text().splitlines() if line.startswith('L ')]
for _ in range(3):
    for target, alias in links:
        if target in zones and '/' in alias and not alias.startswith('Etc/'):
            zones.setdefault(alias, zones[target])
out = Path(__file__).resolve().parent.parent / 'countries.json'
out.write_text(json.dumps({'zones': dict(sorted(zones.items())), 'places': dict(sorted(places.items()))}, separators=(',', ':')))
print(len(zones), 'zones,', len(places), 'countries,', out.stat().st_size, 'bytes')
