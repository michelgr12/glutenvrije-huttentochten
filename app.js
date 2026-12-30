{
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const STAND = '26 december 2026';
const Z = {A:'AIC of geschoold personeel', B:'Noemt glutenvrij', E:'Ervaring van wandelaars', C:'Algemeen of onzeker', X:'Beter niet'};
const ZU = {A:'Werkt met de Italiaanse coeliakievereniging AIC of heeft geschoold personeel.', B:'De hut noemt zelf glutenvrij eten. Vooraf melden.', E:'Wandelaars met coeliakie schreven over goede ervaringen.', C:'De hut houdt in het algemeen rekening met dieet, zonder details.', X:'Bij coeliakie minder geschikt volgens de hut zelf of wandelaars.'};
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

Promise.all(['data/hutten.json', 'data/routes.json', 'data/tochten.json', 'data/base.json'].map(load)).then(([H, R, T, B]) => {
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
  t.legs = []; let prev = null;
  for (const s of t.s) {
   if (typeof s === 'object') { t.legs.push({gap: s.gap}); prev = null; continue; }
   if (prev) { const e = leg(prev, s); t.legs.push(e ? {from: prev, to: s, ...e} : {gap: 'Looptijd onbekend.'}); }
   prev = s;
  }
  t.huts = t.s.filter(s => typeof s === 'string');
  t.km = t.legs.reduce((a, l) => a + (l.m || 0), 0); t.up = t.legs.reduce((a, l) => a + (l.up || 0), 0);
 }
 const sketch = (t, w = 320, hgt = 120) => {
  const p = t.huts.map(i => by[i]), la = p.map(h => h.lat), lo = p.map(h => h.lon);
  const x0 = Math.min(...lo), x1 = Math.max(...lo), y0 = Math.min(...la), y1 = Math.max(...la);
  const k = Math.cos((y0 + y1) / 2 * Math.PI / 180), sx = (x1 - x0) * k || .01, sy = (y1 - y0) || .01, s = Math.min((w - 40) / sx, (hgt - 30) / sy);
  const X = h => w / 2 + ((h.lon - (x0 + x1) / 2) * k) * s, Y = h => hgt / 2 - (h.lat - (y0 + y1) / 2) * s;
  let d = '', open = false, last = null;
  for (const s2 of t.s) { if (typeof s2 === 'object') { open = false; continue; } const h = by[s2]; d += (open ? 'L' : 'M') + X(h).toFixed(1) + ' ' + Y(h).toFixed(1); open = true; last = h; }
  return `<svg viewBox="0 0 ${w} ${hgt}" role="img" aria-label="Schets van de route ${esc(t.n)}"><path d="${d}" fill="none" style="stroke:var(--red)" stroke-width="3" stroke-dasharray="8 5" stroke-linecap="round"/>${p.map(h => `<circle cx="${X(h).toFixed(1)}" cy="${Y(h).toFixed(1)}" r="6" style="fill:var(--${h.z});stroke:var(--bg)" stroke-width="2"/>`).join('')}</svg>`;
 };
 const card = t => `<a class="card" href="#tocht-${t.id}">${sketch(t)}<h3>${esc(t.n)}</h3><span class="meta">${esc(t.land)} · ${esc(t.dagen)} · ${t.huts.length} hutten</span><span>${esc(t.kort)}</span></a>`;
 $('cards').innerHTML = T.map(card).join('');
 $('cards-home').innerHTML = T.slice(0, 3).map(card).join('');

 // start
 const cnt = k => H.filter(h => h.z === k).length;
 $('figs').innerHTML = [[H.length, 'hutten in vijf landen'], [T.length, 'uitgewerkte tochten'], [cnt('A'), 'hutten werken met AIC of geschoold personeel'], [STAND.replace(' 2026', ''), 'laatste controle van de bronnen']].map(([b, s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('');
 const mx = Math.max(...Object.keys(Z).map(cnt));
 $('lv').innerHTML = Object.keys(Z).map(k => `<div><span class="tag">${dot(k)}<b style="color:var(--ink)">${Z[k]}</b></span><span class="bar" style="--c:var(--${k});width:${cnt(k) / mx * 100}%"></span><small>${cnt(k)} hutten</small></div><small style="margin:-4px 0 8px;display:block">${ZU[k]}</small>`).join('');
 $('stand').textContent = `De bronnen zijn voor het laatst nagekeken op ${STAND}. ${H.length} hutten, waarvan ${cnt('A')} met AIC of geschoold personeel en ${cnt('X')} die we afraden.`;

 // tochtpagina
 const showTocht = id => {
  const t = T.find(x => x.id === id); if (!t) return go('tochten');
  const hutLi = i => { const h = by[i]; return `<li><span class="rail">${dot(h.z)}</span><div class="body"><a href="#hut-${h.id}"><b>${esc(h.n)}</b></a>${h.h ? `, ${h.h} m` : ''}<br><span class="tag">${Z[h.z]}</span><br>${esc(h.t)}`; };
  const items = [];
  for (const s of t.s) {
   const last = items[items.length - 1];
   if (typeof s === 'object') { if (last) last.after = {gap: s.gap}; continue; }
   if (last && !last.after) { const e = leg(last.id, s); last.after = e ? {from: last.id, to: s, ...e} : {gap: 'Looptijd naar de volgende hut onbekend.'}; }
   items.push({id: s});
  }
  const legTxt = l => l.gap ? esc(l.gap) : `Naar de volgende hut: ± ${uur(l.t)}, ${km(l.m)}, ${r10(l.up)} m stijgen, ${r10(l.dn)} m dalen${l.t3 ? '. Veeleisend bergpad (T3)' : ''}. <a href="${esc(komoot([l.from, l.to], 13))}" target="_blank" rel="noopener">Bekijk in Komoot</a>`;
  const html = items.map(it => hutLi(it.id).replace('<li>', `<li${it.after?.gap ? ' class="gap"' : ''}>`) + (it.after ? `<span class="leg">${legTxt(it.after)}</span>` : '') + '</div></li>').join('');
  $('tocht').innerHTML = `<p><a href="#tochten">Alle tochten</a></p><h1>${esc(t.n)}</h1><p class="note">${esc(t.land)} · ${esc(t.dagen)} · ${esc(t.niveau)}</p>
  <div class="two"><div><p>${esc(t.kort)}</p><p><b>${t.huts.length} hutten</b>, samen ${km(t.km)} en ${r10(t.up).toLocaleString('nl-NL')} m stijgen tussen de hutten uit de lijst.</p><ol class="steps">${html}</ol></div>
  <div><div class="sketch">${sketch(t, 420, 300)}</div><h3>Let op</h3><ul class="check">${t.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="note">Nog niet door ons zelf gelopen. De informatie per hut komt uit online bronnen, stand ${STAND}.</p><div class="cta"><a href="${esc(komoot(t.huts, 11))}" target="_blank" rel="noopener">Hele route in Komoot</a><a href="#voorbereiding">Meldbrief voor de hutten</a></div></div></div>`;
 };

 // hutpagina
 const showHut = id => {
  const h = by[id]; if (!h) return go('kaart');
  const nb = h.z === 'X' ? [] : reach(id);
  const inT = T.filter(t => t.huts.includes(id));
  $('hut').innerHTML = `<p><a href="#kaart">Terug naar de kaart</a></p><h1>${esc(h.n)}</h1><p class="tag">${dot(h.z)}${Z[h.z]}</p>
  <div class="two"><div><p>${esc(h.w)}${h.h ? `, ${h.h} m` : ''}. ${esc(h.g)}.</p><p style="font-size:19px">${esc(h.t)}</p><p class="note">${ZU[h.z]}${h.ca ? ' De locatie op de kaart is bij benadering.' : ''}</p>
  <p><a href="${esc(h.u)}" target="_blank" rel="noopener">Bron</a> · <a href="https://www.openstreetmap.org/?mlat=${h.lat}&mlon=${h.lon}#map=15/${h.lat}/${h.lon}" target="_blank" rel="noopener">OpenStreetMap</a> · <a href="${esc(komoot([id], 14))}" target="_blank" rel="noopener">Komoot</a></p>
  ${inT.length ? `<h3>Onderdeel van</h3><p>${inT.map(t => `<a href="#tocht-${t.id}">${esc(t.n)}</a>`).join(', ')}</p>` : ''}
  <div class="cta"><a href="#ervaringen">Deel je ervaring met deze hut</a></div></div>
  <div>${h.z === 'X' ? '<h3>Looptijden</h3><p>Voor deze hut tonen we geen looptijden, omdat hij bij coeliakie minder geschikt is.</p>' : `<h3>Andere hutten binnen 8 uur</h3>${nb.length ? `<ul class="nb">${nb.map(x => `<li><a href="#hut-${x.id}">${dot(by[x.id].z)}<b>${esc(by[x.id].n)}</b><b>± ${uur(x.t)}</b><small>${km(x.m)}, ${r10(x.up)} m stijgen, ${r10(x.dn)} m dalen${x.via.length ? '. Via ' + x.via.map(v => esc(by[v].n)).join(' en ') : ''}${x.t3 ? '. Veeleisend bergpad (T3)' : ''}</small></a></li>`).join('')}</ul>` : '<p>Geen andere hut uit de lijst op loopafstand.</p>'}`}</div></div>`;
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
  const nav = v === 'tocht' ? 'tochten' : v === 'hut' ? 'kaart' : v;
  for (const a of document.querySelectorAll('nav a')) a.removeAttribute('aria-current');
  for (const a of document.querySelectorAll('nav a')) if (a.getAttribute('href') === '#' + nav) a.setAttribute('aria-current', 'page');
  if (v === 'tocht') showTocht(arg);
  if (v === 'hut') showHut(arg);
  if (v === 'kaart') { initMap(); setTimeout(() => map.invalidateSize(), 0); }
  if (v !== 'ervaringen') scrollTo(0, 0);
 };
 addEventListener('hashchange', route); route();
}).catch(e => { document.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="w pad">De gegevens konden niet laden. Ververs de pagina om het opnieuw te proberen.</p>'); console.error(e); });
}
