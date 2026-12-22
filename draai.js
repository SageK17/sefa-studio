// 360 graden: voor- en achterkant op een opgebolde vorm (WebGL2). Vormbestanden komen uit assets/vorm.py
// vormVan geeft het grove rooster (voor wie de vorm zelf wil bewerken); draaier() tekent een fijner rooster uit hetzelfde bestand.
const DW = 161, DH = 193, vormCache = {};
async function vormVan(kleding) {
  return vormCache[kleding] ??= (async () => {
    const r = await fetch(`/kleding/${kleding}-vorm.bin`); if (!r.ok) { delete vormCache[kleding]; throw new Error('De 3D-vorm van dit kledingstuk ontbreekt.'); }
    const a = new Int16Array(await r.arrayBuffer()), n = DW * DH, g = (i, k) => a[i * 8 + k] / 10, v = new Float32Array(n * 2 * 10); // plek 3, richting 3, uv voorfoto 2, uv achterfoto 2
    let straal = 0, zmin = 0, zmax = 0; for (let i = 0; i < n; i++) if (!g(i, 6) && !g(i, 7)) { zmax = Math.max(zmax, g(i, 2)); zmin = Math.min(zmin, g(i, 3)); } const mz = (zmin + zmax) / 2;
    for (let i = 0; i < n; i++) if (!g(i, 6) && !g(i, 7)) straal = Math.max(straal, Math.hypot(g(i, 0) - 320, Math.max(Math.abs(g(i, 2) - mz), Math.abs(g(i, 3) - mz))))
    for (let k = 0; k < 2; k++) for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
      const i = y * DW + x, s = k ? -1 : 1, z = q => g(q, 2 + k), l0 = y * DW + Math.max(0, x - 1), r0 = y * DW + Math.min(DW - 1, x + 1), b0 = Math.max(0, y - 1) * DW + x, o0 = Math.min(DH - 1, y + 1) * DW + x;
      const dx = (z(r0) - z(l0)) / 8, dy = (z(o0) - z(b0)) / 8, X = g(i, 0), Y = g(i, 1), rand = Math.hypot(g(i, 6), g(i, 7)) > 50, nr = rand ? [g(i, 6) / 100, -g(i, 7) / 100, 0] : [-dx * s, dy * s, s], l = Math.hypot(...nr) || 1, plat = g(i, 4) < -500;
      v.set([X - 320, 384 - Y, z(i) - mz, ...nr.map(q => q / l), X / BW, (plat ? g(i, 5) : Y) / BH, (plat ? X : g(i, 4)) / BW, g(i, 5) / BH], (k * n + i) * 10); }
    const echt = i => !(g(i, 6) || g(i, 7)) || Math.hypot(g(i, 6), g(i, 7)) > 50; // richtingen uitmiddelen: anders geeft de getrapte rand strepen in het licht
    for (let pas = 0; pas < 4; pas++) { const oud = v.slice(); for (let k = 0; k < 2; k++) for (let y = 1; y < DH - 1; y++) for (let x = 1; x < DW - 1; x++) { const i = y * DW + x; if (!echt(i)) continue; const t = [0, 0, 0];
      for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const j = i + b * DW + c; if (echt(j)) for (let q = 0; q < 3; q++) t[q] += oud[(k * n + j) * 10 + 3 + q]; } const l = Math.hypot(...t) || 1; for (let q = 0; q < 3; q++) v[(k * n + i) * 10 + 3 + q] = t[q] / l; } }
    const lijst = [[], [], []], stof = i => g(i, 2) - g(i, 3) > .05 && !g(i, 6) && !g(i, 7); // voor, achter, onderkant klep
    for (let y = 0; y < DH - 1; y++) for (let x = 0; x < DW - 1; x++) { const i = y * DW + x, h = [i, i + 1, i + DW, i + DW + 1]; if (!h.some(stof)) continue;
      lijst[0].push(h[0], h[2], h[1], h[1], h[2], h[3]); const p = h.filter(q => g(q, 4) < -500).length; if (!p || p === 4) lijst[p ? 2 : 1].push(...[h[0], h[1], h[2], h[1], h[3], h[2]].map(q => q + n)); }
    return { straal, v, i: new Uint32Array(lijst.flat()), aantal: lijst.map(l => l.length) };
  })();
}
// Fijner rooster voor het beeld: ronde zijkanten, vloeiende rand, en een plek op de foto die langs de zijkant gelijkmatig doorloopt in plaats van uit te smeren.
const fijnCache = new Map();
async function fijneVorm(kleding) {
  if (fijnCache.has(kleding)) { const v = fijnCache.get(kleding); fijnCache.delete(kleding); fijnCache.set(kleding, v); return v; }
  const maak = (async () => {
    const r = await fetch(`/kleding/${kleding}-vorm.bin`); if (!r.ok) throw new Error('De 3D-vorm van dit kledingstuk ontbreekt.');
    const a = new Int16Array(await r.arrayBuffer()), n = DW * DH, g = (i, k) => a[i * 8 + k] / 10, stof = new Uint8Array(n), dicht = []; let zmin = 0, zmax = 0;
    for (let i = 0; i < n; i++) { const w = Math.hypot(g(i, 6), g(i, 7)); stof[i] = !a[i * 8 + 6] && !a[i * 8 + 7] && g(i, 2) - g(i, 3) > .05 ? 1 : 0; if (stof[i]) { zmax = Math.max(zmax, g(i, 2)); zmin = Math.min(zmin, g(i, 3)); } if (w > 50) dicht.push([g(i, 0), g(i, 1), g(i, 6) / w, g(i, 7) / w]); }
    const mz = (zmin + zmax) / 2, D = 62, IN = 9;
    // afstand en richting tot de dichtstbijzijnde zijnaad, per roosterpunt
    const vak = new Map(), sl = (x, y) => (x / 62 | 0) + (y / 62 | 0) * 64; for (const q of dicht) { const s = sl(q[0], q[1]); (vak.get(s) || vak.set(s, []).get(s)).push(q); }
    const naad = new Float32Array(n).fill(99), px = new Float32Array(n), py = new Float32Array(n), best_ = new Float32Array(n).fill(D), rx = new Float32Array(n), ry = new Float32Array(n); let half = new Float32Array(n).fill(D);
    for (let i = 0; i < n; i++) { const X = g(i, 0), Y = g(i, 1); px[i] = X; py[i] = Y; let nodig = stof[i]; if (!nodig) { const x = i % DW, y = i / DW | 0; for (let b = -1; b < 2 && !nodig; b++) for (let c = -1; c < 2; c++) if (stof[(y + b) * DW + x + c]) { nodig = 1; break; } } if (!nodig) continue;
      let best = 1e9, sx = 0, sy = 0, sw = 0; const kand = []; for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const q of vak.get(sl(X + c * 62, Y + b * 62)) || []) { const d = Math.hypot(X - q[0], Y - q[1]); if (d < D) { kand.push([d, q]); best = Math.min(best, d); } }
      if (best >= D) continue; for (const [d, q] of kand) { const w = Math.exp(-(d - best) / 3); sx -= q[2] * w; sy -= q[3] * w; sw += w; } const l = Math.hypot(sx, sy) || 1; best_[i] = best; rx[i] = sx / l; ry[i] = sy / l; }
    // smalle delen (mouwen, pijpen): niet verder verschuiven dan tot hun eigen midden
    for (let i = 0; i < n; i++) { if (best_[i] >= D) continue; let x = i % DW, y = i / DW | 0, m = best_[i], mis = 0; for (let s = 1; s < 17 && mis < 3; s++) { const X = Math.round(x + rx[i] * s), Y = Math.round(y + ry[i] * s); if (X < 0 || Y < 0 || X >= DW || Y >= DH || !stof[Y * DW + X]) break; const b = best_[Y * DW + X]; if (b > m) { m = b; mis = 0; } else mis++; } half[i] = Math.max(8, m); }
    for (let pas = 0; pas < 8; pas++) { const A = rx.slice(), B = ry.slice(); for (let y = 1; y < DH - 1; y++) for (let x = 1; x < DW - 1; x++) { const i = y * DW + x; if (best_[i] >= D) continue; let a = rx[i], b = ry[i]; for (const j of [i - 1, i + 1, i - DW, i + DW]) if (best_[j] < D && rx[j] * rx[i] + ry[j] * ry[i] > .3) { a += rx[j]; b += ry[j]; } const l = Math.hypot(a, b) || 1; A[i] = a / l; B[i] = b / l; } rx.set(A); ry.set(B); } // rustige richting: strepen blijven recht
    for (let pas = 0; pas < 4; pas++) { const S = half.slice(); for (let y = 1; y < DH - 1; y++) for (let x = 1; x < DW - 1; x++) { const i = y * DW + x; if (best_[i] >= D) continue; let s = 0, w = 0; for (const j of [i, i - 1, i + 1, i - DW, i + DW]) if (best_[j] < D) { s += half[j]; w++; } S[i] = s / w; } half = S; }
    for (let i = 0; i < n; i++) { const Dl = Math.min(D, half[i]), best = best_[i]; if (best >= D) continue; const t = Math.max(0, 1 - best / Dl), th = Math.asin(t), u = (th - .11 * th * th) / (Math.PI / 2 - .11 * Math.PI * Math.PI / 4), p = best >= Dl ? best : Dl - (Dl - Math.min(IN, Dl * .3)) * u; px[i] += rx[i] * (p - best); py[i] += ry[i] * (p - best); naad[i] = best >= Dl ? D * 1.42 : (Math.PI / 2 - th) * D * .9; }
    // terugkijken op de achterfoto bij dezelfde verschoven plek
    const rug = (X, Y, k) => { const x = Math.max(0, Math.min(DW - 1.001, X / 4)), y = Math.max(0, Math.min(DH - 1.001, Y / 4)), i = x | 0, j = y | 0, u = x - i, w = y - j, q = j * DW + i; return (g(q, k) * (1 - u) + g(q + 1, k) * u) * (1 - w) + (g(q + DW, k) * (1 - u) + g(q + DW + 1, k) * u) * w; };
    const M = 13, W2 = DW * 2 - 1, H2 = DH * 2 - 1, nr = new Int32Array(W2 * H2).fill(-1), pt = [], lijst = [[], [], []], G = []; // [x, y, h2, m, px, py, bx, by, naad, nx, ny]
    const grof = i => { const plat = g(i, 4) < -500, zf = g(i, 2), zb = g(i, 3), h = (zf - zb) / 2, w = Math.hypot(g(i, 6), g(i, 7)) > 50; return [g(i, 0), g(i, 1), h * h, (zf + zb) / 2, plat ? g(i, 0) : px[i], plat ? g(i, 5) : py[i], plat ? g(i, 0) : naad[i] < 99 ? rug(px[i], py[i], 4) : g(i, 4), plat ? g(i, 5) : naad[i] < 99 ? rug(px[i], py[i], 5) : g(i, 5), naad[i], w ? g(i, 6) / 100 : 0, w ? -g(i, 7) / 100 : 0, w ? 1 : 0, plat ? 1 : 0]; };
    const punt = (x, y) => { const s = y * W2 + x; if (nr[s] >= 0) return nr[s]; const x0 = x >> 1, y0 = y >> 1, hoek = [[x0, y0]]; if (x & 1) hoek.push([x0 + 1, y0]); if (y & 1) hoek.push(...hoek.map(q => [q[0], q[1] + 1])); const q = hoek.map(([c, d]) => G[d * DW + c] ??= grof(d * DW + c)), v = new Array(M).fill(0); for (const e of q) for (let k = 0; k < M; k++) v[k] += e[k] / q.length;
      if (q.some(e => Math.abs(e[3]) > .5)) { let zf = 0, zb = 0; for (const e of q) { const h = Math.sqrt(e[2]); zf += (e[3] + h) / q.length; zb += (e[3] - h) / q.length; } v[2] = ((zf - zb) / 2) ** 2; v[3] = (zf + zb) / 2; } // klep van de pet: gewoon recht doortrekken
      if (v[11] < .99) v[11] = v[9] = v[10] = 0; else { v[2] = 0; const l = Math.hypot(v[9], v[10]) || 1; v[9] /= l; v[10] /= l; } nr[s] = pt.length; pt.push(v); return nr[s]; };
    for (let y = 0; y < DH - 1; y++) for (let x = 0; x < DW - 1; x++) { const i = y * DW + x, h = [i, i + 1, i + DW, i + DW + 1]; if (!h.some(q => stof[q])) continue; const p = h.filter(q => g(q, 4) < -500).length;
      for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) { const X = x * 2 + c, Y = y * 2 + b, e = [punt(X, Y), punt(X + 1, Y), punt(X, Y + 1), punt(X + 1, Y + 1)], wissel = (b + c) & 1; lijst[0].push(...(wissel ? [e[0], e[2], e[1], e[1], e[2], e[3]] : [e[0], e[2], e[3], e[0], e[3], e[1]])); if (!p || p === 4) lijst[p ? 2 : 1].push(...(wissel ? [e[0], e[1], e[2], e[1], e[3], e[2]] : [e[0], e[3], e[2], e[0], e[1], e[3]])); } }
    const N = pt.length, F = 11, v = new Float32Array(N * 2 * F); let straal = 0, laag = 0, hoog = 0, diep = 0;
    for (let k = 0; k < 2; k++) pt.forEach((q, i) => { const h = Math.sqrt(Math.max(0, q[2])), z = q[3] + (k ? -h : h) - mz, o = (k * N + i) * F; v.set([q[0] - 320, 384 - q[1], z, 0, 0, 0, q[4] / BW, q[5] / BH, q[6] / BW, q[7] / BH, q[8]], o); straal = Math.max(straal, Math.hypot(q[0] - 320, z)); laag = Math.min(laag, 384 - q[1]); hoog = Math.max(hoog, 384 - q[1]); diep = Math.max(diep, Math.abs(z)); });
    // richtingen uit de echte driehoeken, daarna licht uitmiddelen
    const ix = new Uint32Array([...lijst[0], ...lijst[1].map(q => q + N), ...lijst[2].map(q => q + N)]), R = new Float32Array(N * 2 * 3);
    for (let i = 0; i < ix.length; i += 3) { const [A, B, C] = [ix[i] * F, ix[i + 1] * F, ix[i + 2] * F], ax = v[B] - v[A], ay = v[B + 1] - v[A + 1], az = v[B + 2] - v[A + 2], bx = v[C] - v[A], by = v[C + 1] - v[A + 1], bz = v[C + 2] - v[A + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; for (const q of [ix[i], ix[i + 1], ix[i + 2]]) { R[q * 3] += nx; R[q * 3 + 1] += ny; R[q * 3 + 2] += nz; } }
    const vast = i => { const q = pt[i % N]; return q[11] ? q : null; }, norm = () => { for (let i = 0; i < N * 2; i++) { const q = vast(i), l = Math.hypot(R[i * 3], R[i * 3 + 1], R[i * 3 + 2]) || 1; if (q) { R[i * 3] = q[9]; R[i * 3 + 1] = q[10]; R[i * 3 + 2] = 0; } else for (let k = 0; k < 3; k++) R[i * 3 + k] /= l; } }; norm();
    for (let pas = 0; pas < 5; pas++) { const S = R.slice(); for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) { const q = R[ix[i] * 3 + k] + R[ix[i + 1] * 3 + k] + R[ix[i + 2] * 3 + k]; S[ix[i] * 3 + k] += q * .16; S[ix[i + 1] * 3 + k] += q * .16; S[ix[i + 2] * 3 + k] += q * .16; } R.set(S); norm(); }
    for (let i = 0; i < N * 2; i++) for (let k = 0; k < 3; k++) v[i * F + 3 + k] = R[i * 3 + k];
    return { straal, laag, hoog, diep, v, i: ix, aantal: lijst.map(l => l.length) };
  })();
  fijnCache.set(kleding, maak); maak.catch(() => fijnCache.delete(kleding)); if (fijnCache.size > 6) fijnCache.delete(fijnCache.keys().next().value); return maak;
}
const GLANS = { 1: .10, 3: 0, 6: .22, 7: .10, 9: .34, 13: .07, 15: .10, 16: .05 };
function draaier(cv) {
  const gl = cv.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const maak = (t, b) => { const s = gl.createShader(t); gl.shaderSource(s, b); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }, p = gl.createProgram();
  gl.attachShader(p, maak(gl.VERTEX_SHADER, `#version 300 es
    layout(location=0) in vec3 plek; layout(location=1) in vec3 richting; layout(location=2) in vec2 uv; layout(location=3) in vec2 uvb; layout(location=4) in float naad; uniform vec2 hoek, beeld; uniform vec3 kijk; out vec2 t, tb; out vec3 n, no, w; out float q;
    vec3 draai(vec3 p){ float c=cos(hoek.x), s=sin(hoek.x); p=vec3(c*p.x+s*p.z, p.y, -s*p.x+c*p.z); c=cos(hoek.y); s=sin(hoek.y); return vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z); }
    void main(){ vec3 r=draai(plek); n=draai(richting); no=richting; w=plek; t=uv; tb=uvb; q=naad; float d=1.-r.z/2600.; gl_Position=vec4(r.x*beeld.x*kijk.x+kijk.y*d, r.y*beeld.y*kijk.x+kijk.z*d, -r.z/900.*d, d); }`));
  gl.attachShader(p, maak(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; precision highp int; in vec2 t, tb; in vec3 n, no, w; in float q; uniform sampler2D stof, rug, vlakv, vlaka; uniform int deel; uniform float ppc, glans, rustig, gedeeld; uniform ivec3 weefsel; uniform vec2 delen; out vec4 uit;
    ${WEEFGLSL}
    // buiten de omtrek is het doek leeg: vul dat op met de kleur van de stof ernaast
    vec3 vol(sampler2D s, vec2 p){ vec4 c=texture(s,p); if(c.a<.995) for(float l=2.;l<7.;l+=1.4) c+=(1.-c.a)*textureLod(s,p,l); return c.rgb/max(c.a,.001); }
    vec3 breed(sampler2D s, vec2 p, float l){ vec4 c=textureLod(s,p,l); c+=(1.-c.a)*textureLod(s,p,l+2.); return c.rgb/max(c.a,.001); }
    void main(){
      if(deel==9){ float d=length(t); uit=vec4(.05,.07,.09,1.)*(.34*pow(max(0.,1.-d),1.9)); return; }
      vec3 k=normalize(n), o=normalize(no); if(!gl_FrontFacing) k=-k; vec3 v;
      bool achter=deel==1; if(deel==2) v=breed(stof,t,3.)*.62;
      else { v=achter?vol(rug,tb):vol(stof,t); 
        if(q<60.){ vec3 a=achter?breed(rug,tb,4.5):breed(stof,t,4.5), b=achter?breed(stof,t,4.5):breed(rug,tb,4.5), m=(a+b)*.5; float anders=smoothstep(.16,.34,distance(a/max(.12,max(a.r,max(a.g,a.b))),b/max(.12,max(b.r,max(b.g,b.b))))+max(0.,abs(dot(a-b,vec3(.33)))-.22));
          float fijnte=gedeeld>.5?1.:3.4, zijde=1.-smoothstep(14.,60.,q); vec3 ver=achter?breed(rug,tb,6.4):breed(stof,t,6.4); float ander=smoothstep(.12,.30,distance(a/max(.12,max(a.r,max(a.g,a.b))),ver/max(.12,max(ver.r,max(ver.g,ver.b)))));
          v*=mix(1.,clamp(dot(ver,vec3(.34))/max(.02,dot(a,vec3(.34))),.55,2.),zijde*(1.-ander)*.85); // donkere fotorand rustig maken
          v*=mix(vec3(1),clamp(m/max(a,.02),.6,1.7),(1.-smoothstep(0.,58.,q))*(1.-anders)*(1.-zijde*.6*(1.-ander)));
          v=mix(v,ver*dot(v,vec3(1))/max(.02,dot(a,vec3(1))),zijde*smoothstep(.55,.25,dot(a,vec3(1))/max(.02,dot(ver,vec3(1)))));
          v=mix(v,ver*.8,zijde*smoothstep(.34,.14,dot(v,vec3(1))/max(.02,dot(ver,vec3(1))))*(1.-ander));
          v=mix(v,(achter?breed(rug,tb,fijnte):breed(stof,t,fijnte))*clamp(dot(v,vec3(1))/max(.02,dot(achter?breed(rug,tb,fijnte):breed(stof,t,fijnte),vec3(1))),.93,1.07),(1.-smoothstep(3.,24.,q))*.75);
          v=mix(v,ver*mix(1.,dot(v,vec3(1))/max(.02,dot(ver,vec3(1))),.25),zijde*rustig*(1.-ander));
          v=mix(v,achter?vol(stof,t):vol(rug,tb),.5*(1.-smoothstep(0.,4.,q))*(1.-anders)); } }
      // weefsel dichtbij: op de voorkant langs breedte, op de zijkant langs diepte
      float zij=smoothstep(.55,.85,abs(o.x)); vec2 qv=vec2(w.x,-w.y)/ppc, qz=vec2(w.z,-w.y)/ppc; float pv=1./max(length(vec2(length(dFdx(qv)),length(dFdy(qv))))*.7,1e-4), pz=1./max(length(vec2(length(dFdx(qz)),length(dFdy(qz))))*.7,1e-4);
      if(gl_FrontFacing&&max(pv,pz)>12.){ int soort=weefsel.x; vec4 z=achter?texture(vlaka,tb):texture(vlakv,t); if(delen.x>.5&&z.g>.5) soort=weefsel.y; if(delen.y>.5&&z.b>.5) soort=weefsel.z;
        vec3 wv=vec3(0); if(zij<1.) wv+=weef(soort,qv,pv)*(1.-zij); if(zij>0.) wv+=weef(soort,qz,pz)*zij; v*=1.+wv.x*.8; v=mix(v,v*.55+.36,wv.z*.7); }
      vec3 licht=normalize(vec3(-.42,.62,.95)); float hoofd=max(0.,dot(k,licht)), vul=max(0.,dot(k,normalize(vec3(.95,.1,.35)))), lucht=k.y*.5+.5, rand=pow(1.-max(0.,k.z),3.);
      float l=.45+.57*hoofd+.10*vul+.10*lucht+.07*rand; l*=1.-.10*smoothstep(.75,1.,-k.y);
      vec3 h=normalize(licht+vec3(0,0,1)); float s=pow(max(0.,dot(k,h)),22.)*glans*.5*(.4+dot(v,vec3(.33)));
      if(!gl_FrontFacing){ v=(achter?breed(rug,tb,5.):breed(stof,t,5.))*.34; l=.55+.45*lucht; s=0.; } if(deel==2) l=.55;
      vec3 c=v*l+s; uit=vec4(min(c,1.),1.); }`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p); gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const plekken = {}, U = n => plekken[n] ??= gl.getUniformLocation(p, n), vb = gl.createBuffer(), ib = gl.createBuffer(), sb = gl.createBuffer(), va = gl.createVertexArray(), vs = gl.createVertexArray(), tex = [0, 0, 0, 0].map(() => gl.createTexture()), maten = [3, 3, 2, 2, 1]; ['stof', 'rug', 'vlakv', 'vlaka'].forEach((n, i) => gl.uniform1i(U(n), i));
  const wijs = (a, b) => { gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); maten.reduce((o, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o * 4); return o + n; }, 0); }; wijs(vs, sb); wijs(va, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  let vorm = null, hoek = [-.5, .12], Z = [1, 0, 0], beurt = 0;
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const laad = (i, d, premul) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul); if (d) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.generateMipmap(gl.TEXTURE_2D); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
  function teken() {
    if (!vorm || gl.isContextLost()) return; const W = cv.width, H = cv.height; gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const s = Math.min(W / Math.max(660, vorm.straal * 2.15), H / 820); gl.uniform2f(U('hoek'), ...hoek); gl.uniform2f(U('beeld'), 2 * s / W, 2 * s / H); gl.uniform3f(U('kijk'), Z[0], Z[0] - 1 + 2 * Z[1] / W, 1 - Z[0] - 2 * Z[2] / H);
    // zachte schaduw op de grond
    gl.bindVertexArray(vs); gl.uniform1i(U('deel'), 9); gl.enable(gl.BLEND); gl.depthMask(false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.bindVertexArray(va); let o = 0; vorm.aantal.forEach((a, i) => { gl.uniform1i(U('deel'), i); if (a) gl.drawElements(gl.TRIANGLES, a, gl.UNSIGNED_INT, o * 4); o += a; });
  }
  return { get hoek() { return hoek; }, zet(h) { hoek = [h[0], Math.max(-.7, Math.min(.7, h[1]))]; teken(); }, kijk(k, x, y) { Z = [k, x, y]; teken(); }, teken,
    async kleed(kleding, voor, achter, kleur) {
      const n = ++beurt, K = KLEDING[kleding] || {}, w = weefselVan(kleding), anders = w[1] !== w[0] || w[2] !== w[0], v = await fijneVorm(kleding), z = anders ? await Promise.all(['voor', 'achter'].map(k => zorg(`/kleding/${kleding}-${k}.png`).catch(() => null))) : []; if (n !== beurt || gl.isContextLost()) return;
      if (v !== vorm) { vorm = v; gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, v.i, gl.STATIC_DRAW);
        const b = Math.max(120, v.straal * 1.15), d = v.diep * 2 + 60, y = v.laag - 14; gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([i, j]) => [i * b, y, j * d, 0, 1, 0, i, j, 0, 0, 99])), gl.STATIC_DRAW); }
      gl.uniform1f(U('ppc'), K.ppc || 5.3); gl.uniform1f(U('gedeeld'), K.tweede || K.derde ? 1 : 0); gl.uniform1f(U('rustig'), (K.basis || kleding) === 'pet' ? .85 : 0); gl.uniform1f(U('glans'), GLANS[w[0]] || 0); gl.uniform3i(U('weefsel'), ...w); gl.uniform2f(U('delen'), anders && K.tweede ? 1 : 0, anders && K.derde ? 1 : 0);
      laad(0, voor, true); laad(1, achter, true); laad(2, z[0], false); laad(3, z[1], false); teken(); },
    weg() { gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
