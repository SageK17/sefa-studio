// Vervormen: trek kleding live in vorm op de echte foto.
// motor.py zoekt de lichaamsdelen en levert een rooster met per schuif de beweging. Hier wordt dat rooster gekneed en getekend.

// ---------- vervormde versies onthouden hun eigen maat, printplek en koordjes ----------
const VERVORMD = {}; // sleutel -> { ppc, zone, boven }
registreer = (vorige => stukken => {
  vorige(stukken);
  for (const s of stukken) for (const v of s.versies) {
    const K = KLEDING['e' + v.id]; if (!K) continue;
    let o = v, n = 0; while (o && !o.ppc && n++ < 30) o = s.versies.find(q => q.id === o.ouder); // een kopie met nieuwe kleurvlakken houdt de maat van zijn ouder
    if (!o?.ppc) continue;
    K.ppc = o.ppc; K.zone = { ...K.zone, ...o.zone }; K.punten = o.punten; VERVORMD['e' + v.id] = o;
  }
})(registreer);
stof = (vorige => async (kleding, kant, ...rest) => { const s = await vorige(kleding, kant, ...rest), v = VERVORMD[kleding]; if (v?.boven) s.boven = v.boven[kant]; return s; })(stof);

// ---------- het rooster ----------
const uitBase64 = (t, Soort) => new Soort(Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer);
function naarBase64(a) { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(t); }
const glad01 = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const D_LIJF = 0, D_ML = 1, D_MR = 2, D_PL = 3, D_PR = 4, D_STROOK = 5, RUIL = [0, 2, 1, 4, 3, 5], RSTAP = 8;

function roosterModel(b) { // b = een kant uit /api/motor/bouw
  const pt = uitBase64(b.pt, Float32Array), n = pt.length / 2, tri = uitBase64(b.tri, n < 65000 ? Uint16Array : Uint32Array), M = {
    n, pt, uv: uitBase64(b.uv, Float32Array), deel: uitBase64(b.deel, Uint8Array), tri, triDeel: uitBase64(b.tri_deel, Uint8Array), over: b.over && uitBase64(b.over, Float32Array), mid: b.mid, vak: b.vak, las: b.las, grepen: b.grepen,
    schuiven: b.schuiven.map(s => ({ ...s, veld: s.veld.map(v => uitBase64(v, Float32Array)), veld_min: s.veld_min && s.veld_min.map(v => uitBase64(v, Float32Array)) })),
    K: new Float32Array(2 * n), C: new Float32Array(2 * n), V: new Float32Array(2 * n), vast: new Float32Array(n), pos: pt.slice(), knip: null, onrust: false }; // K = gekneed, C = wat je ziet (veert naar K), V = snelheid
  // tekenlagen: opeenvolgende driehoeken met hetzelfde deel
  M.lagen = []; M.triDeel.forEach((d, i) => { const l = M.lagen[M.lagen.length - 1]; if (l && l.deel === d) l.n++; else M.lagen.push({ deel: d, van: i, n: 1 }); });
  // buren per punt
  const sets = Array.from({ length: n }, () => new Set()); for (let i = 0; i < tri.length; i += 3) { if (M.triDeel[i / 3] === D_STROOK) continue; const [a, c, e] = [tri[i], tri[i + 1], tri[i + 2]]; sets[a].add(c).add(e); sets[c].add(a).add(e); sets[e].add(a).add(c); }
  M.buur0 = new Uint32Array(n + 1); sets.forEach((s, i) => M.buur0[i + 1] = M.buur0[i] + s.size); M.buur = new Uint32Array(M.buur0[n]); sets.forEach((s, i) => { let j = M.buur0[i]; for (const q of s) M.buur[j++] = q; });
  // driehoeken met hun rustmaat, voor het bewaken van vouwen
  const w = []; for (let i = 0; i < tri.length; i += 3) if (M.triDeel[i / 3] !== D_STROOK) w.push(tri[i], tri[i + 1], tri[i + 2]); M.wacht = Uint32Array.from(w); M.rust = new Float32Array(w.length / 3);
  for (let t = 0; t < M.rust.length; t++) M.rust[t] = dubbelVlak(pt, w[3 * t], w[3 * t + 1], w[3 * t + 2]);
  // punten van de strook onder het jasje volgen de broek
  const volg = uitBase64(b.volg, Float32Array); M.volgers = []; let r = 0; for (let i = 0; i < n; i++) if (M.deel[i] === D_STROOK) { M.volgers.push([i, dichtste(M, volg[3 * r], volg[3 * r + 1], q => q === D_PL || q === D_PR), dichtste(M, pt[2 * i], pt[2 * i + 1], q => q === D_LIJF), volg[3 * r + 2]]); r++; }
  // opzoeken op rustplek: rasterpunt -> punten
  M.plek = new Map(); for (let i = 0; i < n; i++) if (M.deel[i] !== D_STROOK) { const k = Math.round(pt[2 * i + 1] / RSTAP) * 1000 + Math.round(pt[2 * i] / RSTAP); (M.plek.get(k) || M.plek.set(k, []).get(k)).push(i); }
  for (const g of M.grepen) g.bij = dichtste(M, g.x, g.y, q => q === g.deel || g.deel >= 3 && q >= 3 && q < 5); return M;
}
const dubbelVlak = (p, a, b, c) => (p[2 * b] - p[2 * a]) * (p[2 * c + 1] - p[2 * a + 1]) - (p[2 * c] - p[2 * a]) * (p[2 * b + 1] - p[2 * a + 1]);
function dichtste(M, x, y, mag, aantal = 4) { // [punt, gewicht] van de dichtstbijzijnde roosterpunten in rust
  const l = []; for (let i = 0; i < M.n; i++) { if (M.deel[i] === D_STROOK || !mag(M.deel[i])) continue; const d = Math.hypot(M.pt[2 * i] - x, M.pt[2 * i + 1] - y); if (l.length < aantal || d < l[l.length - 1][1]) { l.push([i, d]); l.sort((a, b) => a[1] - b[1]); if (l.length > aantal) l.pop(); } }
  if (!l.length) return mag === alles ? [] : dichtste(M, x, y, alles); const w = l.map(q => 1 / (q[1] + .5) ** 2), s = w.reduce((a, b) => a + b, 0); return l.map((q, i) => [q[0], w[i] / s]);
}
const alles = () => true;
const mengPlek = (bij, a) => { let x = 0, y = 0; for (const [i, w] of bij) { x += a[2 * i] * w; y += a[2 * i + 1] * w; } return [x, y]; };

// Plek van alle punten. schuif = { id: [links, rechts] } in cm, kneed = M.K (eindstand) of M.C (wat je nu ziet).
function zetPlek(M, schuif, kneed, uit) {
  uit.set(M.pt); const n2 = 2 * M.n;
  for (const s of M.schuiven) { const w = schuif[s.id]; if (!w) continue; for (const z of [0, 1]) { if (!w[z]) continue; const v = w[z] < 0 && s.veld_min ? s.veld_min[z] : s.veld[z], k = w[z]; for (let i = 0; i < n2; i++) uit[i] += k * v[i]; } }
  for (let i = 0; i < n2; i++) uit[i] += kneed[i];
  herstel(M, uit); volgStrook(M, uit); return uit;
}
function volgStrook(M, p) { for (const [i, bij, lijf, f] of M.volgers) { let x = 0, y = 0, u = 0; for (const [j, w] of bij) { x += (p[2 * j] - M.pt[2 * j]) * w; y += (p[2 * j + 1] - M.pt[2 * j + 1]) * w; } for (const [j, w] of lijf) u += (p[2 * j] - M.pt[2 * j]) * w; p[2 * i] = M.pt[2 * i] + x + (u - x) * f; p[2 * i + 1] = M.pt[2 * i + 1] + y; } }
// Stof kan niet door zichzelf heen: driehoeken die te klein worden of omklappen, duwen hun punten uit elkaar.
function herstel(M, p, rondes = 10) {
  const w = M.wacht, r = M.rust; let raak = 0;
  for (let ronde = 0; ronde < rondes; ronde++) {
    let mis = 0;
    for (let t = 0, i = 0; t < r.length; t++, i += 3) {
      const a = w[i], b = w[i + 1], c = w[i + 2], ax = p[2 * a], ay = p[2 * a + 1], bx = p[2 * b], by = p[2 * b + 1], cx = p[2 * c], cy = p[2 * c + 1], nu = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay), wil = r[t] * .12;
      if (r[t] > 0 ? nu >= wil : nu <= wil) continue; mis++;
      const gax = by - cy, gay = cx - bx, gbx = cy - ay, gby = ax - cx, gcx = ay - by, gcy = bx - ax, som = gax * gax + gay * gay + gbx * gbx + gby * gby + gcx * gcx + gcy * gcy; if (som < 1e-6) continue;
      let s = (r[t] * .16 - nu) / Math.max(som, 20); s = Math.max(-.35, Math.min(.35, s)); p[2 * a] += s * gax; p[2 * a + 1] += s * gay; p[2 * b] += s * gbx; p[2 * b + 1] += s * gby; p[2 * c] += s * gcx; p[2 * c + 1] += s * gcy;
    }
    raak = mis; if (!mis) break;
  } return raak;
}
// Bak de correcties van herstel() in het geknede deel, zodat elke volgende streek vanaf een nette vorm begint.
function bakHerstel(M, schuif) { const a = M.pt.slice(), n2 = 2 * M.n; for (const s of M.schuiven) { const w = schuif[s.id]; if (w) for (const z of [0, 1]) if (w[z]) { const v = w[z] < 0 && s.veld_min ? s.veld_min[z] : s.veld[z]; for (let i = 0; i < n2; i++) a[i] += w[z] * v[i]; } } const p = a.slice(); for (let i = 0; i < n2; i++) p[i] += M.K[i]; herstel(M, p, 60); for (let i = 0; i < n2; i++) M.K[i] = p[i] - a[i]; }

// Afstand over de stof (dus niet door een kier heen) vanaf beginpunten [[punt, afstand]].
function overStof(M, p, begin, ver) {
  const d = new Float32Array(M.n).fill(1e9), bak = Array.from({ length: Math.ceil(ver) + 2 }, () => []); for (const [i, a] of begin) if (a < d[i] && a < ver) { d[i] = a; bak[a | 0].push(i); }
  for (let q = 0; q < bak.length; q++) for (let k = 0; k < bak[q].length; k++) { const i = bak[q][k]; if ((d[i] | 0) !== q) continue; for (let j = M.buur0[i]; j < M.buur0[i + 1]; j++) { const b = M.buur[j], nd = d[i] + Math.hypot(p[2 * b] - p[2 * i], p[2 * b + 1] - p[2 * i + 1]) + 1e-3; if (nd < d[b] && nd < ver) { d[b] = nd; bak[nd | 0].push(b); } } }
  return d;
}
function raakDriehoek(M, p, x, y, elk) { // bovenste driehoek onder een punt. elk = alle lagen teruggeven
  const t = M.tri, lijst = []; for (let i = t.length - 3; i >= 0; i -= 3) { const a = t[i], b = t[i + 1], c = t[i + 2], ax = p[2 * a], ay = p[2 * a + 1], bx = p[2 * b], by = p[2 * b + 1], cx = p[2 * c], cy = p[2 * c + 1];
    if (x < ax && x < bx && x < cx || x > ax && x > bx && x > cx || y < ay && y < by && y < cy || y > ay && y > by && y > cy) continue; const D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-6) continue;
    const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / D, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const uit = { deel: M.triDeel[i / 3], p: [a, b, c], w: [1 - u - v, u, v] };
    if (uit.deel === D_STROOK) continue; if (!elk) return uit; if (!lijst.some(q => q.deel === uit.deel)) lijst.push(uit); } return elk ? lijst : null;
}
const inUv = (M, t, veld = M.uv) => [0, 1].map(z => t.p.reduce((s, i, k) => s + veld[2 * i + z] * t.w[k], 0));

// Overzetten naar de andere kant van het kledingstuk: per punt van B vier punten van A.
function maakBrug(A, B) {
  const uit = new Array(B.n); for (let j = 0; j < B.n; j++) { if (B.deel[j] === D_STROOK) continue; const x = B.over[2 * j] / RSTAP, y = B.over[2 * j + 1] / RSTAP, x0 = Math.floor(x), y0 = Math.floor(y), l = []; let s = 0;
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = A.plek.get((y0 + b) * 1000 + x0 + a), w = (a ? x - x0 : 1 - x + x0) * (b ? y - y0 : 1 - y + y0); if (!k || w < 1e-4) continue; const wil = RUIL[B.deel[j]], i = k.find(q => A.deel[q] === wil) ?? k.find(q => A.deel[q] === D_LIJF) ?? k[0]; l.push([i, w]); s += w; }
    uit[j] = s ? l.map(q => [q[0], q[1] / s]) : dichtste(A, B.over[2 * j], B.over[2 * j + 1], q => q === RUIL[B.deel[j]]); } return uit;
}

// ---------- tekenen op de grafische kaart ----------
function motorBeeld(cv) {
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true }); if (!gl) return null;
  const maak = (t, b) => { const s = gl.createShader(t); gl.shaderSource(s, b); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }, p = gl.createProgram();
  gl.attachShader(p, maak(gl.VERTEX_SHADER, `#version 300 es
    layout(location=0) in vec2 plek; layout(location=1) in vec2 bron; layout(location=2) in float vast; uniform vec3 kijk; uniform vec2 maat; out vec2 t; out float v;
    void main(){ vec2 q=plek*kijk.x+kijk.yz; gl_Position=vec4(q.x/maat.x*2.-1., 1.-q.y/maat.y*2., 0, 1); t=bron; v=vast; }`));
  gl.attachShader(p, maak(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; in vec2 t; in float v; uniform sampler2D stof, masker, knip; uniform float laag, tint; out vec4 uit;
    float dek(float l){ return texture(masker, vec2(t.x/640., (clamp(t.y,.5,767.5)+768.*l)/3072.)).r; }
    void main(){ vec2 q=t/vec2(640.,768.); vec4 c=texture(stof,q), k=texture(knip,q); float m=laag<0.?max(dek(2.),dek(3.)):dek(laag); c*=m*k.r; c.rgb*=min(1.3,k.g*1.9922); c.rgb=mix(c.rgb, c.rgb*.45+vec3(.11,.25,.88)*.55*c.a, tint*smoothstep(.15,.7,v)); uit=c; }`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p); const U = {}; for (const n of ['kijk', 'maat', 'laag', 'tint', 'stof', 'masker', 'knip']) U[n] = gl.getUniformLocation(p, n);
  ['stof', 'masker', 'knip'].forEach((n, i) => gl.uniform1i(U[n], i)); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const nieuwTex = mip => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); if (mip && aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
  const laad = (t, bron, mip) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, mip); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bron); if (mip) gl.generateMipmap(gl.TEXTURE_2D); };
  const wit = nieuwTex(false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 128, 0, 255]));
  return {
    gl, bereid(M, masker) { M.vao = gl.createVertexArray(); gl.bindVertexArray(M.vao); const buf = (plek, a, maat, hoe) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, hoe); gl.enableVertexAttribArray(plek); gl.vertexAttribPointer(plek, maat, gl.FLOAT, false, 0, 0); return b; };
      M.bPos = buf(0, M.pos, 2, gl.DYNAMIC_DRAW); buf(1, M.uv, 2, gl.STATIC_DRAW); M.bVast = buf(2, M.vast, 1, gl.DYNAMIC_DRAW); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.tri, gl.STATIC_DRAW); gl.bindVertexArray(null); M.tMask = nieuwTex(false); laad(M.tMask, masker, false); M.tStof = nieuwTex(true); M.tKnip = null; },
    stof(M, doek) { laad(M.tStof, doek, true); }, knip(M) { if (!M.knip) { M.tKnip = null; return; } M.tKnipVak ??= nieuwTex(false); laad(M.tKnipVak, M.knip.doek, false); M.tKnip = M.tKnipVak; }, vast(M) { gl.bindBuffer(gl.ARRAY_BUFFER, M.bVast); gl.bufferSubData(gl.ARRAY_BUFFER, 0, M.vast); },
    teken(M, pos, kijk, tint, zonderKnip) { gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform3f(U.kijk, ...kijk); gl.uniform2f(U.maat, cv.width, cv.height); gl.uniform1f(U.tint, tint);
      [M.tStof, M.tMask, !zonderKnip && M.tKnip || wit].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.bindVertexArray(M.vao); gl.bindBuffer(gl.ARRAY_BUFFER, M.bPos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos); const soort = M.tri.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT;
      for (const l of M.lagen) { gl.uniform1f(U.laag, [0, 1, 1, 2, 3, -1][l.deel]); gl.drawElements(gl.TRIANGLES, l.n * 3, soort, l.van * 3 * M.tri.BYTES_PER_ELEMENT); } gl.bindVertexArray(null); },
    weg() { gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}

// ---------- plooien sterker of zachter ----------
function kaartGegevens(im) { const d = doek(BW, BH), c = d.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0, BW, BH); return c.getImageData(0, 0, BW, BH); }
function lageTonen(k) { // drie keer een gemiddelde van 17 punten, precies zoals motor.py
  let t = new Float32Array(BW * BH), n = new Float32Array(BW * BH); for (let i = 0; i < t.length; i++) if (k.data[4 * i + 3] > 127) { t[i] = k.data[4 * i]; n[i] = 1; }
  const vaag = a => { const b = new Float32Array(a.length), c = new Float32Array(a.length); for (let y = 0; y < BH; y++) { let s = 0; const r = y * BW; for (let x = -8; x < BW; x++) { if (x + 8 < BW) s += a[r + x + 8]; if (x - 9 >= 0) s -= a[r + x - 9]; if (x >= 0) b[r + x] = s / 17; } } const s = new Float32Array(BW); for (let y = -8; y < BH; y++) { if (y + 8 < BH) for (let x = 0; x < BW; x++) s[x] += b[(y + 8) * BW + x]; if (y - 9 >= 0) for (let x = 0; x < BW; x++) s[x] -= b[(y - 9) * BW + x]; if (y >= 0) for (let x = 0; x < BW; x++) c[y * BW + x] = s[x] / 17; } return c; };
  for (let i = 0; i < 3; i++) { t = vaag(t); n = vaag(n); } for (let i = 0; i < t.length; i++) t[i] = n[i] > 1e-3 ? t[i] / n[i] : k.data[4 * i]; return t;
}

// ---------- knippen ----------
function delenKaart(M, kaart, masker) { // per beeldpunt welk deel, op 640 x 768. 0 = geen stof, anders deel + 1
  const d = doek(BW, BH * 4), c = d.getContext('2d', { willReadFrequently: true }); c.drawImage(masker, 0, 0); const m = c.getImageData(0, 0, BW, BH * 4).data, uit = new Uint8Array(BW * BH), N = BW * BH;
  for (let i = 0; i < N; i++) { if (kaart.data[4 * i + 3] < 10) continue; let b = 0, w = -1; for (let l = 0; l < 4; l++) { const v = m[4 * (l * N + i)]; if (v > w) { w = v; b = l; } } uit[i] = 1 + (b === 0 ? D_LIJF : b === 1 ? i % BW < M.mid ? D_ML : D_MR : b === 2 ? D_PL : D_PR); } return uit;
}
// lijnen: [{ deel, a:[x,y], b:[x,y] }] in rustplekken. Geeft een nieuwe knip { doek, los } of null als er niets afvalt.
function knipLangs(M, lijnen) {
  const W = BW * 2, H = BH * 2, N = W * H, muur = new Uint8Array(N), dl = M.delen, blijft = M.knip?.blijft, stofIn = (x, y) => dl[(y >> 1) * BW + (x >> 1)];
  const dicht = (x, y, d) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H && stofIn(x, y) === d + 1) muur[y * W + x] = 1; };
  for (const l of lijnen) { const n = Math.max(1, Math.ceil(Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]) * 4)); for (let i = 0; i <= n; i++) { const x = (l.a[0] + (l.b[0] - l.a[0]) * i / n) * 2, y = (l.a[1] + (l.b[1] - l.a[1]) * i / n) * 2; dicht(x, y, l.deel); dicht(x + 1, y, l.deel); dicht(x, y + 1, l.deel); dicht(x + 1, y + 1, l.deel); } }
  const vrij = i => { const x = i % W, y = i / W | 0; return stofIn(x, y) && (!blijft || blijft[i]); }, las = M.las, stapel = new Int32Array(N);
  const vult = metMuur => { const nr = new Int32Array(N), tel = [0]; for (let i0 = 0; i0 < N; i0++) { if (nr[i0] || !vrij(i0) || metMuur && muur[i0]) continue; const k = tel.length; let sp = 0, m = 0; nr[i0] = k; stapel[sp++] = i0;
      while (sp) { const i = stapel[--sp], x = i % W, y = i / W | 0, a = stofIn(x, y) - 1; m++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (nr[j] || metMuur && muur[j] || !vrij(j)) continue; const b = stofIn(X, Y) - 1, r = y / 2, u = Math.min(a, b), v = Math.max(a, b);
            if (a !== b && !(u === D_LIJF && v <= D_MR && r <= las.mouw[v - 1] + 3 || u === D_PL && v === D_PR && r <= las.pijp + 3 || u === D_LIJF && v >= D_PL && las.heel)) continue; nr[j] = k; stapel[sp++] = j; } } tel.push(m); } return { nr, tel }; };
  const oud = vult(false), nieuw = vult(true), ouder = new Int32Array(nieuw.tel.length), groot = {}, raakt = new Uint8Array(nieuw.tel.length);
  for (let i = 0; i < N; i++) if (nieuw.nr[i] && !ouder[nieuw.nr[i]]) ouder[nieuw.nr[i]] = oud.nr[i]; for (let k = 1; k < ouder.length; k++) if (!(groot[ouder[k]] && nieuw.tel[groot[ouder[k]]] >= nieuw.tel[k])) groot[ouder[k]] = k;
  for (let i = W; i < N - W; i++) if (muur[i]) for (const j of [i - 1, i + 1, i - W, i + W]) if (nieuw.nr[j]) raakt[nieuw.nr[j]] = 1;
  const valt = nieuw.tel.map((m, k) => k > 0 && groot[ouder[k]] !== k && raakt[k] && m > 60), som = nieuw.tel.reduce((s, m, k) => s + (valt[k] ? m : 0), 0); if (som < 500) return null;
  const uit = new Uint8Array(N); let rest = 0; for (let i = 0; i < N; i++) { if (blijft && !blijft[i]) continue; const k = nieuw.nr[i]; uit[i] = valt[k] ? 0 : 1; if (k && !valt[k]) rest++; } if (rest < 24000) return null;
  // stof in de lijn zelf hoort bij de kant die valt; vage rand buiten de stof bij de dichtstbijzijnde kant
  for (let i = W; i < N - W; i++) if (muur[i] && uit[i]) for (const j of [i - 1, i + 1, i - W, i + W, i - W - 1, i + W + 1, i - W + 1, i + W - 1]) if (nieuw.nr[j] && valt[nieuw.nr[j]]) { uit[i] = 0; break; }
  const buiten = []; for (let i = W; i < N - W; i++) if (!nieuw.nr[i] && !muur[i] && uit[i]) for (const j of [i - 1, i + 1, i - W, i + W]) if (nieuw.nr[j] && valt[nieuw.nr[j]]) { buiten.push(i); break; } for (let r = 0, laag = buiten; r < 5; r++) { const v = []; for (const i of laag) { if (!uit[i]) continue; uit[i] = 0; for (const j of [i - 1, i + 1, i - W, i + W]) if (j > W && j < N - W && !nieuw.nr[j] && !muur[j] && uit[j]) v.push(j); } laag = v; }
  return { blijft: uit, doek: knipDoek(uit, W, H) };
}
function knipDoek(blijft, W, H) { // rood = wat blijft (zachte rand), groen = iets donkerder langs de knip
  const a = doek(W, H), c = a.getContext('2d'), d = c.createImageData(W, H); for (let i = 0; i < blijft.length; i++) { d.data[4 * i] = d.data[4 * i + 1] = d.data[4 * i + 2] = blijft[i] * 255; d.data[4 * i + 3] = 255; } c.putImageData(d, 0, 0);
  const vaag = r => { const b = doek(W, H), x = b.getContext('2d', { willReadFrequently: true }); x.filter = `blur(${r}px)`; x.drawImage(a, 0, 0); return x.getImageData(0, 0, W, H).data; }, rand = vaag(1.1), wijd = vaag(4); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = Math.max(0, Math.min(255, (rand[i] - 110) * 1.75)); d.data[i + 1] = 128 * (.74 + .26 * Math.min(1, Math.max(0, (wijd[i] / 255 - .5) * 2.1))); d.data[i + 2] = 0; } c.putImageData(d, 0, 0); return a;
}

// ---------- het scherm ----------
const GEREED = [['vorm', 'Vorm', 'Pak een rondje op het kledingstuk en trek. Je kunt ook gewoon de mouw, de zoom of een pijp vastpakken.', '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>'],
  ['trek', 'Trekken', 'Druk op de stof en sleep. De stof eromheen rekt mee.', '<path d="M8 13V6a1.500 1.500 0 0 1 3 0v5M11 11V4.500a1.500 1.500 0 0 1 3 0V11M14 11V6a1.500 1.500 0 0 1 3 0v8c0 4-2 7-6 7-3 0-4-1-6-5l-1.500-3a1.400 1.400 0 0 1 2.300-1.500L8 13"/>'],
  ['bol', 'Opbollen', 'Houd ingedrukt. De stof wordt daar steeds wijder.', '<circle cx="12" cy="12" r="4"/><path d="M12 5V2M12 22v-3M5 12H2M22 12h-3M7 7L5 5M19 19l-2-2M17 7l2-2M5 19l2-2"/>'],
  ['in', 'Innemen', 'Houd ingedrukt. De stof wordt daar steeds strakker.', '<path d="M12 2v6M9 5l3 3 3-3M12 22v-6M9 19l3-3 3 3M2 12h6M5 9l3 3-3 3M22 12h-6M19 9l-3 3 3 3"/>'],
  ['glad', 'Gladstrijken', 'Wrijf over een hobbelige rand om hem weer rustig te maken.', '<path d="M3 15c3-8 5 6 9-2s5 1 9-3M3 20h18"/>'],
  ['vast', 'Vastzetten', 'Kleur stof blauw. Die blijft staan als je eromheen kneedt.', '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'],
  ['knip', 'Knippen', 'Trek een lijn over het stuk, van rand tot rand. De kleinste kant valt eraf.', '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.500 8L20 18M8.500 16L20 6"/>']];

async function vervormer(sleutel) {
  const e = $('#blad'), K0 = KLEDING[sleutel]; if (!K0) { location.hash = '#/kleding'; return {}; }
  const stukNu = K0.stuk && STAAT.stukken.find(s => s.id === K0.stuk), terug = stukNu ? '#/stuk/' + stukNu.id : '#/kleding', ppc = K0.ppc; let dood = false;
  e.innerHTML = `<div class="vervorm"><div class="vv-balk"><a class="knop klein" href="${terug}">Terug</a><h1>${h(K0.naam)} vervormen</h1><span class="rek"></span>
      ${ico('terug', 'Ongedaan maken', 'id="vvterug"')}${ico('vooruit', 'Opnieuw doen', 'id="vvvooruit"')}<span class="keuze" id="vvkant" role="group" aria-label="Kant"><button type="button" data-k="voor">Voorkant</button><button type="button" data-k="achter">Achterkant</button></span>
      <button type="button" class="knop klein" id="vvrond">Rondom bekijken</button><button type="button" class="knop hoofd" id="vvbewaar">Bewaren</button></div>
    <div class="vv-gereed" id="vvgereed" role="toolbar" aria-label="Gereedschap">${GEREED.map(([i, n, , p]) => `<button type="button" data-g="${i}" aria-pressed="${i === 'vorm'}"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg><span>${n}</span></button>`).join('')}</div>
    <div class="vv-tafel" id="vvtafel"><canvas id="vvstof" aria-hidden="true"></canvas><canvas id="vvover" tabindex="0" aria-label="Het kledingstuk. Sleep aan de rondjes om de vorm te veranderen."></canvas><canvas id="vvdiep" hidden tabindex="0" aria-label="Kledingstuk rondom. Sleep om te draaien."></canvas><p class="vv-wacht" id="vvwacht">Kledingstuk wordt klaargezet</p>
      <button type="button" class="knop klein" id="vvoud">Houd ingedrukt voor origineel</button><div class="vv-zoom"><button type="button" class="knop klein" data-zoom="-" aria-label="Kleiner">−</button><button type="button" class="knop klein" data-zoom="0">Passend</button><button type="button" class="knop klein" data-zoom="+" aria-label="Groter">+</button></div></div>
    <p class="vv-hulp" id="vvhulp" aria-live="polite"></p>
    <aside class="vv-zij"><div class="groep" id="vvpenseel" hidden><h2 id="vvpnaam"></h2><label class="veld"><span>Grootte <output id="vvrmaat"></output></span><input type="range" id="vvr" min="3" max="45" step="1"></label><span class="keuze" id="vvvast" hidden><button type="button" data-v="1" aria-pressed="true">Vastzetten</button><button type="button" data-v="0" aria-pressed="false">Losmaken</button></span><button type="button" class="knop klein" id="vvlos" hidden>Alles losmaken</button></div>
      <label class="vink"><input type="checkbox" id="vvspiegel" checked> Links en rechts gelijk</label>
      <div class="groep" id="vvzijde" hidden><span class="uitleg">De schuiven veranderen nu één kant. Kies links of rechts in beeld.</span><span class="keuze"><button type="button" data-z="0" aria-pressed="true">Links</button><button type="button" data-z="1" aria-pressed="false">Rechts</button></span></div>
      <div class="groep" id="vvschuiven"></div>
      <div class="groep"><h2>Plooien</h2><label class="veld"><span>Sterkte <output id="vvplooimaat"></output></span><input type="range" id="vvplooi" min="0.2" max="2.2" step="0.05" value="1" aria-label="Sterkte van de plooien"></label></div>
      <div class="groep" id="vvkleur"></div>
      <div class="groep"><button type="button" class="knop" id="vvopnieuw">Begin opnieuw</button></div>
      <div class="groep" id="vvechtvak"><h2>Verfijnen</h2><button type="button" class="knop" id="vvecht">Maak er een echte foto van</button><p class="uitleg">Bewaart je vorm en laat de studio er een nieuwe foto van maken. Dat duurt een paar minuten en gaat vanzelf door.</p></div></aside></div>`;
  const cv = $('#vvstof'), ov = $('#vvover'), cx = ov.getContext('2d'), tafel = $('#vvtafel'); let G, bouw, kaarten;
  try { G = motorBeeld(cv); if (!G) throw new Error('Deze browser kan de stof niet live vervormen.'); bouw = await api('/api/motor/bouw', { sleutel, ppc }); kaarten = await Promise.all(Object.keys(bouw).map(k => laadBeeld(`/kleding/${sleutel}-${k}.png`))); }
  catch (x) { G?.weg(); if ($('#vvwacht')) $('#vvwacht').textContent = x.message; return {}; }
  if (!$('#vvstof') || $('#vvstof') !== cv) { G.weg(); return {}; }
  const kanten = Object.keys(bouw), M = {}, pet = (K0.basis || sleutel) === 'pet';
  for (const [i, k] of kanten.entries()) { M[k] = roosterModel(bouw[k]); const m = new Image(); m.src = bouw[k].maskers; await m.decode(); G.bereid(M[k], m); M[k].im = kaarten[i]; M[k].kaart = kaartGegevens(kaarten[i]); M[k].delen = delenKaart(M[k], M[k].kaart, m); }
  if (kanten.length === 2) { M.voor.brug = maakBrug(M.achter, M.voor); M.achter.brug = maakBrug(M.voor, M.achter); }
  bouw = null;
  let kant = 'voor', gereed = 'vorm', schuif = {}, plooi = 1, kleuren = [...(K0.kleuren || (stukNu ? stukNu.kleuren : ['#a5a8aa', '#f1ebdd', '#5a1b25']))], spiegel = true, zijde = 0, straal = 14, vastzet = true, oud = false, sleep = null, muis = null, bewaard = null, bezig = false, ronding = false, d3 = null, tijdelijk = null, zweef = null;
  const geschiedenis = []; let plek = -1; const ruim = Object.fromEntries([...new Map(kanten.flatMap(k => M[k].schuiven).map(s => [s.id, s]))]);

  // ----- beeld -----
  let S0 = 1, OX = 0, OY = 0, doelKader = null, kader = null, gevraagd = 0; const dpr = () => Math.min(3, devicePixelRatio || 1);
  const Z = zoomer(ov, { teken: () => vraag(), max: 14, magSchuiven: ev => !sleep && !raakIets(ev) });
  function pasKader(meteen) { // het hele stuk in beeld, met lucht om aan te trekken
    const m = M[kant], p = m.pos; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < m.n; i++) { if (m.deel[i] === D_STROOK || m.knip && !blijftBij(m, i)) continue; const x = p[2 * i], y = p[2 * i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const r = 34, k = [Math.min(m.vak[0], x0) - r, Math.min(m.vak[1], y0) - r, Math.max(m.vak[2], x1) + r, Math.max(m.vak[3], y1) + r]; doelKader = k; if (meteen || !kader || document.hidden) kader = [...k]; }
  const blijftBij = (m, i) => { const x = Math.max(0, Math.min(BW - 1, m.uv[2 * i])), y = Math.max(0, Math.min(BH - 1, m.uv[2 * i + 1])); return m.knip.blijft[(y * 2 | 0) * BW * 2 + (x * 2 | 0)]; };
  function passend() { const [x0, y0, x1, y1] = kader, w = ov.width, hh = ov.height - (innerWidth <= 980 ? 46 * dpr() : 0); S0 = Math.min(w / (x1 - x0), hh / (y1 - y0)); OX = (w - (x0 + x1) * S0) / 2; OY = (hh - (y0 + y1) * S0) / 2; }
  const naarStuk = ev => { const r = ov.getBoundingClientRect(), q = Z.basis((ev.clientX - r.left) * ov.width / r.width, (ev.clientY - r.top) * ov.height / r.height); return [(q[0] - OX) / S0, (q[1] - OY) / S0]; };
  const naarScherm = (x, y) => Z.scherm(x * S0 + OX, y * S0 + OY), schaalNu = () => S0 * Z.k;
  function maat() { const r = tafel.getBoundingClientRect(), w = Math.round(r.width * dpr()), hh = Math.round(r.height * dpr()); if (!w || !hh) return; if (ov.width !== w || ov.height !== hh) { for (const c of [cv, ov]) { c.width = w; c.height = hh; } vraag(); } }
  const kijkt = new ResizeObserver(maat); kijkt.observe(tafel);

  // ingekleurde stof: dezelfde weg als overal in de studio, met de plooien alvast sterker of zachter
  let stofBeurt = 0, stofTimer = 0;
  function kleurStof(schaal, sterkte = plooi) {
    const m = M[kant], drie = [kleuren[0], K0.tweede ? kleuren[1] : kleuren[0], K0.derde ? kleuren[2] : kleuren[0]], w = Math.round(BW * schaal), hh = Math.round(BH * schaal); let bron = m.im;
    if (sterkte !== 1) { m.laag ??= lageTonen(m.kaart); const a = new ImageData(new Uint8ClampedArray(m.kaart.data), BW, BH); for (let i = 0; i < m.laag.length; i++) a.data[4 * i] = m.laag[i] + (a.data[4 * i] - m.laag[i]) * sterkte; bron = a; }
    const o = { kleuren: drie, twee: !!K0.tweede, drie: !!K0.derde, ppc, weefsel: weefselVan(sleutel) }, d = doek(w, hh), uit = rekenStof(bron, { x: 0, y: 0, s: schaal, w, h: hh }, o); if (uit) uitGl(d.getContext('2d'), uit, w, hh, 0, 0); else { const l = doek(w, hh), c = l.getContext('2d'); if (bron instanceof ImageData) { const t = doek(BW, BH); t.getContext('2d').putImageData(bron, 0, 0); c.drawImage(t, 0, 0, w, hh); } else c.drawImage(bron, 0, 0, w, hh); kleurIn(c.getImageData(0, 0, w, hh), null, drie, d); }
    G.stof(m, d); m.stofVan = [drie, sterkte].join(); m.stofSchaal = schaal;
  }
  function verfStof(snel) { clearTimeout(stofTimer); if (ronding) kleedRond().catch(x => meld(x.message, true)); kleurStof(snel ? 1.5 : 3); if (snel) stofTimer = setTimeout(() => { if (!dood) { kleurStof(3); vraag(); } }, 220); vraag(); }

  // ----- tekenlus -----
  function vraag() { if (dood || gevraagd) return; if (document.hidden) { gevraagd = 1; try { beeldje(); } finally { gevraagd = 0; } return; } const mijn = ++vraag.nr; gevraagd = requestAnimationFrame(() => { if (mijn === vraag.nr) { gevraagd = 0; beeldje(); } }); setTimeout(() => { if (gevraagd && mijn === vraag.nr) { cancelAnimationFrame(gevraagd); gevraagd = 0; vraag.nr++; beeldje(); } }, 120); } vraag.nr = 0;
  let vorigeTijd = 0;
  function veer(m, dt) { // de stof veert na: vlak bij je vinger strak, verder weg losser
    const n2 = 2 * m.n, K = m.K, C = m.C, V = m.V; if (document.hidden) { C.set(K); V.fill(0); m.onrust = false; return; } let max = 0; const stappen = Math.max(1, Math.min(4, Math.round(dt * 120))), d = Math.min(dt, .034) / stappen, los = m.losheid;
    for (let s = 0; s < stappen; s++) { max = 0; for (let i = 0; i < n2; i++) { const u = K[i] - C[i]; if (u === 0 && V[i] === 0) continue; const k = los ? 1500 - 1080 * los[i >> 1] : 420, a = k * u - 1.5 * Math.sqrt(k) * V[i]; V[i] += a * d; C[i] += V[i] * d; const g = Math.abs(u) + Math.abs(V[i]) * .02; if (g > max) max = g; } }
    if (max < .04) { C.set(K); V.fill(0); m.onrust = false; } }
  function beeldje() {
    if (dood || !kader || !ov.width) return; const nu = performance.now(), dt = Math.min(.05, (nu - vorigeTijd) / 1000 || .016); vorigeTijd = nu; const m = M[kant]; let door = false; meet.n++; meet.t = nu;
    if (sleep?.houd && !sleep.klaar) { houdStap(dt); door = true; } if (m.onrust) { veer(m, dt); door ||= m.onrust; }
    if (doelKader && !sleep) { let rest = 0; for (let i = 0; i < 4; i++) { const u = doelKader[i] - kader[i]; kader[i] += u * Math.min(1, dt * 11); rest = Math.max(rest, Math.abs(u)); } if (rest < .3) { kader = [...doelKader]; doelKader = null; } else door = true; }
    passend(); const wil = oud ? 1 : plooi; if (m.stofVan !== [[kleuren[0], K0.tweede ? kleuren[1] : kleuren[0], K0.derde ? kleuren[2] : kleuren[0]], wil].join()) kleurStof(3, wil);
    zetPlek(m, schuif, m.C, m.pos); G.teken(m, oud ? m.pt : m.pos, [schaalNu(), ...naarScherm(0, 0)], oud ? 0 : 1, oud); overlaag(m); meet.duur += performance.now() - nu; if (door) vraag();
  }
  const meet = { n: 0, t: 0, duur: 0 }; vervormer.meet = meet;

  function overlaag(m) {
    cx.resetTransform(); cx.clearRect(0, 0, ov.width, ov.height); if (oud) return; const r = dpr();
    if (gereed === 'vorm') for (const g of zichtbareGrepen(m)) { const [x, y] = naarScherm(...mengPlek(g.bij, m.pos)), aan = sleep?.greep?.schuif === g.schuif || !sleep && muis && raakGreep(muis) === g, a = Math.atan2(g.r[1], g.r[0]);
      cx.save(); cx.translate(x, y); cx.rotate(a); cx.shadowColor = '#0006'; cx.shadowBlur = 5 * r; cx.fillStyle = aan ? '#1d3fe0' : '#fff'; cx.beginPath(); cx.arc(0, 0, (aan ? 13 : 11) * r, 0, 7); cx.fill(); cx.shadowBlur = 0; cx.lineWidth = 2 * r; cx.strokeStyle = aan ? '#fff' : '#1d3fe0'; cx.stroke(); cx.beginPath(); for (const s of [-1, 1]) { cx.moveTo(s * 2.5 * r, 0); cx.lineTo(s * 6.5 * r, 0); cx.moveTo(s * 4 * r, -2.7 * r); cx.lineTo(s * 6.7 * r, 0); cx.lineTo(s * 4 * r, 2.7 * r); } cx.lineCap = cx.lineJoin = 'round'; cx.stroke(); cx.restore(); }
    if (sleep?.greep) { const g = sleep.greep, [x, y] = naarScherm(...mengPlek(g.bij, m.pos)), t = `${ruim[g.schuif].naam} ${metCm(schuif[g.schuif]?.[sleep.zij] || 0)}`; bordje(t, x, y - 30 * r, r); }
    else if (gereed === 'vorm' && muis && muis.type !== 'touch') { const g = raakGreep(muis); if (g) { const [x, y] = naarScherm(...mengPlek(g.bij, m.pos)); bordje(g.tip, x, y - 28 * r, r); } }
    if (gereed === 'knip') { if (sleep?.lijn) { cx.lineWidth = 2 * r; cx.setLineDash([7 * r, 5 * r]); for (const l of [sleep.lijn, spiegel ? sleep.lijn.map(([x, y]) => [2 * m.mid - x, y]) : []]) { cx.beginPath(); l.forEach((p, i) => cx[i ? 'lineTo' : 'moveTo'](...naarScherm(...p))); cx.strokeStyle = '#fff'; cx.lineWidth = 5 * r; cx.setLineDash([]); cx.stroke(); cx.strokeStyle = '#1d3fe0'; cx.lineWidth = 2 * r; cx.setLineDash([7 * r, 5 * r]); cx.stroke(); } cx.setLineDash([]); } }
    else if (gereed !== 'vorm' && muis) { const R = straal * ppc * schaalNu(), p = naarStuk(muis); for (const q of spiegel && Math.abs(p[0] - m.mid) > 4 ? [p, [2 * m.mid - p[0], p[1]]] : [p]) { const [x, y] = naarScherm(...q); cx.beginPath(); cx.arc(x, y, R, 0, 7); cx.lineWidth = 3 * r; cx.strokeStyle = '#ffffffb0'; cx.stroke(); cx.lineWidth = 1.3 * r; cx.strokeStyle = q === p ? '#1d3fe0' : '#1d3fe088'; cx.stroke(); } }
  }
  function bordje(t, x, y, r) { cx.font = `600 ${13 * r}px Archivo, sans-serif`; const w = cx.measureText(t).width + 18 * r, X = Math.max(4 * r, Math.min(ov.width - w - 4 * r, x - w / 2)), Y = Math.max(16 * r, y); cx.fillStyle = '#15191ce8'; cx.beginPath(); cx.roundRect(X, Y - 13 * r, w, 25 * r, 6 * r); cx.fill(); cx.fillStyle = '#fff'; cx.textBaseline = 'middle'; cx.fillText(t, X + 9 * r, Y); }
  const metCm = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0).replace('.', ',')} cm`;
  const zichtbareGrepen = m => m.grepen.filter(g => !m.knip || g.bij.some(([i]) => blijftBij(m, i)));

  // ----- pakken -----
  function raakGreep(ev) { const r = ov.getBoundingClientRect(), f = ov.width / r.width, px = (ev.clientX - r.left) * f, py = (ev.clientY - r.top) * f, m = M[kant]; let beste = null, d0 = (ev.pointerType === 'touch' ? 30 : 20) * f; for (const g of zichtbareGrepen(m)) { const [x, y] = naarScherm(...mengPlek(g.bij, m.pos)), d = Math.hypot(x - px, y - py); if (d < d0) { d0 = d; beste = g; } } return beste; }
  function opStof(m, x, y) { const t = raakDriehoek(m, m.pos, x, y, true).find(t => { const [u, v] = inUv(m, t), i = (Math.max(0, Math.min(BH - 1, v)) | 0) * BW + (Math.max(0, Math.min(BW - 1, u)) | 0); return m.delen[i] && (!m.knip || m.knip.blijft[(v * 2 | 0) * BW * 2 + (u * 2 | 0)]); }); return t || null; }
  // Naast een rondje op de stof gedrukt: neem het rondje dat bij dat lichaamsdeel past en het dichtst bij ligt.
  function greepBij(ev) { const g = raakGreep(ev); if (g) return g; const m = M[kant], [x, y] = naarStuk(ev), t = opStof(m, x, y); if (!t) return null; const deel = t.deel, past = zichtbareGrepen(m).filter(q => deel >= D_PL ? q.deel >= D_PL : q.deel === deel); let b = null, d0 = 150; for (const q of past) { const [a, c] = mengPlek(q.bij, m.pos), d = Math.hypot(a - x, c - y) * (/lengte/.test(q.schuif) ? .7 : 1); if (d < d0) { d0 = d; b = q; } } return b; }
  function raakIets(ev) { if (gereed === 'vorm') return !!greepBij(ev); if (gereed === 'knip') return true; const m = M[kant], [x, y] = naarStuk(ev); return !!pakPunt(m, x, y); }
  function pakPunt(m, x, y, wil) { // wil = liefst dit lichaamsdeel (voor de gespiegelde kant)
    const t = opStof(m, x, y); if (t && wil !== undefined && t.deel !== wil) { let b = -1, d0 = straal * ppc; for (let i = 0; i < m.n; i++) { if (m.deel[i] !== wil) continue; const d = Math.hypot(m.pos[2 * i] - x, m.pos[2 * i + 1] - y); if (d < d0) { d0 = d; b = i; } } if (b >= 0) return [[b, d0]]; }
    if (t) return t.p.map((i, k) => [i, Math.hypot(m.pos[2 * i] - x, m.pos[2 * i + 1] - y)]); let b = -1, d0 = Math.max(10, straal * ppc * .75); for (let i = 0; i < m.n; i++) { if (m.deel[i] === D_STROOK || m.knip && !blijftBij(m, i)) continue; const d = Math.hypot(m.pos[2 * i] - x, m.pos[2 * i + 1] - y); if (d < d0) { d0 = d; b = i; } } return b < 0 ? null : [[b, d0]]; }

  // ----- kneden -----
  function afstanden(m, bron, x, y, ver) { const d = overStof(m, m.pos, bron, ver); for (let i = 0; i < m.n; i++) if (d[i] < 1e8) { const e = Math.hypot(m.pos[2 * i] - x, m.pos[2 * i + 1] - y); if (d[i] < 1.3 * e + 12) d[i] = e; } return d; }
  const vastAfstand = m => { const b = []; for (let i = 0; i < m.n; i++) if (m.vast[i] > .5) b.push([i, 0]); return b.length ? overStof(m, m.pos, b, 700) : null; };
  function beginStreek(ev) {
    const m = M[kant], [x, y] = naarStuk(ev), bron = pakPunt(m, x, y); if (!bron) return null; const s = { soort: gereed, m, x, y, x0: x, y0: y, K0: m.K.slice(), vast: vastAfstand(m) }, ver = gereed === 'trek' ? 700 : straal * ppc * 1.1; zet(s, x, y, bron, ver); return s;
  }
  function zet(s, x, y, bron, ver) { const m = s.m; s.d = [afstanden(m, bron, x, y, ver)]; s.c = [[x, y]]; if (spiegel && Math.abs(x - m.mid) > 3) { const sx = 2 * m.mid - x, hier = opStof(m, x, y), b = pakPunt(m, sx, y, hier ? RUIL[hier.deel] : undefined); if (b) { s.d.push(afstanden(m, b, sx, y, ver)); s.c.push([sx, y]); } } else s.midden = spiegel; }
  function trekNaar(s, x, y) { // hoe verder je trekt, hoe meer stof er meekomt; zo kan er nooit een vouw ontstaan
    const m = s.m; let dx = x - s.x0, dy = y - s.y0; if (s.midden) dx = 0; const l = Math.hypot(dx, dy), R = Math.max(straal * ppc, 1.9 * l), los = m.losheid ??= new Float32Array(m.n);
    for (let i = 0; i < m.n; i++) { let ux = 0, uy = 0, som = 0, w0 = 0; for (let z = 0; z < s.d.length; z++) { const q = s.d[z][i] / R; if (q >= 1) continue; const w = (1 - q * q) ** 2; som += w; ux += w * (z ? -dx : dx); uy += w * dy; if (w > w0) w0 = w; } if (som > 1) { ux /= som; uy /= som; } if (s.vast) { const f = glad01(s.vast[i] / Math.max(24, 1.9 * l)); ux *= f; uy *= f; } m.K[2 * i] = s.K0[2 * i] + ux; m.K[2 * i + 1] = s.K0[2 * i + 1] + uy; los[i] = 1 - glad01(w0 * 1.3); }
    m.onrust = true; s.weg = l; }
  function houdStap(dt) { // opbollen, innemen, gladstrijken en vastzetten werken door zolang je drukt
    const s = sleep, m = s.m, R = straal * ppc; if (s.soort === 'vast') return; m.losheid = null; zetPlek(m, schuif, m.K, m.pos); const bron = pakPunt(m, s.x, s.y); if (!bron) return; zet(s, s.x, s.y, bron, R * 1.05); const p = m.pos;
    for (let z = 0; z < s.d.length; z++) { const d = s.d[z], raak = []; let cx0 = 0, cy0 = 0, som = 0; for (let i = 0; i < m.n; i++) { const q = d[i] / R; if (q >= 1 || m.deel[i] === D_STROOK) continue; let w = (1 - q * q) ** 2; if (s.vast) w *= glad01(s.vast[i] / 26); raak.push([i, w]); cx0 += p[2 * i] * w; cy0 += p[2 * i + 1] * w; som += w; } if (!som) continue; cx0 /= som; cy0 /= som; if (s.midden) cx0 = m.mid;
      if (s.soort === 'glad') { const f = Math.min(.5, dt * 14), nieuw = raak.map(([i]) => { let x = 0, y = 0, n = 0; for (let j = m.buur0[i]; j < m.buur0[i + 1]; j++) { const b = m.buur[j]; x += m.K[2 * b]; y += m.K[2 * b + 1]; n++; } return [x / n, y / n]; }); raak.forEach(([i, w], k) => { m.K[2 * i] += (nieuw[k][0] - m.K[2 * i]) * w * f; m.K[2 * i + 1] += (nieuw[k][1] - m.K[2 * i + 1]) * w * f; }); }
      else { const f = (s.soort === 'bol' ? .75 : -.62) * dt; for (const [i, w] of raak) { m.K[2 * i] += (p[2 * i] - cx0) * w * f; m.K[2 * i + 1] += (p[2 * i + 1] - cy0) * w * f * .8; } } }
    if (++s.tikken % 6 === 0) bakHerstel(m, schuif); m.onrust = true; s.weg = 9;
  }
  function verfVast(s) { const m = s.m, R = straal * ppc; for (const [x, y] of spiegel ? [[s.x, s.y], [2 * m.mid - s.x, s.y]] : [[s.x, s.y]]) { const b = pakPunt(m, x, y); if (!b) continue; const d = afstanden(m, b, x, y, R * 1.05); for (let i = 0; i < m.n; i++) { if (d[i] > R) continue; const w = glad01((1 - d[i] / R) * 2.2); m.vast[i] = vastzet ? Math.max(m.vast[i], w) : Math.min(m.vast[i], 1 - w); } } G.vast(m); s.weg = 9; vraag(); }
  function naarAndere(s) { // dezelfde pasvorm op de andere kant
    const ander = kanten.find(k => M[k] !== s.m); if (!ander) return; const A = s.m, Bk = M[ander]; if (s.soort === 'vast') { for (let j = 0; j < Bk.n; j++) if (Bk.brug[j]) Bk.vast[j] = Bk.brug[j].reduce((q, [i, w]) => q + A.vast[i] * w, 0); return; }
    for (let j = 0; j < Bk.n; j++) { const b = Bk.brug[j]; if (!b) continue; let x = 0, y = 0; for (const [i, w] of b) { x += (A.K[2 * i] - s.K0[2 * i]) * w; y += (A.K[2 * i + 1] - s.K0[2 * i + 1]) * w; } Bk.K[2 * j] -= x; Bk.K[2 * j + 1] += y; } bakHerstel(Bk, schuif); Bk.C.set(Bk.K); Bk.V.fill(0); }

  // ----- knippen -----
  function knipLijn(lijn) {
    const m = M[kant]; let lengte = 0; for (let i = 1; i < lijn.length; i++) lengte += Math.hypot(lijn[i][0] - lijn[i - 1][0], lijn[i][1] - lijn[i - 1][1]); if (lengte < 14) return meld('Sleep een lijn over het kledingstuk, van rand tot rand.', true);
    const p = []; for (let i = 1; i < lijn.length; i++) { const [a, b] = [lijn[i - 1], lijn[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); for (let q = i > 1 ? 1 : 0; q <= n; q++) p.push([a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n]); }
    const uiteinde = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, r = []; for (let q = 1.5; q <= 12; q += 1.5) r.push([a[0] + (a[0] - b[0]) / l * q, a[1] + (a[1] - b[1]) / l * q]); return r; }, ver = Math.min(p.length - 1, 8), heel = [...uiteinde(p[0], p[ver]).reverse(), ...p, ...uiteinde(p[p.length - 1], p[p.length - 1 - ver])];
    const stukjes = {}; for (const k of kanten) stukjes[k] = []; const ander = kanten.find(k => k !== kant);
    for (const l of spiegel ? [heel, heel.map(([x, y]) => [2 * m.mid - x, y])] : [heel]) { const open = {}, eind = {}; const sluit = d => { const r = eind[d]; if (r?.length > 1 && ander) { for (const [a, b] of [[r[0], r[Math.min(r.length - 1, 6)]], [r[r.length - 1], r[Math.max(0, r.length - 7)]]]) { const q = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, v = [a[0] + (a[0] - b[0]) / q * 26, a[1] + (a[1] - b[1]) / q * 26]; stukjes[ander].push({ deel: RUIL[d], a, b: v }); } } delete open[d]; delete eind[d]; };
      for (const [x, y] of l) { const lagen = raakDriehoek(m, m.pos, x, y, true); for (const d of Object.keys(open)) if (!lagen.some(t => t.deel === +d)) sluit(d); for (const t of lagen) { const u = inUv(m, t), o = m.over && inUv(m, t, m.over), v = open[t.deel]; if (v) { stukjes[kant].push({ deel: t.deel, a: v.u, b: u }); if (ander) stukjes[ander].push({ deel: RUIL[t.deel], a: v.o, b: o }); } open[t.deel] = { u, o }; if (o) (eind[t.deel] ??= []).push(o); } } for (const d of Object.keys(open)) sluit(d); }
    const nieuw = knipLangs(m, stukjes[kant]); if (!nieuw) return meld('Trek de lijn helemaal over het stuk, van rand tot rand. Dan valt de kleinste kant eraf.', true);
    m.knip = nieuw; G.knip(m); let ok = true; if (ander) { const q = knipLangs(M[ander], stukjes[ander]); if (q) { M[ander].knip = q; G.knip(M[ander]); } else ok = false; } onthoud(); pasKader(); schuifBeeld(); vraag(); meld(ok ? 'Geknipt. Met Ongedaan maken komt het terug.' : `Geknipt. Op de ${ander === 'voor' ? 'voorkant' : 'achterkant'} lukte het niet vanzelf: draai om en trek daar ook een lijn.`);
  }

  // ----- muis en vinger -----
  ov.addEventListener('pointerdown', ev => { if (ev.button || Z.bezig || oud || sleep) return; ov.focus({ preventScroll: true }); muis = ev;
    if (gereed === 'vorm') { const g = greepBij(ev); if (!g) return; const [x, y] = naarStuk(ev), zij = spiegel || g.zij === 2 ? 0 : g.zij; sleep = { greep: g, x, y, zij: g.zij === 2 ? 0 : g.zij, van: [...(schuif[g.schuif] || [0, 0])], beide: spiegel || g.zij === 2 }; }
    else if (gereed === 'knip') sleep = { lijn: [naarStuk(ev)] };
    else { const s = beginStreek(ev); if (!s) return; s.tikken = 0; s.houd = gereed !== 'trek' && gereed !== 'vast'; sleep = s; if (gereed === 'vast') verfVast(s); }
    sleep.id = ev.pointerId; try { ov.setPointerCapture(ev.pointerId); } catch { } ev.preventDefault(); vraag(); });
  ov.addEventListener('pointermove', ev => { muis = ev; if (Z.bezig) return; if (!sleep) { ov.style.cursor = gereed === 'vorm' ? greepBij(ev) ? 'grab' : 'default' : gereed === 'knip' ? 'crosshair' : 'none'; return vraag(); } if (ev.pointerId !== sleep.id) return; const [x, y] = naarStuk(ev);
    if (sleep.greep) { const g = sleep.greep, s = ruim[g.schuif], dv = ((x - sleep.x) * g.r[0] + (y - sleep.y) * g.r[1]) * g.per, w = [...sleep.van], klem = v => Math.max(s.min, Math.min(s.max, v)); if (sleep.beide) w[0] = w[1] = klem(sleep.van[sleep.zij] + dv); else w[sleep.zij] = klem(sleep.van[sleep.zij] + dv); schuif[g.schuif] = w; sleep.weg = 9; schuifBeeld(); }
    else if (sleep.lijn) sleep.lijn.push([x, y]); else if (sleep.soort === 'trek') trekNaar(sleep, x, y); else { sleep.x = x; sleep.y = y; if (sleep.soort === 'vast') verfVast(sleep); } vraag(); });
  const laatLos = (ev, stop) => { if (!sleep || ev.pointerId !== sleep.id) return; const s = sleep; sleep = null; if (ev.pointerType === 'touch') muis = null;
    if (stop) { if (s.greep) schuif[s.greep.schuif] = s.van; else if (s.K0) { s.m.K.set(s.K0); s.m.onrust = true; } schuifBeeld(); return vraag(); }
    if (s.lijn) knipLijn(s.lijn); else if (s.weg > .5) { if (s.m) { if (s.soort !== 'vast') bakHerstel(s.m, schuif); naarAndere(s); } onthoud(); pasKader(); } vraag(); };
  ov.addEventListener('pointerup', ev => laatLos(ev)); ov.addEventListener('pointercancel', ev => laatLos(ev, true)); ov.addEventListener('pointerleave', () => { if (!sleep) { muis = null; vraag(); } });
  // tweede vinger erbij: het wordt knijpen, dus de streek vervalt
  const tweede = ev => { if (ev.pointerType === 'touch' && sleep && ev.pointerId !== sleep.id) laatLos({ pointerId: sleep.id, pointerType: 'touch' }, true); }; ov.addEventListener('pointerdown', tweede, true);

  // ----- geschiedenis -----
  const foto = () => ({ schuif: JSON.stringify(schuif), plooi, kleuren: [...kleuren], K: Object.fromEntries(kanten.map(k => [k, M[k].K.slice()])), vast: Object.fromEntries(kanten.map(k => [k, M[k].vast.slice()])), knip: Object.fromEntries(kanten.map(k => [k, M[k].knip])) });
  function onthoud() { geschiedenis.length = plek + 1; geschiedenis.push(foto()); if (geschiedenis.length > 50) { geschiedenis.shift(); if (bewaard !== null) bewaard--; } plek = geschiedenis.length - 1; knopStand(); }
  function stapNaar(n) { if (n < 0 || n >= geschiedenis.length || sleep || bezig) return; if (ronding) sluitRond(); plek = n; const f = geschiedenis[n]; schuif = JSON.parse(f.schuif); plooi = f.plooi; kleuren = [...f.kleuren]; for (const k of kanten) { const m = M[k]; m.K.set(f.K[k]); m.losheid = null; if (k === kant) m.onrust = true; else m.C.set(m.K); m.vast.set(f.vast[k]); G.vast(m); if (m.knip !== f.knip[k]) { m.knip = f.knip[k]; G.knip(m); } } kleurVak(); schuifBeeld(); knopStand(); zetPlek(M[kant], schuif, M[kant].K, M[kant].pos); pasKader(); vraag(); }
  const vies = () => plek !== (bewaard ?? 0);
  function knopStand() { if (dood) return; $('#vvterug').disabled = plek <= 0; $('#vvvooruit').disabled = plek >= geschiedenis.length - 1; $('#vvopnieuw').disabled = !plek; $('#vvbewaar').disabled = bezig || !vies(); $('#vvrond').disabled = bezig || kanten.length < 2; $('#vvecht').disabled = bezig || !vies() && !stukNu && !tijdelijk; }

  // ----- paneel -----
  function schuifBeeld() { $$('#vvzijde [data-z]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.z === (kant === 'voor' ? zijde : 1 - zijde))); for (const i of $$('#vvschuiven input')) { const w = schuif[i.dataset.s] || [0, 0], v = w[spiegel ? 0 : zijde]; if (+i.value !== v) i.value = v; i.previousElementSibling.lastElementChild.textContent = !spiegel && w[0] !== w[1] ? metCm(v) : v ? metCm(v) : ''; } $('#vvplooi').value = plooi; $('#vvplooimaat').textContent = plooi === 1 ? '' : Math.round(plooi * 100) + '%'; }
  function kleurVak() { $('#vvkleur').innerHTML = '<h2>Kleuren</h2>' + kleurKnoppen(0, kleuren[0], 'Kleur 1') + (K0.tweede ? kleurKnoppen(1, kleuren[1], K0.tweede) : '') + (K0.derde ? kleurKnoppen(2, kleuren[2], 'Kleur 3') : ''); }
  $('#vvschuiven').innerHTML = `<div class="vv-kopje"><h2>Pasvorm</h2></div>${Object.values(ruim).map(s => `<label class="veld vv-schuif"><span>${s.naam} <output></output></span><input type="range" data-s="${s.id}" min="${s.min}" max="${s.max}" step="0.1" value="0" aria-label="${s.naam} in centimeter"></label>`).join('')}`;
  $('#vvschuiven').addEventListener('input', ev => { const i = ev.target, s = i.dataset.s; if (!s) return; if (ronding) sluitRond(); let v = +i.value; if (Math.abs(v) < (i.max - i.min) * .012) v = 0; const w = [...(schuif[s] || [0, 0])]; if (spiegel) w[0] = w[1] = v; else w[zijde] = v; schuif[s] = w; schuifBeeld(); vraag(); });
  $('#vvschuiven').addEventListener('change', () => { zetPlek(M[kant], schuif, M[kant].K, M[kant].pos); onthoud(); pasKader(); vraag(); });
  $('#vvschuiven').addEventListener('dblclick', ev => { const s = ev.target.dataset?.s; if (s && schuif[s]) { delete schuif[s]; schuifBeeld(); onthoud(); pasKader(); vraag(); } });
  $('#vvplooi').oninput = ev => { if (ronding) sluitRond(); plooi = Math.abs(ev.target.value - 1) < .03 ? 1 : +ev.target.value; schuifBeeld(); verfStof(true); }; $('#vvplooi').onchange = () => onthoud();
  $('#vvkleur').onclick = ev => { const b = ev.target.closest('[data-c]'); if (b) { kleuren[+b.dataset.kl] = b.dataset.c; kleurVak(); verfStof(); onthoud(); } }; $('#vvkleur').oninput = ev => { if (ev.target.type === 'color') { kleuren[+ev.target.dataset.kl] = ev.target.value; verfStof(true); } }; $('#vvkleur').onchange = ev => { if (ev.target.type === 'color') { kleurVak(); onthoud(); } };
  $('#vvspiegel').onchange = ev => { spiegel = ev.target.checked; $('#vvzijde').hidden = spiegel; schuifBeeld(); vraag(); }; $('#vvzijde').onclick = ev => { if ('z' in ev.target.dataset) { zijde = kant === 'voor' ? +ev.target.dataset.z : 1 - ev.target.dataset.z; schuifBeeld(); } };
  const straalMax = Math.max(8, Math.min(45, Math.round((M.voor.vak[2] - M.voor.vak[0]) / ppc * .42))); $('#vvr').max = straalMax; straal = Math.max(3, Math.round(straalMax * .4)); $('#vvr').min = pet ? 1 : 3; $('#vvr').value = straal;
  const straalBeeld = () => $('#vvrmaat').textContent = `${straal} cm`; $('#vvr').oninput = ev => { straal = +ev.target.value; straalBeeld(); vraag(); }; straalBeeld();
  $('#vvvast').onclick = ev => { if ('v' in ev.target.dataset) { vastzet = !!+ev.target.dataset.v; $$('#vvvast button').forEach(b => b.setAttribute('aria-pressed', !!+b.dataset.v === vastzet)); } }; $('#vvlos').onclick = () => { for (const k of kanten) { M[k].vast.fill(0); G.vast(M[k]); } onthoud(); vraag(); };
  function kiesGereed(g) { gereed = g; muis = null; $$('#vvgereed button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === g)); const t = GEREED.find(q => q[0] === g); $('#vvhulp').textContent = t[2]; $('#vvpenseel').hidden = g === 'vorm' || g === 'knip'; $('#vvpnaam').textContent = t[1]; $('#vvvast').hidden = $('#vvlos').hidden = g !== 'vast'; ov.style.cursor = g === 'knip' ? 'crosshair' : 'default'; vraag(); }
  $('#vvgereed').onclick = ev => { const b = ev.target.closest('[data-g]'); if (b) { if (ronding) sluitRond(); kiesGereed(b.dataset.g); } };
  function kiesKant(k) { if (!M[k]) return; kant = k; $$('#vvkant button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.k === k); b.disabled = !M[b.dataset.k]; }); const m = M[k]; m.C.set(m.K); m.V.fill(0); m.onrust = false; zetPlek(m, schuif, m.K, m.pos); G.vast(m); pasKader(true); schuifBeeld(); vraag(); }
  $('#vvkant').onclick = ev => { if (ev.target.dataset.k) { if (ronding) sluitRond(); kiesKant(ev.target.dataset.k); } };
  $('#vvterug').onclick = () => stapNaar(plek - 1); $('#vvvooruit').onclick = () => stapNaar(plek + 1);
  $('#vvopnieuw').onclick = () => { if (ronding) sluitRond(); schuif = {}; plooi = 1; for (const k of kanten) { M[k].K.fill(0); M[k].vast.fill(0); M[k].losheid = null; M[k].onrust = true; M[k].knip = null; G.knip(M[k]); G.vast(M[k]); } schuifBeeld(); onthoud(); zetPlek(M[kant], schuif, M[kant].K, M[kant].pos); pasKader(); vraag(); meld('Terug bij het begin. Met Ongedaan maken krijg je je vorm weer terug.'); };
  $('.vv-zoom').onclick = ev => { const z = ev.target.dataset.zoom; if (z === '0') { Z.terug(); pasKader(true); vraag(); } else if (z) Z.naar(Z.k * (z === '+' ? 1.5 : 1 / 1.5)); };
  const origineel = aan => { if (oud === aan || dood) return; oud = aan; $('#vvoud').setAttribute('aria-pressed', aan); vraag(); }, oudKnop = $('#vvoud'); oudKnop.addEventListener('pointerdown', ev => { try { oudKnop.setPointerCapture(ev.pointerId); } catch { } origineel(true); }); for (const s of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) oudKnop.addEventListener(s, () => origineel(false)); oudKnop.addEventListener('contextmenu', ev => ev.preventDefault());
  oudKnop.addEventListener('keydown', ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); origineel(true); } }); oudKnop.addEventListener('keyup', () => origineel(false));
  const toets = ev => { if (/TEXTAREA|SELECT/.test(ev.target.tagName) || ev.target.tagName === 'INPUT' && ev.target.type === 'text') return; if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); stapNaar(plek + (ev.shiftKey ? 1 : -1)); } else if (ev.key === 'Escape' && ronding) sluitRond(); else if (ev.key === '[' || ev.key === ']') { straal = Math.max(+$('#vvr').min, Math.min(straalMax, straal + (ev.key === ']' ? 2 : -2))); $('#vvr').value = straal; straalBeeld(); vraag(); } }; addEventListener('keydown', toets);

  // ----- bewaren, rondom, echte foto -----
  function puntenVan(k) { // midden, hals en zak van het stuk zoals het nu op de foto staat
    const P = K0.punten?.[k] || {}, T = HALS[K0.basis || sleutel], hals = P.hals || (T && [K0.mid ?? 320, T[k === 'voor' ? 0 : 1]]), uit = { mid: P.mid || [K0.mid ?? 320, K0.zone[k]?.[1] ?? 340] }; if (hals) uit.hals = hals;
    if (k === 'voor' && (K0.basis || sleutel) === 'hoodie') uit.zak = P.zak || [320, 552]; return uit;
  }
  function opdracht() {
    const d = { sleutel, ppc, plooi, kleuren, naam: `${K0.naam} eigen ${STAAT.stukken.filter(s => !s.weg && s.basis === sleutel).length + 1}`, zone: K0.zone, boven: {}, punten: {} };
    for (const k of kanten) { const m = M[k], pos = zetPlek(m, schuif, m.K, new Float32Array(2 * m.n)); d[k] = { pos: naarBase64(pos), knip: m.knip ? m.knip.doek.toDataURL('image/png') : undefined }; const b = VERVORMD[sleutel]?.boven?.[k] || BOVEN[`${K0.basis || sleutel}-${k}`]; if (b) d.boven[k] = b; d.punten[k] = puntenVan(k); } return d;
  }
  async function druk(tekst, f) { if (bezig) return; bezig = true; knopStand(); $('#vvwacht').hidden = false; $('#vvwacht').textContent = tekst; try { return await f(); } catch (x) { meld(x.message, true); } finally { bezig = false; if (!dood) { $('#vvwacht').hidden = true; knopStand(); } } }
  let laatst = stukNu ? { id: stukNu.id, versie: sleutel.slice(1) } : null;
  async function bewaar() { const r = await api('/api/motor/bewaar', opdracht()); laatst = r; bewaard = plek; await haal(); return r; }
  $('#vvbewaar').onclick = () => druk('Je vorm wordt bewaard. Dit duurt een paar tellen.', async () => { const r = await bewaar(); meld('Bewaard als nieuwe versie. De oude versie staat er nog.'); location.hash = '#/stuk/' + r.id; });
  $('#vvecht').onclick = () => druk('Je vorm wordt bewaard en in de rij gezet.', async () => { const r = vies() || !laatst ? await bewaar() : laatst; await api('/api/motor/echt', { stuk: r.id, versie: r.versie }); await haal(); meld('Staat in de rij. De echte foto komt vanzelf bij de versies te staan.'); location.hash = '#/stuk/' + r.id; });
  const ruimOp = () => { if (!tijdelijk) return; delete KLEDING[tijdelijk]; delete vormCache[tijdelijk]; for (const k of ['voor', 'achter']) delete beelden[`/kleding/${tijdelijk}-${k}.png`]; tijdelijk = null; };
  function sluitRond() { ronding = false; $('#vvdiep').hidden = true; cv.hidden = ov.hidden = false; $('#vvrond').textContent = 'Rondom bekijken'; for (const q of ['#vvoud', '.vv-zoom']) $(q).hidden = false; kiesGereed(gereed); vraag(); }
  let rondSleutel = null; async function kleedRond() { const q = rondSleutel, [a, b] = await Promise.all(['voor', 'achter'].map(k => stof(q, k, kleuren[0], 2, kleuren[1], kleuren[2]))); if (!dood && q === rondSleutel) await d3.kleed(q, a.stof, b.stof, kleuren[0]); }
  $('#vvrond').onclick = () => ronding ? sluitRond() : druk('De rondom-vorm wordt gemaakt. Dit duurt een paar tellen.', async () => {
    let q = sleutel; if (vies() || plek > 0 && bewaard === null) { const r = await api('/api/motor/rond', opdracht()); if (dood) return; ruimOp(); q = tijdelijk = r.sleutel; KLEDING[q] = { ...K0, eigen: true, toon: false, basis: K0.basis || (K0.eigen ? null : sleutel) }; }
    rondSleutel = q; const c = $('#vvdiep'), r = tafel.getBoundingClientRect(); c.hidden = false; cv.hidden = ov.hidden = true; c.width = r.width * dpr(); c.height = r.height * dpr(); d3 ??= draaier(c); if (!d3) { sluitRond(); throw new Error('Deze browser kan geen 3D tonen.'); } await kleedRond(); if (dood) return; ronding = true; $('#vvrond').textContent = 'Terug naar vervormen'; for (const s of ['#vvoud', '.vv-zoom']) $(s).hidden = true; $('#vvhulp').textContent = 'Sleep om het kledingstuk te draaien.'; });
  let draai = null; const diep = $('#vvdiep'); diep.onpointerdown = ev => { draai = [ev.clientX, ev.clientY, ...d3.hoek]; diep.setPointerCapture(ev.pointerId); }; diep.onpointermove = ev => { if (draai) d3.zet([draai[2] + (ev.clientX - draai[0]) / 130, draai[3] + (ev.clientY - draai[1]) / 220]); }; diep.onpointerup = diep.onpointercancel = () => draai = null; diep.onkeydown = ev => { const s = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[ev.key]; if (s && d3) { ev.preventDefault(); d3.zet([d3.hoek[0] + s[0], d3.hoek[1] + s[1]]); } };

  // ----- begin -----
  $('#vvwacht').hidden = true; maat(); kleurVak(); kiesGereed('vorm'); kiesKant('voor'); onthoud(); knopStand();
  if (location.hostname === 'localhost') vervormer.proef = { M, get schuif() { return schuif; }, get kant() { return kant; }, get plek() { return plek; }, naarScherm: (x, y) => { const r = ov.getBoundingClientRect(), [a, b] = naarScherm(x, y); return [r.left + a * r.width / ov.width, r.top + b * r.height / ov.height]; }, mengPlek, opdracht, vraag, G, Z }; // om te testen
  return { vies: () => vies() && !bezig, sluit() { dood = true; clearTimeout(stofTimer); removeEventListener('keydown', toets); kijkt.disconnect(); Z.weg(); ruimOp(); d3?.weg?.(); G.weg(); vervormer.proef = null; } };
}
