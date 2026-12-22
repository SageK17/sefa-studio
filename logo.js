// Logomaker: naam -> voorstellen in echte lettertypes -> verfijnen -> PNG, SVG of meteen op kleding
const OPZET = { recht: 'Recht', stapel: 'Gestapeld', boog: 'Boog', rond: 'Rond embleem', kader: 'In kader', streep: 'Met strepen' };
const NLOGO = () => ({ naam: STAAT.merk || '', sub: '', font: 'Anton', subfont: 'Archivo Breed', opzet: 'recht', kleur: '#17181a', spatie: 0, boog: 90, rand: 0, randkleur: '#ffffff', symbool: null, plek: 'boven', hoofd: true });
function logoLagen(c) { // alles rond (0,0), hoofdtekst 100 hoog
  const t = s => (c.hoofd ? s.toUpperCase() : s).trim(), naam = t(c.naam) || 'NAAM', sub = t(c.sub), uit = [], k = c.kleur, basis = { soort: 'tekst', rot: 0, dekking: 1, regel: .95, boog: 0, spatie: 0, kleur: k };
  const tekst = (s, o) => ({ ...basis, tekst: s, x: 0, y: 0, font: c.font, grootte: 100, rand: c.rand, randkleur: c.randkleur, ...o });
  const breedte = l => maat(l)[0], sym = (h, x, y) => c.symbool && uit.push({ soort: 'beeld', beeld: c.symbool.beeld, h, w: h * c.symbool.w / c.symbool.h, x, y, rot: 0, dekking: 1, inkt: k });
  if (c.opzet === 'rond') { // twee bogen om hetzelfde middelpunt
    const proef = tekst(naam, { spatie: c.spatie + 6 }), g = 100, meet = (l, max) => { const m = boogMaat({ ...l, boog: 1 }); return m.tot > max ? max / m.tot : 1; };
    const r = Math.max(190, Math.min(300, boogMaat({ ...proef, boog: 1 }).tot / 3.4)), f = meet(proef, r * 3.5), a = { ...proef, grootte: g * f, spatie: proef.spatie * f }; a.boog = boogMaat({ ...a, boog: 1 }).tot / r * 180 / Math.PI; let h = maat(a)[1]; a.y = h / 2 - .88 * a.grootte - r; uit.push(a);
    if (sub) { const b0 = tekst(sub, { grootte: 100 * f * .62, spatie: 8 }), r2 = r + 100 * f * .69, ff = meet(b0, r2 * 2), b = { ...b0, grootte: b0.grootte * ff, spatie: 8 * ff }; b.boog = -boogMaat({ ...b, boog: 1 }).tot / r2 * 180 / Math.PI; h = maat(b)[1]; b.y = -(h / 2 - r2 - .1 * b.grootte); uit.push(b); }
    for (const [d, w] of [[r + 100 * f * .76 + 26, 9], [r - 24, 5]]) uit.push({ soort: 'vorm', vorm: 'cirkel', x: 0, y: 0, w: d * 2, h: d * 2, open: w, kleur: k, rot: 0, dekking: 1 });
    if (c.symbool) { const m = (r - 24) * 1.15, v = c.symbool.w / c.symbool.h; sym(v > 1 ? m / v : m, 0, 0); } else uit.push({ soort: 'vorm', vorm: 'ster', x: 0, y: 0, w: r * .8, h: r * .8, kleur: k, rot: 0, dekking: 1 }); return uit; }
  const woord = c.opzet === 'stapel' ? naam.split(/\s+/) : [naam], regels = []; let y = 0;
  if (c.opzet === 'stapel') { const w = woord.map(x => breedte(tekst(x, { spatie: c.spatie }))), max = Math.max(...w); woord.forEach((x, i) => { const f = Math.min(max / w[i], 2.6), g = 100 * f; y += g * .39; regels.push(tekst(x, { grootte: g, spatie: c.spatie * f, y })); y += g * .39 + 14; }); y -= 14; }
  else { const l = tekst(naam, { spatie: c.spatie, boog: c.opzet === 'boog' ? c.boog : 0 }), h = maat(l)[1]; l.y = h / 2; regels.push(l); y = h; }
  const W = Math.max(...regels.map(breedte)); uit.push(...regels);
  if (c.opzet === 'streep') { for (const yy of [-26, y + 26]) uit.push({ soort: 'vorm', vorm: 'rechthoek', x: 0, y: yy, w: W, h: 12, kleur: k, rot: 0, dekking: 1 }); y += 32; }
  if (sub) { const s0 = tekst(sub, { font: c.subfont, grootte: 30, spatie: 5, rand: 0 }), bw = breedte(s0), s = bw > W ? { ...s0, grootte: 30 * W / bw, spatie: 5 * W / bw } : s0; s.y = y + 22 + s.grootte * .39; uit.push(s); y = s.y + s.grootte * .39; }
  const top = c.opzet === 'streep' ? -32 : 0;
  if (c.opzet === 'kader') uit.push({ soort: 'vorm', vorm: 'rechthoek', x: 0, y: (top + y) / 2, w: W + 84, h: y - top + 72, open: 11, kleur: k, rot: 0, dekking: 1 });
  if (c.symbool) { const p = c.opzet === 'kader' ? 42 : 0; if (c.plek === 'links') { const h = Math.max(110, y - top); sym(h, -W / 2 - p - 30 - h * c.symbool.w / c.symbool.h / 2, (top + y) / 2); } else sym(150, 0, top - p - 26 - 75); }
  return uit;
}
// zelfde logo als losse vectordelen; letterposities komen van het scherm, dus met dezelfde onderlinge afstand
function logoDelen(lagen) {
  const uit = [], mat = (x, y, a = 0) => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x, y];
  for (const l of lagen) {
    if (l.soort === 'tekst') { const letter = (ch, m) => ch.trim() && uit.push({ soort: 'letter', ch, font: l.font, grootte: l.grootte, kleur: l.kleur, rand: l.rand ? l.rand * 2 : 0, randkleur: l.randkleur, m }), [, h] = maat(l);
      if (l.boog) { const b = boogMaat(l); let a = -b.hoek / 2; b.ch.forEach((ch, i) => { const mid = a + b.b[i] / b.r / 2, w = meetCtx.measureText(ch).width; a += b.b[i] / b.r; if (b.teken > 0) { const cy = l.y - h / 2 + l.grootte * .88 + b.r, m = mat(l.x + Math.sin(mid) * b.r, cy - Math.cos(mid) * b.r, mid); m[4] -= Math.cos(mid) * w / 2; m[5] -= Math.sin(mid) * w / 2; letter(ch, m); } else { const cy = l.y + h / 2 - b.r - l.grootte * .1, m = mat(l.x + Math.sin(mid) * b.r, cy + Math.cos(mid) * b.r, -mid); m[4] -= Math.cos(-mid) * w / 2; m[5] -= Math.sin(-mid) * w / 2; letter(ch, m); } }); }
      else { zetLetter(meetCtx, l); regels(l).forEach((t, r) => { const x0 = l.x + (l.spatie || 0) / 2 - meetCtx.measureText(t).width / 2; let vorig = ''; for (const ch of t) { const x = x0 + meetCtx.measureText(vorig + ch).width - meetCtx.measureText(ch).width; letter(ch, mat(x, l.y - h / 2 + l.grootte * .76 + r * l.grootte * (l.regel || 1))); vorig += ch; } }); } }
    else if (l.soort === 'vorm') { const w = l.w / 2, h = l.h / 2, d = l.vorm === 'cirkel' ? `M ${-w} 0 A ${w} ${h} 0 1 0 ${w} 0 A ${w} ${h} 0 1 0 ${-w} 0 Z` : l.vorm === 'ster' ? 'M ' + Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .4 : 1, a = -Math.PI / 2 + i * Math.PI / 5; return `${(Math.cos(a) * r * w).toFixed(3)} ${(Math.sin(a) * r * h).toFixed(3)}`; }).join(' L ') + ' Z' : `M ${-w} ${-h} L ${w} ${-h} L ${w} ${h} L ${-w} ${h} Z`; uit.push({ soort: 'pad', d, kleur: l.kleur, open: l.open || 0, m: mat(l.x, l.y) }); }
    else { const im = klaar['/beeld/' + l.beeld], d = doek(im.width, im.height), c = d.getContext('2d'); c.drawImage(im, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = l.inkt; c.fillRect(0, 0, d.width, d.height); uit.push({ soort: 'beeld', data: d.toDataURL('image/png'), w: l.w, h: l.h, m: mat(l.x, l.y) }); }
  }
  return uit;
}
const licht = c => rgb(c).reduce((a, v, i) => a + v * [.3, .59, .11][i], 0) > 128;
const omkeer = c => ({ ...c, kleur: licht(c.kleur) ? '#17181a' : '#f1ebdd', randkleur: licht(c.kleur) ? '#ffffff' : '#17181a' });

function logos() {
  const e = $('#blad'), teken = () => { e.innerHTML = `<div class="pagina"><div class="bovenaan"><div><h1>Logo's</h1><p>Typ je naam, vergelijk lettertypes en opzetten, en zet je keuze meteen op kleding.</p></div><a class="knop hoofd" href="#/logo/nieuw">Nieuw logo</a></div>
    ${STAAT.logos.length ? `<div class="raster">${STAAT.logos.map(l => `<div class="kaart"><a href="#/logo/${l.id}"><img class="plaat logo" style="background:${licht(l.cfg.kleur) ? '#17181a' : '#fff'}" src="/beeld/${l.beeld}" alt="${h(l.naam)}"></a><div class="onder"><div><h3>${h(l.naam)}</h3><small>${l.cfg.vast ? 'Getekend woordmerk' : `${OPZET[l.cfg.opzet]}, ${h(l.cfg.font)}`}</small></div>${ico('weg', 'Verwijder logo', `data-weg="${l.id}"`)}</div></div>`).join('')}</div>` : `<div class="leegblad"><h2>Nog geen logo</h2><p>Begin met alleen de naam. Je ziet hem daarna in alle lettertypes naast elkaar.</p><a class="knop hoofd" href="#/logo/nieuw">Maak je eerste logo</a></div>`}</div>`; };
  teken(); e.onclick = ev => { const b = ev.target.closest('[data-weg]'); if (b) weghaal(b, () => doe(() => api('/api/verwijder', { soort: 'logos', id: b.dataset.weg }), 'Logo verwijderd. Ontwerpen met dit logo blijven bewaard.')); }; return { ververs: teken };
}

async function logoMaker(id) {
  const oud = STAAT.logos.find(l => l.id === id); if (id !== 'nieuw' && !oud) { location.hash = '#/logos'; return {}; }
  if (oud?.cfg.vast) return logoVast(oud);
  const c = { ...NLOGO(), ...(oud ? JSON.parse(JSON.stringify(oud.cfg)) : {}) }; let eigenId = oud?.id, tik = 0, timer;
  const alle = [...STAAT.fonts.map(f => ['eigen-' + f.id, f.naam]), ...FONTS.map(f => [f[0], f[0]])];
  await Promise.all([...FONTS, ...STAAT.fonts].map(f => laadFont(f).catch(() => 0))); if (c.symbool) await zorg('/beeld/' + c.symbool.beeld).catch(() => c.symbool = null);
  const S = (k, n, a, b, s = 1) => `<label class="veld" data-bij="${k}">${n}<input type="range" data-k="${k}" min="${a}" max="${b}" step="${s}"></label>`;
  $('#blad').innerHTML = `<div class="logomaker"><aside class="zij" aria-label="Logo-instellingen">
    <label class="veld">Naam<input type="text" data-k="naam" maxlength="40" placeholder="Je merknaam"></label><label class="veld">Tweede regel (hoeft niet)<input type="text" data-k="sub" maxlength="40" placeholder="Enschede 2027"></label>
    <label><input type="checkbox" id="hoofd"> Hoofdletters</label>
    <div class="groep"><h3>Opzet</h3><div class="chips" id="opzet">${Object.entries(OPZET).map(([k, n]) => `<button type="button" data-o="${k}">${n}</button>`).join('')}</div></div>
    <label class="veld">Kleur<span style="display:flex;gap:8px"><input type="color" data-k="kleur"><input type="text" data-k="kleur" data-hex maxlength="7"></span></label>
    ${S('spatie', 'Letterafstand', -8, 50)}${S('boog', 'Kromming', 20, 200, 5)}${S('rand', 'Omlijning', 0, 14, .5)}<label class="veld" data-bij="randkleur">Kleur omlijning<input type="color" data-k="randkleur"></label>
    <label class="veld">Lettertype tweede regel<select data-k="subfont">${alle.map(([f, n]) => `<option value="${h(f)}">${h(n)}</option>`).join('')}</select></label>
    <div class="groep"><h3>Symbool</h3><div class="grafieken" id="symbolen"></div><label class="veld"><small>Beschrijf een nieuw symbool in het Engels. Duurt ongeveer een minuut.</small><input type="text" id="symtekst" placeholder="a crowned lion head"></label><button class="knop klein" id="maaksym">Maak symbool</button><button class="knop klein" id="eigensym">Eigen symbool toevoegen</button><input type="file" id="symbestand" accept="image/png,image/jpeg,image/webp" hidden>
      <label class="veld" data-bij="plek">Plek<select data-k="plek"><option value="boven">Boven de naam</option><option value="links">Links van de naam</option></select></label></div></aside>
    <section><div class="balk" style="padding:0"><h1 style="font-size:22px">Je logo</h1><span class="rek"></span><button class="knop" id="png">PNG</button><button class="knop" id="svg">SVG</button><button class="knop" id="bewaar">Bewaar</button><button class="knop hoofd" id="kleding">Zet op hoodie</button></div>
      <div class="proeven"><div class="proef" id="p1" style="background:#fff"></div><div class="proef" id="p2" style="background:#17181a"></div><div class="proef stof" id="p3"></div></div>
      <h2 style="margin-bottom:12px">Kies een lettertype</h2><div class="voorstel" id="voorstel"></div></section></div>`;
  const zet = (el, cv) => { el.replaceChildren(...(cv ? [cv] : [])); };
  async function teken() {
    const n = ++tik; $$('#opzet button').forEach(b => b.setAttribute('aria-pressed', b.dataset.o === c.opzet)); $('#hoofd').checked = c.hoofd;
    for (const [k, aan] of Object.entries({ boog: c.opzet === 'boog', randkleur: c.rand > 0, plek: c.symbool && c.opzet !== 'rond' })) $(`[data-bij=${k}]`).hidden = !aan;
    const op = licht(c.kleur), a = await printBeeld(logoLagen(op ? omkeer(c) : c), 1.4, STAAT.fonts), b = await printBeeld(logoLagen(op ? c : omkeer(c)), 1.4, STAAT.fonts); if (n !== tik) return; zet($('#p1'), a); zet($('#p2'), b);
    if (b) { const w = 165, hh = w * b.height / b.width, f = Math.min(1, 95 / hh), s = await stof('hoodie', 'voor', '#17181a', 1), k = tekenKleding(s, [], 1), x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 320 - w * f / 2, 405 - hh * f / 2, w * f, hh * f); if (n === tik) zet($('#p3'), k); }
    for (const [f, naam] of alle) { if (n !== tik) return; let k = $(`#voorstel [data-f="${CSS.escape(f)}"]`); if (!k) { k = document.createElement('button'); k.dataset.f = f; k.title = naam; k.setAttribute('aria-label', naam); $('#voorstel').append(k); } k.setAttribute('aria-pressed', f === c.font); const cv = await printBeeld(logoLagen({ ...(op ? omkeer(c) : c), font: f }), .5, STAAT.fonts); if (n === tik) zet(k, cv); }
  }
  const straks = () => { clearTimeout(timer); timer = setTimeout(teken, 90); };
  function symbolen() { const l = STAAT.grafieken.filter(g => g.symbool).reverse(), html = `<button data-sym="" aria-label="Geen symbool">Geen</button>` + l.map(g => g.status === 'klaar' ? `<button data-sym="${g.id}" title="${h(g.beschrijving)}"><img src="/beeld/${g.beeld}" alt="${h(g.beschrijving)}"></button>` : `<div title="${h(g.fout || '')}">${{ wacht: 'In de rij', bezig: 'Bezig', fout: 'Mislukt', gestopt: 'Gestopt' }[g.status]}</div>`).join(''), e = $('#symbolen'); if (e && e.dataset.nu !== html) { e.innerHTML = html; e.dataset.nu = html; } }
  $$('[data-k]').forEach(v => { const k = v.dataset.k; v.value = c[k]; v.oninput = () => { let w = v.type === 'range' ? +v.value : v.value; if ('hex' in v.dataset && !/^#[0-9a-f]{6}$/i.test(w)) return; c[k] = w; $$(`[data-k=${k}]`).forEach(x => x !== v && (x.value = w)); straks(); }; });
  $('#hoofd').onchange = e => { c.hoofd = e.target.checked; straks(); }; $('#opzet').onclick = e => { if (e.target.dataset.o) { c.opzet = e.target.dataset.o; teken(); } };
  $('#voorstel').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { c.font = b.dataset.f; $('.logomaker>section').scrollTo({ top: 0, behavior: 'smooth' }); teken(); } };
  $('#symbolen').onclick = async e => { const b = e.target.closest('[data-sym]'); if (!b) return; const g = STAAT.grafieken.find(x => x.id === b.dataset.sym); if (g) { const im = await zorg('/beeld/' + g.beeld); c.symbool = { beeld: g.beeld, w: im.width, h: im.height }; } else c.symbool = null; teken(); };
  $('#maaksym').onclick = async () => { if (await doe(() => api('/api/grafieken', { beschrijving: $('#symtekst').value, symbool: true }), 'Je symbool staat in de rij.')) $('#symtekst').value = ''; };
  $('#eigensym').onclick = () => $('#symbestand').click(); $('#symbestand').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const r = await api('/api/upload', { data: await leesBestand(f), los: /jpe?g|webp/.test(f.type) }); await zorg('/beeld/' + r.beeld); c.symbool = { beeld: r.beeld, w: r.w, h: r.h }; teken(); } catch (x) { meld(x.message, true); } };
  const groot = async () => { const l = logoLagen(c), v = vak(l); return printBeeld(l, 3600 / (v[2] - v[0]), STAAT.fonts); }, download = (blob, naam) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = naam; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const naamOk = () => c.naam.trim() || (meld('Vul eerst een naam in.', true), false);
  async function bewaar() { if (!naamOk()) return; try { const r = await api('/api/logos', { id: eigenId, naam: c.naam, cfg: c, data: (await groot()).toDataURL('image/png') }); eigenId = r.id; history.replaceState(null, '', '#/logo/' + eigenId); await haal(); meld('Logo bewaard.'); return eigenId; } catch (x) { meld(x.message, true); } }
  $('#bewaar').onclick = bewaar; $('#kleding').onclick = async () => { const i = await bewaar(); if (i) location.hash = '#/ontwerp/nieuw/' + i; };
  $('#png').onclick = async () => { if (naamOk()) (await groot()).toBlob(b => { download(b, slug(c.naam) + '-logo.png'); meld('PNG gemaakt, 3600 pixels breed en doorzichtig.'); }); };
  $('#svg').onclick = async () => { if (!naamOk()) return; try { const l = logoLagen(c); await zorgLagen(l, STAAT.fonts); const v = vak(l), r = await api('/api/svg', { delen: logoDelen(l), vak: [v[0], v[1], v[2] - v[0], v[3] - v[1]] }); download(new Blob([r.svg], { type: 'image/svg+xml' }), slug(c.naam) + '-logo.svg'); meld(c.symbool ? 'SVG gemaakt. De letters zijn vector, het symbool is een afbeelding.' : 'SVG gemaakt, volledig vector.'); } catch (x) { meld(x.message, true); } };
  symbolen(); teken(); return { ververs: symbolen, svgTest: async () => { const l = logoLagen(c); await zorgLagen(l, STAAT.fonts); const v = vak(l); return (await api('/api/svg', { delen: logoDelen(l), vak: [v[0], v[1], v[2] - v[0], v[3] - v[1]] })).svg; } };
}

// getekend woordmerk: vaste vorm (SVG), alleen de kleur is te kiezen
async function logoVast(l) {
  let kleur = '#17181a', tik = 0; const bont = !!l.cfg.bont; await zorg('/beeld/' + l.beeld); // bont = meer kleuren, die blijven zoals ze zijn
  $('#blad').innerHTML = `<div class="logomaker"><aside class="zij" aria-label="Logo-instellingen"><p>Dit woordmerk is opgebouwd uit bewerkte letters. ${bont ? 'De vorm en de kleuren liggen vast.' : 'De vorm ligt vast, de kleur kies je zelf.'}</p>
    <label class="veld"${bont ? ' hidden' : ''}>Kleur<span style="display:flex;gap:8px"><input type="color" id="vk" value="${kleur}"><input type="text" id="vh" aria-label="Kleurcode" maxlength="7" value="${kleur}"></span></label><a class="knop" href="#/logos">Alle logo's</a></aside>
    <section><div class="balk" style="padding:0"><h1 style="font-size:22px">${h(l.naam)}</h1><span class="rek"></span><button class="knop" id="png">PNG</button><button class="knop" id="svg">SVG</button><a class="knop hoofd" href="#/ontwerp/nieuw/${l.id}">Zet op hoodie</a></div>
      <div class="proeven"><div class="proef" id="p1" style="background:#fff"></div><div class="proef" id="p2" style="background:#17181a"></div><div class="proef stof" id="p3"></div></div></section></div>`;
  const laag = k => [{ soort: 'beeld', beeld: l.beeld, w: l.w, h: l.h, x: 0, y: 0, rot: 0, dekking: 1, inkt: bont ? null : k }], maak = (k, b) => printBeeld(laag(k), b / l.w, STAAT.fonts);
  async function teken() {
    const n = ++tik, op = licht(kleur), a = await maak(op ? '#17181a' : kleur, 700), b = await maak(op ? kleur : '#f1ebdd', 700), s = await stof('hoodie', 'voor', '#17181a', 1); if (n !== tik) return;
    $('#p1').replaceChildren(a); $('#p2').replaceChildren(b); const w = 165, hh = w * b.height / b.width, f = Math.min(1, 95 / hh), k = tekenKleding(s, [], 1), x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 320 - w * f / 2, 405 - hh * f / 2, w * f, hh * f); $('#p3').replaceChildren(k);
  }
  const zet = v => { if (!/^#[0-9a-f]{6}$/i.test(v)) return; kleur = v; $('#vk').value = v; if ($('#vh').value !== v) $('#vh').value = v; teken(); }; $('#vk').oninput = e => zet(e.target.value); $('#vh').oninput = e => zet(e.target.value);
  const bewaar = (blob, eind) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = slug(l.naam) + eind; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $('#png').onclick = async () => (await maak(kleur, l.w)).toBlob(b => { bewaar(b, '.png'); meld('PNG gemaakt, doorzichtige achtergrond.'); });
  $('#svg').onclick = () => { bewaar(new Blob([bont ? l.cfg.vast : l.cfg.vast.replaceAll('#111111', kleur)], { type: 'image/svg+xml' }), '.svg'); meld('SVG gemaakt, volledig vector.'); };
  teken(); return {};
}
