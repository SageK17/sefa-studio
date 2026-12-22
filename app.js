const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ontwerp';
let STAAT = { merk: '', ontwerpen: [], modellen: [], shoots: [], grafieken: [], fonts: [], logos: [], stukken: [] }, scherm = null, verschil = 0, vorige = '';
const LABEL = {
  scene: { studio: 'Studio, grijs', rood: 'Studio, diep rood', straat: 'Nederlandse straat', garage: 'Parkeergarage', skate: 'Skatepark', metro: 'Metrostation', dak: 'Dakterras', court: 'Basketbalveld', accra: 'Straat in Accra', nacht: 'Winkelstraat, nacht', tram: 'Tramhalte', sporthal: 'Sporthal', haven: 'Haven', trappenhuis: 'Trappenhuis', kunstlicht: 'Garage, kunstlicht', veld: 'Voetbalveld', snackbar: 'Snackbar', strand: 'Strand' },
  licht: { dag: 'Bewolkt daglicht', goud: 'Avondzon', flits: 'Harde flits', studio: 'Zacht studiolicht', avond: 'Gekleurd avondlicht' },
  pose: { staand: 'Staand', armen: 'Handen in zakken', lopend: 'Lopend', zittend: 'Zittend', leunend: 'Leunend' }, kader: { heup: 'Vanaf de heup', vol: 'Hele persoon', dicht: 'Dichtbij' },
  stijl: { look: 'Campagne', lookbook: 'Lookbook', bts: 'Achter de schermen' }, look: { hoog: 'Van bovenaf op rood', telefoons: 'Omringd door telefoons', golfplaat: 'Golfplaat', trap: 'Trap bij nacht', lucht: 'Blauwe lucht', rook: 'Rook en spotlicht', parkeer: 'Parkeerplaats', rek: 'Kledingrek' }, schoenen: { '': 'Maakt niet uit', hakken: 'Zwarte hakken', blokhak: 'Laarsje met blokhak', wit: 'Witte sneakers', zwart: 'Zwarte sneakers', boots: 'Zwarte boots', loafers: 'Loafers', slides: 'Slippers met sokken' },
  kwaliteit: { echt: 'Echt', top: 'Topdetail', snel: 'Snel' }
};
const SOORTFOTO = { stijl: 'Soort foto', look: 'Look', scene: 'Scène', licht: 'Licht', pose: 'Houding', kader: 'Uitsnede', schoenen: 'Schoenen', kwaliteit: 'Kwaliteit' };
// Leest een gewone Nederlandse zin en zet er de keuzes bij die de studio kent
const HERKEN = [['stijl', 'bts', /achter de scherm|behind the scene|\bbts\b|making.?of/], ['look', 'hoog', /van boven(af)? op rood/], ['look', 'telefoons', /telefoons/], ['look', 'golfplaat', /golfplaat/], ['look', 'trap', /\btrap\b/], ['look', 'lucht', /blauwe lucht/], ['look', 'rook', /\brook|spotlicht/], ['look', 'parkeer', /parkeerplaats/], ['look', 'rek', /kledingrek/], ['schoenen', 'blokhak', /blokhak/], ['schoenen', 'hakken', /\bhakken|pumps|stiletto|heels/], ['schoenen', 'wit', /witte (sneakers|schoenen|gympen)/], ['schoenen', 'zwart', /zwarte (sneakers|schoenen|gympen)/], ['schoenen', 'boots', /\bboots|laarzen/], ['schoenen', 'loafers', /loafers|instappers/], ['schoenen', 'slides', /slippers|slides/],
  ['scene', 'tram', /\btram/], ['scene', 'sporthal', /sporthal|gymzaal/], ['scene', 'haven', /\bhaven|containers/], ['scene', 'trappenhuis', /trappenhuis/], ['scene', 'kunstlicht', /kunstlicht|tl.?(buis|buizen|licht|lampen)/], ['scene', 'veld', /voetbalveld|kunstgras/], ['scene', 'snackbar', /snackbar|frituur|cafetaria/], ['scene', 'strand', /\bstrand/],
  ['scene', 'rood', /rode (studio|achtergrond)|studio.{0,12}rood/], ['scene', 'studio', /(grijze|lichte|witte) (studio|achtergrond)/], ['scene', 'garage', /garage/], ['scene', 'skate', /skate/], ['scene', 'metro', /metro/], ['scene', 'dak', /\bdak/], ['scene', 'court', /basketbal/], ['scene', 'accra', /accra|ghana/], ['scene', 'nacht', /winkelstraat|in de nacht/], ['scene', 'straat', /nederlandse straat|op straat/],
  ['licht', 'goud', /avondzon|zonsondergang|golden hour/], ['licht', 'flits', /flits/], ['licht', 'dag', /daglicht|bewolkt/], ['licht', 'avond', /avondlicht|neon/], ['pose', 'lopend', /lopend|\bloopt|wandel/], ['pose', 'zittend', /zittend|\bzit\b/], ['pose', 'leunend', /leun/], ['pose', 'armen', /handen in .{0,8}zak/], ['kader', 'vol', /hele (persoon|lichaam)|van top tot teen|full body/], ['kader', 'dicht', /dichtbij|close.?up/], ['over', true, /broek.{0,45}(over|valt|bedek)/]];
function begrijp(t) { const uit = {}, z = ' ' + t.toLowerCase(); for (const [g, i, re] of HERKEN) { const m = re.exec(z); if (m && !(g in uit) && !/(geen|niet|zonder)\s+(\w+\s+)?$/.test(z.slice(0, m.index))) uit[g] = i; } if (uit.stijl === 'bts') delete uit.look; else if (uit.look) uit.stijl = 'look'; return uit; }
const eigenPlek = (b, stijl) => !b.stijl && b.scene && stijl === 'look' ? { ...b, stijl: 'lookbook' } : b; // een genoemde plek gaat boven de campagnelook
const watBegrepen = b => Object.entries(b).map(([g, i]) => g === 'over' ? 'Broek valt over de schoenen' : LABEL[g][i]).join(', ');
const fotoNaam = f => (f.stijl === 'look' ? LABEL.look[f.look] : LABEL.scene[f.scene]) || 'Foto';
const STATUS = { wacht: 'In de rij', bezig: 'Wordt gemaakt', fout: 'Mislukt', gestopt: 'Gestopt' };
const datum = d => new Date(d + 'T12:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
const vandaag = () => new Date().toLocaleDateString('sv-SE');

async function api(pad, d) { if (window.ONLINE) return ONLINE.api(pad, d); let r; try { r = await fetch(pad, d ? { method: 'POST', body: JSON.stringify(d) } : undefined); } catch { throw new Error('De studio reageert niet. Start de server opnieuw.'); } const j = await r.json(); if (!r.ok) throw new Error(j.fout || 'Er ging iets mis'); return j; }
let mtimer; function meld(t, fout) { const m = $('#melding'); m.popover = 'manual'; try { m.hidePopover(); m.showPopover(); } catch { } m.textContent = t; // ook boven een open venster zichtbaar
  m.className = 'melding op' + (fout ? ' fout' : ''); clearTimeout(mtimer); mtimer = setTimeout(() => m.className = 'melding', fout ? 6000 : 3500); }
const leesBestand = f => new Promise((ok, nee) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => nee(new Error('Bestand lezen mislukt')); r.readAsDataURL(f); });
const wachtrij = () => [...STAAT.modellen, ...STAAT.grafieken, ...STAAT.shoots.flatMap(s => s.fotos), ...STAAT.stukken.flatMap(s => s.versies)].filter(x => x.status === 'wacht' || x.status === 'bezig');

// ---------- voortgang en tijden ----------
let WERK = null, kijk = null;
const duurVan = k => STAAT.tijd?.[k] ?? { foto1: 165, foto2: 195, ronde2: 180, ronde3: 660, model: 350, modelsnel: 50, modelronde2: 170 }[k]; // gemeten door de studio zelf
const kanEcht = () => STAAT.echt_kan !== false;
const fotoDuur = (personen, kwal) => duurVan(personen > 1 ? 'foto2' : 'foto1') + (kwal !== 'snel' && kanEcht() ? duurVan('ronde2') + (kwal === 'top' ? duurVan('ronde3') : 0) : 0);
const minuten = sec => sec < 80 ? 'ongeveer een minuut' : `ongeveer ${Math.round(sec / 60)} minuten`;
const loopt1 = x => x.status === 'wacht' || x.status === 'bezig';
function stand(x) { // [tekst, deel dat klaar is]
  const echter = x.taak === 'echter', top = x.taak === 'detail';
  if (x.status === 'wacht') return [WERK?.ander && !wachtrij().some(q => q.status === 'bezig') ? 'Wacht op een ander beeldprogramma' : echter ? 'In de rij voor de tweede ronde' : top ? 'In de rij voor topdetail' : 'In de rij', 0];
  if (x.status !== 'bezig') return [STATUS[x.status] || '', 0];
  const w = WERK?.job === x.id ? WERK : null, t = Math.max(0, Date.now() / 1000 - verschil - x.start), v = w?.verwacht || 180, rest = v - t;
  return [`${w?.rondes > 1 ? `Ronde ${w.ronde} van ${w.rondes}. ` : echter ? 'Wordt echter gemaakt. ' : top ? 'Topdetail. ' : ''}${w?.vakken ? `Deel ${w.vak} van ${w.vakken}. ` : ''}${rest > 45 ? `Nog ${minuten(rest)}` : rest > -10 ? 'Bijna klaar' : 'Duurt iets langer dan normaal'}`, Math.min(.97, Math.max(t / v, w?.vakken ? (w.vak - 1) / w.vakken : w?.stappen ? w.stap / w.stappen * .9 : 0))];
}
const balkje = x => { const [t, d] = stand(x); return `<span class="stand" data-voort="${x.id}"><span>${t}</span>${x.status === 'bezig' ? `<progress max="1" value="${d.toFixed(3)}" aria-label="Voortgang"></progress>` : ''}</span>`; };
function voortgang() { const w = wachtrij(); $$('[data-voort]').forEach(e => { const x = w.find(q => q.id === e.dataset.voort); if (!x) return; const [t, d] = stand(x), p = $('progress', e); if (e.firstChild.textContent !== t) e.firstChild.textContent = t; if (p) p.value = d; }); }
const kwaliteitKeus = (nu, naam = 'kwaliteit', top = false) => `<div class="chips" data-g="${naam}">${Object.entries(LABEL.kwaliteit).filter(([i]) => top || i !== 'top').map(([i, n]) => `<button type="button" data-i="${i}" aria-pressed="${i === nu}" ${i !== 'snel' && !kanEcht() ? 'disabled' : ''}>${n}</button>`).join('')}</div>`;
async function losPrint(lagen) { if (!lagen?.length) return; try { return (await printBeeld(lagen, 3, STAAT.fonts))?.toDataURL('image/png'); } catch { } } // de echte print gaat mee, zodat de studio hem na de tweede ronde kan herstellen
const shootPrint = s => s.kopie && !s.kopie.print ? losPrint(s.kopie.lagen?.[s.kant]) : undefined;

let versie = '';
async function haal() { const j = await api('/api/staat?v=' + versie); verschil = Date.now() / 1000 - j.nu; WERK = j.werk; if (j.zelfde) { rij(); return false; } versie = j.versie; delete j.versie; delete j.nu; delete j.werk; STAAT = j; registreer(j.stukken); rij(); const s = JSON.stringify(j); const anders = s !== vorige; vorige = s; return anders; }
function waar(x) { // bij welk onderdeel hoort dit beeld: [naam, pagina]
  const s = STAAT.stukken.find(q => q.versies.includes(x)), f = STAAT.shoots.find(q => q.fotos.includes(x));
  return s ? [s.naam, '#/stuk/' + s.id] : f ? [f.naam, '#/shoot/' + f.id] : STAAT.modellen.includes(x) ? [x.naam, '#/modellen'] : ['Grafiek', x.symbool ? '#/logos' : '#/ontwerpen']; }
function rij() {
  const w = wachtrij(), b = w.find(x => x.status === 'bezig'), e = $('#rij'); if (document.activeElement !== $('#merk')) $('#merk').value = STAAT.merk;
  if (!w.length) { e.innerHTML = ''; return; }
  const t = b ? Math.max(0, Math.round(Date.now() / 1000 - verschil - b.start)) : 0, [wie, link] = waar(b || w[0]), tekst = `${wie}: ${w.length === 1 ? '1 beeld' : w.length + ' beelden'} te gaan${b ? `, ${b.taak === 'echter' ? 'tweede ronde, ' : ''}bezig sinds ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : WERK?.ander ? ', wacht op een ander beeldprogramma' : ''}`; voortgang();
  if (!$('a', e)) { e.innerHTML = '<a title="Bekijk wat er gemaakt wordt"></a><button>Stop</button>'; $('button', e).onclick = () => doe(() => api('/api/stop', {}), 'De rij is gestopt.'); } $('a', e).textContent = tekst; $('a', e).href = link;
}
async function doe(f, tekst) { try { await f(); await haal(); scherm?.ververs?.(); if (tekst) meld(tekst); return true; } catch (e) { meld(e.message, true); return false; } }
async function klok() { const w = wachtrij().length; try { if (!document.hidden && await haal()) scherm?.ververs?.(); } catch { } setTimeout(klok, w ? 2500 : 8000); }
document.addEventListener('visibilitychange', async () => { if (!document.hidden) try { if (await haal()) scherm?.ververs?.(); } catch { } }); // terug op dit scherm: meteen zien wat er op je andere apparaat veranderd is
$('#merk').onchange = e => doe(() => api('/api/merk', { naam: e.target.value }), 'Merknaam bewaard.');

// verwijderen gaat naar data/prullenbak; tweede klik bevestigt
function weghaal(knop, f) { if (knop.dataset.zeker) return f(); knop.dataset.zeker = 1; const t = knop.innerHTML; knop.textContent = 'Zeker weten?'; knop.style.width = 'auto'; setTimeout(() => { if (knop.isConnected) { delete knop.dataset.zeker; knop.innerHTML = t; } }, 3000); }

// ---------- ontwerpen ----------
function ontwerpen() {
  const e = $('#blad'), teken = () => {
    e.innerHTML = `<div class="pagina"><div class="bovenaan"><div><h1>Ontwerpen</h1><p>Zet je print op jassen, shirts, truien of een pet en gebruik hem daarna in een shoot.</p></div><a class="knop hoofd" href="#/ontwerp/nieuw">Nieuw ontwerp</a></div>
      ${STAAT.ontwerpen.length ? `<div class="raster">${STAAT.ontwerpen.map(o => `<div class="kaart"><a href="#/ontwerp/${o.id}"><img class="plaat" src="/beeld/${o.mock.voor}?${o.gewijzigd}" alt="${h(o.naam)}"></a><div class="onder"><div><h3>${h(o.naam)}</h3><small>${h(KLEDING[o.kleding]?.naam || 'Kledingstuk')}, ${STAAT.shoots.filter(s => s.ontwerp === o.id).length} shoots</small></div>${ico('weg', 'Verwijder ontwerp', `data-weg="${o.id}"`)}</div></div>`).join('')}</div>`
        : `<div class="leegblad"><h2>Je eerste ontwerp</h2><p>Kies een kledingstuk en stofkleur, zet er tekst of een grafiek op, en download het drukbestand of ga door naar een fotoshoot.</p><a class="knop hoofd" href="#/ontwerp/nieuw">Begin met een hoodie</a></div>`}</div>`;
  }; teken(); e.onclick = ev => { const b = ev.target.closest('[data-weg]'); if (b) weghaal(b, () => doe(() => api('/api/verwijder', { soort: 'ontwerpen', id: b.dataset.weg }), 'Ontwerp verwijderd. Shoots blijven bewaard.')); }; return { ververs: teken };
}

// ---------- modellen ----------
function modellen() {
  const e = $('#blad'); let kwal = kanEcht() ? 'echt' : 'snel';
  e.innerHTML = `<div class="pagina"><div class="bovenaan"><div><h1>Modellen</h1><p>Deze mensen bestaan niet. Het gezicht blijft herkenbaar als je hetzelfde model in meer shoots gebruikt.</p></div></div>
    <form class="stap" id="nieuw"><h2>Nieuw model</h2><div class="formulier" style="gap:14px"><label class="veld">Beschrijving<small>Gewoon in het Nederlands. Leeftijd vanaf 18, uiterlijk, haar en bijzondere kenmerken. Beschrijf geen bestaand persoon.</small><textarea name="beschrijving" maxlength="500" placeholder="24 jaar oude vrouw, donkere huid, lange zwarte vlechten, kleine neusring"></textarea></label><div class="groep"><label class="veld">Naam<input type="text" name="naam" maxlength="60" placeholder="Bijvoorbeeld Mila"></label><div id="mkwal">${kwaliteitKeus(kwal)}</div><p class="uitleg" id="mtijd"></p><button class="knop hoofd">Maak model</button></div></div></form><div class="raster" id="lijst"></div></div>`;
  const tijd = () => { $('#mtijd').textContent = kwal === 'echt' ? `Echte huid en echt haar. Duurt ${minuten(duurVan('model'))}.` : `Snelle schets van een gezicht. Duurt ${minuten(duurVan('modelsnel'))}.`; $$('#mkwal button').forEach(b => b.setAttribute('aria-pressed', b.dataset.i === kwal)); };
  const kaart = m => { const bezig = loopt1(m);
    return `<div class="kaart"><div class="fotovak">${m.beeld ? `<img class="plaat" src="/beeld/${m.beeld}" alt="${h(m.naam)}">${bezig ? balkje(m) : ''}` : `<div class="plaat leeg">${bezig ? balkje(m) : `${STATUS[m.status]}${m.fout ? '<br>' + h(m.fout) : ''}<br><button class="knop klein" data-mopnieuw="${m.id}">Probeer opnieuw</button>`}</div>`}</div><div class="onder"><div><h3>${h(m.naam)}</h3><small>${h(m.beschrijving)}</small></div>${ico('weg', 'Verwijder model', `data-weg="${m.id}"`)}</div>
      ${m.beeld && !bezig ? `<div class="knoppen kaartknoppen">${kanEcht() ? `<button class="knop klein" data-echter="${m.id}">Maak echter</button>` : ''}${m.vorig ? `<button class="knop klein" data-vorige="${m.id}">${wisselTekst(m)}</button>` : ''}</div>${m.fout ? `<p class="uitleg mis">Echter maken lukte niet: ${h(m.fout)}</p>` : ''}` : ''}</div>`; };
  const teken = () => { tijd(); $('#lijst').innerHTML = STAAT.modellen.map(kaart).join(''); }; teken();
  $('#nieuw').onsubmit = async ev => { ev.preventDefault(); const f = ev.target; if (await doe(() => api('/api/modellen', { ...Object.fromEntries(new FormData(f)), kwaliteit: kwal }), `Je model staat in de rij. Duurt ${minuten(duurVan(kwal === 'echt' ? 'model' : 'modelsnel'))}.`)) f.reset(); };
  e.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.weg) weghaal(b, () => doe(() => api('/api/verwijder', { soort: 'modellen', id: d.weg }), 'Model verwijderd.'));
    else if (d.echter) doe(() => api(`/api/modellen/${d.echter}/echter`, {}), `Staat in de rij. Duurt ${minuten(duurVan('modelronde2'))}. De oude foto blijft bewaard.`);
    else if (d.vorige) doe(() => api(`/api/modellen/${d.vorige}/vorige`, {}));
    else if (d.mopnieuw) doe(() => api(`/api/modellen/${d.mopnieuw}/opnieuw`, {}));
    else if (d.i) { kwal = d.i; tijd(); } }; return { ververs: teken };
}
const kijkTekst = x => wisselTekst(x).startsWith('Naar') ? 'Bekijk echtere' : 'Bekijk vorige';
const RANG = { snel: 0, echt: 1, top: 2 }, wisselTekst = x => (RANG[x.vorig?.kwaliteit] || 0) > (RANG[x.kwaliteit] || 0) ? 'Naar echtere versie' : 'Terug naar vorige';

// ---------- shoots ----------
function shoots() {
  const e = $('#blad'); let zoek = '', soort = '';
  e.innerHTML = `<div class="pagina"><div class="bovenaan"><div><h1>Fotoshoots</h1><p>Elke shoot staat hier met ontwerp, modellen, foto's en je notities.</p></div><div class="knoppen"><button class="knop" id="echt">Echte shoot registreren</button><a class="knop hoofd" href="#/shoot-nieuw">Nieuwe AI-shoot</a></div></div>
    <div class="balk" style="padding:0 0 14px"><input type="text" id="zoek" placeholder="Zoek op naam, ontwerp of notitie" aria-label="Zoek in shoots"><span class="keuze" id="filter"><button data-s="" aria-pressed="true">Alles</button><button data-s="ai" aria-pressed="false">AI</button><button data-s="echt" aria-pressed="false">Echt</button></span></div><div id="lijst"></div></div>`;
  const teken = () => {
    const l = STAAT.shoots.filter(s => (!soort || s.soort === soort) && [s.naam, s.notitie, s.kopie?.naam, s.locatie, ontwerpNaam(s)].join(' ').toLowerCase().includes(zoek));
    $('#lijst').innerHTML = !STAAT.shoots.length ? `<div class="leegblad"><h2>Nog geen shoots</h2><p>Kies een ontwerp, een of twee modellen en de scènes. Een foto duurt ${minuten(fotoDuur(1, true))} en kost niets.</p><a class="knop hoofd" href="#/shoot-nieuw">Maak je eerste shoot</a></div>`
      : !l.length ? '<div class="leegblad"><p>Geen shoots gevonden met dit filter.</p></div>'
      : `<div class="shoots"><table><thead><tr><th>Foto's</th><th>Shoot</th><th>Datum</th><th>Ontwerp</th><th>Wie en waar</th><th>Stand</th></tr></thead><tbody>${l.map(s => { const k = s.fotos.filter(f => f.beeld), w = s.fotos.filter(f => ['wacht', 'bezig'].includes(f.status)).length, fav = k.filter(f => f.favoriet).length, m = s.fotos.filter(f => !f.beeld && !['wacht', 'bezig'].includes(f.status)).length;
        return `<tr><td><div class="strook">${[...k].sort((a, b) => b.favoriet - a.favoriet).slice(0, 4).map(f => `<img src="${fotoSrc(f)}" alt="">`).join('') || '–'}</div></td><td><a href="#/shoot/${s.id}">${h(s.naam)}</a><br><span class="uitleg">${s.soort === 'ai' ? 'AI-beeld' : 'Echte foto’s'}</span></td><td>${datum(s.datum)}</td><td>${h(ontwerpNaam(s) || '–')}</td><td>${h(s.soort === 'ai' ? modelNamen(s) : [s.fotograaf, s.locatie].filter(Boolean).join(', ') || '–')}</td><td>${w ? `Nog ${w} te gaan` : `${k.length} klaar`}${m ? `, ${m} niet gelukt` : ''}${fav ? `, ${fav} gekozen` : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
  }; teken();
  $('#zoek').oninput = ev => { zoek = ev.target.value.toLowerCase(); teken(); }; $('#filter').onclick = ev => { if (!('s' in ev.target.dataset)) return; soort = ev.target.dataset.s; $$('#filter button').forEach(b => b.setAttribute('aria-pressed', b === ev.target)); teken(); };
  $('#echt').onclick = async () => { try { const r = await api('/api/shoots', { soort: 'echt', naam: 'Nieuwe shoot', datum: vandaag() }); await haal(); location.hash = '#/shoot/' + r.id; } catch (x) { meld(x.message, true); } }; return { ververs: teken };
}
const ontwerpNaam = s => s.kopie?.naam || STAAT.ontwerpen.find(o => o.id === s.ontwerp)?.naam || '';
const modelNamen = s => s.modellen.map(i => STAAT.modellen.find(m => m.id === i)?.naam || 'Verwijderd model').join(' en ');

function shootNieuw(ontwerpId, kant0) {
  const e = $('#blad'); if (!STAAT.ontwerpen.length) { e.innerHTML = '<div class="pagina"><div class="leegblad"><h2>Maak eerst een ontwerp</h2><p>Een shoot heeft kleding nodig.</p><a class="knop hoofd" href="#/ontwerp/nieuw">Nieuw ontwerp</a></div></div>'; return {}; }
  const k = { ontwerp: STAAT.ontwerpen.find(o => o.id === ontwerpId)?.id || STAAT.ontwerpen[0].id, kant: kant0 === 'achter' ? 'achter' : 'voor', modellen: [], scenes: new Set(['straat']), looks: new Set(['hoog']), licht: 'goud', pose: 'staand', kader: 'heup', stijl: 'look', schoenen: '', over: false, kwaliteit: kanEcht() ? 'echt' : 'snel' };
  const chips = (g, multi) => `<div class="chips" data-g="${g}" ${multi ? 'data-multi' : ''}>${Object.entries(LABEL[g]).map(([i, n]) => `<button type="button" data-i="${i}">${n}</button>`).join('')}</div>`;
  e.innerHTML = `<div class="pagina"><div class="bovenaan"><h1>Nieuwe AI-shoot</h1></div><div class="formulier"><div>
    <section class="stap"><h2>Kleding</h2><div class="kies" id="kled"></div><div id="kantkeus"></div></section>
    <section class="stap"><h2>Model</h2><p class="uitleg">Kies er een, of twee voor een duofoto.</p><div class="kies" id="mod"></div></section>
    <section class="stap"><h2>Wat voor foto?</h2>${chips('stijl')}<p class="uitleg">Bij Achter de schermen zie je de set: fotograaf, lampen en je model dat poseert.</p></section>
    <section class="stap" id="bijlook"><h2>Looks</h2><p class="uitleg">Elke look wordt één foto. Plek, licht en houding zitten erin.</p><div class="looks" data-g="look">${Object.entries(LABEL.look).map(([i, n]) => `<button type="button" data-i="${i}"><img src="looks/${i}.jpg" alt="" onerror="this.style.visibility='hidden'" loading="lazy"><span>${n}</span></button>`).join('')}</div></section>
    <section class="stap" id="bijscene"><h2>Scènes</h2><p class="uitleg">Elke scène wordt één foto.</p>${chips('scene', 1)}</section>
    <section class="stap" id="bijlicht"><h2>Licht</h2>${chips('licht')}<h2>Houding</h2>${chips('pose')}<h2>Uitsnede</h2>${chips('kader')}<p class="uitleg">In het donker en binnen past de studio het licht aan op de plek.</p></section>
    <section class="stap"><h2>Schoenen</h2>${chips('schoenen')}<label class="vink"><input type="checkbox" id="over"> Broek valt over de schoenen</label></section>
    <section class="stap"><h2>Jouw wensen</h2><textarea id="wens" maxlength="600" aria-label="Jouw wensen" placeholder="Bijvoorbeeld: achter de schermen in de rode studio, bruine cargobroek en zwarte hakken"></textarea><p class="uitleg" id="snap">Schrijf gewoon in het Nederlands wat je wilt zien.</p></section>
    <section class="stap"><h2>Kwaliteit</h2>${kwaliteitKeus(k.kwaliteit, 'kwaliteit', true)}<p class="uitleg">Echt: na de eerste ronde maakt een tweede ronde huid, haar en stof echt. Topdetail: daarna gaat een derde ronde stukje voor stukje over de hele foto, ook over de achtergrond. Snel: alleen de eerste ronde, om te proberen. Topdetail kun je later ook per foto doen.</p></section></div>
    <aside class="kassa"><img id="proef" alt="Gekozen ontwerp"><label class="veld">Naam van de shoot<input type="text" id="snaam" maxlength="80" placeholder="Drop 01 straat"></label><p id="som" class="uitleg"></p><button class="knop hoofd" id="start">Start shoot</button></aside></div></div>`;
  const teken = () => {
    const o = STAAT.ontwerpen.find(x => x.id === k.ontwerp); if (!o) return; if (!o.mock[k.kant]) k.kant = 'voor';
    $('#kled').innerHTML = STAAT.ontwerpen.map(x => `<button type="button" data-o="${x.id}" aria-pressed="${x.id === k.ontwerp}"><img src="/beeld/${x.mock.voor}?${x.gewijzigd}" alt=""><span>${h(x.naam)}</span></button>`).join('');
    $('#kantkeus').innerHTML = o.mock.achter ? `<span class="keuze">${['voor', 'achter'].map(x => `<button type="button" data-kant="${x}" aria-pressed="${x === k.kant}">${x === 'voor' ? 'Voorkant' : 'Achterkant'}</button>`).join('')}</span>` : '';
    $('#mod').innerHTML = STAAT.modellen.filter(m => m.beeld).map(m => `<button type="button" data-m="${m.id}" aria-pressed="${k.modellen.includes(m.id)}"><img src="/beeld/${m.beeld}" alt=""><span>${h(m.naam)}</span></button>`).join('') || '<p>Er zijn nog geen modellen klaar.</p>';
    $$('[data-g]').forEach(g => $$('button', g).forEach(b => b.setAttribute('aria-pressed', g.dataset.g === 'scene' ? k.scenes.has(b.dataset.i) : g.dataset.g === 'look' ? k.looks.has(b.dataset.i) : k[g.dataset.g] === b.dataset.i)));
    const isLook = k.stijl === 'look'; $('#bijlook').hidden = !isLook; $('#bijscene').hidden = $('#bijlicht').hidden = isLook;
    const n = (isLook ? k.looks : k.scenes).size, echt = k.kwaliteit !== 'snel', a = n * fotoDuur(k.modellen.length, k.kwaliteit); $('#proef').src = `/beeld/${o.mock[k.kant]}?${o.gewijzigd}`; $('#som').textContent = !k.modellen.length ? 'Kies nog een model.' : !n ? isLook ? 'Kies nog een look.' : 'Kies nog een scène.' : `${n === 1 ? '1 foto' : n + " foto's"}, ${minuten(a)}.${echt ? ` De eerste ${n === 1 ? 'versie zie je' : 'versies zie je'} na ${minuten(n * fotoDuur(k.modellen.length, 'snel'))}.` : ''} Je Mac is intussen trager. Je kunt dit venster sluiten.`; $('#start').disabled = !k.modellen.length || !n;
    $('#over').checked = k.over; }; teken();
  $('#over').onchange = ev => k.over = ev.target.checked; $('#wens').onchange = ev => { const b = eigenPlek(begrijp(ev.target.value), k.stijl); for (const g in b) if (g === 'scene') k.scenes = new Set([b.scene]); else if (g === 'look') k.looks = new Set([b.look]); else k[g] = b[g]; $('#snap').textContent = watBegrepen(b) ? 'Hierboven aangezet: ' + watBegrepen(b) + '. De rest van je tekst gaat ook mee.' : 'Je tekst gaat mee naar de foto.'; teken(); };
  e.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const d = b.dataset, g = b.parentElement.dataset.g;
    if (d.o) k.ontwerp = d.o; else if (d.kant) k.kant = d.kant; else if (d.m) k.modellen = k.modellen.includes(d.m) ? k.modellen.filter(x => x !== d.m) : [...k.modellen, d.m].slice(-2); else if (g === 'scene' || g === 'look') { const q = g === 'look' ? k.looks : k.scenes; q.has(d.i) ? q.delete(d.i) : q.add(d.i); } else if (g) k[g] = d.i; else return; teken(); };
  $('#start').onclick = async () => { $('#start').disabled = true; try { const o = STAAT.ontwerpen.find(x => x.id === k.ontwerp), r = await api('/api/shoots', { print: await losPrint(o.lagen[k.kant]), naam: $('#snaam').value || `${STAAT.ontwerpen.find(o => o.id === k.ontwerp).naam}, ${datum(vandaag())}`, datum: vandaag(), ontwerp: k.ontwerp, kant: k.kant, modellen: k.modellen, fotos: [...(k.stijl === 'look' ? k.looks : k.scenes)].map(x => ({ [k.stijl === 'look' ? 'look' : 'scene']: x, licht: k.licht, pose: k.pose, kader: k.kader, stijl: k.stijl, schoenen: k.schoenen, over: k.over, kwaliteit: k.kwaliteit, wens: $('#wens').value })) }); await haal(); location.hash = '#/shoot/' + r.id; } catch (x) { meld(x.message, true); teken(); } };
  return { ververs: teken };
}

function shoot(id) {
  const e = $('#blad'), S = () => STAAT.shoots.find(s => s.id === id), s = S(); if (!s) { location.hash = '#/shoots'; return {}; } const ai = s.soort === 'ai';
  e.innerHTML = `<div class="pagina"><div class="bovenaan"><div><h1 id="titel"></h1><p>${ai ? `AI-beeld met ${h(modelNamen(s))} in ${h(ontwerpNaam(s))}, ${s.kant === 'achter' ? 'achterkant' : 'voorkant'}.` : 'Echte foto’s.'}</p></div><div class="knoppen"><a class="knop" id="zip" href="/api/zip/${id}"></a>${ai ? '' : '<button class="knop hoofd" id="erbij">Foto’s toevoegen</button><input type="file" id="fb" accept="image/jpeg,image/png,image/webp" multiple hidden>'}<button class="knop gevaar" id="weg">Verwijder shoot</button></div></div>
    <div class="gegevens"><label class="veld">Naam<input type="text" data-v="naam" maxlength="80"></label><label class="veld">Datum<input type="date" data-v="datum"></label>${ai ? '' : '<label class="veld">Locatie<input type="text" data-v="locatie" maxlength="120"></label><label class="veld">Fotograaf<input type="text" data-v="fotograaf" maxlength="120"></label>'}<label class="veld breed">Notities<textarea data-v="notitie" placeholder="Wat wil je anders? Bijvoorbeeld: achter de schermen, zwarte hakken, rode studio"></textarea></label>${ai ? '<div class="breed notitiemaak"><button class="knop hoofd" id="uitnotitie">Maak foto met deze notitie</button><span class="uitleg" id="snap"></span></div>' : ''}</div>
    <div class="fotos" id="fotos"></div>
    ${ai ? `<section class="stap" style="margin-top:20px"><h2>Nog een foto in deze shoot</h2><div class="gegevens" style="padding:0;margin:0">${Object.keys(SOORTFOTO).map(g => `<label class="veld">${SOORTFOTO[g]}<select data-n="${g}">${Object.entries(LABEL[g]).map(([i, n]) => `<option value="${i}">${n}</option>`).join('')}</select></label>`).join('')}<label class="vink breed"><input type="checkbox" id="over"> Broek valt over de schoenen</label><label class="veld breed">Jouw wensen, gewoon in het Nederlands<input type="text" data-n="wens" maxlength="600"></label></div><div class="notitiemaak"><button class="knop hoofd" id="meer">Maak foto</button><span class="uitleg" id="duurt"></span></div></section>` : ''}</div>`;
  $$('[data-v]').forEach(v => { v.value = s[v.dataset.v] || ''; v.onchange = () => doe(() => api('/api/shoots/' + id, { [v.dataset.v]: v.value }), 'Bewaard.'); });
  if (ai) { const f = s.fotos.at(-1); if (f) { $$('[data-n]').forEach(v => v.value = f[v.dataset.n] || ({ stijl: 'lookbook', look: 'hoog' }[v.dataset.n] || '')); $('[data-n=kwaliteit]').value = kanEcht() ? 'echt' : 'snel'; $('#over').checked = !!f.over; } const keuze = () => ({ extra: f?.extra || '', over: $('#over').checked, ...Object.fromEntries($$('[data-n]').map(v => [v.dataset.n, v.value])) }), N = $('[data-v=notitie]');
    const S1 = $('[data-n=stijl]'), wissel = () => { const L = S1.value === 'look'; for (const g of ['scene', 'licht', 'pose', 'kader', 'look']) $(`[data-n=${g}]`).parentElement.hidden = (g === 'look') !== L; }; S1.onchange = wissel; wissel();
    const duurt = () => minuten(fotoDuur(s.modellen.length, $('[data-n=kwaliteit]').value)), K1 = $('[data-n=kwaliteit]'), tijd = () => $('#duurt').textContent = `Duurt ${duurt()}.`; K1.onchange = tijd; tijd();
    $('#meer').onclick = () => doe(async () => api(`/api/shoots/${id}/fotos`, { ...keuze(), print: await shootPrint(S()) }), `De foto staat in de rij. Duurt ${duurt()}.`);
    const snap = () => { const b = eigenPlek(begrijp(N.value), S1.value), t = watBegrepen(b); $('#uitnotitie').disabled = !N.value.trim(); $('#snap').textContent = t ? 'Begrepen: ' + t + '.' : ''; return b; }; N.oninput = snap; snap();
    $('#uitnotitie').onclick = () => doe(async () => { await api('/api/shoots/' + id, { notitie: N.value }); return api(`/api/shoots/${id}/fotos`, { ...keuze(), ...snap(), wens: N.value, print: await shootPrint(S()) }); }, 'De foto met je notitie staat in de rij.'); }
  else { $('#erbij').onclick = () => $('#fb').click(); $('#fb').onchange = async ev => { const fs = [...ev.target.files]; ev.target.value = ''; for (const [i, f] of fs.entries()) { meld(`Foto ${i + 1} van ${fs.length} toevoegen`); if (!await doe(async () => api(`/api/shoots/${id}/fotos`, { data: await leesBestand(f) }))) return; } meld('Toegevoegd.'); }; }
  $('#weg').onclick = ev => weghaal(ev.currentTarget, async () => { if (await doe(() => api('/api/verwijder', { soort: 'shoots', id }), 'Shoot verwijderd.')) location.hash = '#/shoots'; });
  const teken = () => { const s = S(); if (!s) return; $('#titel').textContent = s.naam; const klaarN = s.fotos.filter(f => f.beeld), fav = klaarN.filter(f => f.favoriet).length; $('#zip').textContent = fav ? `Download keuze (${fav})` : 'Download alles'; $('#zip').hidden = !klaarN.length;
    $('#fotos').innerHTML = s.fotos.map(f => `<div class="kaart">${f.beeld ? `<div class="fotovak"><button class="plaat" style="cursor:zoom-in" data-open="${f.id}" aria-label="Open foto"><img class="plaat" src="${fotoSrc(f)}" alt="${h(fotoNaam(f))}"></button>${loopt1(f) ? balkje(f) : ''}</div>` : `<div class="wacht">${loopt1(f) ? balkje(f) : `<strong>${STATUS[f.status]}</strong>`}${f.fout ? `<span>${h(f.fout)}</span>` : ''}${['fout', 'gestopt'].includes(f.status) ? `<button class="knop klein" data-opnieuw="${f.id}">Probeer opnieuw</button>` : ''}</div>`}
      <div class="onder"><div>${ai ? `<h3>${fotoNaam(f)}</h3><small>${f.stijl === 'look' ? 'Campagne' : `${f.stijl === 'bts' ? 'Achter de schermen' : LABEL.pose[f.pose]}, ${LABEL.licht[f.licht].toLowerCase()}`}${f.schoenen ? ', ' + LABEL.schoenen[f.schoenen].toLowerCase() : ''}${f.beeld && !loopt1(f) ? ', ' + (LABEL.kwaliteit[f.kwaliteit] || 'Snel').toLowerCase() : ''}</small>${f.beeld && f.fout ? `<small class="mis">Echter maken lukte niet. Open de foto om het nog eens te proberen.</small>` : ''}` : ''}</div><div style="display:flex">${f.beeld ? ico('hart', f.favoriet ? 'Uit keuze halen' : 'Kiezen', `data-fav="${f.id}" data-aan="${f.favoriet ? 1 : ''}" aria-pressed="${f.favoriet}"`).replace('class="icoon"', `class="icoon${f.favoriet ? ' aan' : ''}"`) : ''}${ico('weg', 'Verwijder foto', `data-fweg="${f.id}"`)}</div></div></div>`).join('') || `<div class="leegblad"><p>Nog geen foto's in deze shoot.</p></div>`; kijk?.(); }; teken();
  $('#fotos').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const d = b.dataset; if (d.open) kijker(id, d.open); else if (d.fav) doe(() => api(`/api/fotos/${d.fav}/favoriet`, { aan: !d.aan })); else if (d.opnieuw) doe(() => api(`/api/fotos/${d.opnieuw}/opnieuw`, {})); else if (d.fweg) weghaal(b, () => doe(() => api('/api/verwijder', { soort: 'foto', id: d.fweg }), 'Foto verwijderd.')); };
  return { ververs: teken };
}

// ---------- foto bekijken en print vastzetten ----------
// Zoomen in een foto: scrollen of knijpen, slepen om te schuiven, dubbelklik voor ware grootte
function inzoomen(vak, lens, max = 8) {
  let k = 1, x = 0, y = 0; const vingers = new Map(); let vorigeKnijp = null;
  const leg = () => { const W = vak.clientWidth, H = vak.clientHeight; if (k <= 1.001) { k = 1; x = y = 0; } x = Math.min(0, Math.max(W - W * k, x)); y = Math.min(0, Math.max(H - H * k, y)); lens.style.transform = `translate(${x}px,${y}px) scale(${k})`; lens.style.setProperty('--k', k); vak.classList.toggle('groot', k > 1); const e = $('[data-zoomstand]', vak); if (e) e.textContent = Math.round(k * 100) + '%'; };
  const naar = (n, px = vak.clientWidth / 2, py = vak.clientHeight / 2) => { n = Math.max(1, Math.min(max, n)); x = px - (px - x) * n / k; y = py - (py - y) * n / k; k = n; leg(); };
  const plek = e => { const r = vak.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  vak.addEventListener('wheel', e => { e.preventDefault(); const p = plek(e), s = e.deltaMode ? 16 : 1; if (e.ctrlKey || e.metaKey || !e.deltaX && Math.abs(e.deltaY) >= 100) naar(k * Math.exp(-e.deltaY * s * (e.ctrlKey ? .01 : .002)), ...p); else { x -= e.deltaX * s; y -= e.deltaY * s; leg(); } }, { passive: false });
  vak.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; vingers.set(e.pointerId, plek(e)); try { vak.setPointerCapture(e.pointerId); } catch { } });
  vak.addEventListener('pointermove', e => { const v = vingers.get(e.pointerId); if (!v) return; const n = plek(e); vingers.set(e.pointerId, n);
    if (vingers.size === 2) { const [a, b] = [...vingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (vorigeKnijp) { x += m[0] - vorigeKnijp.m[0]; y += m[1] - vorigeKnijp.m[1]; naar(k * d / vorigeKnijp.d, ...m); } vorigeKnijp = { d, m }; }
    else if (k > 1) { x += n[0] - v[0]; y += n[1] - v[1]; leg(); } });
  const los = e => { vingers.delete(e.pointerId); vorigeKnijp = null; }; vak.addEventListener('pointerup', los); vak.addEventListener('pointercancel', los);
  vak.addEventListener('dblclick', e => { if (!e.target.closest('button')) naar(k > 1 ? 1 : 2.5, ...plek(e)); });
  vak.insertAdjacentHTML('beforeend', '<div class="zoomknop"><button type="button" data-z="uit" aria-label="Uitzoomen">−</button><button type="button" data-z="1" data-zoomstand aria-label="Zoom terug naar passend">100%</button><button type="button" data-z="in" aria-label="Inzoomen">+</button></div>');
  $('.zoomknop', vak).onclick = e => { const z = e.target.dataset.z; if (z) naar(z === 'in' ? k * 1.5 : z === 'uit' ? k / 1.5 : 1); };
  return { get k() { return k; }, naar, vakTonen(q) { const X = q.map(p => p[0]), Y = q.map(p => p[1]), W = vak.clientWidth, H = vak.clientHeight, cx = (Math.min(...X) + Math.max(...X)) / 2, cy = (Math.min(...Y) + Math.max(...Y)) / 2; k = Math.max(1, Math.min(max, W / ((Math.max(...X) - Math.min(...X)) * 2.4), H / ((Math.max(...Y) - Math.min(...Y)) * 2.4))); x = W / 2 - cx * k; y = H / 2 - cy * k; leg(); } };
}
function kijker(sid, fid) {
  const dlg = document.createElement('dialog'); document.body.append(dlg); dlg.onclose = () => { dlg.remove(); kijk = null; }; dlg.setAttribute('aria-label', 'Foto');
  const F = () => STAAT.shoots.find(s => s.id === sid)?.fotos.find(f => f.id === fid), s = STAAT.shoots.find(x => x.id === sid), ai = s.soort === 'ai'; let gezien = '', legt = false, Z = null;
  const tijd = n => `${Math.floor(n / 60)} min ${n % 60} s`;
  const toon = () => { const f = F(); if (!f) return dlg.close(); legt = false; gezien = JSON.stringify(f); const lagen = s.kopie?.lagen?.[s.kant] || [], bezig = loopt1(f);
    dlg.innerHTML = `<div class="kijk"><div class="beeld"><div class="lens"><img class="foto" src="${fotoSrc(f)}" alt="Foto uit ${h(s.naam)}" draggable="false"></div></div><div class="kant"><div style="display:flex;justify-content:space-between;align-items:start"><h2>${h(s.naam)}</h2>${ico('kruis', 'Sluiten', 'id="dicht"')}</div>
      <a class="knop hoofd" download="${slug(s.naam)}.jpg" href="${fotoSrc(f)}">Download foto</a>
      <div class="groep"><h3>Fotostijl</h3><div class="filmkeus klein">${Object.entries(FILM).map(([i, [n, u]]) => `<button type="button" data-film="${i}" title="${u}" aria-pressed="${(f.film || '').split('-')[0] === i}">${n}</button>`).join('')}</div>${f.film ? `<label class="veld">Sterkte<input type="range" id="fsterk" min="20" max="100" step="5" value="${f.film.split('-')[1]}"></label>` : ''}</div>
      ${ai ? `<div class="groep"><h3>Echter maken</h3>${bezig ? balkje(f) : `${kanEcht() ? `<p class="uitleg">${f.kwaliteit === 'top' ? 'Deze foto heeft alle drie de rondes gehad.' : f.kwaliteit === 'echt' ? `Ronde 3 gaat stukje voor stukje over de hele foto: stenen, stof, huid en haar. De foto wordt ook groter. Duurt ${minuten(duurVan('ronde3'))}, de foto van nu blijft bewaard.` : `Een tweede ronde maakt huid, haar en stof echt. Duurt ${minuten(duurVan('ronde2'))}, de foto van nu blijft bewaard.`}</p>${f.kwaliteit === 'top' ? '' : f.kwaliteit === 'echt' ? '<button class="knop" id="detail">Maak topdetail</button>' : '<button class="knop" id="echter">Maak echter</button>'}` : ''}${f.fout ? `<p class="uitleg mis">Lukte niet: ${h(f.fout)}</p>` : ''}${f.vorig ? `<div class="knoppen"><button class="knop klein" id="vergelijk" aria-pressed="false">${kijkTekst(f)}</button><button class="knop klein" id="vorige">${wisselTekst(f)}</button></div>` : ''}`}</div>` : ''}
      ${ai && lagen.length && !bezig ? `<div class="groep"><h3>Print scherp maken</h3><p class="uitleg">Is de print vervormd of verkeerd gespeld? Leg je echte ontwerp er precies overheen.</p><button class="knop" id="pas">Print passend leggen</button>${f.origineel ? '<button class="knop klein" id="oud">Terug naar origineel</button>' : ''}</div>` : ''}
      ${ai ? `<p class="uitleg">Dit is AI-beeld. Zet dat erbij als je het plaatst.</p><details><summary>Instellingen van deze foto</summary><p>Seed ${f.seed}${f.duur ? `, eerste ronde ${tijd(f.duur)}` : ''}${f.duur2 ? `, tweede ronde ${tijd(f.duur2)}` : ''}${f.duur3 ? `, derde ronde ${tijd(f.duur3)}` : ''}</p><p>${h(f.prompt || '')}</p>${f.prompt2 ? `<p>Tweede ronde: ${h(f.prompt2)}</p>` : ''}</details>` : ''}</div></div>`;
    Z = inzoomen($('.beeld', dlg), $('.lens', dlg)); const bij = (q, fn) => { const b = $(q, dlg); if (b) b.onclick = fn; };
    bij('#dicht', () => dlg.close()); bij('#pas', () => passen(lagen)); bij('#oud', async () => { if (await doe(() => api(`/api/fotos/${fid}/origineel`, {}))) toon(); });
    bij('#echter', async ev => { ev.target.disabled = true; await doe(async () => api(`/api/fotos/${fid}/echter`, { print: await shootPrint(s) }), 'De foto staat in de rij voor een tweede ronde.'); toon(); });
    bij('#detail', async ev => { ev.target.disabled = true; await doe(async () => api(`/api/fotos/${fid}/detail`, { print: await shootPrint(s) }), 'De foto staat in de rij voor topdetail.'); toon(); });
    bij('#vorige', async () => { if (await doe(() => api(`/api/fotos/${fid}/vorige`, {}))) toon(); });
    bij('#vergelijk', ev => { const b = ev.target, aan = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', aan); b.textContent = aan ? 'Bekijk deze' : kijkTekst(f); $('.foto', dlg).src = fotoSrc(aan ? { film: f.film, beeld: f.vorig.beeld } : f); });
    const film = async v => { if (await doe(() => api(`/api/fotos/${fid}/film`, { film: v }))) toon(); };
    $$('[data-film]', dlg).forEach(b => b.onclick = () => film(b.dataset.film ? `${b.dataset.film}-${f.film?.split('-')[1] || 70}` : '')); const fs = $('#fsterk', dlg); if (fs) fs.onchange = () => film(`${f.film.split('-')[0]}-${fs.value}`); };
  kijk = () => { if (!legt && dlg.open && JSON.stringify(F()) !== gezien) toon(); };
  async function passen(lagen) {
    legt = true; const pk = $('#pas', dlg); if (pk) { pk.disabled = true; pk.textContent = 'Print zoeken'; } const f = F(), img = $('.foto', dlg), lens = $('.lens', dlg), pr = await printBeeld(lagen, 4, STAAT.fonts); if (!pr) { toon(); return meld('Deze print is leeg.', true); }
    img.src = '/beeld/' + (f.origineel || f.beeld); await img.decode().catch(() => 0); const W = img.clientWidth, H = img.clientHeight, sch = img.naturalWidth / W;
    pr.className = 'warp'; lens.append(pr); let w = W * .34, hh = w * pr.height / pr.width; if (hh > H * .4) { w *= H * .4 / hh; hh = H * .4; }
    const bekend = f.druk?.hoeken || (await api(`/api/fotos/${fid}/zoek`, { print: await shootPrint(s) }).catch(() => 0))?.hoeken; if (!dlg.open) return; let q = bekend ? bekend.map(p => p.map(v => v / sch)) : [[W / 2 - w / 2, H * .5 - hh / 2], [W / 2 + w / 2, H * .5 - hh / 2], [W / 2 + w / 2, H * .5 + hh / 2], [W / 2 - w / 2, H * .5 + hh / 2]];
    const schuif = (i, dx, dy) => { q = q.map((p, j) => i === 4 || i === j ? [p[0] + dx / Z.k, p[1] + dy / Z.k] : p); leg(); };
    const hoek = [0, 1, 2, 3, 4].map(i => { const b = document.createElement('button'); b.className = 'hoek' + (i === 4 ? ' midden' : ''); b.setAttribute('aria-label', i === 4 ? 'Verplaats print' : 'Hoek ' + (i + 1)); lens.append(b);
      b.onpointerdown = e => { b.setPointerCapture(e.pointerId); let v = [e.clientX, e.clientY]; b.onpointermove = m => { schuif(i, m.clientX - v[0], m.clientY - v[1]); v = [m.clientX, m.clientY]; }; b.onpointerup = b.onpointercancel = () => b.onpointermove = null; };
      b.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); schuif(i, ...d); }; return b; });
    function leg() { const m = [q.reduce((a, p) => a + p[0], 0) / 4, q.reduce((a, p) => a + p[1], 0) / 4]; [...q, m].forEach((p, i) => { hoek[i].style.left = p[0] + 'px'; hoek[i].style.top = p[1] + 'px'; }); pr.style.transform = matrix(pr.width, pr.height, q); } leg(); if (bekend) Z.vakTonen(q);
    $('.kant', dlg).innerHTML = `<h2>Print passend leggen</h2><p class="uitleg">${bekend ? 'De print ligt al op de plek waar de studio hem vond. ' : ''}Sleep de vier hoeken op de hoeken van de print in de foto. Het witte bolletje verplaatst alles. Zoom in met + of scrollen, dan kun je precies richten.</p><label><input type="checkbox" id="oudweg" ${f.druk && !f.druk.oud_weg ? '' : 'checked'}> Oude print eerst wegpoetsen</label><label class="vink"><input type="checkbox" id="zien" checked> Print laten zien</label><button class="knop hoofd" id="ok">Zet vast</button><button class="knop" id="annuleer">Annuleer</button>`;
    $('#zien', dlg).onchange = e => pr.style.visibility = e.target.checked ? '' : 'hidden';
    $('#annuleer', dlg).onclick = toon; $('#ok', dlg).onclick = async ev => { ev.target.disabled = true; ev.target.textContent = 'Bezig'; const r = await doe(() => api(`/api/fotos/${fid}/print`, { hoeken: q.map(p => p.map(v => v * sch)), print: pr.toDataURL('image/png'), oud_weg: $('#oudweg', dlg).checked }), 'De echte print staat erop.'); if (r) toon(); else { ev.target.disabled = false; ev.target.textContent = 'Zet vast'; } };
  }
  toon(); dlg.showModal();
}
function matrix(w, hh, q) { // projectie van rechthoek w x hh naar vier punten, als CSS matrix3d
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1 || 1e-6, g = (sx * dy2 - dx2 * sy) / D, k = (dx1 * sy - sx * dy1) / D;
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / hh, (y3 - y0 + k * y3) / hh, 0, k / hh, 0, 0, 1, 0, x0, y0, 0, 1].map(v => +v.toFixed(8)).join()})`;
}

// ---------- navigatie ----------
let beurtje = 0;
async function ga() {
  const n = ++beurtje; if (scherm?.sluit) await scherm.sluit(); if (n !== beurtje) return; $$('dialog').forEach(d => d.close()); const [, a, b, c] = (location.hash || '#/ontwerpen').split('/'), e = $('#blad'); e.onclick = null; scherm = null; scrollTo(0, 0);
  const tab = { ontwerp: 'ontwerpen', shoot: 'shoots', logo: 'logos', 'shoot-nieuw': 'shoots', stuk: 'kleding', 'stuk-nieuw': 'kleding', vlakken: 'kleding', vervorm: 'kleding' }[a] || a; $$('.kop nav a').forEach(x => x.hash === '#/' + tab ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  const s = a === 'ontwerp' ? await openEditor(b, c) : a === 'kleding' ? stukken() : a === 'stuk-nieuw' ? stukNieuw(b) : a === 'stuk' ? stuk(b) : a === 'vlakken' ? await vlakkenMaker(b) : a === 'vervorm' ? await vervormer(b) : a === 'logos' ? logos() : a === 'logo' ? await logoMaker(b) : a === 'modellen' ? modellen() : a === 'drops' ? drops() : a === 'shoots' ? shoots() : a === 'shoot' ? shoot(b) : a === 'shoot-nieuw' ? shootNieuw(b, c) : ontwerpen(); if (n === beurtje) scherm = s;
}
addEventListener('hashchange', ga); addEventListener('beforeunload', e => { if (scherm?.vies?.()) e.preventDefault(); });
haal().then(() => { ga(); setTimeout(klok, 2500); }).catch(e => { $('#blad').innerHTML = `<div class="pagina"><div class="leegblad"><h2>Geen verbinding</h2><p>${h(e.message)}</p></div></div>`; });
