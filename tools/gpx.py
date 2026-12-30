"""Haalt per verbinding in data/routes.json een route op bij BRouter (profiel hiking-mountain),
en maakt daaruit:
  gpx/etappes/<van>-<naar>.gpx   een GPX per etappe, in beide richtingen
  gpx/<tocht>.gpx                een GPX per tocht, met de hutten als waypoints en een track per dag
  data/profielen.json            hoogteprofiel per etappe: [[afstand in m, hoogte in m], ...]
Voor standplaatstochten (type "standplaats") ook:
  gpx/dagtochten/<id>.gpx        een GPX per dag
  data/dagtochten.json           afstand, stijgen, dalen en een vereenvoudigde lijn per dag
  profielen.json                 met sleutel dt-<id>
Gebruik: python3 tools/gpx.py  (ruwe BRouter-bestanden worden bewaard in tools/brouter/)"""
import json, math, os, re, time, urllib.parse, urllib.request
from xml.sax.saxutils import escape

os.chdir(os.path.join(os.path.dirname(__file__), '..'))
H = {h['id']: h for h in json.load(open('data/hutten.json'))}
R = json.load(open('data/routes.json'))
T = json.load(open('data/tochten.json'))
os.makedirs('tools/brouter', exist_ok=True); os.makedirs('gpx/etappes', exist_ok=True)

def fetch(a, b, via=None):
    f = f'tools/brouter/{a}-{b}.gpx'
    if not os.path.exists(f):
        ll = via or [(H[a]['lat'], H[a]['lon']), (H[b]['lat'], H[b]['lon'])]
        q = urllib.parse.urlencode({'lonlats': '|'.join(f"{lo},{la}" for la, lo in ll), 'profile': 'hiking-mountain', 'alternativeidx': 0, 'format': 'gpx'})
        for i in range(4):
            try:
                r = urllib.request.urlopen('https://brouter.de/brouter?' + q, timeout=90).read()
                if b'<trkpt' not in r: raise ValueError(r[:200])
                open(f, 'wb').write(r); break
            except Exception as e:
                print('opnieuw', a, b, e); time.sleep(5 * (i + 1))
        time.sleep(1)
    g = open(f).read()
    return [(float(la), float(lo), float(el)) for lo, la, el in re.findall(r'<trkpt lon="([\d.\-]+)" lat="([\d.\-]+)"><ele>([\d.\-]+)</ele>', g)]

def dist(p, q):
    k = math.cos(math.radians((p[0] + q[0]) / 2))
    return 6371000 * math.hypot(math.radians(q[0] - p[0]), math.radians(q[1] - p[1]) * k)

def trk(name, pts):
    return f'<trk><name>{escape(name)}</name><trkseg>' + ''.join(f'<trkpt lat="{la:.6f}" lon="{lo:.6f}"><ele>{el:.0f}</ele></trkpt>' for la, lo, el in pts) + '</trkseg></trk>\n'

def wpt(h):
    return f'<wpt lat="{h["lat"]}" lon="{h["lon"]}"><ele>{h.get("h") or 0}</ele><name>{escape(h["n"])}</name><type>Hut</type></wpt>\n'

def gpx(name, body):
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Glutenvrije huttentochten (route: BRouter, kaartdata OpenStreetMap)" xmlns="http://www.topografix.com/GPX/1/1">\n'
            f'<metadata><name>{escape(name)}</name><desc>Route berekend met BRouter over paden uit OpenStreetMap. Controleer de route zelf voor vertrek.</desc></metadata>\n' + body + '</gpx>\n')

def profiel(pts):
    # ongeveer elke 60 m een punt, hoogte licht gemiddeld
    prof, d, last = [], 0, -1e9
    for i, p in enumerate(pts):
        if i: d += dist(pts[i - 1], p)
        if d - last >= 60 or i == len(pts) - 1:
            w = pts[max(0, i - 2): i + 3]; prof.append([round(d), round(sum(x[2] for x in w) / len(w))]); last = d
    return prof, d

P, tracks = {}, {}
for a, b, m, up, t3 in R:
    pts = fetch(a, b); tracks[(a, b)] = pts
    prof, d = profiel(pts)
    P[f'{a}-{b}'] = prof
    for x, y, q in ((a, b, pts), (b, a, pts[::-1])):
        open(f'gpx/etappes/{x}-{y}.gpx', 'w').write(gpx(f'{H[x]["n"]} - {H[y]["n"]}', wpt(H[x]) + wpt(H[y]) + trk(f'{H[x]["n"]} - {H[y]["n"]}', q)))
    print(f'{a}-{b}: {round(d)} m (site {m}), {len(prof)} profielpunten')

# standplaatstochten: per dag een route over de opgegeven punten
os.makedirs('gpx/dagtochten', exist_ok=True)
DT, dtrk = {}, {}
for t in T:
    if t.get('type') != 'standplaats': continue
    pt = {**{k: {**v, 'id': k} for k, v in t['punten'].items()}, **H}
    for dg in t['dagtochten']:
        ll = [(r[0], r[1]) if isinstance(r, list) else (pt[r]['lat'], pt[r]['lon']) for r in dg['r']]
        pts = fetch('dt', dg['id'], ll); dtrk[dg['id']] = pts
        prof, d = profiel(pts)
        P['dt-' + dg['id']] = prof
        e = [q[1] for q in prof]; up = sum(max(0, y - x) for x, y in zip(e, e[1:])); dn = sum(max(0, x - y) for x, y in zip(e, e[1:]))
        lijn, last = [], None
        for q in pts:
            if last is None or dist(last, q) > 80: lijn.append([round(q[0], 5), round(q[1], 5)]); last = q
        lijn.append([round(pts[-1][0], 5), round(pts[-1][1], 5)])
        DT[dg['id']] = {'m': round(d), 'up': round(up), 'dn': round(dn), 'll': lijn}
        stops = [pt[r] for r in dg['r'] if isinstance(r, str)]
        open(f'gpx/dagtochten/{dg["id"]}.gpx', 'w').write(gpx(dg['n'], ''.join(wpt(h) for h in {h['id']: h for h in stops}.values()) + trk(dg['n'], pts)))
        print(dg['id'], DT[dg['id']]['m'], 'm', DT[dg['id']]['up'], 'op', DT[dg['id']]['dn'], 'af')
json.dump(DT, open('data/dagtochten.json', 'w'), separators=(',', ':'))
json.dump(P, open('data/profielen.json', 'w'), separators=(',', ':'))

for t in T:
    if t.get('type') == 'standplaats':
        body = wpt(H[t['s'][0]]) + ''.join(trk(dg['n'], dtrk[dg['id']]) for dg in t['dagtochten'])
        open(f'gpx/{t["id"]}.gpx', 'w').write(gpx(t['n'], body)); print(t['id'], 'klaar'); continue
    huts = [s for s in t['s'] if isinstance(s, str)]
    body = ''.join(wpt(H[h]) for h in huts)
    for x, y in zip(huts, huts[1:]):
        if (x, y) in tracks: pts = tracks[(x, y)]
        elif (y, x) in tracks: pts = tracks[(y, x)][::-1]
        else: continue
        body += trk(f'{H[x]["n"]} - {H[y]["n"]}', pts)
    open(f'gpx/{t["id"]}.gpx', 'w').write(gpx(t['n'], body))
    print(t['id'], 'klaar')
