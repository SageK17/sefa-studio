// De online studio. Zonder Face ID is dit een lege app: ontwerpen, sleutel en postvak zitten versleuteld op dit toestel en op GitHub.
// De sleutels bestaan alleen in het geheugen, zolang de studio open is.
(() => {
  const API = 'https://api.github.com', wortel = location.pathname.replace(/[^/]*$/, ''), $1 = s => document.querySelector(s), T = new TextEncoder(), U = new TextDecoder();
  const b64 = b => { b = new Uint8Array(b); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
  const uit64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), url64 = b => b64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const los = n => crypto.getRandomValues(new Uint8Array(n)), id = () => [...los(5)].map(x => x.toString(16).padStart(2, '0')).join(''), kopie = x => structuredClone(x);
  const pers = async (b, richting) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new (richting === 'in' ? CompressionStream : DecompressionStream)('gzip'))).arrayBuffer());

  // ---------- opslag op dit toestel ----------
  let db; const open = () => db ??= new Promise((ok, nee) => { const r = indexedDB.open('sefa-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; nee(r.error); }; });
  const kast = async (soort, f) => { const d = await open(); return new Promise((ok, nee) => { const t = d.transaction('k', soort), r = f(t.objectStore('k')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => nee(t.error || new Error('Opslaan op dit toestel lukt niet.')); }); };
  const lees = k => kast('readonly', s => s.get(k)), schrijf = (k, v) => kast('readwrite', s => s.put(v, k)), wis = k => kast('readwrite', s => s.delete(k)), namen = () => kast('readonly', s => s.getAllKeys());

  // ---------- versleutelen ----------
  let aes, token, repo; // pas gevuld na Face ID
  const dicht = async (naam, data, k = aes) => { const iv = los(12), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: T.encode(naam) }, k, data)), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); return u; };
  const ontsluit = async (naam, b, k = aes) => { b = new Uint8Array(b); return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: T.encode(naam) }, k, b.subarray(12))); };

  // ---------- slot: Face ID, of een wachtwoord als het toestel dat niet kan ----------
  const uitPrf = async ruw => crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: T.encode('sefa-studio slot') }, await crypto.subtle.importKey('raw', ruw, 'HKDF', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const uitWoord = async (w, zout) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: zout, iterations: 600000 }, await crypto.subtle.importKey('raw', T.encode(w.normalize('NFC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const vraagGezicht = async (cred, zout) => { const r = await navigator.credentials.get({ publicKey: { challenge: los(32), rpId: location.hostname, allowCredentials: [{ type: 'public-key', id: cred }], userVerification: 'required', timeout: 60000, extensions: { prf: { eval: { first: zout } } } } }); return r?.getClientExtensionResults().prf?.results?.first; };
  async function maakGezicht(zout) {
    const c = await navigator.credentials.create({ publicKey: { challenge: los(32), rp: { id: location.hostname, name: 'Sefa studio' }, user: { id: los(16), name: 'Sefa studio', displayName: 'Sefa studio' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', userVerification: 'required' }, timeout: 60000, extensions: { prf: { eval: { first: zout } } } } });
    const p = c.getClientExtensionResults().prf; return { cred: new Uint8Array(c.rawId), kan: !!(p?.enabled || p?.results?.first), eerste: p?.results?.first };
  }
  const pakIn = async (inhoud, slot, k) => ({ ...slot, t: Date.now(), d: url64(await dicht('pakket', T.encode(JSON.stringify(inhoud)), k)) });
  let pakket; async function pakUit(p, k) { const j = JSON.parse(U.decode(await ontsluit('pakket', uit64(p.d), k))); aes = await crypto.subtle.importKey('raw', uit64(j.k), 'AES-GCM', false, ['encrypt', 'decrypt']); token = j.t; repo = j.r; pakket = p; await schrijf('pakket', p); }

  // ---------- GitHub ----------
  class Weg extends Error { }
  async function gh(pad, { data, methode, etag } = {}) {
    let r; try { r = await fetch(`${API}/repos/${repo}${pad}`, { method: methode || (data ? 'POST' : 'GET'), cache: 'no-store', referrerPolicy: 'no-referrer', headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github.raw+json', ...(etag ? { 'If-None-Match': etag } : {}) }, body: data ? JSON.stringify(data) : undefined }); } catch { throw new Weg('Geen internet. Je werk staat veilig op dit toestel.'); }
    if (r.ok || r.status === 304) return r; if (r.status === 404) return null;
    throw new Error(r.status === 401 ? 'De sleutel is verlopen of ingetrokken. Koppel dit toestel opnieuw vanaf je Mac.' : r.status === 403 || r.status === 429 ? 'GitHub laat nu niets door. Probeer het over een paar minuten nog eens.' : `GitHub geeft fout ${r.status}. Probeer het later nog eens.`);
  }
  async function maakTak(tak, bytes) {
    const post = async (p, d) => { const r = await gh('/git/' + p, { data: d }); if (!r) throw new Error('Het postvak is niet gevonden. Koppel dit toestel opnieuw vanaf je Mac.'); return (await r.json()).sha; };
    const blob = await post('blobs', { content: b64(bytes), encoding: 'base64' }), tree = await post('trees', { tree: [{ path: 'p', mode: '100644', type: 'blob', sha: blob }] }), sha = await post('commits', { message: 'post', tree, parents: [] });
    if (!await gh('/git/refs', { data: { ref: 'refs/heads/' + tak, sha } })) throw new Error('Versturen lukte niet.');
  }

  // ---------- stand van zaken ----------
  let bron = null, rij = [], teller = 0, los_ = {}, etag = null, gekeken = 0, haalt = null, foutNu = '', nu = null, extra = {}; // bron = laatste stand van de Mac, rij = wat er hier nog bovenop komt
  const lijst = ['ontwerpen', 'modellen', 'shoots', 'grafieken', 'fonts', 'logos', 'stukken', 'drops', 'scenes'];
  function bouw() { los_ = {}; nu = kopie(bron?.staat || { merk: '', tijd: {}, echt_kan: true }); for (const k of lijst) nu[k] ??= []; for (const c of rij) try { pas(nu, c); } catch (e) { console.warn('opdracht', c.pad, e); } teller++; balk(); }
  async function neemOver(bytes, bewaren = true) {
    const j = JSON.parse(U.decode(await pers(await ontsluit('staat', bytes)))); if (bron && j.nummer <= bron.nummer) return; bron = j; if (bewaren) await schrijf('staat', bytes);
    const klaar = rij.filter(c => c.bundel && c.bundel in j.ontvangen), f = [...new Set(klaar.flatMap(c => j.ontvangen[c.bundel]))]; rij = rij.filter(c => !klaar.includes(c)); for (const c of klaar) await wis('c:' + c.id);
    bouw(); if (bewaren) { if (f.length) melding('Je Mac meldt: ' + f.join(' '), true); else if (klaar.length) melding('Aangekomen op je Mac.'); ruim(); }
  }
  const ophalen = (dwing) => haalt ??= (async () => { try { const r = await gh('/contents/staat?ref=mac', { etag: dwing ? null : etag }); gekeken = Date.now(); foutNu = ''; if (r && r.status !== 304) { await neemOver(await r.arrayBuffer()); etag = r.headers.get('ETag'); } return !!r; } catch (e) { gekeken = Date.now(); foutNu = e.name === 'OperationError' ? 'De sleutel past niet meer. Koppel dit toestel opnieuw vanaf je Mac.' : e.message; balk(); throw e; } finally { haalt = null; } })();
  let geruimd = 0; async function ruim() { if (Date.now() - geruimd < 6e5) return; geruimd = Date.now(); const mag = new Set(Object.values(bron.bestanden)); for (const k of await namen()) if (k.startsWith('b:') && !mag.has(k.slice(2))) await wis(k); }

  // ---------- wat een opdracht hier alvast verandert (de Mac doet daarna hetzelfde, met dezelfde nummers) ----------
  const vind = (S, l, i) => { const x = S[l].find(q => q.id === i); if (!x) throw new Error('Niet gevonden'); return x; }, kort = (v, n) => String(v ?? '').trim().slice(0, n);
  const nieuweFoto = (d, i, t) => ({ id: i, status: 'wacht', rij: t, scene: 'studio', licht: 'dag', pose: 'staand', kader: 'heup', stijl: 'lookbook', look: 'hoog', schoenen: '', ...Object.fromEntries(['scene', 'licht', 'pose', 'kader', 'stijl', 'look', 'schoenen', 'extra', 'wens'].filter(k => d[k]).map(k => [k, d[k]])), over: d.over === true, favoriet: false, ...(String(d.scene).startsWith('eigen-') ? { decor: { naam: (nu?.scenes || []).find(x => 'eigen-' + x.id === d.scene)?.naam } } : {}), echt: d.kwaliteit !== 'snel', top: d.kwaliteit === 'top' });
  const versieNieuw = (i, t, x) => ({ id: i, status: 'wacht', rij: t, gemaakt: t, ...x }), filmVan = (S, o) => S.drops.find(x => x.film && x.ontwerpen.includes(o))?.film || '';
  function pas(S, c) {
    const { pad, d, tijd: t } = c, ids = [...c.ids], [, , a, i, w] = pad.split('/');
    if (pad === '/api/merk') S.merk = kort(d.naam, 60);
    else if (pad === '/api/ontwerpen') {
      let o = S.ontwerpen.find(x => x.id === d.id); if (!o) { o = { id: ids[0], gemaakt: t }; S.ontwerpen.unshift(o); }
      Object.assign(o, { naam: kort(d.naam, 80) || 'Naamloos', gewijzigd: t, mock: {} }); for (const k of ['kleding', 'kleur', 'kleur_en', 'kleur2', 'kleur2_en', 'kleur3', 'kleur3_en', 'lagen']) o[k] = kopie(d[k]);
      for (const k of ['voor', 'achter']) if (d.mock[k]) { o.mock[k] = `ontwerp-${o.id}-${k}.png`; los_['beeld/' + o.mock[k]] = d.mock[k]; }
    } else if (pad === '/api/drops') {
      let x = S.drops.find(q => q.id === d.id); if (!x) { x = { id: ids[0], gemaakt: t }; S.drops.unshift(x); }
      Object.assign(x, { naam: kort(d.naam, 60), datum: d.datum || '', zin: kort(d.zin, 240), campagne: kort(d.campagne ?? x.campagne, 60), logo: d.logo || null, ontwerpen: [...new Set(d.ontwerpen || [])], klaar: [...(d.klaar || [])], film: d.film || '' });
      if (d.film_overal === true) for (const s of S.shoots) if (x.ontwerpen.includes(s.ontwerp)) for (const f of s.fotos) f.film = x.film;
    } else if (pad === '/api/logos') {
      let l = S.logos.find(x => x.id === d.id); if (!l) { l = { id: ids.shift(), gemaakt: t }; S.logos.unshift(l); }
      Object.assign(l, { naam: kort(d.naam, 80) || 'Logo', cfg: kopie(d.cfg), ...c.maat, beeld: `logo-${l.id}-${ids[0].slice(0, 4)}.png` }); los_['beeld/' + l.beeld] = d.data;
    } else if (pad === '/api/scenes') {
      const x = { id: ids[0], naam: kort(d.naam, 60) || 'Eigen scène', beschrijving: kort(d.beschrijving, 300), en: kort(d.beschrijving, 300), gemaakt: t }; if (d.foto) { x.beeld = `scene-${x.id}.jpg`; los_['beeld/' + x.beeld] = d.foto; } S.scenes.unshift(x);
    } else if (pad === '/api/upload') los_[`beeld/upload-${ids[0]}.png`] = d.data;
    else if (pad === '/api/fonts') { const f = { ...c.uit }; S.fonts.push(f); los_['beeld/' + f.bestand] = d.data; }
    else if (pad === '/api/grafieken' || pad === '/api/modellen') S[a].push({ id: ids[0], naam: kort(d.naam, 60) || 'Nieuw model', beschrijving: kort(d.beschrijving, 500), status: 'wacht', rij: t, symbool: !!d.symbool });
    else if (a === 'modellen' && w) { const x = vind(S, 'modellen', i); if (w !== 'vorige') Object.assign(x, { status: 'wacht', rij: t, ...(w === 'echter' ? { taak: 'echter' } : {}) }); }
    else if (pad === '/api/stukken') {
      let s = d.stuk && S.stukken.find(x => x.id === d.stuk); if (!s) { s = { id: ids.shift(), naam: kort(d.naam, 60) || 'Eigen stuk', gemaakt: t, versies: [], kies: null, details: [], soort: d.soort || 'vrij', kleuren: ['#17181a', '#f1ebdd', '#5a1b25'] }; S.stukken.unshift(s); }
      Object.assign(s, { pasvorm: kort(d.pasvorm, 200), stof: kort(d.stof, 200), details: d.details || [], idee: kort(d.idee, 500) }); let x = {}; if (d.schets) { x = { schets: `schets-${ids.shift()}.png` }; los_['beeld/' + x.schets] = d.schets; s.vorm = kopie(d.vorm); } s.versies.push(...ids.map(q => versieNieuw(q, t, x)));
    } else if (a === 'stukken') {
      const s = vind(S, 'stukken', i), v = s.versies.find(x => x.id === d.versie);
      if (!w) { if ('naam' in d) s.naam = kort(d.naam, 60) || s.naam; if (v) s.kies = v.id; if (d.kleuren?.length === 3) s.kleuren = [...d.kleuren]; }
      else if (w === 'meer' || w === 'anders') s.versies.push(versieNieuw(ids[0], t, w === 'anders' ? { opdracht: kort(d.opdracht, 400), ouder: d.versie } : {}));
      else if (w === 'weg') { s.versies = s.versies.filter(x => x !== v); if (s.kies === d.versie) s.kies = s.versies.findLast(x => x.beeld)?.id || null; }
      else if (v && (w === 'opnieuw' || w === 'af' && (!v.af || d.nieuw))) { Object.assign(v, { status: 'wacht', rij: t, ...(w === 'af' ? { taak: 'achter' } : {}) }); delete v.fout; }
    } else if (pad === '/api/shoots') {
      const s = { id: ids.shift(), naam: kort(d.naam, 80) || 'Shoot', soort: d.soort === 'echt' ? 'echt' : 'ai', datum: d.datum, notitie: d.notitie || '', locatie: d.locatie || '', fotograaf: d.fotograaf || '', gemaakt: t, ontwerp: d.ontwerp || null, kant: d.kant === 'achter' ? 'achter' : 'voor', modellen: [], fotos: [] };
      if (s.soort === 'ai') { const o = vind(S, 'ontwerpen', s.ontwerp); s.modellen = [...d.modellen]; s.fotos = d.fotos.map(f => ({ ...nieuweFoto(f, ids.shift(), t), film: d.film ?? filmVan(S, s.ontwerp) })); s.kopie = { ...kopie(o), mock: `shoot-${s.id}.png` }; los_['beeld/' + s.kopie.mock] = { zie: 'beeld/' + o.mock[s.kant] }; if (d.ontwerpen?.length === s.modellen.length && new Set(d.ontwerpen).size > 1) s.erbij = d.ontwerpen.slice(1).map((i, n) => { const q = vind(S, 'ontwerpen', i), mock = `shoot-${s.id}-${n + 2}.png`; los_['beeld/' + mock] = { zie: 'beeld/' + q.mock[s.kant] }; return { ...kopie(q), mock, ontwerp: q.id }; }); if (d.rek?.length) { s.rekplek = d.rekplek; s.rek = d.rek.map((i, n) => { const q = vind(S, 'ontwerpen', i), mock = `shoot-${s.id}-rek${n + 1}.png`; los_['beeld/' + mock] = { zie: 'beeld/' + q.mock.voor }; return { ...kopie(q), mock, ontwerp: q.id }; }); } }
      S.shoots.unshift(s);
    } else if (a === 'shoots') {
      const s = vind(S, 'shoots', i); if (!w) for (const k of ['naam', 'datum', 'notitie', 'locatie', 'fotograaf']) { if (k in d) s[k] = kort(d[k], 2000); }
      else if (s.soort === 'ai') s.fotos.push({ ...nieuweFoto(d, ids[0], t), film: d.film ?? filmVan(S, s.ontwerp) }); else { s.fotos.push({ id: ids[0], status: 'klaar', favoriet: false, beeld: `foto-${ids[0]}.jpg` }); los_[`beeld/foto-${ids[0]}.jpg`] = d.data; }
    } else if (a === 'fotos') {
      const f = S.shoots.flatMap(s => s.fotos).find(x => x.id === i); if (!f) throw new Error('Niet gevonden');
      if (w === 'favoriet') f.favoriet = !!d.aan; else if (w === 'film') f.film = d.film || ''; else if (['opnieuw', 'echter', 'detail'].includes(w)) { Object.assign(f, { status: 'wacht', rij: t, ...(w !== 'opnieuw' ? { taak: w } : {}) }); delete f.fout; }
    } else if (pad === '/api/verwijder') { if (d.soort === 'foto') { for (const s of S.shoots) s.fotos = s.fotos.filter(f => f.id !== d.id); } else if (d.soort === 'stukken') vind(S, 'stukken', d.id).weg = true; else S[d.soort] = S[d.soort].filter(x => x.id !== d.id); }
  }

  // ---------- opdrachten ----------
  const MAC = /^\/api\/(svg|stop|motor\/\w+|fotos\/\w+\/(zoek|print)|stukken\/\w+\/vlakken)$/; // hier is het rekenwerk van de Mac voor nodig, dus daar wachten we op
  const fotoKlein = async (data, max) => { // uit een telefoon komen grote foto's; de studio gebruikt hooguit 3000 pixels
    const i = new Image(); i.src = data; try { await i.decode(); } catch { throw new Error('Dit bestand is geen leesbare afbeelding. Gebruik PNG, JPG of WebP.'); }
    const png = /^data:image\/(png|webp|svg)/.test(data), f = Math.min(1, (max || (png ? 3000 : 2600)) / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * f); c.height = Math.round(i.naturalHeight * f); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return [c.toDataURL(png ? 'image/png' : 'image/jpeg', .92), c.width, c.height]; };
  async function api(pad, d) {
    if (pad.startsWith('/api/staat')) {
      if (Date.now() - gekeken > (rij.some(c => c.bundel) ? 5000 : 25000)) ophalen().catch(() => { });
      const los = { nu: Date.now() / 1000, werk: null, versie: String(teller) }; return pad.endsWith('?v=' + teller) ? { ...los, zelfde: true } : { ...kopie(nu), ...los };
    }
    if (!d) throw new Error('Dit kan alleen op je Mac.');
    if (MAC.test(pad) || pad === '/api/upload' && d.los || pad === '/api/stukken' && d.basis) return vraagMac(pad, d);
    const c = { id: id(), pad, d: kopie(d), ids: [], tijd: Date.now() / 1000 }, [, , a, i, w] = pad.split('/'); let uit = {};
    const nodig = n => { while (c.ids.length < n) c.ids.push(id()); return c.ids[0]; };
    if (['/api/grafieken', '/api/modellen'].includes(pad)) { if (!kort(d.beschrijving, 500)) throw new Error('Schrijf eerst een beschrijving.'); uit = { id: nodig(1) }; }
    else if (pad === '/api/upload') { const [data, b, h] = await fotoKlein(d.data); c.d.data = data; uit = { beeld: `upload-${nodig(1)}.png`, w: b, h }; }
    else if (pad === '/api/scenes') { if (!d.foto && !kort(d.beschrijving, 300)) throw new Error('Kies een inspiratiefoto of beschrijf de plek.'); if (d.foto) c.d.foto = (await fotoKlein(d.foto, 1400))[0]; uit = { id: nodig(1) }; }
    else if (pad === '/api/fonts') { const k = uit64(d.data.split(',')[1].slice(0, 8)), m = String.fromCharCode(...k.subarray(0, 4)); if (!['\0\x01\0\0', 'OTTO', 'true', 'wOFF', 'wOF2'].includes(m)) throw new Error('Dit is geen lettertype. Gebruik een .ttf of .otf bestand.'); const q = nodig(1); uit = c.uit = { id: q, naam: kort(d.naam.replace(/\.\w+$/, '').replace(/[^\p{L}\p{N}_ -]/gu, ''), 60) || 'Eigen lettertype', bestand: `font-${q}.ttf` }; }
    else if (pad === '/api/logos') { const im = new Image(); im.src = d.data; await im.decode(); c.maat = { w: im.naturalWidth, h: im.naturalHeight }; const oud = nu.logos.some(l => l.id === d.id); nodig(oud ? 1 : 2); uit = { id: oud ? d.id : c.ids[0] }; }
    else if (pad === '/api/ontwerpen' || pad === '/api/drops') { const oud = nu[a].some(x => x.id === d.id); if (!oud) delete c.d.id; uit = { id: oud ? d.id : nodig(1) }; }
    else if (pad === '/api/stukken') { const oud = nu.stukken.some(s => s.id === d.stuk); if (!d.schets && !(kort(d.idee, 500) || d.details?.length || d.stof || d.pasvorm)) throw new Error('Kies een stof of detail, of schrijf je idee op.'); nodig((oud ? 0 : 1) + (d.schets ? 1 : 0) + Math.min(4, Math.max(1, d.aantal || 1))); uit = { id: oud ? d.stuk : c.ids[0] }; }
    else if (pad === '/api/shoots') { if (d.soort !== 'echt') { const o = vind(nu, 'ontwerpen', d.ontwerp); if (!o.mock[d.kant || 'voor']) throw new Error('Dit kledingstuk heeft geen achterkant.'); if (!d.modellen?.length || !d.fotos?.length) throw new Error('Kies een model en minstens één foto.'); } uit = { id: nodig(1 + (d.fotos?.length || 0)) }; }
    else if (a === 'shoots' && w) { if (c.d.data) c.d.data = (await fotoKlein(d.data))[0]; nodig(1); }
    else if (a === 'stukken' && (w === 'meer' || w === 'anders')) { if (w === 'anders' && !kort(d.opdracht, 400)) throw new Error('Schrijf op wat er anders moet.'); nodig(1); }
    else if (a === 'stukken' && w === 'weg' && nu.ontwerpen.some(o => o.kleding === 'e' + d.versie)) throw new Error('Er is al een ontwerp met deze versie. Verwijder dat eerst.');
    // automatisch bewaren tijdens het ontwerpen: alleen de laatste stand hoeft mee, zolang niets anders ernaar verwijst
    if (pad === '/api/ontwerpen' || pad === '/api/drops' || pad === '/api/merk') {
      const n = rij.findLastIndex(x => !x.bundel && x.pad === pad && (pad === '/api/merk' || (x.d.id || x.ids[0]) === uit.id));
      if (n >= 0 && (pad === '/api/merk' || !rij.slice(n + 1).some(x => JSON.stringify([x.pad, x.d.id, x.d.ontwerp, x.d.ontwerpen]).includes(uit.id)))) { const [o] = rij.splice(n, 1); if (!o.d.id && uit.id) { c.ids = o.ids; delete c.d.id; } await wis('c:' + o.id); }
    }
    rij.push(c); await schrijf('c:' + c.id, await dicht('c:' + c.id, T.encode(JSON.stringify(c)))); bouw(); return uit;
  }
  const bundelNaam = () => `${Date.now()}-${id()}`;
  async function verstuur(cs, bundel, antwoord) { const s = await pers(T.encode(JSON.stringify({ opdrachten: cs.map(({ id, pad, d, ids }) => ({ id, pad, d, ids })), antwoord })), 'in'); await maakTak('in-' + bundel, await dicht('in-' + bundel, s)); }
  let bezig = null; const stuur = () => bezig ??= (async () => {
    const cs = rij.filter(c => !c.bundel); if (!cs.length) return; const bundel = bundelNaam(); balk('Versturen');
    try { await verstuur(cs, bundel, false); for (const c of cs) { c.bundel = bundel; await schrijf('c:' + c.id, await dicht('c:' + c.id, T.encode(JSON.stringify(c)))); } melding('Verstuurd. Je Mac pakt het op zodra hij aan staat.'); } catch (e) { melding(e.message, true); } })().finally(() => { bezig = null; balk(); });
  async function vraagMac(pad, d) {
    const vast = pad === '/api/motor/bouw' ? 'v:' + JSON.stringify(d) : null; if (vast) { const b = await lees(vast); if (b) return JSON.parse(U.decode(await pers(await ontsluit(vast, b)))); }
    await bezig; const cs = rij.filter(c => !c.bundel), bundel = bundelNaam(); await verstuur([...cs, { id: id(), pad, d, ids: [] }], bundel, true); for (const c of cs) { c.bundel = bundel; await schrijf('c:' + c.id, await dicht('c:' + c.id, T.encode(JSON.stringify(c)))); } balk();
    for (const eind = Date.now() + 90000; Date.now() < eind;) {
      await new Promise(r => setTimeout(r, 2500)); let r; try { r = await gh(`/contents/p?ref=uit-${bundel}`); } catch (e) { if (e instanceof Weg) continue; throw e; } if (!r) continue;
      const j = JSON.parse(U.decode(await pers(await ontsluit('uit-' + bundel, await r.arrayBuffer())))); gh('/git/refs/heads/uit-' + bundel, { methode: 'DELETE' }).catch(() => { });
      if (j.fout) throw new Error(j.fout); if (j.bestanden) extra = Object.fromEntries(Object.entries(j.bestanden).map(([k, v]) => [k, uit64(v)]));
      for (let n = 0; j.nummer && bron.nummer < j.nummer && n < 12; n++) { await ophalen(true).catch(() => { }); if (bron.nummer < j.nummer) await new Promise(q => setTimeout(q, 1500)); }
      if (vast) await schrijf(vast, await dicht(vast, await pers(T.encode(JSON.stringify(j.antwoord)), 'in'))); return j.antwoord;
    }
    if (!cs.length) gh('/git/refs/heads/in-' + bundel, { methode: 'DELETE' }).catch(() => { }); throw new Error('Je Mac reageert niet. Dit onderdeel werkt alleen als je Mac aan staat en de studio draait.');
  }

  // ---------- beelden, gevraagd door sw.js ----------
  const SOORT = { png: 'image/png', jpg: 'image/jpeg', ttf: 'font/ttf', bin: 'application/octet-stream' }, laadt = {};
  async function bestand(pad) {
    if (!aes) return null; let l = los_[pad]; while (l?.zie) { pad = l.zie; l = los_[pad]; } if (l) return uit64(l.slice(l.indexOf(',') + 1)); if (extra[pad]) return extra[pad];
    const naam = bron?.bestanden[pad]; if (!naam) return pad.startsWith('film/') ? bestand('beeld/' + pad.split('/')[2]) : null;
    return laadt[naam] ??= (async () => { let b = await lees('b:' + naam); if (!b) { const r = await gh(`/contents/b/${naam}?ref=mac`); if (!r) return null; b = new Uint8Array(await r.arrayBuffer()); const helder = await ontsluit(naam, b); schrijf('b:' + naam, b).catch(() => { }); return helder; } return ontsluit(naam, b); })().finally(() => delete laadt[naam]);
  }
  navigator.serviceWorker?.addEventListener('message', async e => { const p = e.ports[0]; if (!p || !e.data?.pad) return; let b = null; try { b = await bestand(e.data.pad); } catch { } if (!b) return p.postMessage(null); const u = b.slice(); p.postMessage({ b: u.buffer, soort: SOORT[e.data.pad.split('.').pop()] || 'application/octet-stream' }, [u.buffer]); });

  // ---------- balk bovenin ----------
  const melding = (t, fout) => typeof meld === 'function' && $1('#melding') ? meld(t, fout) : (($1('#slotfout') || {}).textContent = t);
  function balk(tekst) {
    const k = $1('#telefoon'); if (!k || !aes) return; k.hidden = false; const n = rij.filter(c => !c.bundel).length, weg = rij.length - n;
    k.textContent = tekst || (n ? `Stuur naar Mac (${n})` : foutNu ? 'Niet bijgewerkt' : weg ? 'Onderweg naar Mac' : 'Bijgewerkt'); k.disabled = !!tekst; k.classList.toggle('vol', !!n); k.onclick = () => n ? stuur() : info();
  }
  function info() {
    const d = document.createElement('dialog'); d.className = 'teldlg'; document.body.append(d); d.onclose = () => d.remove(); const t = bron && new Date(bron.nummer).toLocaleString('nl-NL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), weg = rij.filter(c => c.bundel).length;
    d.innerHTML = `<div class="telkop"><h2>Online studio</h2><button class="icoon" data-a="dicht" aria-label="Sluit">✕</button></div><p id="oinfo"></p><p class="uitleg">Ontwerpen, logo's, drops en shoots kun je altijd maken. Vervormen, kleurvlakken en SVG rekent je Mac uit, dus die moet dan aan staan.</p><div class="knoppen"><button class="knop" data-a="haal">Nu ophalen</button><button class="knop" data-a="slot">Vergrendel</button>${app ? '' : '<button class="knop" data-a="kopie">Kopieer voor de app</button>'}<button class="knop" data-a="vergeet">Ontkoppel dit toestel</button></div>`;
    $1('#oinfo').textContent = [foutNu, weg && `${weg === 1 ? 'Eén wijziging wacht' : weg + ' wijzigingen wachten'} op je Mac.`, t ? `Laatste stand van je Mac: ${t}.` : 'Er is nog niets van je Mac ontvangen.'].filter(Boolean).join(' '); let zeker = false;
    d.onclick = async e => { const a = e.target === d ? 'dicht' : e.target.closest('[data-a]')?.dataset.a; if (a === 'dicht') d.close(); if (a === 'slot') vergrendel(); if (a === 'kopie') { try { $1('#oinfo').textContent = await kopieer(pakket); } catch { $1('#oinfo').textContent = 'Kopiëren lukt hier niet.'; } } if (a === 'haal') { d.close(); try { await ophalen(true); melding('Bijgewerkt.'); } catch (x) { melding(x.message, true); } }
      if (a === 'vergeet') { if (!zeker) { zeker = true; e.target.textContent = rij.length ? 'Zeker weten? Wat nog niet op je Mac staat, ben je kwijt' : 'Zeker weten?'; return; } for (const k of await namen()) await wis(k); await schrijf('ontkoppeld', Date.now()); location.replace(wortel); location.reload(); } }; d.showModal();
  }
  async function vergrendel() { try { if (typeof scherm !== 'undefined') await scherm?.sluit?.(); } catch { } location.replace(wortel); location.reload(); }
  let weg = 0; document.addEventListener('visibilitychange', () => { if (!aes) return; if (document.hidden) weg = Date.now(); else if (weg && Date.now() - weg > 3e5) vergrendel(); });

  // ---------- openen ----------
  async function begin() {
    const s = await lees('staat'); if (s) try { await neemOver(s, false); } catch { await wis('staat'); }
    for (const k of await namen()) if (k.startsWith('c:')) try { rij.push(JSON.parse(U.decode(await ontsluit(k, await lees(k))))); } catch { } rij.sort((a, b) => a.tijd - b.tijd); if (bron) rij = rij.filter(c => !(c.bundel in bron.ontvangen)); if (bron) bouw(); // wat nog niet op de Mac staat hoort er meteen bij
    try { const er = await ophalen(true); if (!er && !bron) throw new Error('Je Mac heeft nog niets klaargezet. Zet de studio op je Mac aan en probeer het zo weer.'); } catch (e) { if (!bron) throw e; } if (!nu) bouw();
    if (!navigator.serviceWorker) throw new Error('Deze browser kan de studio niet openen. Gebruik Safari of Chrome, niet in privémodus.');
    if (!navigator.serviceWorker.controller) await Promise.race([new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })), new Promise((_, n) => setTimeout(() => n(new Error('De studio kon niet starten. Ververs de pagina.')), 15000))]);
    history.replaceState(null, '', wortel); navigator.storage?.persist?.(); const t = $1('#studio'); $1('#slot').remove(); document.body.prepend(t.content.cloneNode(true)); t.remove(); document.body.classList.remove('dicht');
    for (const src of 'kleding.js zoom.js draai.js editor.js vorm.js stijlen.js motor.js maker.js logo.js drops.js app.js'.split(' ')) await new Promise((ok, nee) => { const x = document.createElement('script'); x.src = src; x.onload = ok; x.onerror = nee; document.body.append(x); }); balk();
  }
  window.ONLINE = { api };
  const toon = (html, knoppen) => { const e = $1('#slotvak'); e.innerHTML = html; for (const [s, f] of Object.entries(knoppen)) $1(s).onclick = async ev => { const k = ev.currentTarget, w = k.textContent; $1('#slotfout').textContent = ''; k.disabled = true; try { await f(ev); } catch (x) { if ($1('#slotfout')) $1('#slotfout').textContent = x.name === 'NotAllowedError' ? 'Face ID is afgebroken. Probeer het nog eens.' : x.name === 'OperationError' ? 'Dit klopt niet. Probeer het nog eens.' : x.message; } finally { if (k.isConnected) { k.disabled = false; k.textContent = w; } } }; };
  const woordveld = (l, nieuw) => `<label>${l}<input type="password" id="woord" autocomplete="${nieuw ? 'new' : 'current'}-password" minlength="12"></label>`;
  // Een app op het beginscherm heeft op een iPhone een eigen, lege opslag. De koppeling gaat daar versleuteld heen, via het adres of via kopieer en plak.
  const app = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches, inPak = p => url64(T.encode(JSON.stringify(p))), uitPak = s => { const q = JSON.parse(U.decode(uit64(s))); if (!q.d || !q.z || !q.soort) throw 0; return q; };
  const adres = p => history.replaceState(null, '', p.soort === 'gezicht' ? '#/slot/' + inPak(p) : wortel); // zo neemt een nieuw icoon de koppeling mee. Een pakket met wachtwoord is te raden en komt er dus niet in
  const kopieer = async p => { await navigator.clipboard.writeText('sefa-app:' + inPak(p)); return 'Gekopieerd. Open nu de app op je beginscherm en tik op Plak koppeling.'; };
  const kopieerKnop = '<button id="kopie" class="stil">Kopieer voor de app</button>', opKopie = p => ({ '#kopie': async () => { const z = await kopieer(p).catch(() => { throw new Error('Kopiëren lukt hier niet. Probeer het in Safari.'); }); $1('#slotfout').innerHTML = `<span class="goed">${z}</span>`; } });
  async function plak(s) {
    const a = s.match(/sefa-app:([\w-]+)/) || s.match(/#\/slot\/([\w-]+)/), m = s.match(/#koppel=([\w-]+)/); let p, j;
    try { if (a) p = uitPak(a[1]); else if (m) { j = JSON.parse(U.decode(uit64(m[1]))); if (!j.r || !j.t || !j.k) j = null; } } catch { } if (!p && !j) throw new Error('Dit is geen koppeling. Tik in Safari eerst op Kopieer voor de app.');
    navigator.clipboard?.writeText('').catch(() => { }); if (j) return koppel(j); login(p);
  }
  function leeg() {
    if (!app) return toon('<h1>Sefa studio</h1><p>Deze studio is privé. Koppel je telefoon met de code in de studio op je Mac, achter de knop Telefoon.</p>', {});
    const zelf = () => { toon('<h1>Plak je koppeling</h1><p>Houd het vak ingedrukt en kies Plak.</p><label>Koppeling<input type="text" id="koppeling" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button id="klaar">Koppel deze app</button>', { '#klaar': () => plak($1('#koppeling').value) }); };
    toon(`<h1>Koppel deze app</h1><p>Je telefoon houdt deze app los van Safari. Daarom koppel je hem één keer.</p><ol><li>Open Safari en ga naar <b>${location.host}${wortel.replace(/\/$/, '')}</b>.</li><li>Tik daar op <b>Kopieer voor de app</b>.</li><li>Kom hier terug en tik op Plak koppeling.</li></ol><button id="plak">Plak koppeling</button>`, { '#plak': async () => { let s; try { s = await navigator.clipboard.readText(); } catch { return zelf(); } await plak(s); } });
  }
  function login(p) {
    adres(p);
    if (p.soort === 'woord') return toon(`<h1>Sefa studio</h1>${woordveld('Wachtwoord')}<button id="open">Open studio</button>${app ? '' : kopieerKnop}`, { ...(app ? {} : opKopie(p)), '#open': async () => { await pakUit(p, await uitWoord($1('#woord').value, uit64(p.z))); await begin(); } });
    toon(`<h1>Sefa studio</h1><p>Je studio is op slot.</p><button id="open">Open met Face ID</button>${app ? '' : kopieerKnop}`, { ...(app ? {} : opKopie(p)), '#open': async ev => { if (!aes) { const r = await vraagGezicht(uit64(p.c), uit64(p.z)); if (!r) throw new Error('Dit toestel geeft de sleutel niet vrij. Koppel het opnieuw vanaf je Mac.'); await pakUit(p, await uitPrf(r)); } ev.target.textContent = 'Studio wordt geopend'; await begin(); } });
  }
  function koppel(inhoud) {
    const klaar = async p => { for (const k of await namen()) if (!k.startsWith('c:')) await wis(k); await schrijf('pakket', p); if (app) return login(p); adres(p);
      toon(`<h1>${p.soort === 'gezicht' ? 'Face ID staat aan' : 'Je wachtwoord staat aan'}</h1><p>Tik op Deel en kies Zet op beginscherm. Vraagt de app daarna om een koppeling? Tik dan hier op Kopieer voor de app en in de app op Plak koppeling.</p>${kopieerKnop.replace(' class="stil"', '')}<button id="verder" class="stil">Nu hier openen</button>`, { ...opKopie(p), '#verder': () => login(p) }); };
    const metWoord = () => toon(`<h1>Kies een wachtwoord</h1><p>Dit toestel kan de studio niet met Face ID op slot doen. Gebruik een lang wachtwoord van minstens 12 tekens.</p>${woordveld('Wachtwoord', true)}<button id="zet">Zet op slot</button>`, { '#zet': async () => { const w = $1('#woord').value; if (w.length < 12) throw new Error('Gebruik minstens 12 tekens.'); const z = los(16); await klaar(await pakIn(inhoud, { soort: 'woord', z: url64(z) }, await uitWoord(w, z))); } });
    const rond = async (cred, zout, ruw) => klaar(await pakIn(inhoud, { soort: 'gezicht', c: url64(cred), z: url64(zout) }, await uitPrf(ruw)));
    toon('<h1>Koppel je telefoon</h1><p>Met Face ID gaat alleen voor jou het slot open. Je gezicht blijft op je telefoon, deze website krijgt het niet te zien.</p><button id="zet">Stel Face ID in</button>', { '#zet': async () => {
      if (!window.PublicKeyCredential || !await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()) return metWoord(); const z = los(32), m = await maakGezicht(z); if (!m.kan) return metWoord(); if (m.eerste) return rond(m.cred, z, m.eerste);
      toon('<h1>Nog één keer</h1><p>Bevestig met Face ID om het slot dicht te doen.</p><button id="nog">Bevestig met Face ID</button>', { '#nog': async () => { const r = await vraagGezicht(m.cred, z); if (!r) return metWoord(); await rond(m.cred, z, r); } }); } });
  }
  (async () => {
    const hash = location.hash, m = hash.match(/^#koppel=([\w-]+)$/), sl = hash.match(/^#\/slot\/([\w-]+)$/); if (m) history.replaceState(null, '', wortel); // de koppelcode meteen uit de adresbalk
    navigator.serviceWorker?.register(wortel + 'sw.js', { scope: wortel }).catch(() => { });
    if (m) try { const j = JSON.parse(U.decode(uit64(m[1]))); if (j.r && j.t && j.k) return koppel(j); } catch { }
    let p = await lees('pakket').catch(() => null); const af = await lees('ontkoppeld').catch(() => 0) || 0; if (sl && !p) try { const q = uitPak(sl[1]); if (q.t > af && q.t < Date.now() + 864e5) p = q; } catch { } // pas bewaard als hij opengaat, en nooit over een bestaande koppeling heen
    if (p) return login(p); if (sl) history.replaceState(null, '', wortel); leeg();
  })();
})();
