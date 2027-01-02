{
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const STAND = '26 december 2026';
const Z = {A:'Geschoold personeel of gescheiden bereiding', B:'Noemt glutenvrij', E:'Ervaring van wandelaars', C:'Algemeen of onzeker', X:'Beter niet'};
const ZU = {A:'Het personeel is geschoold in koken voor coeliakie, vaak via een coeliakievereniging zoals AIC in Italië, en bereidt glutenvrij eten apart, met eigen producten en werkplekken. In dezelfde keuken wordt ook gewoon met gluten gekookt.', B:'De hut noemt zelf glutenvrij eten. Vooraf melden.', E:'Wandelaars met coeliakie schreven over goede ervaringen.', C:'De hut houdt in het algemeen rekening met dieet, zonder details.', X:'Bij coeliakie minder geschikt volgens de hut zelf of wandelaars.'};
const uur = t => { const m = Math.round(t * 6) * 10; return m < 60 ? `${m} min` : `${Math.floor(m / 60)} u${m % 60 ? ' ' + m % 60 : ''}`; };
const km = m => (m / 1000).toFixed(1).replace('.', ',') + ' km';
const r10 = x => Math.round(x / 10) * 10;
const css = v => { const s = document.createElement('span'); s.style.color = `var(${v})`; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; };
const load = f => fetch(f).then(r => { if (!r.ok) throw Error(f); return r.json(); });
// looptijd volgens DIN 33466: langste deel plus de helft van het kortste
const din = (m, up, dn) => { const a = m / 4000, b = up / 300 + dn / 500; return Math.max(a, b) + Math.min(a, b) / 2; };

const BRIEF = {
 Deutsch: `Guten Tag,

ich möchte am (Datum) bei Ihnen übernachten, mit Halbpension. Ich habe Zöliakie. Das ist keine Unverträglichkeit, sondern eine Autoimmunerkrankung: Ich muss streng glutenfrei essen, auch Spuren von Gluten machen mich krank.

Können Sie für mich Abendessen, Frühstück und wenn möglich ein Lunchpaket glutenfrei zubereiten, getrennt von den anderen Speisen? Wenn das nicht geht, sagen Sie es mir bitte ehrlich. Dann bringe ich selbst etwas mit.

Vielen Dank und viele Grüße
(Name)`,
 Français: `Bonjour,

Je souhaite réserver une nuit en demi-pension pour le (date). J'ai la maladie cœliaque. Ce n'est pas une intolérance mais une maladie auto-immune : je dois manger strictement sans gluten, même des traces me rendent malade.

Pouvez-vous préparer pour moi le dîner, le petit-déjeuner et si possible un pique-nique sans gluten, à part des autres plats ? Si ce n'est pas possible, dites-le-moi franchement. J'apporterai alors mes propres repas.

Merci beaucoup et bien cordialement,
(nom)`,
 Italiano: `Buongiorno,

vorrei prenotare una notte in mezza pensione per il (data). Sono celiaco/a. Non è un'intolleranza ma una malattia autoimmune: devo mangiare rigorosamente senza glutine, anche le tracce mi fanno male.

Potete preparare per me cena, colazione e se possibile un pranzo al sacco senza glutine, separatamente dagli altri piatti? Se non è possibile, ditemelo sinceramente. Porterò io qualcosa.

Grazie mille e cordiali saluti,
(nome)`,
 English: `Hello,

I would like to book one night with half board on (date). I have coeliac disease. It is not an intolerance but an autoimmune disease: I must eat strictly gluten-free, and even traces of gluten make me ill.

Could you prepare dinner, breakfast and if possible a packed lunch gluten-free for me, separately from other food? If that is not possible, please tell me honestly and I will bring my own food.

Many thanks and kind regards,
(name)`
};

Promise.all(['data/hutten.json', 'data/routes.json', 'data/tochten.json', 'data/base.json', 'data/fotos.json', 'data/profielen.json', 'data/verhalen.json', 'data/dagtochten.json'].map(load)).then(([H, R, T, B, F, PR, V, DT]) => {
 const by = Object.fromEntries(H.map(h => [h.id, h]));
 // graaf van looptijden, beide richtingen
 const E = {};
 for (const [a, b, m, up, t3] of R) {
  const dn = Math.max(0, up - ((by[b].h ?? 0) - (by[a].h ?? 0)));
  (E[a] ??= []).push({to: b, m, up, dn, t3, t: din(m, up, dn)});
  (E[b] ??= []).push({to: a, m, up: dn, dn: up, t3, t: din(m, dn, up)});
 }
 const leg = (a, b) => (E[a] || []).find(e => e.to === b);
 const reach = id => {
  const best = {[id]: {t: 0, m: 0, up: 0, dn: 0, t3: 0, via: []}}, q = [id];
  while (q.length) { const c = q.shift(); for (const e of E[c] || []) { const p = best[c], t = p.t + e.t; if (t <= 8 && (!best[e.to] || t < best[e.to].t)) { best[e.to] = {t, m: p.m + e.m, up: p.up + e.up, dn: p.dn + e.dn, t3: p.t3 || e.t3, via: c === id ? [] : [...p.via, c]}; q.push(e.to); } } }
  delete best[id];
  return Object.entries(best).map(([k, v]) => ({id: k, ...v})).filter(x => by[x.id].z !== 'X').sort((a, b) => a.t - b.t);
 };
 const komoot = (ids, z) => { const p = ids.map(i => by[i]), mid = k => (p.reduce((a, h) => a + h[k], 0) / p.length).toFixed(4); return `https://www.komoot.com/plan/@${mid('lat')},${mid('lon')},${z}z?sport=hike` + (p.length > 1 ? p.map((h, i) => `&p[${i}][name]=${encodeURIComponent(h.n)}&p[${i}][loc]=${h.lat},${h.lon}`).join('') : ''); };
 const dot = z => `<span class="dot" style="--c:var(--${z})" aria-hidden="true"></span>`;

 // tochten: etappes uitrekenen
 for (const t of T) {
  t.items = [];
  if (t.type === 'standplaats') {
   // één hut, elke dag een tocht; punten onderweg (parkeerplaats, pas) komen in by met pt: true
   for (const [k, v] of Object.entries(t.punten)) by[k] ??= {...v, id: k, pt: true};
   t.dt = t.dagtochten.map(d => { const x = DT[d.id]; return {...d, m: x.m, up: x.up, dn: x.dn, ll: x.ll, t: din(x.m, x.up, x.dn), t3: !!d.t3}; });
   t.items = [{id: t.s[0]}]; t.huts = [t.s[0]];
   t.km = t.dt.reduce((a, d) => a + d.m, 0); t.up = t.dt.reduce((a, d) => a + d.up, 0); t.uur = t.dt.reduce((a, d) => a + d.t, 0);
   t.top = Math.max(...t.dt.map(d => Math.max(...PR['dt-' + d.id].map(q => q[1])))); t.gaps = 0;
   continue;
  }
  for (const s of t.s) {
   const last = t.items[t.items.length - 1];
   if (typeof s === 'object') { if (last) last.after = {gap: s.gap}; continue; }
   if (last && !last.after) { const e = leg(last.id, s); last.after = e ? {from: last.id, ...e} : {gap: 'Looptijd naar de volgende hut onbekend.'}; }
   t.items.push({id: s});
  }
  t.huts = t.items.map(i => i.id);
  const legs = t.items.map(i => i.after).filter(l => l && !l.gap);
  t.km = legs.reduce((a, l) => a + l.m, 0); t.up = legs.reduce((a, l) => a + l.up, 0); t.uur = legs.reduce((a, l) => a + l.t, 0);
  t.top = Math.max(...t.items.map(i => { const a = by[i.id].h || 0, l = i.after; if (!l || l.gap) return a; const p = PR[`${l.from}-${l.to}`] || PR[`${l.to}-${l.from}`]; return Math.max(a, ...(p ? p.map(q => q[1]) : [])); }));
  t.gaps = t.items.filter(i => i.after?.gap).length;
 }
 const nf = n => Math.round(n).toLocaleString('nl-NL');
 // foto's van Unsplash, met naam van de fotograaf en link naar de foto
 const UTM = '?utm_source=glutenvrije_huttentochten&utm_medium=referral';
 const img = (k, small, eager) => { const f = F[k]; return f ? `<img class="bg" src="img/${k}${small ? '-k' : ''}.jpg" alt="${esc(f.o)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">` : ''; };
 const cred = (k, place = true) => { const f = F[k]; return f ? `<span class="cr">${place ? esc(f.o) + '. ' : ''}Foto: <a href="https://unsplash.com/@${f.a}${UTM}" target="_blank" rel="noopener">${esc(f.n)}</a> / <a href="https://unsplash.com/photos/${f.p}${UTM}" target="_blank" rel="noopener">Unsplash</a></span>` : ''; };
 document.querySelectorAll('[data-foto]').forEach(e => { e.insertAdjacentHTML('afterbegin', img(e.dataset.foto, e.dataset.klein, e.classList.contains('hero'))); (e.querySelector('[data-cr]') || e).insertAdjacentHTML('beforeend', cred(e.dataset.foto)); });
 // polaroid met plaats en fotograaf
 const pol = (k, cap, r = 0, ar = '4/3') => F[k] ? `<figure class="pol" style="--r:${r}deg;--ar:${ar}"><img src="img/${k}-k.jpg" alt="${esc(F[k].o)}" loading="lazy" decoding="async"><figcaption><b>${esc(cap || F[k].o)}</b>${cred(k, false)}</figcaption></figure>` : '';
 document.querySelectorAll('[data-pol]').forEach(e => { e.innerHTML = e.dataset.pol.split(',').map(x => { const [k, c, r] = x.split(':'); return pol(k, c, +r); }).join(''); });
 const svgI = {route: '<path d="M6 19c0-3 3-4 6-4s6-1 6-4-3-4-6-4"/><circle cx="6" cy="19" r="2"/><circle cx="12" cy="7" r="2"/>', kaart: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>', brief: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', praat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8"/>', pijl: '<path d="M5 12h14M13 6l6 6-6 6"/>'};
 const icon = (n, s = 24) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svgI[n]}</svg>`;
 const hs = (c, s = 16, st = 'var(--card)') => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 10 L10 2.5 L18 10 L16 10 L16 18 L4 18 L4 10 Z" fill="${c}" stroke="${st}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
 const chip = (z, c) => `<span class="chip" style="--c:${c || `var(--${z})`}">${hs(c || `var(--${z})`)}${Z[z]}</span>`;
 // kinderlabel
 const KN = {kinderen: ['--kj', 'Met kinderen'], oudere: ['--ko', 'Met oudere kinderen'], niet: ['--kn', 'Niet met kinderen'], uitzoeken: ['--kn', 'Kinderen: nog uitzoeken']};
 const kidI = s => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24"><circle cx="8" cy="4.5" r="2.5"/><path d="M5 9h6l1 7h-2l-.6 6H6.6L6 16H4z"/><circle cx="17" cy="9.5" r="2"/><path d="M14.6 13h4.8l.8 5h-1.6l-.5 4h-2.2l-.5-4H14z"/></svg>`;
 const kidAge = k => k.niv === 'uitzoeken' ? '' : k.niv === 'niet' ? `pas vanaf ${k.v} jaar` : `vanaf ${k.v} jaar`;
 const kidPill = (t, big) => { const k = t.kind; if (!k) return ''; const [c, l] = KN[k.niv]; return `<span class="kid${big ? ' big' : ''}${k.niv === 'uitzoeken' ? ' open' : ''}" style="--k:var(${c});--kk:var(${c}2,var(${c}))">${kidI(big ? 20 : 16)}${l}${kidAge(k) ? ` <i>· ${kidAge(k)}</i>` : ''}</span>`; };
 $('fotos').innerHTML = Object.entries(F).map(([k, f]) => `<li>${esc(f.o)}: <a href="https://unsplash.com/photos/${f.p}${UTM}" target="_blank" rel="noopener">foto</a> van <a href="https://unsplash.com/@${f.a}${UTM}" target="_blank" rel="noopener">${esc(f.n)}</a></li>`).join('');

 // hoogteprofiel: hutten op hun hoogte, ertussen een geschatte top (hoogte + meters stijgen)
 // echt hoogteprofiel per etappe uit de BRouter-route, in looprichting
 const legProf = (a, b) => { if (PR[`${a}-${b}`]) return PR[`${a}-${b}`]; const p = PR[`${b}-${a}`]; if (!p) return null; const L = p[p.length - 1][0]; return p.map(([d, e]) => [L - d, e]).reverse(); };
 const profPts = t => {
  const segs = [[]]; let x = 0;
  if (t.dt) {
   // per dag een stuk profiel; de hut alleen de eerste keer met naam
   let named = new Set();
   t.dt.forEach((d, di) => {
    const p = PR['dt-' + d.id], L = p[p.length - 1][0], stops = d.r.filter(r => typeof r === 'string').map(r => by[r]);
    const a = stops[0], b = stops[stops.length - 1], seg = [];
    const mk = (h, px, leg) => { const o = {x: px, y: h.h || 0, hut: h, leg, nolab: named.has(h.id)}; named.add(h.id); return o; };
    seg.push(mk(a, x, d));
    const pts = p.slice(1, -1).map(([q, e]) => ({x: x + q, y: e}));
    const top = pts.reduce((m, q) => q.y > (m?.y ?? -1) ? q : m, null);
    if (top && top.y > Math.max(a.h || 0, b.h || 0) + 60) { top.peak = true; top.real = true; }
    seg.push(...pts); x += L;
    seg.push(mk(b, x, null));
    segs[di] = seg;
   });
   return {segs, len: x};
  }
  for (const it of t.items) {
   const h = by[it.id], y = h.h || 0;
   segs[segs.length - 1].push({x, y, hut: h, leg: it.after && !it.after.gap ? it.after : null});
   const l = it.after;
   if (!l) continue;
   if (l.gap) { x += 6000; segs.push([]); continue; }
   const p = legProf(l.from, l.to), nxt = by[l.to];
   if (p) {
    const L = p[p.length - 1][0], pts = p.slice(1, -1).map(([d, e]) => ({x: x + d / L * l.m, y: e}));
    const top = pts.reduce((m, q) => q.y > (m?.y ?? -1) ? q : m, null);
    if (top && top.y > Math.max(y, nxt.h || 0) + 60) { top.peak = true; top.real = true; }
    segs[segs.length - 1].push(...pts);
   } else {
    const hb = nxt.h || 0, top = Math.max(y, hb) + Math.max(0, l.up - Math.max(0, hb - y)) / 2;
    if (top > Math.max(y, hb) + 40) segs[segs.length - 1].push({x: x + l.m * .5, y: top, peak: true});
   }
   x += l.m;
  }
  return {segs, len: x};
 };
 // vloeiende lijn door de punten zonder over- of onderschieten (monotone kubische spline)
 const mono = P => {
  const n = P.length; if (n < 2) return n ? `M${P[0].X} ${P[0].Y}` : '';
  const dx = [], m = [], tg = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = P[i + 1].X - P[i].X || 1e-6; m[i] = (P[i + 1].Y - P[i].Y) / dx[i]; }
  tg[0] = m[0]; tg[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) tg[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (!m[i]) { tg[i] = tg[i + 1] = 0; continue; } const a = tg[i] / m[i], b = tg[i + 1] / m[i], s = a * a + b * b; if (s > 9) { const k = 3 / Math.sqrt(s); tg[i] = k * a * m[i]; tg[i + 1] = k * b * m[i]; } }
  const f = v => v.toFixed(1);
  let d = `M${f(P[0].X)} ${f(P[0].Y)}`;
  for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${f(P[i].X + h)} ${f(P[i].Y + tg[i] * h)} ${f(P[i + 1].X - h)} ${f(P[i + 1].Y - tg[i + 1] * h)} ${f(P[i + 1].X)} ${f(P[i + 1].Y)}`; }
  return d;
 };
 const house = (x, y, s, fill) => `<path d="M${x - s} ${y + s * .2}L${x} ${y - s}L${x + s} ${y + s * .2}V${y + s * 1.1}H${x - s}Z" fill="${fill}" stroke="#fff" stroke-width="${s > 7 ? 2.5 : 1.8}" stroke-linejoin="round"/>`;
 let profN = 0;
 const drawProf = (svg, t, mode) => {
  const W = svg.clientWidth || 600, big = mode === 'big', Hh = big ? (W < 600 ? 260 : 320) : 44;
  svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`); svg.setAttribute('height', Hh);
  const {segs, len} = profPts(t), all = segs.flat();
  const lo = Math.min(...all.map(p => p.y)) - (big ? 350 : 120), hi = Math.max(...all.map(p => p.y)) + (big ? 60 : 60);
  const padL = big ? 14 : 2, padR = big ? 62 : 2, top = big ? 64 : 4, bot = big ? 40 : 0;
  const X = x => padL + x / len * (W - padL - padR), Y = y => top + (1 - (y - lo) / (hi - lo)) * (Hh - top - bot);
  const id = 'pf' + (++profN), base = Hh - bot;
  const txt = (x, y, s, a, w, c, sz) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}" font-size="${sz}" font-weight="${w}" font-family="Roboto Condensed, Arial Narrow, sans-serif" fill="${c}" stroke="var(--card)" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${s}</text>`;
  let g = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--pl)" stop-opacity=".16"/><stop offset="1" stop-color="var(--pl)" stop-opacity=".1"/></linearGradient></defs>`;
  if (big) {
   for (let a = Math.ceil(lo / 500) * 500; a < hi; a += 500) { const y = Y(a); if (y > base - 6 || y < top - 20) continue; g += `<line x1="${padL}" x2="${W - padR + 8}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--line)"/><text x="${W - 2}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="var(--mut)" font-size="12" font-family="Roboto Condensed, sans-serif">${nf(a)} m</text>`; }
   g += `<line x1="${padL}" x2="${W - padR + 8}" y1="${base}" y2="${base}" stroke="var(--line)" stroke-width="2"/>`;
  }
  const S = segs.filter(s => s.length).map(s => s.map(p => ({...p, X: X(p.x), Y: Y(p.y)})));
  // verbindingen over gaten
  for (let i = 0; i < S.length - 1; i++) { const a = S[i][S[i].length - 1], b = S[i + 1][0]; g += `<path d="M${a.X.toFixed(1)} ${a.Y.toFixed(1)}L${b.X.toFixed(1)} ${b.Y.toFixed(1)}" stroke="var(--mut)" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round" fill="none"/>`; if (big && b.X - a.X > 70) g += txt((a.X + b.X) / 2, Math.max(a.Y, b.Y) + 24, 'geen hut uit de lijst', 'middle', 700, 'var(--mut)', 13); }
  for (const s of S) {
   const d = mono(s);
   g += `<path d="${d}L${s[s.length - 1].X.toFixed(1)} ${Hh}L${s[0].X.toFixed(1)} ${Hh}Z" fill="url(#${id})"/>`;
      g += `<path d="${d}" fill="none" stroke="${big ? 'var(--ink)' : 'var(--pl)'}" stroke-width="${big ? 2.5 : 2}" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  const huts = S.flat().filter(p => p.hut), many = huts.filter(p => !p.nolab).length > 6 || W < 600;
  const boxes = [], free = b => !boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  const span = (x, a, w) => a === 'start' ? [x, x + w] : a === 'end' ? [x - w, x] : [x - w / 2, x + w / 2];
  if (big) huts.forEach(p => { g += `<line x1="${p.X.toFixed(1)}" x2="${p.X.toFixed(1)}" y1="${(p.Y + 10).toFixed(1)}" y2="${base}" stroke="var(--line)" stroke-width="1.5"/>`; });
  // namen van de hutten: boven het huisje, of eronder als er geen plek is
  if (big) huts.forEach((p, i) => {
   if (p.nolab || (many && p.hut.pt)) return;
   const a = i === 0 ? 'start' : i === huts.length - 1 ? 'end' : 'middle', x = p.X + (a === 'start' ? -8 : a === 'end' ? 8 : 0);
   const name = many && !t.dt ? String(i + 1) : p.hut.n, w = Math.max(name.length * 8.4, many ? 14 : 56), [x0, x1] = span(x, a, w);
   const up = [x0 - 4, p.Y - 50, x1 + 4, p.Y - 12], dn = [x0 - 4, p.Y + 14, x1 + 4, p.Y + 52];
   const b = free(up) || !free(dn) ? up : dn, y = b === up ? p.Y - 34 : p.Y + 30;
   boxes.push(b, [p.X - 10, p.Y - 12, p.X + 10, p.Y + 10]);
   g += txt(x, y, esc(name), a, 700, 'var(--ink)', many ? 14 : 15);
   if (!many && p.hut.h) g += txt(x, y + 16, nf(p.hut.h) + ' m', a, 500, 'var(--mut)', 13);
  });
  if (big) {
   // dagen langs de onderrand, toppen met geschatte hoogte
   let dag = 0;
   S.forEach(s => s.forEach((p, i) => {
    if (!p.hut || !p.leg) return; dag++;
    const nx = s.slice(i + 1).find(q => q.hut); if (!nx) return;
    const mid = (p.X + nx.X) / 2, w = nx.X - p.X;
    if (w > 64) g += txt(mid, base + 17, t.gaps ? uur(p.leg.t) : `Dag ${dag}`, 'middle', 700, 'var(--ink)', 14) + (w > 110 && !t.gaps ? txt(mid, base + 33, uur(p.leg.t), 'middle', 500, 'var(--mut)', 13) : '');
    const pk = s.slice(i + 1, s.indexOf(nx)).find(q => q.peak);
    if (!pk) return;
    const lab = pk.real && w > 70, pb = lab ? [pk.X - 30, pk.Y - 32, pk.X + 30, pk.Y - 4] : [pk.X - 8, pk.Y - 16, pk.X + 8, pk.Y - 4];
    if (!free(pb)) return; boxes.push(pb);
    g += `<path d="M${pk.X.toFixed(1)} ${(pk.Y - 13).toFixed(1)}l5 8h-10z" fill="var(--ink)"/>` + (lab ? txt(pk.X, pk.Y - 18, nf(r10(pk.y)) + ' m', 'middle', 600, 'var(--ink)', 13) : '');
   }));
  }
  if (big) huts.forEach(p => { g += p.hut.pt ? `<circle cx="${p.X.toFixed(1)}" cy="${(p.Y - 1).toFixed(1)}" r="${big ? 5 : 3.5}" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/>` : house(p.X, p.Y - (big ? 3 : 2), big ? 9 : 5.5, `var(--${p.hut.z})`); });
  svg.innerHTML = g;
 };
 const profObs = new ResizeObserver(es => { for (const e of es) { const s = e.target, t = T.find(x => x.id === s.dataset.t); if (t) drawProf(s, t, s.dataset.mode); } });
 const mountProfiles = root => root.querySelectorAll('svg[data-t]').forEach(s => { drawProf(s, T.find(x => x.id === s.dataset.t), s.dataset.mode); profObs.observe(s); });

 const sketch = (t, w = 420, hgt = 300) => {
  if (t.dt) return sketchDT(t, w, hgt);
  const p = t.huts.map(i => by[i]), la = p.map(h => h.lat), lo = p.map(h => h.lon);
  const x0 = Math.min(...lo), x1 = Math.max(...lo), y0 = Math.min(...la), y1 = Math.max(...la);
  const k = Math.cos((y0 + y1) / 2 * Math.PI / 180), sx = (x1 - x0) * k || .01, sy = (y1 - y0) || .01, s = Math.min((w - 60) / sx, (hgt - 50) / sy);
  const X = h => w / 2 + ((h.lon - (x0 + x1) / 2) * k) * s, Y = h => hgt / 2 - (h.lat - (y0 + y1) / 2) * s;
  let d = '';
  t.items.forEach((it, i) => { const h = by[it.id]; d += (i && !t.items[i - 1].after?.gap ? 'L' : 'M') + X(h).toFixed(1) + ' ' + Y(h).toFixed(1); });
  return `<svg viewBox="0 0 ${w} ${hgt}" role="img" aria-label="Schets van de route ${esc(t.n)}, noorden boven"><path d="${d}" fill="none" stroke="var(--redt)" stroke-width="3" stroke-dasharray="8 5" stroke-linecap="round"/>${p.map((h, i) => `<circle cx="${X(h).toFixed(1)}" cy="${Y(h).toFixed(1)}" r="9" fill="var(--${h.z})" stroke="var(--bg)" stroke-width="2"/><text x="${X(h).toFixed(1)}" y="${(Y(h) + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${i + 1}</text>`).join('')}<text x="${w - 12}" y="22" text-anchor="end" font-size="13" fill="var(--mut)">N ↑</text></svg>`;
 };
 // schets van een standplaats: elke dag een eigen lijn rond de hut
 const sketchDT = (t, w, hgt) => {
  const all = t.dt.flatMap(d => d.ll), la = all.map(q => q[0]), lo = all.map(q => q[1]);
  const x0 = Math.min(...lo), x1 = Math.max(...lo), y0 = Math.min(...la), y1 = Math.max(...la);
  const k = Math.cos((y0 + y1) / 2 * Math.PI / 180), s = Math.min((w - 60) / ((x1 - x0) * k || .01), (hgt - 50) / ((y1 - y0) || .01));
  const X = q => w / 2 + ((q[1] - (x0 + x1) / 2) * k) * s, Y = q => hgt / 2 - (q[0] - (y0 + y1) / 2) * s;
  const dash = ['', '8 5', '2 5', '12 4 2 4'];
  const lines = t.dt.map((d, i) => `<path d="${d.ll.map((q, j) => (j ? 'L' : 'M') + X(q).toFixed(1) + ' ' + Y(q).toFixed(1)).join('')}" fill="none" stroke="var(--redt)" stroke-width="3" stroke-dasharray="${dash[i % 4]}" stroke-linecap="round" stroke-linejoin="round" opacity="${i % 2 ? .75 : 1}"/>`).join('');
  const pts = [...new Set(t.dt.flatMap(d => d.r.filter(r => typeof r === 'string')))].map(r => by[r]);
  const lab = (h, i) => { const q = [h.lat, h.lon], x = X(q), y = Y(q); return h.pt ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/><text x="${(x > w * .62 ? x - 9 : x + 9).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${x > w * .62 ? 'end' : 'start'}" font-size="12" fill="var(--ink)">${esc(h.n)}</text>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="var(--${h.z})" stroke="var(--bg)" stroke-width="2"/><text x="${(x > w * .62 ? x - 13 : x + 13).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${x > w * .62 ? 'end' : 'start'}" font-size="13" font-weight="800" fill="var(--ink)">${esc(h.n)}</text>`; };
  return `<svg viewBox="0 0 ${w} ${hgt}" role="img" aria-label="Schets van de dagtochten rond ${esc(by[t.s[0]].n)}, noorden boven">${lines}${pts.filter(h => h.pt).map(lab).join('')}${pts.filter(h => !h.pt).map(lab).join('')}<text x="${w - 12}" y="22" text-anchor="end" font-size="13" fill="var(--mut)">N ↑</text></svg>`;
 };
 const card = t => `<article class="card"><div class="pic">${img(t.foto, true)}<span class="d">${esc(t.dagen)}</span></div><div class="bd"><svg class="mini" data-t="${t.id}" data-mode="small" aria-hidden="true"></svg><h3><a class="cl" href="#tocht-${t.id}">${esc(t.n)}</a></h3><span class="meta">${esc(t.land)}<span class="hz">${t.huts.map(i => hs(`var(--${by[i].z})`, 15)).join('')}</span></span>${kidPill(t)}<p>${esc(t.kort)}</p><p class="st"><span>${t.dt ? 'standplaats' : t.huts.length + ' hutten'}</span><span>${km(t.km)}</span><span>${nf(r10(t.up))} m stijgen</span></p>${cred(t.foto, false)}</div></article>`;
 $('cards').innerHTML = T.map(card).join('');
 $('cards-home').innerHTML = ['rosengarten', 'brenta', 'treviso'].map(i => T.find(t => t.id === i)).filter(Boolean).map(card).join('');
 mountProfiles(document);
 // bergkam uit het hoogteprofiel van een tocht, als overgang tussen vlakken
 const ridge = (tid, fill = 'var(--bg)', h = 90) => { const t = T.find(x => x.id === tid) || T[0], {segs, len} = profPts(t), P = segs.flat().sort((a, b) => a.x - b.x);
  const lo = Math.min(...P.map(q => q.y)) - 200, hi = Math.max(...P.map(q => q.y)) + 50;
  return `<svg class="ridge" aria-hidden="true" viewBox="0 0 1000 100" preserveAspectRatio="none" style="height:${h}px"><path d="M0 100 ${P.filter((q, i) => i % 2 === 0).map(q => `L${(q.x / len * 1000).toFixed(1)} ${((hi - q.y) / (hi - lo) * 100).toFixed(1)}`).join(' ')} L1000 100 Z" fill="${fill}"/></svg>`; };
 const RB = ['tmb', 'lagorai', 'vanoise', 'brenta', 'tmb-noord']; let rb = 0;
 document.querySelectorAll('[data-ridge]').forEach(e => { const tid = e.dataset.ridge === '1' ? RB[rb++ % RB.length] : e.dataset.ridge, fill = e.dataset.fill === 'pine' ? 'var(--pine)' : 'var(--bg)', h = +e.dataset.h || 90;
  if (e.matches('.hero,.ban,.hh')) e.insertAdjacentHTML('beforeend', ridge(tid, fill, h)); else e.innerHTML = ridge(tid, fill, h); });

 // start
 const cnt = k => H.filter(h => h.z === k).length;
 $('arms').innerHTML = [['#tochten', 'Tochten', `${T.length} routes van 2 tot 11 dagen`, `${T.length}`, 'route'], ['#kaart', 'Kaart', `${H.length} hutten in vijf landen`, `${H.length}`, 'kaart'], ['#voorbereiding', 'Meldbrief', 'Je dieet uitgelegd in het Duits, Frans, Italiaans en Engels', '4 talen', 'brief'], ['#ervaringen', 'Ervaring delen', 'Help de volgende wandelaar met wat jij at', '', 'praat']].map(([h, b, s, n, ic]) => `<a class="enamel" href="${h}"><span class="r">${icon(ic, 30)}<span class="n">${n}</span></span><b>${b}</b><span class="s">${s}</span></a>`).join('');
 $('h-lab').textContent = `De Alpen · ${H.length} hutten · ${T.length} tochten`; $('alle-t').firstChild.textContent = `Alle ${T.length} tochten `;
 $('lv').innerHTML = Object.keys(Z).map(k => `<div class="tile"><div class="hs" style="--c:var(--${k}2)"><b>${cnt(k)}</b><span>${cnt(k) === 1 ? 'hut' : 'hutten'}</span></div><b>${Z[k]}</b><span>${ZU[k]}</span></div>`).join('');
 $('stand').textContent = `De bronnen zijn voor het laatst nagekeken op ${STAND}. ${H.length} hutten, waarvan ${cnt('A')} met geschoold personeel of gescheiden bereiding en ${cnt('X')} die we afraden.`;

 // tochtpagina
 const showTocht = id => {
  const t = T.find(x => x.id === id); if (!t) return go('tochten');
  const gpxK = (g, k) => `<div class="cta"><a class="btn sm" href="${g}" download>GPX</a><a class="btn sm" href="${esc(k)}" target="_blank" rel="noopener">Komoot</a></div>`;
  const sign = (d, tm, sub) => `<div class="sign"><span>${esc(d)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="t">${tm}</span></div>`;
  const nums = l => `<p class="nums"><span>${km(l.m)}</span><span>${nf(r10(l.up))} m op</span><span>${nf(r10(l.dn))} m af</span>${l.t3 ? `<span>${t.dt ? 'EE (T3)' : 'T3'}</span>` : ''}</p>`;
  const hutBlk = (h, no) => `<div class="day"><div class="no"><div style="--c:var(--${h.z}2)"><span>${no[0]}</span><b>${no[1]}</b></div></div><div class="hut"><div class="hr"><h3><a href="#hut-${h.id}">${esc(h.n)}</a></h3>${h.h ? `<span class="alt">${nf(h.h)} m</span>` : ''}</div><span class="wh">${esc(h.w)}</span>${chip(h.z)}<p>${esc(h.t)}</p></div></div>`;
  const rail = '<div class="rail" aria-hidden="true"><i></i></div>';
  let dag = 1;
  // haltes voor Komoot: zonder losse coördinaten, heen-en-terug alleen tot het keerpunt
  const dtStops = d => { const r = d.r.filter(x => typeof x === 'string'); return r.length > 2 && r[0] === r[r.length - 1] ? r.slice(0, -1) : r; };
  const dtDest = d => { const r = d.r.filter(x => typeof x === 'string'); return by[d.soort === 'heen' ? r[r.length - 1] : r.length > 2 && r[0] === r[r.length - 1] ? r[Math.floor(r.length / 2)] : r[r.length - 1]].n; };
  const dtWalk = (d, i) => `<div class="walk">${rail}<div class="bd"><div class="dr"><b>Dag ${i + 1}</b>${sign(dtDest(d), uur(d.t))}</div><span class="wh" style="font:500 15px var(--ui);color:var(--mut)">${esc(d.n)}</span>${nums(d)}${V.etappes['dt-' + d.id] ? `<p class="ver">${esc(V.etappes['dt-' + d.id])}</p>` : ''}${gpxK(`gpx/dagtochten/${d.id}.gpx`, komoot(dtStops(d), 13))}</div></div>`;
  const days = t.dt ? (() => { const n = t.dt.length - 1, hv = t.dt.findIndex(d => d.soort === 'heen');
   return t.dt.map((d, i) => dtWalk(d, i) + (i === hv ? hutBlk(by[t.s[0]], [n > 1 ? 'Nachten' : 'Nacht', n > 1 ? `1-${n}` : '1']) : '')).join(''); })() : t.items.map((it, i) => { const h = by[it.id], l = it.after;
   const hut = hutBlk(h, ['Nacht', i + 1]);
   if (!l) return hut;
   if (l.gap) return hut + `<div class="walk gap">${rail}<div class="bd"><p><b>Geen hut uit de lijst.</b> ${esc(l.gap)}</p></div></div>`;
   const vt = V.etappes[`${l.from}-${l.to}`]; ++dag;
   return hut + `<div class="walk">${rail}<div class="bd"><div class="dr">${t.gaps ? '' : `<b>Dag ${dag}</b>`}${sign(by[l.to].n, uur(l.t))}</div>${nums(l)}${vt ? `<p class="ver">${esc(vt)}</p>` : ''}${gpxK(`gpx/etappes/${l.from}-${l.to}.gpx`, komoot([l.from, l.to], 13))}</div></div>`; }).join('');
  const parts = t.deel ? T.filter(x => x.deel === t.deel && x.id !== t.id) : [];
  const lv = Object.keys(Z).map(k => [k, t.huts.filter(i => by[i].z === k).length]).filter(x => x[1]);
  const vh = V.tochten[t.id] || {}, gf = (vh.fotos || []).filter(k => k !== t.foto && F[k]).slice(0, 3);
  const gal = gf.length ? `<section class="w" aria-label="Foto's" style="padding-top:clamp(64px,8vw,110px)"><div class="gal">${gf.map((k, i) => pol(k, F[k].o.split(',')[0], [-2.5, 1.5, -1.5][i], ['4/5', '4/3', '3/2'][i])).join('')}</div></section>` : '';
  // wegwijzer bij de eerste hut: de volgende twee hutten met looptijd
  let post = '';
  if (!t.dt) { const h0 = by[t.items[0].id], sg = []; let tt = 0, via = null;
   for (const it of t.items) { const l = it.after; if (!l || l.gap || sg.length === 2) break; tt += l.t; sg.push(sign(by[l.to].n, uur(tt), via ? `via ${by[via].n}` : '')); via = l.to; }
   if (sg.length) post = `<div class="sp"><div class="post"><div class="pole" aria-hidden="true"></div><div class="arms"><span class="here">${esc(h0.n)}${h0.h ? ` ${nf(h0.h)} m` : ''}</span>${sg.join('')}</div></div></div>`; }
  const P = profPts(t).segs.flat(), pHi = P.reduce((m, q) => q.y > m.y ? q : m, P[0]), pLo = P.reduce((m, q) => q.y < m.y ? q : m, P[0]);
  const k = t.kind, kc = k ? KN[k.niv][0] : '';
  const kid = k ? `<div class="kidbox" style="--k:var(${kc})"><div class="l">${kidI(44)}<h2>Met kinderen?</h2><span class="n">${KN[k.niv][1]}${kidAge(k) ? `<small>${kidAge(k)}</small>` : ''}</span></div><ul>${k.r.map(x => `<li>${hs(`var(${kc})`, 18)}<span>${esc(x)}</span></li>`).join('')}</ul><p class="note">Onze inschatting op vaste punten: de langste dag${k.dag ? ` (hier zo'n ${String(k.dag).replace('.', ',')} uur)` : ''}, de moeilijkheid${k.t ? ` (tot ${k.t})` : ''}, kabels of ladders, en of je kunt inkorten. Niet zelf gelopen. Kinderen verschillen: kijk vooral naar de langste dag.</p></div>` : '';
  $('tocht').innerHTML = `<div class="th hero" style="min-height:clamp(600px,56vw,780px)">${img(t.foto, false, true)}<div class="in"><div class="w hrow"><div class="tx" style="flex:2 1 520px;gap:12px"><nav class="bc" aria-label="Kruimelpad"><a href="#tochten">Tochten</a> / ${esc(t.land)}</nav><h1${t.n.length > 12 ? ' class="lg"' : ''}>${esc(t.n)}</h1><p>${esc(t.kort)}</p>${kidPill(t, true)}</div>${post}<div class="crr">${cred(t.foto)}</div></div></div>${ridge(t.id, 'var(--pine)', 80)}</div>
  <div style="background:var(--pine)"><section class="w facts" aria-label="Kerngetallen"><div><b>${esc(t.dagen.replace(' dagen', ''))}</b><span class="lab">dagen</span></div><div><b>${km(t.km).replace(' km', '')}</b><span class="lab">${t.dt ? 'km in totaal' : 'km tussen de hutten'}</span></div><div><b>${nf(r10(t.up))}</b><span class="lab">meter stijgen</span></div><div><b>${nf(r10(t.top))}</b><span class="lab">m hoogste punt</span></div>
  <div class="wide">${t.dt ? `<b>${t.dt.length - 1} ${t.dt.length - 1 === 1 ? 'nacht' : 'nachten'}</b><span class="lab">in één hut</span>${chip(by[t.s[0]].z, `var(--p${by[t.s[0]].z})`)}` : `<b>${t.huts.length} hutten</b>${lv.map(([z, n]) => `${chip(z, `var(--p${z})`)}<small>${n} ${n === 1 ? 'hut' : 'hutten'}</small>`).join('')}`}</div></section></div>
  <div class="flip">${ridge(t.id, 'var(--pine)', 60)}</div>
  <section class="w" style="padding-top:56px"><div class="sh" style="margin-bottom:24px;align-items:baseline"><h2 style="font-size:clamp(38px,4vw,56px)">Hoogteprofiel</h2><span style="font:500 15px var(--ui);color:var(--mut)">Hoogste punt ${nf(r10(pHi.y))} m${pHi.hut ? ` bij ${esc(pHi.hut.n)}` : ''} · laagste rond ${nf(r10(pLo.y))} m${pLo.hut ? ` bij ${esc(pLo.hut.n)}` : ''}</span></div><div class="pbox"><svg class="prof" data-t="${t.id}" data-mode="big" role="img" aria-label="Hoogteprofiel van ${esc(t.n)}"></svg></div></section>
  ${gal}
  <div class="w tl"><div class="mn"><div class="intro">${(vh.intro || [t.kort]).map(x => `<p>${esc(x)}</p>`).join('')}</div>${kid}
  <div><h2 style="margin-bottom:28px">Dag voor dag</h2>${days}</div>
  ${vh.praktisch ? `<div><h2 style="margin-bottom:20px">Praktisch</h2><div class="prak">${vh.praktisch.map(([a, b]) => `<div><h3>${esc(a)}</h3><p>${esc(b)}</p></div>`).join('')}</div><p class="note" style="margin-top:14px">Nog niet door ons zelf gelopen. De informatie per hut en per etappe komt uit online bronnen, stand ${STAND}. Looptijden zonder pauzes.</p></div>` : ''}
  ${vh.bronnen ? `<div><h2 style="margin-bottom:12px">Bronnen</h2><ul class="fl">${vh.bronnen.map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('')}</ul></div>` : ''}</div>
  <aside><div class="side"><h2>De route</h2>${sketch(t)}</div><div class="lo"><h2>Let op</h2><ul>${t.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <div class="btns"><a class="btn pri" href="#voorbereiding">Meldbrief voor de hutten</a><a class="btn" href="gpx/${t.id}.gpx" download>GPX van de hele tocht</a><a class="btn" href="${esc(komoot(t.huts, 11))}" target="_blank" rel="noopener">Hele route in Komoot</a></div>
  ${parts.length ? `<div><h2 style="font-size:32px;margin-bottom:10px">Meer rond de Mont Blanc</h2><div class="morel">${parts.map(p => `<a href="#tocht-${p.id}"><span>${esc(p.n)}</span><span>${esc(p.dagen)}</span></a>`).join('')}</div></div>` : ''}</aside></div>`;
  mountProfiles($('tocht'));
 };

 // hutpagina
 const showHut = id => {
  const h = by[id]; if (!h) return go('kaart');
  const nb = h.z === 'X' ? [] : reach(id);
  const inT = T.filter(t => t.huts.includes(id));
  let fk = inT[0]?.foto, bd = .5;
  if (!fk) { fk = 'rifugio'; for (const t of T) for (const i of t.huts) { const d = Math.hypot(by[i].lat - h.lat, (by[i].lon - h.lon) * .7); if (d < bd) { bd = d; fk = t.foto; } } }
  $('hut').innerHTML = `<div class="hh" style="--c:var(--${h.z});--c2:var(--${h.z}2)">${img(fk, false, true)}<div class="in"><div class="w hrow"><div class="tx" style="gap:14px"><nav class="bc" aria-label="Kruimelpad"><a href="#kaart">Kaart</a> / ${esc(h.g)}</nav><h1${h.n.length > 14 ? ' style="font-size:clamp(48px,6.4vw,96px)"' : ''}>${esc(h.n)}</h1><span class="badge" style="align-self:flex-start">${hs(`var(--${h.z}2)`, 16, '#fff')}${Z[h.z]}</span><p>${esc(h.w)}${h.h ? `, ${nf(h.h)} m` : ''}</p></div><div class="crr">${cred(fk)}</div></div></div>${ridge(inT[0]?.id || 'tmb')}</div>
  <div class="w pad two"><div><p class="quote">${esc(h.t)}</p><p class="note">${ZU[h.z]}${h.ca ? ' De locatie op de kaart is bij benadering.' : ''}</p>
  <h3 style="margin-top:28px">Waar komt dit vandaan?</h3><ul class="src">${(h.b || [{s: 'Bron', u: h.u, w: h.t}]).map(x => `<li><span class="k">${esc(x.s)}</span>${x.u ? `<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(new URL(x.u).hostname.replace(/^www\./, ''))}</a>` : ''}${x.w ? `<p>${esc(x.w)}</p>` : ''}${x.d ? `<small>Nagekeken op ${esc(x.d)}</small>` : ''}</li>`).join('')}</ul>
  <p class="note">Het niveau baseren we op de sterkste bron hierboven. Weet je iets wat hier niet staat, of is het veranderd? <a href="#ervaringen">Laat het ons weten</a>.</p>
  <p><a href="https://www.openstreetmap.org/?mlat=${h.lat}&mlon=${h.lon}#map=15/${h.lat}/${h.lon}" target="_blank" rel="noopener">OpenStreetMap</a> &middot; <a href="${esc(komoot([id], 14))}" target="_blank" rel="noopener">Komoot</a></p>
  ${inT.length ? `<h3 style="margin-top:28px">Onderdeel van</h3><div class="more">${inT.map(t => `<a href="#tocht-${t.id}"><span>${esc(t.n)}</span><span>${esc(t.dagen)}</span></a>`).join('')}</div>` : ''}
  <div class="cta"><a class="btn" href="#ervaringen">Deel je ervaring met deze hut</a></div></div>
  <div>${h.z === 'X' ? '<h3>Looptijden</h3><p>Voor deze hut tonen we geen looptijden, omdat hij bij coeliakie minder geschikt is.</p>' : `<h2 style="font-size:44px">Lopen naar andere hutten</h2>${nb.length ? `<div class="wk">${nb.map(x => `<a class="sign" href="#hut-${x.id}"><span>${esc(by[x.id].n)}<small>${km(x.m)} • ${nf(r10(x.up))} m op${x.via.length ? ' • via ' + x.via.map(v => esc(by[v].n)).join(' en ') : ''}${x.t3 ? ' • T3' : ''}</small></span><span class="t">${uur(x.t)}</span></a>`).join('')}</div>` : '<p>Geen andere hut uit de lijst op loopafstand.</p>'}`}</div></div>`;
  try { $('e-hut').value = id; } catch (e) {}
 };

 // kaart
 const off = new Set; let sel = null, map = null, mk = {}, hl, base, towns, cv;
 const initMap = () => {
  if (map) return;
  map = L.map('map', {minZoom: 5, maxZoom: 13, zoomControl: false, maxBounds: [[42.5, 3], [49.4, 18]], zoomSnap: .5});
  L.control.zoom({position: 'topright', zoomInTitle: 'Inzoomen', zoomOutTitle: 'Uitzoomen'}).addTo(map);
  map.attributionControl.setPrefix('').addAttribution('Natural Earth, © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, BRouter');
  base = L.layerGroup().addTo(map); hl = L.layerGroup().addTo(map); towns = L.layerGroup().addTo(map); cv = L.canvas({padding: .5});
  const flip = c => typeof c[0] === 'number' ? [c[1], c[0]] : c.map(flip);
  const drawBase = () => { base.clearLayers(); const o = {renderer: cv, interactive: false};
   for (const [k, st] of [['s', {stroke: false, fillColor: css('--land'), fillOpacity: 1}], ['g', {stroke: false, fillColor: css('--ice'), fillOpacity: .9}], ['r', {color: css('--sea'), weight: 2}], ['l', {stroke: false, fillColor: css('--sea'), fillOpacity: 1}], ['b', {color: css('--brd'), weight: 1.6, dashArray: '7 5'}]])
    for (const g of B[k]) (/Line/.test(g.t) ? L.polyline : L.polygon)(flip(g.c), {...o, ...st}).addTo(base); };
  drawBase();
  new MutationObserver(drawBase).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', drawBase);
  const nl = {Milan: 'Milaan', Turin: 'Turijn', Geneva: 'Genève', Venice: 'Venetië', Munich: 'München'};
  const lab = () => { towns.clearLayers(); const z = map.getZoom(); for (const [n, a, o] of B.p) if (z >= 6.5) L.circleMarker([a, o], {radius: 2, stroke: false, fillColor: css('--mut'), fillOpacity: 1, interactive: false}).bindTooltip(esc(nl[n] || n), {permanent: true, direction: 'right', className: 'st', offset: [3, 0]}).addTo(towns); };
  for (const h of H) mk[h.id] = L.marker([h.lat, h.lon], {title: h.n, alt: h.n, keyboard: true}).on('click', () => pick(h.id));
  map.on('zoomend', () => { lab(); paint(); });
  map.fitBounds([[44.1, 5.9], [47.7, 15.3]]); lab(); pick(null, false);
 };
 const paint = () => {
  const nb = sel ? reach(sel).filter(x => x.t <= 5).map(x => x.id) : [], z = map.getZoom();
  for (const h of H) { const m = mk[h.id]; if (off.has(h.z) && h.id !== sel) { m.remove(); continue; }
   const c = h.id === sel ? 'sel' : nb.includes(h.id) ? 'nb' : sel ? 'dim' : '';
   m.setIcon(L.divIcon({className: 'm ' + c, html: `<i style="--c:var(--${h.z})"></i>`, iconSize: [32, 32]})).setZIndexOffset(c === 'sel' ? 900 : c === 'nb' ? 500 : 0);
   m.unbindTooltip(); if (c === 'sel' || c === 'nb' || z >= 9.5) m.bindTooltip(esc(h.n), {permanent: true, direction: 'right', offset: [12, 0], className: 'hn'}); m.addTo(map); }
 };
 const pick = (id, fly = true) => {
  sel = id; $('zoek').value = id || ''; hl.clearLayers();
  if (!id) { $('pan').innerHTML = `<h2>Tochten op de kaart</h2><p>In deze gebieden kun je van hut naar hut lopen.</p><ul class="nb">${T.map(t => `<li><a href="#tocht-${t.id}"><span class="dot" style="--c:var(--red)"></span><b>${esc(t.n)}</b><b>${t.huts.length} hutten</b><small>${t.huts.map(i => esc(by[i].n)).join(', ')}</small></a></li>`).join('')}</ul>`; if (fly) map.fitBounds([[44.1, 5.9], [47.7, 15.3]]); paint(); return; }
  const h = by[id], nb = h.z === 'X' ? [] : reach(id).filter(x => x.t <= 5);
  for (const x of nb) L.polyline([id, ...x.via, x.id].map(i => [by[i].lat, by[i].lon]), {color: css('--red'), weight: 3, interactive: false}).addTo(hl);
  const pts = [[h.lat, h.lon], ...nb.map(x => [by[x.id].lat, by[x.id].lon])];
  if (fly) pts.length > 1 ? map.fitBounds(pts, {padding: [70, 50], maxZoom: 12}) : map.setView(pts[0], 10);
  $('pan').innerHTML = `<h2>${esc(h.n)}</h2><p class="tag">${dot(h.z)}${Z[h.z]}</p><p>${esc(h.w)}${h.h ? `, ${h.h} m` : ''}</p><p>${esc(h.t)}</p><p><a href="#hut-${h.id}">Alles over deze hut</a></p>
  ${h.z === 'X' ? '' : `<h3>Binnen 5 uur lopen</h3>${nb.length ? `<ul class="nb">${nb.map(x => `<li><a href="#hut-${x.id}">${dot(by[x.id].z)}<b>${esc(by[x.id].n)}</b><b>± ${uur(x.t)}</b><small>${km(x.m)}, ${r10(x.up)} m stijgen</small></a></li>`).join('')}</ul>` : '<p>Geen andere hut uit de lijst.</p>'}`}<button type="button" data-back>Terug naar overzicht</button>`;
  $('pan').scrollTop = 0; paint();
 };
 $('pan').addEventListener('click', e => { if (e.target.closest('[data-back]')) pick(null); });
 const G = [...new Set(H.map(h => h.g))];
 $('zoek').insertAdjacentHTML('beforeend', G.map(g => `<optgroup label="${esc(g)}">${H.filter(h => h.g === g).sort((a, b) => a.n.localeCompare(b.n)).map(h => `<option value="${h.id}">${esc(h.n)}</option>`).join('')}</optgroup>`).join(''));
 $('zoek').onchange = e => pick(e.target.value || null); $('alles').onclick = () => pick(null);
 $('fil').innerHTML = Object.entries(Z).map(([k, v]) => `<button class="f" type="button" id="f${k}" aria-pressed="true">${dot(k)}${v} (${cnt(k)})</button>`).join('');
 for (const k in Z) $('f' + k).onclick = e => { const o = off.has(k); o ? off.delete(k) : off.add(k); e.currentTarget.setAttribute('aria-pressed', o); paint(); };
 $('lijst').innerHTML = G.map(g => `<h3>${esc(g)}</h3><table><tbody>${H.filter(h => h.g === g).map(h => `<tr><td style="width:34%"><a href="#hut-${h.id}" class="tag" style="color:var(--ink);font-weight:700">${dot(h.z)}${esc(h.n)}</a></td><td>${esc(h.w)}${h.h ? `, ${h.h} m` : ''}<br>${esc(h.t)}</td></tr>`).join('')}</tbody></table>`).join('');

 // voorbereiding
 const talen = Object.keys(BRIEF); let taal = talen[0];
 const showBrief = () => { $('brief').textContent = BRIEF[taal]; for (const b of $('taal').children) b.setAttribute('aria-selected', b.dataset.t === taal); $('kopie-ok').textContent = ''; };
 $('taal').innerHTML = talen.map(t => `<button type="button" role="tab" data-t="${t}">${t}</button>`).join('');
 $('taal').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { taal = b.dataset.t; showBrief(); } };
 $('kopie').onclick = async () => { try { await navigator.clipboard.writeText(BRIEF[taal]); $('kopie-ok').textContent = 'Gekopieerd.'; } catch (e) { $('kopie-ok').textContent = 'Kopiëren lukte niet. Selecteer de tekst en kopieer hem zelf.'; } };
 showBrief();

 // ervaringen
 $('e-hut').innerHTML = '<option value="">Kies een hut</option>' + G.map(g => `<optgroup label="${esc(g)}">${H.filter(h => h.g === g).sort((a, b) => a.n.localeCompare(b.n)).map(h => `<option value="${h.id}">${esc(h.n)}</option>`).join('')}</optgroup>`).join('') + '<option value="ander">Een hut die er niet bij staat</option>';
 $('erv').onsubmit = e => {
  e.preventDefault();
  const hut = by[$('e-hut').value]?.n || $('e-ander').value || 'onbekende hut';
  const txt = `Ervaring met ${hut}\nWanneer: ${$('e-datum').value || 'niet ingevuld'}\nOordeel: ${$('e-oordeel').value}\n\n${$('e-tekst').value}\n\n${$('e-naam').value ? 'Naam: ' + $('e-naam').value : ''}`.trim();
  $('erv-uit').innerHTML = `<h3>Je bericht staat klaar</h3><p>Kopieer het en stuur het naar ons. Het contactadres volgt zodra de site live gaat.</p><div class="letter" id="erv-txt"></div><div class="cta"><button class="pri" type="button" id="erv-kopie">Kopieer bericht</button><span class="note" id="erv-ok" aria-live="polite"></span></div>`;
  $('erv-txt').textContent = txt;
  $('erv-kopie').onclick = async () => { try { await navigator.clipboard.writeText(txt); $('erv-ok').textContent = 'Gekopieerd.'; } catch (e2) { $('erv-ok').textContent = 'Kopiëren lukte niet. Selecteer de tekst en kopieer hem zelf.'; } };
 };

 // routering op de hash
 function go(v) { location.hash = v; }
 const route = () => {
  const h = location.hash.slice(1) || 'start';
  let v = h, arg = null;
  if (h.startsWith('tocht-')) { v = 'tocht'; arg = h.slice(6); }
  else if (h.startsWith('hut-')) { v = 'hut'; arg = h.slice(4); }
  if (!$('v-' + v)) v = 'start';
  for (const s of document.querySelectorAll('section.v')) s.classList.toggle('on', s.id === 'v-' + v);
  document.body.classList.toggle('ov', v !== 'kaart');
  const nav = v === 'tocht' ? 'tochten' : v === 'hut' ? 'kaart' : v;
  for (const a of document.querySelectorAll('nav.mn a')) a.removeAttribute('aria-current');
  for (const a of document.querySelectorAll('nav.mn a')) if (a.getAttribute('href') === '#' + nav) a.setAttribute('aria-current', 'page');
  if (v === 'tocht') showTocht(arg);
  if (v === 'hut') showHut(arg);
  if (v === 'kaart') { initMap(); setTimeout(() => map.invalidateSize(), 0); }
  if (v !== 'ervaringen') scrollTo(0, 0);
 };
 addEventListener('hashchange', route); route();
}).catch(e => { document.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="w pad">De gegevens konden niet laden. Ververs de pagina om het opnieuw te proberen.</p>'); console.error(e); });
}
