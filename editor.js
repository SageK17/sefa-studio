// Ontwerptafel
const ICO = {
  op: '<path d="M12 19V5M6 11l6-6 6 6"/>', neer: '<path d="M12 5v14M6 13l6 6 6-6"/>', weg: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>', kopie: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  hart: '<path d="M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z"/>', terug: '<path d="M9 6L4 11l5 5M4 11h10a6 6 0 0 1 0 12"/>', vooruit: '<path d="M15 6l5 5-5 5M20 11H10a6 6 0 0 0 0 12"/>', kruis: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const ico = (n, label, extra = '') => `<button type="button" class="icoon" title="${label}" aria-label="${label}" ${extra}><svg viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg></button>`;

// ---------- meten op de stof ----------
// hoogte van de halsnaad (of taille) in basispunten, met de hand opgemeten op de vaste kledingkaarten
const HALS = { hoodie: [168, 240, 'hals', 'capuchon'], tee: [132, 84], crew: [126, 94], jogger: [31, 31, 'taille', 'taille'], varsity: [136, 82], werkjas: [148, 98], track: [96, 94], puffer: [96, 112], coach: [134, 100], voetbal: [122, 72], pet: [66, 80, 'bovenkant', 'bovenkant'] };
const SLUITING = ['varsity', 'werkjas', 'track', 'puffer', 'coach', 'jack', 'vest', 'jas', 'pak', 'overall'];
const infoCache = new Map(), cmT = v => (Math.abs(v) < .05 ? 0 : v).toFixed(1).replace('.', ',');
function bewaarInfo(k, v) { infoCache.set(k, v); if (infoCache.size > 6) infoCache.delete(infoCache.keys().next().value); return v; }
function stukInfo(s) { // omtrek, midden, hals, onderkant en zijkanten van een kledingkant
  const sl = s.kleding + '-' + s.kant, oud = infoCache.get(sl); if (oud) return oud;
  const d = doek(BW, BH), c = d.getContext('2d', { willReadFrequently: true }); c.drawImage(s.im, 0, 0, BW, BH); const px = c.getImageData(0, 0, BW, BH).data, K = KLEDING[s.kleding], vorm = K.basis || (K.eigen ? K.soort : s.kleding), al = new Uint8Array(BW * BH), eigenPunt = K.punten?.[s.kant] || {}, mid = Math.round(eigenPunt.mid?.[0] ?? K.mid ?? 320);
  for (let i = 0; i < al.length; i++) al[i] = px[i * 4 + 3] > 128 ? 1 : 0;
  const kolom = x => { let a = -1, b = -1; for (let y = 0; y < BH; y++) if (al[y * BW + x]) { if (a < 0) a = y; b = y; } return [a, b]; };
  const stuk = (y, x) => { y = Math.max(0, Math.min(BH - 1, Math.round(y))); x = Math.max(0, Math.min(BW - 1, Math.round(x))); if (!al[y * BW + x]) return null; let l = x, r = x; while (l > 0 && al[y * BW + l - 1]) l--; while (r < BW - 1 && al[y * BW + r + 1]) r++; return [l, r]; };
  const uiterst = y => { y = Math.max(0, Math.min(BH - 1, Math.round(y))); let l = -1, r = -1; for (let x = 0; x < BW; x++) if (al[y * BW + x]) { if (l < 0) l = x; r = x; } return l < 0 ? null : [l, r]; };
  const T = HALS[K.basis || s.kleding], broek = ['jogger', 'broek', 'short', 'rok'].includes(vorm), pet = vorm === 'pet', [top, onder] = kolom(mid), n = s.kant === 'voor' ? 0 : 1, lijf = [];
  const I = { sl: `${K.basis || s.kleding}-${s.kant}`, K, vorm, al, mid, broek, pet, pak: ['pak', 'overall'].includes(vorm), ppc: K.ppc, zak: eigenPunt.zak || [mid, 552], hals: eigenPunt.hals?.[1] ?? (T ? T[n] : top), halsNaam: T ? T[n + 2] || 'hals' : broek ? 'taille' : 'bovenkant', onder, stuk, uiterst, sluiting: n === 0 && SLUITING.includes(vorm), px };
  if (!broek && !pet) { // zijnaad van het lijf: onder de oksel gemeten en naar boven doorgetrokken
    let breed = null, vast = null; const rij = []; for (let y = onder - 8; y > I.hals + 20; y--) { const q = stuk(y, mid); if (!q) continue; if (breed && q[1] - q[0] > breed * 1.09 && rij.length > 12) { vast = [0, 1].map(i => rij.slice(-10).reduce((a, v) => a + v[i], 0) / Math.min(10, rij.length)); I.oksel = y; break; } rij.push(q); const laatst = rij.slice(-14); breed = laatst.reduce((a, v) => a + v[1] - v[0], 0) / laatst.length; lijf[y] = q; }
    I.vast = vast; I.lijf = y => { y = Math.round(Math.max(I.hals + 21, Math.min(onder - 8, y))); if (vast && y <= I.oksel) { const q = stuk(y, mid); return q ? [Math.max(q[0], vast[0]), Math.min(q[1], vast[1])] : vast; } return lijf[y] || vast || stuk(y, mid) || [mid - 100, mid + 100]; };
  }
  if (broek || I.pak) I.benen = [-1, 1].map(k => { let b = 0; for (let y = BH - 1; y > 0 && !b; y--) for (let x = k < 0 ? 0 : mid; x < (k < 0 ? mid : BW); x++) if (al[y * BW + x]) { b = y; break; } return b; });
  return bewaarInfo(sl, I);
}
function naadKaart(I) { // waar ritsen, sluitingen, naden en diepe plooien zitten: 1 = naad, 2 = sluiting in het midden
  if (I.naad) return I.naad; const N = BW * BH, uit = new Uint8Array(N), px = I.px;
  const vaag = (a, r, stap, lang, n) => { const b = new Float32Array(N), of = stap === 1 ? BW : 1, m = 1 / (2 * r + 1); for (let j = 0; j < n; j++) { const o = j * of; let s = 0; for (let i = -r; i <= r; i++) s += a[o + Math.max(0, Math.min(lang - 1, i)) * stap]; for (let i = 0; i < lang; i++) { b[o + i * stap] = s * m; s += a[o + Math.min(lang - 1, i + r + 1) * stap] - a[o + Math.max(0, i - r) * stap]; } } return b; };
  const L = new Float32Array(N), A = new Float32Array(N); for (let i = 0; i < N; i++) { L[i] = px[i * 4]; A[i] = I.al[i]; } const D = vaag(vaag(A, 7, 1, BW, BH), 7, BW, BH, BW);
  const vlekken = (m, houd) => { const st = new Int32Array(N); for (let i0 = 0; i0 < N; i0++) { if (m[i0] !== 1) continue; let n = 0, k = 0, x0 = BW, x1 = 0, y0 = BH, y1 = 0; st[n++] = i0; m[i0] = 2; while (k < n) { const i = st[k++], x = i % BW, y = (i - x) / BW; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y = y + b, j = Y * BW + X; if (X >= 0 && Y >= 0 && X < BW && Y < BH && m[j] === 1) { m[j] = 2; st[n++] = j; } } } const w = houd(x1 - x0 + 1, y1 - y0 + 1, n, (x0 + x1) / 2); if (w) for (let i = 0; i < n; i++) uit[st[i]] = Math.max(uit[st[i]], w); } };
  for (const op of [0, 1]) { // staande en liggende lijnen
    const S = op ? vaag(vaag(L, 6, 1, BW, BH), 6, 1, BW, BH) : vaag(vaag(L, 6, BW, BH, BW), 6, BW, BH, BW), dw = op ? BW : 1;
    for (const teken of [1, -1]) { const R = new Float32Array(N), M = new Uint8Array(N); for (let i = 3 * dw; i < N - 3 * dw; i++) R[i] = teken * ((S[i - 3 * dw] + S[i + 3 * dw]) / 2 - S[i]); for (let i = BW + 1; i < N - BW - 1; i++) if (R[i] > 9 && D[i] > .999 && R[i] >= R[i - dw] && R[i] >= R[i + dw]) for (const q of [-BW - 1, -BW, -BW + 1, -1, 0, 1, BW - 1, BW, BW + 1]) M[i + q] = 1;
      vlekken(M, (w, h, n, x) => { const lang = op ? w : h, dwars = op ? h : w; if (lang < 85 || dwars > lang * .45) return 0; if (!op && I.sluiting && Math.abs(x - I.mid) < 26) return 2; return n < lang * 13 ? 1 : 0; }); }
  }
  for (const k of [I.K.tweede && 1, I.K.derde && 2]) if (k) { const Z = new Float32Array(N); for (let i = 0; i < N; i++) Z[i] = px[i * 4 + k] > 128 ? 1 : 0; const z = vaag(vaag(Z, 3, 1, BW, BH), 3, BW, BH, BW), M = new Uint8Array(N); for (let i = BW + 1; i < N - BW - 1; i++) if (D[i] > .97 && (z[i] > .5) !== (z[i + 1] > .5) || D[i] > .97 && (z[i] > .5) !== (z[i + BW] > .5)) for (const q of [-1, 0, 1, BW, -BW]) M[i + q] = 1; vlekken(M, (w, h, n) => n > 120 ? 1 : 0); }
  for (const v of BOVEN[I.sl] || []) { const xs = v.map(q => q[0]), ys = v.map(q => q[1]); for (let y = Math.floor(Math.min(...ys) - 8); y < Math.max(...ys) + 8; y++) uit.fill(0, y * BW + Math.floor(Math.min(...xs) - 9), y * BW + Math.ceil(Math.max(...xs) + 9)); } // losse koordjes zijn geen naad
  return I.naad = uit;
}
function vastePlekken(I, kant) { // x, y = midden, of boven/onder = waar de rand van de print komt. b, h = gebruikelijke maat in cm
  const c = I.ppc, m = I.mid, H = I.hals, [zx, zy, zw, zh] = I.K.zone[kant], voor = kant === 'voor', uit = [], vorm = I.vorm, zet = (id, naam, p) => uit.push({ id, naam, ...p });
  if (I.pet) { zet('klein', voor ? 'Voorkant klein' : 'Achterkant klein', { x: zx, y: zy, b: 6, h: 3.5 }); zet('groot', voor ? 'Voorkant groot' : 'Achterkant groot', { x: zx, y: zy, b: zw * .95, h: zh * .95 }); if (voor) zet('klep', 'Klep', { x: zx, y: 548, b: 8, h: 2 }); return uit; }
  if (I.broek) { const kort = vorm !== 'jogger' && vorm !== 'broek', been = zx > m ? 1 : 0, yo = I.benen[been], q = I.stuk(yo - 5 * c, zx) || [zx - 40, zx + 40]; zet('heup', voor ? 'Bij de zak' : 'Achterzak', { x: zx, y: H + (kort ? 17 : 24) * c, b: 7, h: 6 }); zet('been', kort ? 'Midden been' : 'Bovenbeen', { x: zx, y: zy, b: zw * .8, h: 10 }); zet('groot', 'Groot op been', { x: zx, y: zy + (kort ? 0 : 4 * c), b: zw, h: zh }); zet('zoom', 'Onderzoom', { x: (q[0] + q[1]) / 2, onder: yo - 5 * c, b: 7, h: 4 }); return uit; }
  const rib = ['hoodie', 'crew', 'varsity', 'puffer', 'trui'].includes(vorm) ? (I.K.eigen && !I.K.basis ? 8 : 13) : 5, L = I.lijf(I.onder - 60), hoodie = vorm === 'hoodie';
  if (voor) { zet('borst', 'Linkerborst', zw < 16 ? { x: zx, y: zy, b: 9, h: 8 } : { x: m + (I.lijf(H + 14 * c)[1] - m) * .5, y: H + 14 * c, b: 9, h: 8 }); zet('midborst', 'Midden borst', { x: m, boven: H + 8 * c, b: 20, h: 9 }); zet('groot', 'Groot midden', { x: m, boven: H + 8 * c, b: 32, h: hoodie ? 38 : 40 }); }
  else { zet('nek', 'Nek', { x: m, boven: H + 3 * c, b: 8, h: 5 }); zet('rughoog', 'Rug hoog', { x: m, boven: H + (hoodie ? 3 : 7) * c, b: 30, h: 10 }); zet('rugmidden', 'Rug midden', { x: m, boven: H + (hoodie ? 4 : 11) * c, b: 34, h: 42 }); }
  if (vorm !== 'vest') for (const [id, naam, k] of [['mouwl', 'Linkermouw', voor ? 1 : 0], ['mouwr', 'Rechtermouw', voor ? 0 : 1]]) { // links is links voor wie het draagt
    const kort = ['tee', 'voetbal', 'shirt'].includes(vorm), meet = y => { const u = I.uiterst(y), l = I.lijf(y); return u && [(u[k] + l[k]) / 2, Math.abs(u[k] - l[k])]; }, y = H + (kort ? 15 : 27) * c, a = meet(y - 4 * c), b = meet(y + 4 * c), n = meet(y); if (!n || n[1] < 5 * c) continue; const hoek = a && b ? Math.atan2(a[0] - b[0], 8 * c) * 180 / Math.PI : 0; zet(id, naam, { x: n[0], y, b: n[1] / c * .6, h: 8, rot: Math.round(Math.max(-35, Math.min(35, hoek))) }); }
  if (hoodie && voor) zet('zak', 'Op de zak', { x: I.zak[0], y: I.zak[1], b: 16, h: 7 }); if (vorm === 'werkjas' && voor) zet('zak', 'Op de zak', { x: 440, y: 350, b: 8, h: 8 });
  if (I.pak) { const k = voor ? 1 : 0, s = voor ? 1 : -1, yo = I.benen[k] - 6 * c, q = I.stuk(yo, m + s * 14 * c) || [m + s * 14 * c - 20, m + s * 14 * c + 20], y = I.onder + 12 * c, o = I.stuk(y, m + s * 12 * c) || q; zet('been', 'Bovenbeen', { x: (o[0] + o[1]) / 2, y, b: 11, h: 10 }); zet('zoom', 'Broekzoom', { x: (q[0] + q[1]) / 2, onder: yo, b: 7, h: 4 }); return uit; }
  zet('zoom', 'Onderzoom', { x: voor ? m + (L[1] - m) * .62 : m - (m - L[0]) * .62, onder: I.onder - rib * c, b: 7, h: 4 }); return uit;
}
function kader(l) { const [w, h] = maat(l), a = (l.rot || 0) * Math.PI / 180, W = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) / 2, H = (Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))) / 2; return [l.x - W, l.y - H, l.x + W, l.y + H]; }
function afstanden(I, l) { // streepjes van de laag naar de vaste punten van het kledingstuk: [naam, x0, y0, x1, y1, cm]
  const [x0, y0, x1, y1] = kader(l), c = I.ppc, uit = [], lijn = (naam, ...q) => uit.push([naam, ...q, (q[0] === q[2] ? q[3] - q[1] : Math.abs(q[2] - q[0])) / c]); let boven = I.hals, onder = I.onder, zij;
  if (I.broek) { zij = I.stuk(l.y, l.x); onder = I.benen[l.x > I.mid ? 1 : 0]; } else if (I.pet) { zij = I.stuk(l.y, l.x); } else { zij = I.lijf(l.y); const u = I.uiterst(l.y); if (u && (l.x > zij[1] || l.x < zij[0])) { const k = l.x > zij[1] ? 1 : 0; zij = k ? [zij[1], u[1]] : [u[0], zij[0]]; for (let y = BH - 1; y > 0; y--) { const q = I.uiterst(y); if (q && (k ? q[1] > zij[0] + 10 : q[0] < zij[1] - 10)) { onder = y; break; } } } }
  lijn(I.halsNaam, l.x, boven, l.x, y0); if (I.pak && onder === I.onder) onder = I.benen[l.x > I.mid ? 1 : 0]; lijn(I.pet ? 'onderkant' : I.pak && onder > I.onder ? 'broekzoom' : 'onderzoom', l.x, y1, l.x, onder); lijn('midden', I.mid, l.y, l.x, l.y); if (zij) { const links = x0 - zij[0], rechts = zij[1] - x1; links < rechts ? lijn('zijkant', zij[0], l.y, x0, l.y) : lijn('zijkant', x1, l.y, zij[1], l.y); if (Math.min(links, rechts) < 0) uit.at(-1)[5] = Math.min(links, rechts) / c; }
  return uit;
}
const proefDoek = doek(BW, BH);
function controleer(I, l) { // hoeveel van de print valt buiten de stof, en ligt hij over een rits of naad?
  const c = proefDoek.getContext('2d', { willReadFrequently: true }), [a, b, d, e] = vak([l]).map(Math.round), x0 = Math.max(0, a - 2), y0 = Math.max(0, b - 2), w = Math.min(BW, d + 2) - x0, h = Math.min(BH, e + 2) - y0, heel = Math.max(1, (d - a) * (e - b)); if (w < 1 || h < 1) return { buiten: 1, naad: 0, rits: 0 };
  c.resetTransform(); c.clearRect(0, 0, BW, BH); tekenLaag(c, { ...l, dekking: 1 }); const p = c.getImageData(x0, y0, w, h).data, N = naadKaart(I); let n = 0, uit = 0, naad = 0, rits = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 110) { n++; const i = (y + y0) * BW + x + x0; if (!I.al[i]) uit++; else if (N[i] === 2) rits++; else if (N[i]) naad++; }
  const [k0, k1, k2, k3] = kader(l), weg = 1 - Math.max(0, Math.min(BW, k2) - Math.max(0, k0)) * Math.max(0, Math.min(BH, k3) - Math.max(0, k1)) / Math.max(1, (k2 - k0) * (k3 - k1)); // deel buiten het hele beeld
  return { buiten: n ? Math.min(1, uit / n * (1 - weg) + weg) : 1, naad: naad / Math.max(1, Math.sqrt(n)), rits: rits / Math.max(1, Math.sqrt(n)) };
}

async function openEditor(id, logoId) {
  const blad = $('#blad'); let o = id === 'nieuw' ? null : STAAT.ontwerpen.find(x => x.id === id);
  if (id !== 'nieuw' && !o) { location.hash = '#/ontwerpen'; return; }
  const doc = o ? JSON.parse(JSON.stringify({ id: o.id, naam: o.naam, kleding: o.kleding, kleur: o.kleur, kleur2: o.kleur2 || o.kleur, kleur3: o.kleur3 || o.kleur, lagen: o.lagen })) : { naam: 'Ontwerp ' + (STAAT.ontwerpen.length + 1), kleding: 'hoodie', kleur: '#17181a', kleur2: '#f1ebdd', kleur3: '#5a1b25', lagen: { voor: [], achter: [] } };
  if (!o && logoId?.startsWith('stuk-')) { const k = logoId.slice(5); logoId = undefined; if (KLEDING[k]?.af) { doc.kleding = k; doc.naam = KLEDING[k].naam; [doc.kleur, doc.kleur2, doc.kleur3] = KLEDING[k].kleuren; } }
  for (const k of ['voor', 'achter']) doc.lagen[k] ??= [];
  let kant = 'voor', keus = null, pen = null, vies = false, timer = 0, bezig = null, weg = false, sleep = null, snaps = [], stofNu = null, beeldNu = null, beurt = 0, wijst = null, toonMaten = 0, gepland = 0, vangnet = 0, leegTik = null;
  const geschiedenis = [JSON.stringify([doc.kleding, doc.kleur, doc.kleur2, doc.lagen, doc.kleur3])]; let plek = 0;
  const L = () => doc.lagen[kant], gekozen = () => L().find(l => l.id === keus);

  blad.innerHTML = `<div class="editor">
    <aside class="zij" aria-label="Toevoegen en lagen">
      <div class="groep"><h2>Toevoegen</h2>
        <button class="knop" data-t="tekst">Tekst</button><button class="knop" data-t="beeld">Eigen afbeelding of logo</button>
        <button class="knop" data-t="vorm">Vorm</button><button class="knop" data-t="pen" aria-pressed="false">Vrij tekenen</button>
        <input type="file" id="bestand" accept="image/png,image/jpeg,image/webp" hidden></div>
      <div class="groep"><h2>Grafiek laten maken</h2>
        <label class="veld"><small>Beschrijf in het Engels, dat snapt het model het best. Duurt ongeveer een minuut.</small><textarea id="grafiektekst" placeholder="a roaring leopard head, two colours"></textarea></label>
        <button class="knop" id="maakgrafiek">Maak grafiek</button><div class="grafieken" id="grafieken"></div></div>
      <div class="groep"><h2>Lagen</h2><ul class="lagen" id="lagen"></ul></div>
    </aside>
    <section class="tafel" aria-label="Ontwerptafel">
      <div class="balk"><input type="text" id="naam" aria-label="Naam van het ontwerp" maxlength="80"><span class="keuze" id="kanten"></span>${ico('terug', 'Ongedaan maken', 'id="undo"')}${ico('vooruit', 'Opnieuw', 'id="redo"')}<span class="bewaard" id="bewaard"></span><span class="rek"></span>
        <button class="knop" id="export">Drukbestand</button><button class="knop hoofd" id="naarshoot">Fotoshoot maken</button></div>
      <div class="strook" id="stukken" role="group" aria-label="Kledingstuk kiezen">${Object.entries(KLEDING).filter(([k, v]) => !v.eigen || v.toon || k === doc.kleding).sort((a, b) => !!b[1].eigen - !!a[1].eigen).map(([k, v]) => `<button data-stuk="${k}"><img src="/kleding/${k}-mini.png" alt="">${h(v.naam)}</button>`).join('')}</div>
      <div class="vlak"><canvas id="rond" hidden tabindex="0" aria-label="Kledingstuk in 3D. Sleep of gebruik de pijltjes om te draaien."></canvas><canvas id="tafel" tabindex="0" aria-label="Kledingstuk met je ontwerp. Pijltjes verplaatsen de gekozen laag, Delete verwijdert hem."></canvas>
        <p class="ed-let" id="let" role="status" hidden></p></div>
      <div class="strook logos" id="elogos" role="group" aria-label="Logo op deze kant zetten"></div>
      <div class="balk ed-onder"><span class="uitleg" id="hint"></span>
        <div class="ed-zoom" role="group" aria-label="Inzoomen"><button type="button" data-z="laag" title="Zoom naar de gekozen laag">Naar laag</button><button type="button" data-z="pas" title="Alles in beeld (toets 0)">Passend</button><button type="button" data-z="min" aria-label="Uitzoomen" title="Uitzoomen (toets -)">−</button><output id="zoompct" aria-live="off">100%</output><button type="button" data-z="plus" aria-label="Inzoomen" title="Inzoomen (toets +)">+</button></div></div>
    </section>
    <aside class="zij" aria-label="Eigenschappen" id="eig"></aside></div>`;
  const cv = $('#tafel'), cx = cv.getContext('2d'); $('#naam').value = doc.naam;
  // tweede vinger erbij: het slepen van de laag stopt en het knijpen begint
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !e.isPrimary) { if (sleep) { Object.assign(sleep.l, sleep.b); sleep = null; snaps = []; } if (pen) pen.nu = null; wijst = null; leegTik = null; } }, true);
  const Z = zoomer(cv, { max: 12, teken: () => { zoomStand(); verf2(); }, magSchuiven: e => { if (pen || raak(punt(e))) return false; leegTik = [e.clientX, e.clientY]; return true; } });

  // ---------- bewaren ----------
  function gewijzigd(stap = true) {
    vies = true; $('#bewaard').textContent = 'Bewaren…'; clearTimeout(timer); timer = setTimeout(bewaar, 1200);
    if (stap) { const s = JSON.stringify([doc.kleding, doc.kleur, doc.kleur2, doc.lagen, doc.kleur3]); if (s !== geschiedenis[plek]) { geschiedenis.splice(plek + 1); geschiedenis.push(s); if (geschiedenis.length > 80) geschiedenis.shift(); plek = geschiedenis.length - 1; } }
    knoppen();
  }
  async function bewaar() {
    clearTimeout(timer); if (bezig) { await bezig; if (!vies) return; } if (!vies && doc.id) return;
    bezig = (async () => {
      vies = false;
      try {
        const m = {}; for (const k of KLEDING[doc.kleding].kanten) m[k] = await mock(doc.kleding, k, doc.kleur, doc.lagen[k], STAAT.fonts, doc.kleur2, doc.kleur3);
        for (const k of ['voor', 'achter']) doc.lagen[k].forEach(l => { if (l.kleur) l.kleur_en = kleurEn(l.kleur); });
        const r = await api('/api/ontwerpen', { ...doc, kleur_en: STOF.find(s => s[1] === doc.kleur)?.[2] || kleurEn(doc.kleur), kleur2_en: KLEDING[doc.kleding].tweede ? STOF.find(s => s[1] === doc.kleur2)?.[2] || kleurEn(doc.kleur2) : '', kleur3_en: KLEDING[doc.kleding].derde ? STOF.find(s => s[1] === doc.kleur3)?.[2] || kleurEn(doc.kleur3) : '', mock: m });
        if (!doc.id) { doc.id = r.id; if (!weg) history.replaceState(null, '', '#/ontwerp/' + r.id); }
        await haal(); if (!weg && !vies) $('#bewaard').textContent = 'Bewaard';
      } catch (e) { vies = true; if (!weg) $('#bewaard').textContent = 'Bewaren mislukt'; meld(e.message, true); }
    })(); await bezig; bezig = null;
  }
  function stapNaar(n) { if (n < 0 || n >= geschiedenis.length) return; plek = n; [doc.kleding, doc.kleur, doc.kleur2, doc.lagen, doc.kleur3] = JSON.parse(geschiedenis[n]); if (!KLEDING[doc.kleding].kanten.includes(kant)) kant = 'voor'; keus = null; gewijzigd(false); alles(); }
  function knoppen() { $('#undo').disabled = plek === 0; $('#redo').disabled = plek >= geschiedenis.length - 1; }

  // ---------- tekenen ----------
  const basis = () => { const w = cv.width, h = cv.height, s = Math.min(w / (BW + 20), h / (BH - 10)); return { s, x: w / 2 - 320 * s, y: h / 2 - 382 * s }; };
  const zicht = () => { const b = basis(); return { s: b.s * Z.k, x: b.x * Z.k + Z.x, y: b.y * Z.k + Z.y }; }, PR = () => devicePixelRatio || 1, info = () => stofNu && stukInfo(stofNu);
  function verf2() { if (document.hidden) return verf3(); if (gepland) return; const doe = () => { if (!gepland) return; cancelAnimationFrame(gepland); clearTimeout(vangnet); gepland = 0; if (!weg) verf3(); }; gepland = requestAnimationFrame(doe); vangnet = setTimeout(doe, 60); } // hooguit een keer per beeldje
  async function teken() {
    const n = ++beurt; await zorgLagen(L(), STAAT.fonts);
    let s; try { s = await stof(doc.kleding, kant, doc.kleur, 2, doc.kleur2, doc.kleur3); } catch (e) { return meld(e.message, true); }
    if (n !== beurt || weg) return; stofNu = s; beeldNu = null; verf2(); velden(); straksControle(); if (rond) teken3d();
  }
  function snel() { if (stofNu) { beeldNu = null; verf2(); velden(); } else teken(); } // tijdens slepen: alles staat al klaar
  function stofOp(c, v, w, h) { if (tekenVenster(c, stofNu, L(), v, w, h)) return; beeldNu ??= tekenKleding(stofNu, L(), 2); c.imageSmoothingQuality = 'high'; c.drawImage(beeldNu, v.x, v.y, BW * v.s, BH * v.s); }
  const spook = doek(4, 4), vastDoek = doek(4, 4); let vastSl = '';
  function stofVlug(z, w, h) { // alleen het stukje rond de laag die beweegt wordt elk beeldje opnieuw uitgerekend, de rest blijft staan
    const l = sleep?.beweegt ? sleep.l : null, rest = l ? L().filter(q => q !== l) : L(), sl = [stofNu.kleding, kant, stofNu.kleur, z.s, z.x, z.y, w, h, JSON.stringify(rest)].join('|');
    if (sl !== vastSl) { if (vastDoek.width !== w || vastDoek.height !== h) { vastDoek.width = w; vastDoek.height = h; } const v = vastDoek.getContext('2d'); v.clearRect(0, 0, w, h); if (!tekenVenster(v, stofNu, rest, z, w, h)) { vastSl = ''; return stofOp(cx, z, w, h); } vastSl = sl; }
    if (!l) return cx.drawImage(vastDoek, 0, 0); const [a, b, c, d] = vak([l]), m = 6, g = [Math.floor((a - m) * z.s + z.x), Math.floor((b - m) * z.s + z.y), Math.ceil((c + m) * z.s + z.x), Math.ceil((d + m) * z.s + z.y)].map((q, i) => Math.max(0, Math.min(i % 2 ? h : w, q)));
    cx.save(); cx.beginPath(); cx.rect(0, 0, w, h); cx.rect(g[0], g[1], g[2] - g[0], g[3] - g[1]); cx.clip('evenodd'); cx.drawImage(vastDoek, 0, 0); cx.restore(); tekenVenster(cx, stofNu, L(), z, w, h, g); }
  function verf3() {
    const z = zicht(), K = KLEDING[doc.kleding], [zx, zy, zw, zh] = K.zone[kant], dpr = PR(), w = cv.width, hh = cv.height; if (!w || !hh) return; cx.resetTransform(); cx.clearRect(0, 0, w, hh);
    // snijmat: lijnen om de 10 cm, dichtbij ook om de centimeter
    const ox = z.x + (K.mid || 320) * z.s, oy = z.y + 382 * z.s, mat = (st, kleur) => { cx.strokeStyle = kleur; cx.lineWidth = 1; cx.beginPath(); for (let x = ((ox % st) + st) % st; x < w; x += st) { cx.moveTo(Math.round(x) + .5, 0); cx.lineTo(Math.round(x) + .5, hh); } for (let y = ((oy % st) + st) % st; y < hh; y += st) { cx.moveTo(0, Math.round(y) + .5); cx.lineTo(w, Math.round(y) + .5); } cx.stroke(); };
    if (K.ppc * z.s > 14 * dpr) mat(K.ppc * z.s, '#d3dbde'); mat(K.ppc * 10 * z.s, '#c0cacf');
    const l = gekozen();
    if (stofNu) { // wat buiten de stof valt blijft als schim te zien
      if (l) { cx.setTransform(z.s, 0, 0, z.s, z.x, z.y); cx.globalAlpha = 1; tekenLaag(cx, { ...l, dekking: .22 }); cx.resetTransform(); }
      stofVlug(z, w, hh); }
    if (l || pen) { const w = zw * K.ppc * z.s, h = zh * K.ppc * z.s, X = z.x + zx * z.s - w / 2, Y = z.y + zy * z.s - h / 2; for (const [k, d] of [['#fff', 0], ['#1d3fe0', 5 * dpr]]) { cx.setLineDash([5 * dpr, 5 * dpr]); cx.lineDashOffset = d; cx.strokeStyle = k; cx.lineWidth = dpr; cx.strokeRect(X, Y, w, h); } cx.setLineDash([]);
      if (!maten()) { cx.font = `600 ${12 * dpr}px Archivo`; const t = `Drukvlak ± ${zw} × ${zh} cm`, tw = cx.measureText(t).width; cx.fillStyle = '#fff'; cx.fillRect(X, Y - 20 * dpr, tw + 12 * dpr, 19 * dpr); cx.fillStyle = '#15191c'; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.fillText(t, X + 6 * dpr, Y - 6 * dpr); } }
    if (l && maten()) meetlijnen(l, z, dpr);
    for (const q of snaps) { cx.strokeStyle = '#d6246e'; cx.lineWidth = 1.5 * dpr; cx.beginPath(); if (q.x != null) { cx.moveTo(z.x + q.x * z.s, 0); cx.lineTo(z.x + q.x * z.s, hh); } if (q.y != null) { cx.moveTo(0, z.y + q.y * z.s); cx.lineTo(w, z.y + q.y * z.s); } cx.stroke(); if (q.naam) etiket(q.naam, q.x != null && q.y == null ? z.x + q.x * z.s : z.x + (q.x ?? l?.x ?? 320) * z.s, q.y != null && q.x == null ? z.y + q.y * z.s : 16 * dpr, dpr, '#d6246e', '#fff'); }
    if (l) { const [w, h] = maat(l); cx.save(); cx.translate(z.x + l.x * z.s, z.y + l.y * z.s); cx.rotate((l.rot || 0) * Math.PI / 180); const W = Math.max(w * z.s / 2 + 6 * dpr, 20 * dpr), H = Math.max(h * z.s / 2 + 6 * dpr, 20 * dpr);
      cx.strokeStyle = '#1d3fe0'; cx.lineWidth = 2 * dpr; cx.strokeRect(-W, -H, 2 * W, 2 * H); cx.beginPath(); cx.moveTo(0, -H); cx.lineTo(0, -H - 24 * dpr); cx.stroke();
      const bol = (x, y) => { cx.beginPath(); cx.arc(x, y, 7 * dpr, 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.stroke(); }; bol(0, -H - 24 * dpr); for (const a of [-1, 1]) for (const b of [-1, 1]) bol(a * W, b * H); cx.restore(); }
    if (pen?.nu) { cx.setTransform(z.s, 0, 0, z.s, z.x, z.y); cx.strokeStyle = pen.kleur; cx.lineWidth = pen.dikte; cx.lineCap = cx.lineJoin = 'round'; cx.beginPath(); pen.nu.forEach((p, i) => i ? cx.lineTo(...p) : cx.moveTo(...p)); if (pen.nu.length < 2) cx.lineTo(...pen.nu[0]); cx.stroke(); cx.resetTransform(); }
    if (wijst && stofNu && Z.k < 2.5 && (sleep?.beweegt || pen?.nu)) loep(z, dpr);
  }
  const maten = () => sleep?.beweegt && sleep.wat !== 'draai' || performance.now() < toonMaten;
  function etiket(t, x, y, dpr, vlak = '#15191c', letter = '#fff') { cx.font = `650 ${12 * dpr}px Archivo`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; const w = cx.measureText(t).width + 12 * dpr, h = 20 * dpr; x = Math.max(w / 2 + 4, Math.min(cv.width - w / 2 - 4, x)); y = Math.max(h / 2 + 4, Math.min(cv.height - h / 2 - 4, y)); cx.fillStyle = vlak; cx.beginPath(); cx.roundRect(x - w / 2, y - h / 2, w, h, 5 * dpr); cx.fill(); cx.fillStyle = letter; cx.fillText(t, x, y + dpr); }
  function meetlijnen(l, z, dpr) { const I = info(); if (!I) return; const [k0, k1, k2, k3] = kader(l).map((v, i) => v * z.s + (i % 2 ? z.y : z.x));
    for (const [naam, x0, y0, x1, y1, cm] of afstanden(I, l)) { const a = [x0 * z.s + z.x, y0 * z.s + z.y], b = [x1 * z.s + z.x, y1 * z.s + z.y], staand = x0 === x1; if (naam === 'midden') { if (Math.abs(cm) < .05) continue; a[1] = b[1] = k3 + 13 * dpr; }
      for (const [k, d] of [['#fff', 4], ['#15191c', 1.5]]) { cx.strokeStyle = k; cx.lineWidth = d * dpr; cx.beginPath(); cx.moveTo(...a); cx.lineTo(...b); for (const q of [a, b]) { cx.moveTo(q[0] - (staand ? 5 * dpr : 0), q[1] - (staand ? 0 : 5 * dpr)); cx.lineTo(q[0] + (staand ? 5 * dpr : 0), q[1] + (staand ? 0 : 5 * dpr)); } cx.stroke(); }
      // etiket op het zichtbare deel van de lijn, naast de laag en niet eroverheen
      let mx = (Math.max(0, Math.min(a[0], b[0])) + Math.min(cv.width, Math.max(a[0], b[0]))) / 2, my = (Math.max(0, Math.min(a[1], b[1])) + Math.min(cv.height, Math.max(a[1], b[1]))) / 2; if (naam === 'midden') { my = k3 + 30 * dpr; mx = (a[0] + b[0]) / 2; } else if (naam === 'zijkant') { mx = b[0] > k2 - 1 && x0 * z.s + z.x >= k2 - 1 ? Math.max(mx, k2 + 48 * dpr) : Math.min(mx, k0 - 48 * dpr); } else if (/zoom|onderkant/.test(naam)) my = Math.max(my, k3 + 46 * dpr); else my = Math.min(my, k1 - 46 * dpr);
      etiket(`${cmT(cm)} cm ${naam === 'midden' ? 'uit het midden' : naam}`, mx, my, dpr, cm < -.05 ? '#a3271b' : '#15191c'); } }
  function loep(z, dpr) { // vergrootglas naast de muis, zodat je precies ziet waar je iets neerzet
    const r = Math.round(Math.min(74, cv.clientWidth * .17) * dpr), [px, py] = wijst, f = 3.2, d = 2 * r; let X = px + r * 1.35, Y = py - r * 1.35; if (X + r > cv.width - 4) X = px - r * 1.35; if (Y - r < 4) Y = py + r * 1.35; if (spook.width !== d) spook.width = spook.height = d; const c = spook.getContext('2d'), v = { s: z.s * f, x: r - (px - z.x) * f, y: r - (py - z.y) * f }; c.resetTransform(); c.fillStyle = '#dce2e4'; c.fillRect(0, 0, d, d); stofOp(c, v, d, d);
    if (pen?.nu) { c.setTransform(v.s, 0, 0, v.s, v.x, v.y); c.strokeStyle = pen.kleur; c.lineWidth = pen.dikte; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pen.nu.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); c.resetTransform(); }
    c.strokeStyle = '#d6246e'; c.lineWidth = dpr; c.beginPath(); for (const q of snaps) { if (q.x != null) { c.moveTo(q.x * v.s + v.x, 0); c.lineTo(q.x * v.s + v.x, d); } if (q.y != null) { c.moveTo(0, q.y * v.s + v.y); c.lineTo(d, q.y * v.s + v.y); } } c.stroke();
    c.strokeStyle = '#1d3fe0'; c.lineWidth = 1.5 * dpr; c.beginPath(); for (const [a, b, g, e] of [[-10, 0, -3, 0], [3, 0, 10, 0], [0, -10, 0, -3], [0, 3, 0, 10]]) { c.moveTo(r + a * dpr, r + b * dpr); c.lineTo(r + g * dpr, r + e * dpr); } c.stroke();
    cx.save(); cx.beginPath(); cx.arc(X, Y, r, 0, 7); cx.clip(); cx.drawImage(spook, X - r, Y - r); cx.restore(); cx.strokeStyle = '#fff'; cx.lineWidth = 4 * dpr; cx.beginPath(); cx.arc(X, Y, r, 0, 7); cx.stroke(); cx.strokeStyle = '#15191c'; cx.lineWidth = 1.5 * dpr; cx.beginPath(); cx.arc(X, Y, r + 2 * dpr, 0, 7); cx.stroke(); }
  // ---------- waarschuwen ----------
  let ctimer = 0; const straksControle = () => { clearTimeout(ctimer); ctimer = setTimeout(controle, 160); };
  function controle() { const I = info(), e = $('#let'); if (weg || !I || !e || sleep) return; const l = gekozen(), zin = q => { const r = controleer(I, q), p = Math.round(r.buiten * 100); if (r.buiten > .97) return 'ligt helemaal naast de stof'; const a = []; if (r.buiten > .004) a.push(`valt voor ${Math.max(1, p)}% buiten de stof`); if (r.rits > .5) a.push('ligt over de rits of sluiting'); else if (r.naad > .9) a.push('ligt over een naad of diepe plooi'); return a.join(' en '); };
    let t = '', ernstig = false; const lijst = l ? [l] : L(); for (const q of lijst.slice(0, 14)) { const s = zin(q); if (s) { t = `${l ? 'Let op: deze laag' : 'Let op: ' + naamVan(q).slice(0, 24)} ${s}.`; ernstig = /buiten|naast/.test(s); if (!ernstig || /rits|naad/.test(s)) t += ' Vraag je drukker of dat kan.'; break; } }
    e.textContent = t; e.hidden = !t || rond; e.classList.toggle('erg', ernstig); }
  function zoomStand() { const k = (rond ? Z3 : Z)?.k || 1; $('#zoompct').textContent = Math.round(k * 100) + '%'; $('[data-z=min]').disabled = $('[data-z=pas]').disabled = k <= 1.001; $('[data-z=plus]').disabled = k >= (rond ? 5.99 : 11.99); $('[data-z=laag]').disabled = rond || !gekozen(); if (!rond) hint(); }
  function naarLaag() { const l = gekozen(); if (!l) return; const b = basis(), [x0, y0, x1, y1] = kader(l); Z.vak(b.x + x0 * b.s, b.y + y0 * b.s, b.x + x1 * b.s, b.y + y1 * b.s, 1.7); }
  function zoomKnop(k) { const q = rond ? Z3 : Z; if (k === 'laag') naarLaag(); else if (k === 'pas') q.terug(); else q.naar(k === 'plus' ? q.k * 1.5 : q.k / 1.5); }
  $('.ed-zoom').onclick = e => { const b = e.target.closest('[data-z]'); if (b) zoomKnop(b.dataset.z); };
  function maatCv() { const d = PR(), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h || cv.width === w && cv.height === h) return false; const o = [cv.width, cv.height]; cv.width = w; cv.height = h; if (Z.k > 1) Z.schuif((w - o[0]) / 2 * (1 - Z.k), (h - o[1]) / 2 * (1 - Z.k)); return true; } // zelfde plek in beeld houden
  const kijk = new ResizeObserver(() => { if (maatCv()) verf3(); }); maatCv(); kijk.observe(cv);

  // ---------- 360 graden ----------
  let rond = false, d3 = null, beurt3 = 0, grip = null; const c3 = $('#rond');
  let fijn3 = 2, t3 = 0; const Z3 = zoomer(c3, { max: 6, teken: () => { d3?.kijk(Z3.k, Z3.x, Z3.y); zoomStand(); if (Z3.k > 1.7 && fijn3 < 3) { clearTimeout(t3); t3 = setTimeout(teken3d, 300); } } });
  async function teken3d() {
    const n = ++beurt3; try { await zorgLagen([...doc.lagen.voor, ...doc.lagen.achter], STAAT.fonts); const [a, b] = await Promise.all(['voor', 'achter'].map(k => stof(doc.kleding, k, doc.kleur, 2, doc.kleur2, doc.kleur3))); if (n !== beurt3 || weg || !rond) return;
      d3 ??= draaier(c3); if (!d3) { zetRond(false); return meld('Deze browser kan geen 3D tonen.', true); } maat3(); const sch = Z3.k > 1.7 ? 3 : 2; fijn3 = sch; await d3.kleed(doc.kleding, tekenKleding(a, doc.lagen.voor, sch), tekenKleding(b, doc.lagen.achter, sch), doc.kleur); } catch (e) { meld(e.message, true); }
  }
  function maat3() { const d = devicePixelRatio || 1, w = Math.round(c3.clientWidth * d), hh = Math.round(c3.clientHeight * d); if (w && (c3.width !== w || c3.height !== hh)) { c3.width = w; c3.height = hh; } d3?.teken(); }
  function zetRond(aan) { rond = aan; c3.hidden = !aan; cv.style.visibility = aan ? 'hidden' : ''; if (aan) { zetPen(false); keus = null; } $('#let').hidden = true; alles(); zoomStand(); }
  function draai(x, y) { d3.zet([x, y]); const k = Math.cos(x) >= 0 ? 'voor' : 'achter'; if (k !== kant) { kant = k; keus = null; kantenKnoppen(); paneel(); } }
  c3.onpointerdown = e => { if (!d3) return; c3.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY, ...d3.hoek]; };
  c3.onpointermove = e => { if (grip) draai(grip[2] + (e.clientX - grip[0]) * .011, grip[3] + (e.clientY - grip[1]) * .008); };
  c3.onpointerup = c3.onpointercancel = () => grip = null;
  c3.onkeydown = e => { const s = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (s && d3) { e.preventDefault(); draai(d3.hoek[0] + s[0], d3.hoek[1] + s[1]); } };
  const kijk3 = new ResizeObserver(() => { if (rond) maat3(); }); kijk3.observe(c3);

  // ---------- muis ----------
  const punt = e => { const r = cv.getBoundingClientRect(), d = PR(), z = zicht(); wijst = [(e.clientX - r.left) * d, (e.clientY - r.top) * d]; return [(wijst[0] - z.x) / z.s, (wijst[1] - z.y) / z.s]; };
  const lokaal = (l, [x, y]) => { const a = -(l.rot || 0) * Math.PI / 180, dx = x - l.x, dy = y - l.y; return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; };
  function raak(p) {
    const z = zicht(), d = (devicePixelRatio || 1) / z.s, l = gekozen();
    if (l) { const [w, h] = maat(l), [x, y] = lokaal(l, p), W = Math.max(w / 2 + 6 * d, 20 * d), H = Math.max(h / 2 + 6 * d, 20 * d); if (Math.hypot(x, y + H + 24 * d) < 14 * d) return ['draai', l]; for (const a of [-1, 1]) for (const b of [-1, 1]) if (Math.hypot(x - a * W, y - b * H) < 14 * d) return ['schaal', l]; }
    for (const m of [...L()].reverse()) { const [w, h] = maat(m), [x, y] = lokaal(m, p); if (Math.abs(x) < Math.max(w / 2, 9 * d) + 2 * d && Math.abs(y) < Math.max(h / 2, 9 * d) + 2 * d) return ['schuif', m]; } return null;
  }
  function schaalLaag(l, f, b) { if (l.soort === 'tekst') { l.grootte = Math.max(6, Math.min(400, b.grootte * f)); l.spatie = (b.spatie || 0) * f; } else if (l.soort === 'teken') l.schaal = Math.max(.02, b.schaal * f); else { l.w = Math.max(5, b.w * f); l.h = Math.max(5, b.h * f); } if (b.rand) l.rand = b.rand * f; }
  function klik(l, alt) { // zachtjes vastklikken op midden, andere lagen en vaste plekken
    snaps = []; const I = info(); if (alt || !I) return; const m = 7 * PR() / zicht().s; let beste = null;
    for (const v of vastePlekken(I, kant)) { const [x, y] = plekVoor(l, v), d = Math.hypot(x - l.x, y - l.y); if (d < m * 1.5 && (!beste || d < beste[0])) beste = [d, x, y, v.naam]; }
    if (beste) { [, l.x, l.y] = beste; snaps = [{ x: l.x, y: l.y, naam: beste[3] }]; return; }
    const [x0, y0, x1, y1] = kader(l), px = [[I.mid - l.x, I.mid, 'midden']], py = []; for (const o of L()) if (o !== l) { const [a, b, c, d] = kader(o); px.push([o.x - l.x, o.x], [a - x0, a], [c - x1, c], [a - x1, a], [c - x0, c]); py.push([o.y - l.y, o.y], [b - y0, b], [d - y1, d], [b - y1, b], [d - y0, d]); }
    const kies = a => a.filter(q => Math.abs(q[0]) < m).sort((q, r) => Math.abs(q[0]) - Math.abs(r[0]))[0], sx = kies(px), sy = kies(py); if (sx) { l.x += sx[0]; snaps.push({ x: sx[1], naam: sx[2] || '' }); } if (sy) { l.y += sy[0]; snaps.push({ y: sy[1] }); } }
  cv.onclick = e => { if (leegTik && Math.hypot(e.clientX - leegTik[0], e.clientY - leegTik[1]) < 4 && keus) { keus = null; paneel(); straksControle(); } leegTik = null; };
  cv.onpointerdown = e => { if (!e.isPrimary || e.button) return; cv.setPointerCapture(e.pointerId); const p = punt(e);
    if (pen) { pen.nu = [p]; verf2(); return; }
    const r = raak(p); if (!r) { leegTik = [e.clientX, e.clientY]; return; } const nieuw = keus !== r[1].id; keus = r[1].id; sleep = { wat: r[0], l: r[1], p, b: { ...r[1] }, af: Math.hypot(p[0] - r[1].x, p[1] - r[1].y) }; if (nieuw) paneel(); else verf2(); };
  cv.onpointermove = e => { const p = punt(e);
    if (pen) { cv.style.cursor = 'crosshair'; if (pen.nu) { const q = pen.nu.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) * zicht().s > 2.5 * PR()) { pen.nu.push(p); verf2(); } } return; }
    if (Z.bezig) return; if (!sleep) { const r = raak(p); cv.style.cursor = r ? { draai: 'grab', schaal: 'nwse-resize', schuif: 'move' }[r[0]] : Z.k > 1 ? 'grab' : 'default'; return; }
    if (!sleep.beweegt && Math.hypot(p[0] - sleep.p[0], p[1] - sleep.p[1]) * zicht().s < 2 * PR()) return;
    const { wat, l, b } = sleep; sleep.beweegt = true;
    if (wat === 'schuif') { l.x = b.x + p[0] - sleep.p[0]; l.y = b.y + p[1] - sleep.p[1]; klik(l, e.altKey); }
    else if (wat === 'schaal') schaalLaag(l, Math.hypot(p[0] - l.x, p[1] - l.y) / Math.max(1, sleep.af), b);
    else { let a = Math.atan2(p[1] - l.y, p[0] - l.x) * 180 / Math.PI + 90; a = ((a + 540) % 360) - 180; if (!e.altKey) for (const v of [-180, -135, -90, -45, 0, 45, 90, 135, 180]) if (Math.abs(a - v) < 3) a = v; l.rot = Math.round(a * 2) / 2; }
    snel(); };
  cv.onpointerup = cv.onpointercancel = () => {
    if (pen?.nu) { const n = pen.nu; pen.nu = null; const xs = n.map(p => p[0]), ys = n.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), x = (x0 + x1) / 2, y = (y0 + y1) / 2;
      L().push({ id: nid(), soort: 'teken', x, y, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0), schaal: 1, dikte: pen.dikte, kleur: pen.kleur, punten: n.map(p => [+(p[0] - x).toFixed(2), +(p[1] - y).toFixed(2)]) }); gewijzigd(); lagenlijst(); teken(); return; }
    const was = sleep?.beweegt; sleep = null; snaps = []; wijst = null; if (was) { toonMaten = performance.now() + 1500; setTimeout(verf2, 1550); gewijzigd(); paneel(); straksControle(); } };
  const toets = e => { if (e.target.matches?.('input,textarea,select')) return; const l = gekozen(), cmd = e.metaKey || e.ctrlKey;
    if (!cmd && ['+', '=', '-', '0'].includes(e.key)) { e.preventDefault(); zoomKnop({ '+': 'plus', '=': 'plus', '-': 'min', 0: 'pas' }[e.key]); } else if (cmd && e.key.toLowerCase() === 'z') { e.preventDefault(); stapNaar(plek + (e.shiftKey ? 1 : -1)); } else if (e.key === 'Escape') { zetPen(false); keus = null; paneel(); }
    else if (l && cmd && e.key.toLowerCase() === 'd') { e.preventDefault(); kopieer(l); } else if (l && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); verwijder(l); }
    else if (l && !rond && e.key.startsWith('Arrow')) { e.preventDefault(); const d = KLEDING[doc.kleding].ppc * (e.shiftKey ? 1 : .1); // 1 mm, met Shift 1 cm
      l.x += { ArrowLeft: -d, ArrowRight: d }[e.key] || 0; l.y += { ArrowUp: -d, ArrowDown: d }[e.key] || 0; toonMaten = performance.now() + 1800; clearTimeout(ptimer); ptimer = setTimeout(() => { gewijzigd(); verf2(); }, 1850); gewijzigd(false); snel(); straksControle(); } };
  let ptimer = 0; addEventListener('keydown', toets);

  // ---------- lagen ----------
  const nid = () => Math.random().toString(36).slice(2, 9), inkt = () => { const [r, g, b] = rgb(doc.kleur); return r * .3 + g * .59 + b * .11 > 140 ? '#17181a' : '#f1ebdd'; };
  const naamVan = l => l.soort === 'tekst' ? l.tekst.replace(/\n/g, ' ') || 'Lege tekst' : { beeld: 'Afbeelding', vorm: { rechthoek: 'Rechthoek', cirkel: 'Cirkel', ster: 'Ster', driehoek: 'Driehoek' }[l.vorm], teken: 'Tekening' }[l.soort];
  const zoneNu = (k = kant, kl = doc.kleding) => { const K = KLEDING[kl], [x, y, w, hh] = K.zone[k], zak = kl === 'hoodie' && k === 'voor'; return { x, y: zak ? 408 : y - hh * K.ppc * (hh > 20 ? .3 : 0), w: w * K.ppc, h: zak ? 96 : hh * K.ppc }; };
  function wisselStuk(naar) { // prints verhuizen mee naar het drukvlak van het nieuwe stuk
    if (naar === doc.kleding) return; const oud = doc.kleding; doc.kleding = naar; if (KLEDING[naar].eigen) [doc.kleur, doc.kleur2, doc.kleur3] = KLEDING[naar].kleuren;
    for (const k of ['voor', 'achter']) { const a = zoneNu(k, oud), b = zoneNu(k, naar), f = Math.min(b.w / a.w, b.h / a.h); for (const l of doc.lagen[k]) { l.x = b.x + (l.x - a.x) * f; l.y = b.y + (l.y - a.y) * f; schaalLaag(l, f, { ...l }); } }
    keus = null; gewijzigd(); alles(); }
  function zichtbaar() { // print die wegvalt tegen de nieuwe stofkleur krijgt de andere inkt
    const lum = c => { const [r, g, b] = rgb(c); return r * .3 + g * .59 + b * .11; }, s = lum(doc.kleur);
    for (const k of ['voor', 'achter']) for (const l of doc.lagen[k]) for (const v of ['inkt', 'kleur']) if (l[v] && Math.abs(lum(l[v]) - s) < 45) l[v] = inkt(); }
  function plekVoor(l, v, f = 1) { const [, y0, , y1] = kader(l), hh = (y1 - y0) / 2 * f; return [v.x, v.boven != null ? v.boven + hh : v.onder != null ? v.onder - hh : v.y]; }
  function zetOp(l, id) { // vaste plek, met een maat die daar gewoon is. Past je print al, dan blijft de maat zoals hij is.
    const I = info(), v = I && vastePlekken(I, kant).find(q => q.id === id); if (!v) return; l.rot = v.rot || 0; const [w, hh] = maat(l), f = Math.min(v.b * I.ppc / w, v.h * I.ppc / hh); if (f < 1 || f > 1.8 || /groot|midden/.test(id)) schaalLaag(l, f, { ...l });
    if (I.broek || v.x != null) [l.x, l.y] = plekVoor({ ...l }, v); toonMaten = performance.now() + 2500; setTimeout(verf2, 2550); gewijzigd(); paneel(); teken(); }
  function voegToe(l) { const z = zoneNu(); l = { id: nid(), x: z.x, y: z.y, rot: 0, ...l }; L().push(l); keus = l.id; zetPen(false); gewijzigd(); alles(); }
  function verwijder(l) { doc.lagen[kant] = L().filter(x => x !== l); keus = null; gewijzigd(); alles(); }
  function kopieer(l) { voegToe({ ...JSON.parse(JSON.stringify(l)), id: nid(), x: l.x + 14, y: l.y + 14 }); }
  function beeldLaag(naam, w, h, extra) { const z = zoneNu(), f = Math.min(z.w * (z.w < 100 ? 1 : .75) / w, z.h * .9 / h); voegToe({ soort: 'beeld', beeld: naam, w: w * f, h: h * f, ...extra }); }
  function zetPen(aan) { pen = aan ? { kleur: inkt(), dikte: 5 } : null; $('[data-t=pen]').setAttribute('aria-pressed', !!aan); $('[data-t=pen]').textContent = aan ? 'Stop met tekenen' : 'Vrij tekenen'; hint(); }
  const ruit = () => KLEDING[doc.kleding].ppc * zicht().s > 14 * PR() ? 'Kleine ruitjes zijn 1 cm.' : 'Ruitjes zijn 10 cm.';
  function hint() { $('#hint').textContent = rond ? 'Sleep om te draaien. Scroll of knijp om in te zoomen. Tik op een logo om het op de kant te zetten die je nu ziet.' : pen ? 'Teken met de muis op de stof. Elke lijn wordt een eigen laag.' : L().length ? `Sleep om te verplaatsen. Hoek: groter of kleiner. Bolletje boven: draaien. Alt houdt vastklikken tegen. ${ruit()}` : 'Tik op een logo om het op deze kant te zetten. ' + ruit(); }
  function lagenlijst() {
    $('#lagen').innerHTML = [...L()].reverse().map(l => `<li aria-current="${l.id === keus}" data-id="${l.id}"><button class="naam">${h(naamVan(l))}</button>${ico('op', 'Naar voren', 'data-d="1"')}${ico('neer', 'Naar achteren', 'data-d="-1"')}</li>`).join('') || '<li class="uitleg">Nog geen lagen op deze kant.</li>';
  }
  $('#lagen').onclick = e => { const li = e.target.closest('li[data-id]'), b = e.target.closest('[data-d]'); if (!li) return; const a = L(), i = a.findIndex(l => l.id === li.dataset.id); if (b) { const j = i + +b.dataset.d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; gewijzigd(); } else { keus = li.dataset.id; zetPen(false); } alles(); };

  // ---------- eigenschappen ----------
  const veldKleur = (k, label) => `<label class="veld">${label}<span style="display:flex;gap:8px;align-items:center"><input type="color" data-k="${k}"><input type="text" data-k="${k}" data-hex maxlength="7" spellcheck="false"></span></label>`;
  const schuif = (k, label, a, b, s = 1) => `<label class="veld">${label}<input type="range" data-k="${k}" min="${a}" max="${b}" step="${s}"></label>`;
  function paneel() {
    lagenlijst(); hint(); const l = gekozen(), e = $('#eig');
    if (pen) { e.innerHTML = `<h2>Pen</h2>${veldKleur('kleur', 'Kleur')}${schuif('dikte', 'Dikte', .5, 40, .5)}`; bind(e, pen, () => 0); zoomStand(); return verf2(); }
    if (!l) {
      e.innerHTML = `<div class="groep"><h2>Stofkleur</h2><div class="stalen">${STOF.map(([n, c]) => `<button class="staal" style="background:${c}" title="${n}" aria-label="${n}" aria-pressed="${c === doc.kleur}" data-c="${c}"></button>`).join('')}</div>${veldKleur('kleur', 'Eigen kleur')}</div>
        ${KLEDING[doc.kleding].tweede ? `<div class="groep"><h2>${KLEDING[doc.kleding].tweede}</h2><div class="stalen">${STOF.map(([n, c]) => `<button class="staal" style="background:${c}" title="${n}" aria-label="${KLEDING[doc.kleding].tweede}: ${n}" aria-pressed="${c === doc.kleur2}" data-c2="${c}"></button>`).join('')}</div>${veldKleur('kleur2', 'Eigen kleur')}</div>` : ''}
        ${KLEDING[doc.kleding].derde ? `<div class="groep"><h2>Kleur 3</h2><div class="stalen">${STOF.map(([n, c]) => `<button class="staal" style="background:${c}" title="${n}" aria-label="Kleur 3: ${n}" aria-pressed="${c === doc.kleur3}" data-c3="${c}"></button>`).join('')}</div>${veldKleur('kleur3', 'Eigen kleur')}</div>` : ''}
        <p class="uitleg">Kies een laag om die aan te passen. Het gestippelde drukvlak is een gemiddelde. Vraag je drukker naar het echte maximum.</p>`;
      $$('.staal', e).forEach(b => b.onclick = () => { if (b.dataset.c2) doc.kleur2 = b.dataset.c2; else if (b.dataset.c3) doc.kleur3 = b.dataset.c3; else { doc.kleur = b.dataset.c; zichtbaar(); } gewijzigd(); alles(); }); bind(e, doc, () => { gewijzigd(false); teken(); }); zoomStand(); return verf2();
    }
    const bron = l.soort === 'beeld' && klaar['/beeld/' + l.beeld], dpi = bron && Math.round(bron.width / (l.w / KLEDING[doc.kleding].ppc) * 2.54);
    const fam = [...STAAT.fonts.map(f => ['eigen-' + f.id, f.naam]), ...FONTS.map(f => [f[0], f[0]])], cm = maat(l).map(v => (v / KLEDING[doc.kleding].ppc).toFixed(1).replace('.', ','));
    e.innerHTML = `<div class="groep"><h2>${{ tekst: 'Tekst', beeld: 'Afbeelding', vorm: 'Vorm', teken: 'Tekening' }[l.soort]}</h2><span class="uitleg" id="cm">Ongeveer ${cm[0]} × ${cm[1]} cm</span>${dpi ? `<span class="uitleg" ${dpi < 150 ? 'style="color:var(--fout)"' : ''}>${dpi} dpi op deze maat${dpi < 150 ? '. Dit wordt wazig in druk. Maak hem kleiner of gebruik een groter bestand.' : ', scherp genoeg voor druk.'}</span>` : ''}</div>
      <div class="groep"><h3>Plek</h3><div class="ed-plekken" id="plekken"></div></div>
      <div class="ed-maten">${[['x', 'Uit het midden'], ['y', 'Onder de hals'], ['b', 'Breedte'], ['hh', 'Hoogte'], ['r', 'Hoek']].map(([k, n]) => `<label><span data-n="${k}">${n}</span><span class="ed-in"><input type="text" inputmode="decimal" autocomplete="off" data-m="${k}"><i>${k === 'r' ? '°' : 'cm'}</i></span></label>`).join('')}</div>
      ${l.soort === 'tekst' ? `<label class="veld">Tekst<textarea data-k="tekst" id="teksveld"></textarea></label><div class="groep"><h3>Lettertype</h3><div class="fontlijst">${fam.map(([f, n]) => `<button style="font-family:'${f}';font-weight:${fontStijl(f)}${f === 'Archivo Breed' ? ';font-stretch:125%' : ''}" data-f="${h(f)}" aria-pressed="${f === l.font}">${h(n)}</button>`).join('')}</div><button class="knop klein" id="eigenfont">Eigen lettertype toevoegen</button><input type="file" id="fontbestand" accept=".ttf,.otf,.woff,.woff2" hidden></div>
        ${schuif('grootte', 'Grootte', 8, 260)}${schuif('spatie', 'Letterafstand', -10, 40)}${schuif('regel', 'Regelafstand', .6, 1.8, .05)}${schuif('boog', 'Boog', -300, 300, 5)}` : ''}
      ${l.soort === 'vorm' ? `<label class="veld">Soort<select data-k="vorm"><option value="rechthoek">Rechthoek</option><option value="cirkel">Cirkel</option><option value="ster">Ster</option><option value="driehoek">Driehoek</option></select></label><div class="twee">${schuif('w', 'Breedte', 5, 500)}${schuif('h', 'Hoogte', 2, 500)}</div>${schuif('open', 'Alleen lijn (0 = gevuld)', 0, 40)}` : ''}
      ${l.soort !== 'beeld' ? veldKleur('kleur', 'Kleur') : `<div class="groep"><label><input type="checkbox" id="eeninkt" ${l.inkt ? 'checked' : ''}> In één kleur drukken</label>${l.inkt ? veldKleur('inkt', 'Inktkleur') : ''}<div class="knoppen"><button class="knop klein" id="flip">Spiegelen</button><button class="knop klein" id="los">Achtergrond weghalen</button></div></div>`}
      ${l.soort === 'tekst' ? `${schuif('rand', 'Omlijning', 0, 20, .5)}${l.rand ? veldKleur('randkleur', 'Kleur omlijning') : ''}` : ''}${l.soort === 'teken' ? schuif('dikte', 'Dikte', 1, 40) : ''}
      ${schuif('rot', 'Draaien', -180, 180)}${schuif('dekking', 'Dekking', .1, 1, .05)}
      <div class="knoppen"><button class="knop klein" id="midden">Midden</button><button class="knop klein" id="kopie">Dupliceer</button><button class="knop klein gevaar" id="weg">Verwijder</button></div>`;
    for (const [k, v] of Object.entries({ spatie: 0, regel: 1, boog: 0, rand: 0, dekking: 1, open: 0, rot: 0 })) l[k] ??= v; if (l.soort === 'tekst') l.randkleur ??= '#ffffff';
    bind(e, l, k => { gewijzigd(false); teken(); lagenlijst(); if (k === 'rand' && !!l.rand !== !!$('[data-k=randkleur]', e)) paneel(); });
    $$('[data-f]', e).forEach(b => b.onclick = () => { l.font = b.dataset.f; $$('[data-f]', e).forEach(x => x.setAttribute('aria-pressed', x === b)); gewijzigd(); teken(); });
    $('#plekken').onclick = ev => { const b = ev.target.closest('[data-p]'); if (b) zetOp(l, b.dataset.p); }; $$('[data-m]', e).forEach(v => { v.oninput = () => { if (uitVeld(l, v.dataset.m, v.value)) { gewijzigd(false); snel(); straksControle(); } }; v.onchange = () => { gewijzigd(); velden(true); }; v.onkeydown = ev => { if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') { if (ev.key === 'Enter') v.blur(); return; } ev.preventDefault(); const n = getal(v.value); if (n == null) return; const stap = v.dataset.m === 'r' ? 1 : .1; v.value = cmT(n + (ev.key === 'ArrowUp' ? 1 : -1) * stap * (ev.shiftKey ? 10 : 1)); v.oninput(); }; }); velden(true);
    $('#midden').onclick = () => { const I = info(), q = I && I.broek && I.stuk(l.y, l.x); l.x = q ? (q[0] + q[1]) / 2 : I ? I.mid : KLEDING[doc.kleding].zone[kant][0]; gewijzigd(); teken(); }; $('#kopie').onclick = () => kopieer(l); $('#weg').onclick = () => verwijder(l);
    if (l.soort === 'beeld') { $('#flip').onclick = () => { l.flip = !l.flip; gewijzigd(); teken(); }; $('#eeninkt').onchange = ev => { l.inkt = ev.target.checked ? inkt() : null; gewijzigd(); paneel(); teken(); };
      $('#los').onclick = async () => { try { const im = await zorg('/beeld/' + l.beeld), d = doek(im.width, im.height), c = d.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, d.width, d.height); c.drawImage(im, 0, 0); const r = await api('/api/upload', { data: d.toDataURL('image/png'), los: true }); l.h = l.h * (r.h / im.height); l.w = l.w * (r.w / im.width); l.beeld = r.beeld; gewijzigd(); teken(); paneel(); } catch (x) { meld(x.message, true); } }; }
    if (l.soort === 'tekst') { $('#eigenfont').onclick = () => $('#fontbestand').click(); $('#fontbestand').onchange = async ev => { const f = ev.target.files[0]; if (!f) return; try { const r = await api('/api/fonts', { naam: f.name, data: await leesBestand(f) }); await haal(); l.font = await laadFont(r); gewijzigd(); paneel(); teken(); } catch (x) { meld(x.message, true); } }; }
    verf2(); zoomStand();
  }
  const getal = t => { const v = parseFloat(String(t).replace(',', '.')); return Number.isFinite(v) ? v : null; };
  function velden(alles) { // plek en maat in cm, loopt mee tijdens slepen
    const l = gekozen(), I = info(), e = $('#eig'); if (!l || !I || !e) return; const p = $('#plekken'), sl = doc.kleding + kant; if (p && p.dataset.nu !== sl) { p.dataset.nu = sl; p.innerHTML = vastePlekken(I, kant).map(v => `<button type="button" data-p="${v.id}">${v.naam}</button>`).join(''); }
    const [w, hh] = maat(l), w5 = { x: (l.x - I.mid) / I.ppc, y: (kader(l)[1] - I.hals) / I.ppc, b: w / I.ppc, hh: hh / I.ppc, r: l.rot || 0 }; $$('[data-m]', e).forEach(v => { if (alles === true || document.activeElement !== v) v.value = cmT(w5[v.dataset.m]); }); const n = $('[data-n=y]', e); if (n) n.textContent = 'Onder de ' + I.halsNaam;
    const g = $('#cm', e); if (g) g.textContent = `Ongeveer ${cmT(w5.b)} × ${cmT(w5.hh)} cm`; for (const k of ['grootte', 'spatie', 'rot', 'w', 'h', 'rand']) $$(`input[data-k=${k}]`, e).forEach(v => { if (document.activeElement !== v) v.value = l[k] ?? 0; }); }
  function uitVeld(l, k, t) { const v = getal(t), I = info(); if (v == null || !I) return false; const [w, hh] = maat(l), c = I.ppc; if (k === 'x') l.x = I.mid + v * c; else if (k === 'y') l.y += I.hals + v * c - kader(l)[1]; else if (k === 'r') l.rot = ((v + 540) % 360) - 180; else { if (v < .2 || v > 120) return false; if (l.soort === 'vorm') l[k === 'b' ? 'w' : 'h'] = v * c; else schaalLaag(l, v * c / (k === 'b' ? w : hh), { ...l }); } return true; }
  function bind(e, obj, na) {
    $$('[data-k]', e).forEach(v => { const k = v.dataset.k; v.value = obj[k] ?? ''; v.oninput = () => { let w = v.value; if (v.type === 'range') w = +w; if (v.type === 'color' || 'hex' in v.dataset) { if (!/^#[0-9a-f]{6}$/i.test(w)) return; w = w.toLowerCase(); $$(`[data-k=${k}]`, e).forEach(x => x !== v && (x.value = w)); } obj[k] = w; na(k); }; v.onchange = () => { if (obj !== pen) { gewijzigd(); } }; });
  }
  function kantenKnoppen() { $('#kanten').innerHTML = [['voor', 'Voorkant'], ['achter', 'Achterkant'], ['rond', '360°']].map(([k, n]) => `<button data-kant="${k}" aria-pressed="${rond ? k === 'rond' : k === kant}">${n}</button>`).join(''); $$('[data-stuk]').forEach(b => b.setAttribute('aria-pressed', b.dataset.stuk === doc.kleding)); }
  $('#kanten').onclick = e => { const k = e.target.dataset.kant; if (k === 'rond') { if (d3) kant = Math.cos(d3.hoek[0]) >= 0 ? 'voor' : 'achter'; else kant = 'voor'; zetRond(true); } else if (k) { if (k !== kant) { stofNu = null; keus = null; } kant = k; zetRond(false); } };
  $('#stukken').onclick = e => { const b = e.target.closest('[data-stuk]'); if (b) wisselStuk(b.dataset.stuk); };
  function grafieken() { const e = $('#grafieken'); if (!e) return; const html = [...STAAT.grafieken].filter(g => !g.symbool).reverse().map(g => g.status === 'klaar' ? `<button data-g="${g.id}" title="${h(g.beschrijving)}"><img src="/beeld/${g.beeld}" alt="${h(g.beschrijving)}"></button>` : `<div title="${h(g.fout || '')}">${{ wacht: 'In de rij', bezig: 'Bezig', fout: 'Mislukt', gestopt: 'Gestopt' }[g.status]}</div>`).join(''); if (e.dataset.nu !== html) { e.innerHTML = html; e.dataset.nu = html; } }
  $('#grafieken').onclick = async e => { const b = e.target.closest('[data-g]'); if (!b) return; const g = STAAT.grafieken.find(x => x.id === b.dataset.g), im = await zorg('/beeld/' + g.beeld); beeldLaag(g.beeld, im.width, im.height); };
  $('#elogos').innerHTML = STAAT.logos.map(l => `<button data-l="${l.id}" title="${h(l.naam)}" class="dam"><img src="/beeld/${l.beeld}" alt="${h(l.naam)}"></button>`).join(''); if (!STAAT.logos.length) $('#elogos').outerHTML = '<a class="knop" href="#/logo/nieuw" id="elogos">Maak een logo</a>';
  const zetLogo = async i => { const l = STAAT.logos.find(x => x.id === i); if (!l) return; try { await zorg('/beeld/' + l.beeld); } catch (x) { return meld('Dit logo kon niet geladen worden.', true); } beeldLaag(l.beeld, l.w, l.h, l.cfg.rand || l.cfg.bont ? {} : { inkt: inkt() }); };
  $('#elogos').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) zetLogo(b.dataset.l); });
  $('#maakgrafiek').onclick = async () => { try { await api('/api/grafieken', { beschrijving: $('#grafiektekst').value }); $('#grafiektekst').value = ''; await haal(); meld('Je grafiek staat in de rij.'); } catch (x) { meld(x.message, true); } };
  $$('[data-t]').forEach(b => b.onclick = () => { const t = b.dataset.t; if (t === 'pen' && rond) zetRond(false); if (t === 'tekst') { voegToe({ soort: 'tekst', tekst: 'JE TEKST', font: 'Anton', grootte: doc.kleding === 'jogger' ? 20 : 52, kleur: inkt() }); $('#teksveld').focus(); $('#teksveld').select(); } else if (t === 'vorm') voegToe({ soort: 'vorm', vorm: 'rechthoek', w: 60, h: 60, kleur: inkt() }); else if (t === 'beeld') $('#bestand').click(); else { keus = null; zetPen(!pen); paneel(); } });
  $('#bestand').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const r = await api('/api/upload', { data: await leesBestand(f) }); beeldLaag(r.beeld, r.w, r.h); } catch (x) { meld(x.message, true); } };
  $('#naam').oninput = e => { doc.naam = e.target.value; gewijzigd(false); }; $('#undo').onclick = () => stapNaar(plek - 1); $('#redo').onclick = () => stapNaar(plek + 1);
  $('#export').onclick = async () => { if (!L().length) return meld('Deze kant heeft nog geen print.', true); const ppc = KLEDING[doc.kleding].ppc, p = await printBeeld(L(), 300 / 2.54 / ppc, STAAT.fonts); if (!p) return meld('De print is leeg.', true); const cm = v => (v / p.schaal / ppc).toFixed(1); p.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${slug(doc.naam)}-${kant}-${cm(p.width)}x${cm(p.height)}cm.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); meld(`Drukbestand gemaakt: ${cm(p.width)} × ${cm(p.height)} cm, ${Math.round(p.schaal * ppc * 2.54)} dpi, doorzichtig.`); }); };
  $('#naarshoot').onclick = async () => { await bewaar(); if (doc.id) location.hash = `#/shoot-nieuw/${doc.id}/${kant}`; };
  function alles() { kantenKnoppen(); paneel(); knoppen(); teken(); }
  FONTS.forEach(f => laadFont(f).catch(() => 0)); STAAT.fonts.forEach(f => laadFont(f).catch(() => 0));
  alles(); grafieken(); $('#stukken [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); if (logoId) zetLogo(logoId);
  return { ververs: grafieken, async sluit() { removeEventListener('keydown', toets); clearTimeout(ptimer); clearTimeout(ctimer); clearTimeout(t3); cancelAnimationFrame(gepland); kijk.disconnect(); kijk3.disconnect(); Z.weg(); Z3.weg(); d3?.weg(); d3 = null; if (vies) await bewaar(); weg = true; } , vies: () => vies };
}
