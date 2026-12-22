// Tekenen van kleding en print. Alle maten in basispunten: 640 x 768 per kledingfoto.
const BW = 640, BH = 768;
// ppc = basispunten per centimeter (geschat op een oversized maat L), zone = gebruikelijk drukvlak in cm
const KLEDING = {
  hoodie: { naam: 'Hoodie', kanten: ['voor', 'achter'], ppc: 5.3, zone: { voor: [320, 340, 36, 44], achter: [320, 420, 38, 50] } },
  tee: { naam: 'T-shirt', kanten: ['voor', 'achter'], ppc: 5.5, zone: { voor: [320, 335, 38, 50], achter: [320, 340, 38, 50] } },
  crew: { naam: 'Sweater', kanten: ['voor', 'achter'], ppc: 5.3, zone: { voor: [320, 335, 38, 48], achter: [320, 340, 38, 50] } },
  jogger: { naam: 'Joggingbroek', kanten: ['voor', 'achter'], ppc: 6, zone: { voor: [405, 330, 12, 30], achter: [235, 330, 12, 30] } },
  // tweede = naam van het vlak met een eigen kleur; standaard = beginkleuren
  varsity: { naam: 'Varsity jack', tweede: 'Mouwen en boorden', kanten: ['voor', 'achter'], ppc: 5.3, zone: { voor: [432, 235, 11, 11], achter: [320, 360, 38, 44] } },
  werkjas: { naam: 'Werkjas', tweede: 'Kraag', kanten: ['voor', 'achter'], ppc: 5.3, zone: { voor: [440, 235, 11, 11], achter: [320, 360, 38, 44] } },
  track: { naam: 'Trainingsjack', tweede: 'Schouders en mouwvlak', kanten: ['voor', 'achter'], ppc: 5.3, zone: { voor: [408, 235, 11, 11], achter: [320, 380, 36, 40] } },
  puffer: { naam: 'Puffer', kanten: ['voor', 'achter'], ppc: 5.3, zone: { voor: [402, 290, 10, 9], achter: [320, 340, 34, 30] } },
  coach: { naam: 'Coach jacket', kanten: ['voor', 'achter'], ppc: 5.3, zone: { voor: [405, 240, 12, 12], achter: [320, 370, 38, 46] } },
  voetbal: { naam: 'Voetbalshirt', tweede: 'Kraag en mouwen', kanten: ['voor', 'achter'], ppc: 5.5, zone: { voor: [320, 330, 32, 36], achter: [320, 360, 34, 46] } },
  pet: { naam: 'Pet', tweede: 'Klep', kanten: ['voor', 'achter'], ppc: 27, zone: { voor: [320, 245, 13, 6], achter: [320, 300, 9, 5] } }
};
// eigen stukken: maten geschat uit de lengte van zo'n stuk in cm
const LENGTE = { pak: 165, jack: 70, trui: 70, shirt: 74, vest: 66, jas: 112, broek: 104, short: 58, overall: 158, rok: 60, vrij: 75 };
function registreer(stukken) {
  for (const s of stukken) for (const v of s.versies) { if (!v.beeld || !v.vak) continue;
    const [x0, y0, x1, y1] = v.vak, B = s.basis && KLEDING[s.basis], hals = !B && s.vorm?.delen?.kraag === 'masker' && !s.vorm.leeg && s.vorm.p?.kr ? Math.max(0, (s.vorm.p.nek[1] - s.vorm.p.kr[1]) / (Math.max(...Object.values(s.vorm.p).map(q => q[1])) - s.vorm.p.kr[1])) * (y1 - y0) : 0, ppc = B ? B.ppc : (y1 - y0 - hals) / LENGTE[s.soort], mx = (x0 + x1) / 2, broek = ['broek', 'short', 'rok'].includes(s.soort), nieuwste = s.versies.find(q => q.id === s.kies && q.af) || [...s.versies].reverse().find(q => q.af), dy = c => y0 + hals + c * ppc; // een heel hoge kraag telt niet mee voor de maat en de plek van de print
    const zone = B ? B.zone : broek ? { voor: [mx + 13 * ppc, dy(s.soort === 'broek' ? 38 : 26), 12, s.soort === 'broek' ? 30 : 18], achter: [mx - 13 * ppc, dy(s.soort === 'broek' ? 38 : 26), 12, s.soort === 'broek' ? 30 : 18] }
      : ['shirt', 'trui', 'vrij'].includes(s.soort) ? { voor: [mx, dy(36), 34, 40], achter: [mx, dy(38), 36, 44] } : { voor: [mx + 13 * ppc, dy(25), 11, 11], achter: [mx, dy(s.soort === 'pak' ? 34 : 38), 34, 34] };
    KLEDING['e' + v.id] = { naam: s.naam, eigen: true, stuk: s.id, basis: s.basis, soort: s.soort, stof: s.stof, vak: v.vak, broek: B ? s.basis === 'jogger' : broek, af: v.af, toon: !s.weg && v === nieuwste, kleuren: s.kleuren, tweede: v.deel[0] > .003 && 'Kleur 2', derde: v.deel[1] > .003 && 'Kleur 3', kanten: v.af ? ['voor', 'achter'] : ['voor'], ppc, zone, mid: mx, boven: B ? null : y0 }; }
}
// delen die boven op de print horen te liggen (koordjes van de hoodie)
const BOVEN = { 'hoodie-voor': [[[281, 140], [286, 145], [288, 165], [288, 215], [290.5, 245], [292.5, 285], [292.5, 347], [281, 343], [281, 330], [280, 250], [279, 225], [281, 200]],
  [[358, 148], [362, 144], [367, 147], [362, 165], [361, 200], [360.5, 250], [360.5, 356], [353.5, 356], [352, 330], [351, 270], [352, 230], [354, 170]]] };
const STOF = [['Zwart', '#17181a', 'black'], ['Gebroken wit', '#f1ebdd', 'cream white'], ['Wit', '#ffffff', 'white'], ['Grijs', '#a5a8aa', 'grey'], ['Antraciet', '#3c4044', 'charcoal grey'],
  ['Navy', '#1b2440', 'dark navy blue'], ['Bosgroen', '#23402f', 'dark forest green'], ['Bordeaux', '#5a1b25', 'burgundy red'], ['Bruin', '#5a4030', 'brown'], ['Zand', '#c9b490', 'sand beige'], ['Lichtblauw', '#a9c4dc', 'light blue'], ['Roest', '#b1502a', 'rust orange']];
const NAMEN = [...STOF.map(s => [s[1], s[2]]), ['#ff0000', 'bright red'], ['#ff7a00', 'bright orange'], ['#ffd400', 'yellow'], ['#00a84f', 'green'], ['#0050ff', 'bright blue'], ['#6a1fd0', 'purple'], ['#ff5fa8', 'pink'], ['#b6ff2e', 'neon lime green'], ['#00c2c7', 'turquoise']];
const FONTS = [['Anton', 'Anton-Regular'], ['Archivo Breed', 'Archivo-wdth-wght', '900', '125%'], ['Alfa Slab', 'AlfaSlabOne-Regular'], ['Dela Gothic', 'DelaGothicOne-Regular'], ['Bowlby', 'BowlbyOne-Regular'], ['Bungee', 'Bungee-Regular'],
  ['Gasoek', 'GasoekOne-Regular'], ['Bagel Fat', 'BagelFatOne-Regular'], ['Chango', 'Chango-Regular'], ['Lilita', 'LilitaOne-Regular'], ['Modak', 'Modak-Regular'], ['Oi', 'Oi-Regular'], ['Limelight', 'Limelight-Regular'], ['Gloock', 'Gloock-Regular'],
  ['Bodoni Cursief', 'BodoniModa-Italic-opsz-wght', '900'], ['Playfair Cursief', 'PlayfairDisplay-Italic-wght', '900'], ['Kaushan Script', 'KaushanScript-Regular'], ['Pacifico', 'Pacifico-Regular']];

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function kleurEn(h) { const a = rgb(h); return NAMEN.map(([k, n]) => [rgb(k).reduce((s, v, i) => s + (v - a[i]) ** 2, 0), n]).sort((x, y) => x[0] - y[0])[0][1]; }
function doek(w, h) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }

const beelden = {};
function laadBeeld(url) { return beelden[url] ??= new Promise((ok, nee) => { const i = new Image(); i.onload = () => { i.klaar = true; ok(i); }; i.onerror = () => { delete beelden[url]; nee(new Error('Beeld niet gevonden: ' + url)); }; i.src = url; }); }
const klaar = {}; // url -> geladen Image, voor tekenen zonder wachten
async function zorg(url) { return klaar[url] ??= await laadBeeld(url); }
const lettersGeladen = {};
async function laadFont(f) { // f = [naam, bestand, gewicht, breedte] of eigen lettertype {id,naam,bestand}
  const fam = f.id ? 'eigen-' + f.id : f[0];
  return lettersGeladen[fam] ??= (async () => { const ff = new FontFace(fam, `url("${f.id ? '/beeld/' + f.bestand : 'fonts/' + f[1] + '.ttf'}")`, f.id ? {} : { weight: f[2] || '400', stretch: f[3] || '100%' }); await ff.load(); document.fonts.add(ff); return fam; })();
}
const fontStijl = fam => { const f = FONTS.find(x => x[0] === fam); return `${f?.[2] || '400'} `; };

// ---------- lagen ----------
const meetCtx = doek(4, 4).getContext('2d');
function zetLetter(c, l) { c.font = `${fontStijl(l.font)}${l.grootte}px "${l.font}"`; if (l.font === 'Archivo Breed') c.fontStretch = 'expanded'; else c.fontStretch = 'normal'; c.letterSpacing = l.boog ? '0px' : (l.spatie || 0) + 'px'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; }
function regels(l) { return (l.tekst || ' ').split('\n'); }
function boogMaat(l) { // letters langs een cirkel; boog in graden, positief = omhoog gebogen
  zetLetter(meetCtx, l); const t = regels(l).join(' '), ch = [...t], b = ch.map(c => meetCtx.measureText(c).width + (l.spatie || 0)), tot = b.reduce((a, x) => a + x, 0), hoek = Math.abs(l.boog) * Math.PI / 180;
  return { ch, b, tot, r: tot / hoek, hoek, teken: Math.sign(l.boog) };
}
function maat(l) {
  if (l.soort === 'tekst') {
    if (l.boog) { const m = boogMaat(l), half = Math.min(m.hoek / 2, Math.PI / 2), w = 2 * (m.r + l.grootte * .5) * Math.sin(half), h = m.r * (1 - Math.cos(m.hoek / 2)) + l.grootte; return [w, h]; }
    zetLetter(meetCtx, l); const r = regels(l); return [Math.max(8, ...r.map(t => meetCtx.measureText(t).width)), l.grootte * (.78 + (r.length - 1) * (l.regel || 1))];
  }
  if (l.soort === 'teken') return [l.w * l.schaal, l.h * l.schaal];
  return [l.w, l.h];
}
function verf(c, l, pad) { if (l.rand) { c.lineJoin = 'round'; c.lineWidth = l.rand * 2; c.strokeStyle = l.randkleur || '#ffffff'; pad('stroke'); } c.fillStyle = l.kleur; pad('fill'); }
const PADEN = {
  rechthoek: (c, w, h) => c.rect(-w / 2, -h / 2, w, h),
  cirkel: (c, w, h) => c.ellipse(0, 0, w / 2, h / 2, 0, 0, 7),
  ster: (c, w, h) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? .4 : 1, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(Math.cos(a) * r * w / 2, Math.sin(a) * r * h / 2); } c.closePath(); },
  driehoek: (c, w, h) => { c.moveTo(0, -h / 2); c.lineTo(w / 2, h / 2); c.lineTo(-w / 2, h / 2); c.closePath(); }
};
const inktCache = new Map(); // logo in een inktkleur; zo hoeft dat niet bij elke muisbeweging opnieuw
function inInkt(im, inkt) {
  const sl = im.src + inkt; let d = inktCache.get(sl); if (d) { inktCache.delete(sl); inktCache.set(sl, d); return d; }
  const s = Math.min(2, 1400 / Math.max(im.width, im.height)); d = doek(im.width * s, im.height * s); const k = d.getContext('2d'); k.drawImage(im, 0, 0, d.width, d.height); k.globalCompositeOperation = 'source-in'; k.fillStyle = inkt; k.fillRect(0, 0, d.width, d.height);
  inktCache.set(sl, d); if (inktCache.size > 8) inktCache.delete(inktCache.keys().next().value); return d;
}
function tekenLaag(c, l) {
  c.save(); c.translate(l.x, l.y); c.rotate((l.rot || 0) * Math.PI / 180); c.globalAlpha = l.dekking ?? 1;
  if (l.soort === 'tekst') {
    zetLetter(c, l); const [, h] = maat(l);
    if (l.boog) {
      const m = boogMaat(l), top = m.r * (1 - Math.cos(m.hoek / 2)); let a = -m.hoek / 2;
      for (const pas of l.rand ? ['stroke', 'fill'] : ['fill']) { a = -m.hoek / 2;
        m.ch.forEach((ch, i) => { const mid = a + m.b[i] / m.r / 2; a += m.b[i] / m.r; c.save();
          if (m.teken > 0) { c.translate(0, -h / 2 + l.grootte * .88 + m.r); c.rotate(mid); c.translate(0, -m.r); } else { c.translate(0, h / 2 - m.r - l.grootte * .1); c.rotate(-mid); c.translate(0, m.r); }
          if (pas === 'stroke') { c.lineJoin = 'round'; c.lineWidth = l.rand * 2; c.strokeStyle = l.randkleur || '#ffffff'; c.strokeText(ch, 0, 0); } else { c.fillStyle = l.kleur; c.fillText(ch, 0, 0); } c.restore(); }); }
    } else regels(l).forEach((t, i) => { const y = -h / 2 + l.grootte * .76 + i * l.grootte * (l.regel || 1); verf(c, l, s => c[s + 'Text'](t, (l.spatie || 0) / 2, y)); });
  } else if (l.soort === 'beeld') {
    const im = klaar['/beeld/' + l.beeld];
    if (im) { if (l.flip) c.scale(-1, 1);
      if (l.inkt) c.drawImage(inInkt(im, l.inkt), -l.w / 2, -l.h / 2, l.w, l.h);
      else c.drawImage(im, -l.w / 2, -l.h / 2, l.w, l.h); }
  } else if (l.soort === 'vorm') {
    c.beginPath(); PADEN[l.vorm](c, l.w, l.h); if (l.open) { c.lineWidth = l.open; c.strokeStyle = l.kleur; c.lineJoin = 'round'; c.stroke(); } else verf(c, l, s => c[s]());
  } else if (l.soort === 'teken') {
    c.scale(l.schaal, l.schaal); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = l.kleur; c.lineWidth = l.dikte;
    const p = l.punten; c.beginPath(); c.moveTo(...p[0]); if (p.length < 3) c.lineTo(...p[p.length - 1]); for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); c.stroke();
  }
  c.restore();
}
async function zorgLagen(lagen, eigen = []) {
  await Promise.all(lagen.map(l => l.soort === 'beeld' ? zorg('/beeld/' + l.beeld).catch(() => 0) : l.soort === 'tekst' ? laadFont(eigen.find(f => 'eigen-' + f.id === l.font) || FONTS.find(f => f[0] === l.font) || FONTS[0]).catch(() => 0) : 0));
}

// ---------- weefsels ----------
// soort stof per vlak: [vlak 1, vlak 2, vlak 3]. Eigen stukken krijgen hun stof uit de studio (STUKSTOF hieronder).
const WEEFSEL = { jersey: 1, tricot: 1, fleece: 2, gebreid: 3, fijnbrei: 4, denim: 5, nylon: 6, tech: 6, ripstop: 7, canvas: 8, leer: 9, wol: 10, corduroy: 11, wafel: 12, mesh: 13, teddy: 14, velours: 15, spacer: 16, keper: 17, boord: 18 };
const STUKSTOF = { hoodie: ['fleece'], tee: ['jersey'], crew: ['fleece'], jogger: ['fleece'], varsity: ['wol', 'leer'], werkjas: ['canvas', 'corduroy'], track: ['tricot'], puffer: ['nylon'], coach: ['nylon'], voetbal: ['mesh', 'jersey'], pet: ['keper', 'keper'] };
const weefselVan = kleding => { const K = KLEDING[kleding] || {}, w = STUKSTOF[kleding] || (K.stof ? [K.stof] : STUKSTOF[K.basis]) || ['jersey']; return [0, 1, 2].map(i => WEEFSEL[w[i] || w[0]] || 1); };
// GLSL: draad voor draad uitgerekend in centimeters, dus nooit een herhalend plaatje. q = plek in cm, px = beeldpunten per cm.
// uit: x = lichter/donkerder, y = diepte tussen de draden (0-1), z = lichte draad (denim)
const WEEFGLSL = `
float ruw(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
float wolk(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ruw(i),ruw(i+vec2(1,0)),f.x),mix(ruw(i+vec2(0,1)),ruw(i+vec2(1,1)),f.x),f.y); }
float vlok(vec2 p){ return wolk(p)*.5+wolk(p*2.03+7.)*.3+wolk(p*4.1+3.)*.2-.5; }
float zicht(float px, float f){ return smoothstep(2.1,5.6,px/f); }
vec3 brei(vec2 q, float px, vec2 f, float zacht){ q+=.12/f.x*(vec2(wolk(q*f*.35),wolk(q*f*.35+9.))-.5)*2.; vec2 g=q*f; float kol=floor(g.x), x=fract(g.x)-.5, y=g.y+abs(x)*1.15; float steek=floor(y), v=fract(y)-.5;
  float bol=cos(v*6.2832)*.5+.5, goot=smoothstep(.5,.30,abs(x))*smoothstep(0.,.13,abs(x)+.05), h=bol*goot; h=mix(h,.45,zacht); float r=ruw(vec2(kol,steek))-.5; return vec3((h-.36)*.62+r*.13,(1.-h)*(1.-zacht),0.)*zicht(px,f.x); }
vec3 plat(vec2 q, float px, float f, float kr){ q+=.1/f*(vec2(wolk(q*f*.2),wolk(q*f*.2+5.))-.5); vec2 g=q*f, i=floor(g), u=fract(g)-.5; float om=mod(i.x+i.y,2.); vec2 d=om<.5?u:u.yx; float draad=(1.-d.x*d.x*3.4)*(1.-d.y*d.y*1.5); float r=ruw(om<.5?vec2(i.x,floor(i.y*.12)):vec2(i.y+99.,floor(i.x*.12)))-.5; return vec3((draad-.66)*kr+r*.16*kr+(om-.5)*.06*kr,clamp(1.-draad,0.,1.),0.)*zicht(px,f); }
vec3 keper(vec2 q, float px, vec2 f, float kr, float licht){ q+=.1/f.x*(vec2(wolk(q*f*.12),wolk(q*f*.12+5.))-.5); vec2 g=q*f, i=floor(g), u=fract(g)-.5; float m=mod(i.x+i.y,4.); bool inslag=m<.5; vec2 d=inslag?u.yx:u; float draad=(1.-d.x*d.x*3.2)*(inslag?1.-d.y*d.y*2.4:1.); float r=ruw(inslag?vec2(i.y+50.,floor(i.x*.2)):vec2(i.x,floor(i.y*.06)))-.5; float a=zicht(px,f.x); return vec3(((draad-.7)*kr+r*.34*kr)*a,clamp(1.-draad,0.,1.)*a,inslag?licht*a*(.7+r):0.); }
vec3 cel(vec2 p){ vec2 n=floor(p), f=fract(p); float a=8., b=8.; float id=0.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 g=vec2(i,j), o=vec2(ruw(n+g),ruw(n+g+31.7)); vec2 r=g+o*.86+.07-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=ruw(n+g+5.1); } else if(d<b) b=d; } return vec3(sqrt(a),sqrt(b)-sqrt(a),id); }
vec3 weef(int w, vec2 q, float px){
  float grof=vlok(q*2.3)*.045+vlok(q*7.+3.)*.06*smoothstep(1.2,4.,px/7.); vec3 s=vec3(grof,0,0);
  if(w==1) s+=brei(q,px,vec2(12.,15.),.12)*vec3(.62,.8,1);
  else if(w==2){ s+=brei(q,px,vec2(9.5,12.),.34)*vec3(.8,.7,1); s.x+=vlok(vec2(q.x*26.,q.y*17.))*.26*zicht(px,24.)+vlok(q*13.+wolk(q*5.)*3.)*.10*zicht(px,13.); }
  else if(w==3) s+=brei(q,px,vec2(2.6,3.4),0.)*vec3(1.1,1,1)+vec3(vlok(q*vec2(30.,18.))*.22*zicht(px,26.),0,0);
  else if(w==4) s+=brei(q,px,vec2(6.,8.),0.)*vec3(.95,1,1);
  else if(w==5){ s+=keper(q,px,vec2(15.,12.),.62,.62); s.x+=(wolk(vec2(q.x*17.,q.y*.9))-.5)*.10*smoothstep(1.5,5.,px/9.); }
  else if(w==6) s=s*.5+plat(q,px,19.,.34);
  else if(w==7){ s=s*.6+plat(q,px,17.,.40); vec2 g=abs(fract(q*1.9)-.5); s.x+=(smoothstep(.45,.485,max(g.x,g.y))*.16-.012)*smoothstep(2.,7.,px/1.9); }
  else if(w==8) s+=plat(q,px,12.5,.62);
  else if(w==9){ vec3 c=cel(q*8.+vlok(q*3.)*1.3); float a=zicht(px,7.), diep=.5+.7*wolk(q*1.7); s=vec3(grof*.6+((smoothstep(0.,.42,c.y)-.72)*.20*diep+(c.z-.5)*.05-c.x*.10+.03)*a+(ruw(floor(q*70.))-.5)*.05*zicht(px,40.),(1.-smoothstep(0.,.2,c.y))*a*.6,0); }
  else if(w==10){ vec2 k=q+.10*vec2(vlok(q*4.),vlok(q*4.+8.)); s.x=s.x*.5+vlok(vec2(k.x*7.+k.y*3.,k.y*26.))*.42*zicht(px,12.)+vlok(vec2(k.x*28.,k.y*7.-k.x*5.))*.42*zicht(px,12.); }
  else if(w==11){ float x=fract(q.x*3.4+(wolk(q*vec2(1.,.6))-.5)*.10)-.5, r=1.-x*x*4.; s+=vec3((r-.62)*.62*smoothstep(1.6,4.,px/3.4)+vlok(q*vec2(16.,30.))*.24*r*zicht(px,22.),(1.-r),0)*vec3(1,smoothstep(1.6,4.,px/3.4),0); }
  else if(w==12){ vec2 u=abs(fract(q*2.8)-.5)*2.; float r=max(u.x,u.y), a=smoothstep(1.8,5.,px/2.8); s+=vec3((smoothstep(.45,.95,r)-.45)*.42*a,(1.-r)*a*.7,0)+brei(q,px,vec2(11.,14.),.3)*.6; }
  else if(w==13){ vec2 g=q*vec2(6.2,5.4); g.x+=mod(floor(g.y),2.)*.5; vec2 u=fract(g)-.5; float d=length(u*vec2(1.,1.2)), a=zicht(px,6.); s+=vec3(((smoothstep(.13,.30,d)-.86)*.50)*a,(1.-smoothstep(.13,.27,d))*a,0)+brei(q,px,vec2(18.6,21.6),.2)*vec3(.5,.3,0); }
  else if(w==14){ vec3 c=cel(q*2.7+vec2(vlok(q*2.),vlok(q*2.+4.))*1.4); s+=vec3((.52-c.x)*.62*smoothstep(1.6,4.,px/2.7)+vlok(q*vec2(15.,15.)+wolk(q*4.)*5.)*.34*zicht(px,15.),c.x*.7*smoothstep(1.6,4.,px/2.7),0); }
  else if(w==15) s.x+=vlok(q*vec2(1.6,.8))*.10+vlok(q*vec2(34.,14.))*.22*zicht(px,24.);
  else if(w==16){ vec2 g=q*9.; g.x+=mod(floor(g.y),2.)*.5; float d=length(fract(g)-.5); s=s*.6+vec3((.36-d)*.34,d*.4,0)*zicht(px,9.); }
  else if(w==17) s+=keper(q,px,vec2(15.,12.),.46,0.);
  else if(w==18) s+=brei(q,px,vec2(8.,11.),0.);
  return s; }
`;

// ---------- stof ----------
// De grafische kaart rekent het zichtbare deel uit op elke gewenste schaal: plooien vloeiend vergroot, strakke omtrek en kleurgrenzen, weefsel en print in een keer.
let STOFGL = null;
function stofGl() {
  if (STOFGL && !STOFGL.gl.isContextLost()) return STOFGL; if (STOFGL === false) return null;
  const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 1536; const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) { STOFGL = false; return null; }
  const maak = (t, b) => { const s = gl.createShader(t); gl.shaderSource(s, b); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }, p = gl.createProgram();
  gl.attachShader(p, maak(gl.VERTEX_SHADER, `#version 300 es
    void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0,1); }`));
  gl.attachShader(p, maak(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; precision highp int; uniform sampler2D kaart, vlak, print; uniform vec4 venster; uniform float hoog, ppc, lod, n0; uniform vec3 k1, k2, k3; uniform ivec4 weefsel; uniform vec4 opties; out vec4 uit;
    const vec2 M=vec2(${BW}.,${BH}.);
    ${WEEFGLSL}
    vec4 zacht(sampler2D t, vec2 p, float l){ vec2 n=vec2(textureSize(t,int(l))), q=p/M*n-.5, i=floor(q), f=q-i, a=1.-f; vec2 w0=a*a*a/6., w1=(4.-6.*f*f+3.*f*f*f)/6., w2=(4.-6.*a*a+3.*a*a*a)/6., w3=f*f*f/6., g0=w0+w1, g1=w2+w3, h0=(i-.5+w1/g0)/n, h1=(i+1.5+w3/g1)/n;
      return (textureLod(t,h0,l)*g0.x+textureLod(t,vec2(h1.x,h0.y),l)*g1.x)*g0.y+(textureLod(t,vec2(h0.x,h1.y),l)*g0.x+textureLod(t,h1,l)*g1.x)*g1.y; }
    float scherp(sampler2D t, vec2 p, float l){ vec2 n=vec2(textureSize(t,int(l))), q=p/M*n, c=floor(q-.5)+.5, f=q-c, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2, a=(c-1.)/n, b=(c+w2/w)/n, d=(c+2.)/n;
      return textureLod(t,vec2(a.x,a.y),l).r*w0.x*w0.y+textureLod(t,vec2(b.x,a.y),l).r*w.x*w0.y+textureLod(t,vec2(d.x,a.y),l).r*w3.x*w0.y+textureLod(t,vec2(a.x,b.y),l).r*w0.x*w.y+textureLod(t,b,l).r*w.x*w.y+textureLod(t,vec2(d.x,b.y),l).r*w3.x*w.y+textureLod(t,vec2(a.x,d.y),l).r*w0.x*w3.y+textureLod(t,vec2(b.x,d.y),l).r*w.x*w3.y+textureLod(t,d,l).r*w3.x*w3.y; }
    float snij(float v){ return clamp((v-.5)/max(fwidth(v),.004)+.5,0.,1.); }
    // donkere stof: rechtstreeks uit de foto. Lichte stof kaatst licht in zijn eigen plooien, dus daar worden schaduwen nooit zwart.
    vec3 verf(vec3 k, float t, float glans){ vec3 v=k*.95; float y=dot(v,vec3(.3,.59,.11)), til=24./255.*(1.-y), r=.13+.87*pow(max(t,0.)/1.12,.56); vec3 d=(t<=1.?v*t:v+(1.-v)*(t-1.)*.3*glans)+til*t; return mix(d,(r<1.?k*r:k+(1.-k)*(r-1.)*1.3)+til*.6*min(t,1.),smoothstep(.12,.72,y)); }
    void main(){
      float s=venster.z; vec2 p=venster.xy+vec2(gl_FragCoord.x,hoog-gl_FragCoord.y)/s; float pixel=s*ppc;
      float a=mix(zacht(kaart,p,lod).a,zacht(kaart,p,lod+1.).a,.7), dek=snij(a); if(dek<=0.&&fwidth(a)<.0001) { uit=vec4(0); return; }
      // langs de omtrek zit nog licht van de foto-achtergrond: neem daar de schaduw van iets verder naar binnen
      float b=zacht(kaart,p,2.+n0).a; vec2 e=vec2(3,0), ga=vec2(zacht(kaart,p+e.xy,2.+n0).a-zacht(kaart,p-e.xy,2.+n0).a,zacht(kaart,p+e.yx,2.+n0).a-zacht(kaart,p-e.yx,2.+n0).a); float rand=1.-smoothstep(.50,.97,b); vec2 naar=normalize(ga+1e-6);
      float L=scherp(kaart,p,lod); if(rand>0.){ float bin=zacht(kaart,p+naar*(3.+rand*6.),1.+n0).r; L=mix(L,min(L,bin*1.03),smoothstep(0.,.35,rand)); }
      // plooirichting: de helling van de rustige schaduw
      vec2 hel=vec2(zacht(kaart,p+e.xy*2.,3.+n0).r-zacht(kaart,p-e.xy*2.,3.+n0).r,zacht(kaart,p+e.yx*2.,3.+n0).r-zacht(kaart,p-e.yx*2.,3.+n0).r)/12.; hel*=1.-rand; vec2 schuif=hel*130.; schuif/=1.+length(schuif)/1.5;
      vec4 z=opties.x>.5?zacht(vlak,p,0.):mix(zacht(vlak,p,lod),zacht(vlak,p,lod+1.),.7); float g=opties.y*snij(opties.x>.5?z.r:z.g), c=opties.z*min(1.-g,snij(z.b));
      vec2 q=(p+schuif*.5)/ppc; vec3 w1=weef(weefsel.x,q,pixel), w=w1; if(weefsel.y!=weefsel.x&&g>0.) w=mix(w,weef(weefsel.y,q,pixel),g); if(weefsel.z!=weefsel.x&&c>0.) w=mix(w,weef(weefsel.z,q,pixel),c);
      float t=L*1.7, tw=t*(1.+w.x); tw*=1.-.16*rand*rand;
      vec3 kl=verf(k1,tw,1.)*(1.-g-c)+verf(k2,tw,1.)*g+verf(k3,tw,1.)*c; kl=mix(kl,kl*.55+.45*vec3(.80,.81,.80)*tw,w.z*.8);
      if(opties.w>.5){ vec4 i=texture(print,vec2((p.x+schuif.x-venster.x)*s/float(textureSize(print,0).x),(p.y+schuif.y-venster.y)*s/float(textureSize(print,0).y))); if(i.a>.002){ vec3 n=i.rgb/i.a; float ti=t*(1.+w.x*.55), sch=ti<=1.?.24+.76*pow(ti,mix(1.,.72,dot(n,vec3(.3,.59,.11)))):1.; vec3 inkt=n*sch+(1.-n)*max(0.,ti-1.)*.17; float d=i.a*(1.-.16*w.y); kl=mix(kl,inkt,d); } }
      kl+=(ruw(gl_FragCoord.xy)-.5)/255.; uit=vec4(clamp(kl,0.,1.)*dek,dek); }`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p); const plek = {}, U = n => plek[n] ??= gl.getUniformLocation(p, n);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); ['kaart', 'vlak', 'print'].forEach((n, i) => gl.uniform1i(U(n), i)); gl.disable(gl.BLEND); gl.bindVertexArray(gl.createVertexArray());
  const maakTex = mip => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
  const leeg = maakTex(false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  return STOFGL = { cv, gl, U, maakTex, leeg, kaarten: new Map(), printTex: maakTex(false), vlakTex: null, losTex: null };
}
function kaartTex(G, bron) { // bron = Image (onthouden, hooguit 14 tegelijk) of ImageData (elke keer vers, want die mag onderweg veranderen)
  const gl = G.gl, laad = (t, premul) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bron); gl.generateMipmap(gl.TEXTURE_2D); return t; };
  if (!(bron instanceof HTMLImageElement)) return laad(G.losTex ??= G.maakTex(true), false);
  let t = G.kaarten.get(bron); if (t) { G.kaarten.delete(bron); G.kaarten.set(bron, t); return t; }
  t = laad(G.maakTex(true), false); G.kaarten.set(bron, t); if (G.kaarten.size > 14) { const [k, oud] = G.kaarten.entries().next().value; gl.deleteTexture(oud); G.kaarten.delete(k); } return t;
}
// Rekent een venster uit. bron = plooienkaart, v = { x, y, s, w, h }: linksboven in basispunten, schaal, maat in beeldpunten. Geeft het canvas van de grafische kaart; meteen overtekenen.
function rekenStof(bron, v, o) {
  const G = stofGl(); if (!G) return null; const { gl, U, cv } = G, w = Math.round(v.w), h = Math.round(v.h); if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
  gl.viewport(0, 0, w, h); gl.scissor(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); const kt = kaartTex(G, bron); let vt = kt;
  if (o.zones) { vt = G.vlakTex ??= G.maakTex(false); gl.bindTexture(gl.TEXTURE_2D, vt); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, o.zw, o.zh, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(o.zones.buffer, o.zones.byteOffset, o.zones.length)); }
  if (o.print) { gl.bindTexture(gl.TEXTURE_2D, G.printTex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.print); }
  [kt, vt, o.print ? G.printTex : G.leeg].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE0);
  gl.uniform4f(U('venster'), v.x, v.y, v.s, 0); gl.uniform1f(U('hoog'), h); gl.uniform1f(U('ppc'), o.ppc || 5.3); gl.uniform1f(U('n0'), Math.max(0, Math.round(Math.log2(bron.width / BW)))); gl.uniform1f(U('lod'), Math.max(0, Math.min(3, Math.floor(Math.log2((bron.width / BW) / v.s) + .01)))); o.kleuren.forEach((k, i) => gl.uniform3f(U('k' + (i + 1)), ...rgb(k).map(q => q / 255)));
  gl.uniform4i(U('weefsel'), ...(o.weefsel || [1, 1, 1]), 0); gl.uniform4f(U('opties'), o.zones ? 1 : 0, o.twee ? 1 : 0, o.drie ? 1 : 0, o.print ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
}
const uitGl = (c, cv, w, h, dx, dy) => c.drawImage(cv, 0, cv.height - h, w, h, dx, dy, w, h);
function kleurIn(bron, zones, kleuren, d) { // zones: losse vlakkenkaart (rood = 2, blauw = 3), of null voor de vlakken in de plooienkaart zelf (groen = 2, blauw = 3)
  const c = d.getContext('2d'), G = rekenStof(bron, { x: 0, y: 0, s: d.width / BW, w: d.width, h: d.height }, { zones, zw: bron.width, zh: bron.height, kleuren, twee: true, drie: true, ppc: bron.ppc, weefsel: bron.weefsel }); if (G) { c.clearRect(0, 0, d.width, d.height); return uitGl(c, G, d.width, d.height, 0, 0); }
  const uit = c.createImageData(d.width, d.height), a = bron.data, o = uit.data, z = zones || a, p = zones ? 0 : 1; // zonder grafische kaart: de eenvoudige weg
  const [t1, t2, t3] = kleuren.map(hex => { const k = rgb(hex).map(v => v * .95), til = 24 * (1 - (k[0] * .3 + k[1] * .59 + k[2] * .11) / 255); return k.map(v => Array.from({ length: 256 }, (_, L) => { const t = L / 150; return (t <= 1 ? v * t : v + (255 - v) * (t - 1) * .3) + til * t; })); });
  const twee = zones || kleuren[1] !== kleuren[0], drie = zones || kleuren[2] !== kleuren[0];
  for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const L = a[i], g = twee ? z[i + p] / 255 : 0, b = drie ? Math.min(1 - g, z[i + 2] / 255) : 0, e = 1 - g - b; for (let j = 0; j < 3; j++) o[i + j] = t1[j][L] * e + t2[j][L] * g + t3[j][L] * b; o[i + 3] = a[i + 3]; }
  c.putImageData(uit, 0, 0);
}
const stofCache = new Map(); let stofMaat = 0; // ingekleurde stoffen, samen hooguit ongeveer 90 MB
function onthoudStof(s, bytes) { s.bytes = (s.bytes || 0) + bytes; stofMaat += bytes; for (const [k, o] of stofCache) { if (stofMaat < 90e6) break; if (o === s) continue; stofCache.delete(k); stofMaat -= o.bytes || 0; o.bytes = 0; } }
async function stof(kleding, kant, kleur, schaal, kleur2, kleur3) { // ingekleurde stof. stof, bron, plooi en masker worden pas gemaakt als iemand ze vraagt
  const im = await zorg(`/kleding/${kleding}-${kant}.png`), K = KLEDING[kleding], drie = [kleur, K.tweede ? kleur2 || kleur : kleur, K.derde ? kleur3 || kleur : kleur], sleutel = [kleding, kant, schaal, drie].join();
  let s = stofCache.get(sleutel); if (s) { stofCache.delete(sleutel); stofCache.set(sleutel, s); return s; }
  const w = Math.round(BW * schaal), h = Math.round(BH * schaal), vast = {}, los = (naam, maak) => ({ get() { if (!vast[naam]) { vast[naam] = maak(); if (stofCache.get(sleutel) === s) onthoudStof(s, w * h * 4); } return vast[naam]; }, enumerable: true });
  const opties = { kleuren: drie, twee: !!K.tweede, drie: !!K.derde, ppc: K.ppc, weefsel: weefselVan(kleding) };
  s = Object.defineProperties({ kleding, kant, im, opties, schaal, kleur: drie.join(), boven: BOVEN[`${K.basis || kleding}-${kant}`] }, {
    bron: los('bron', () => { const d = doek(w, h), c = d.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, w, h); const b = c.getImageData(0, 0, w, h); b.ppc = K.ppc; b.weefsel = opties.weefsel; return b; }),
    masker: los('masker', () => { const d = doek(w, h), c = d.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, w, h); return d; }),
    plooi: los('plooi', () => { const p = doek(w, h), pc = p.getContext('2d'), pd = pc.createImageData(w, h), a = s.bron.data; for (let i = 0; i < a.length; i += 4) { const v = 255 * (.3 + .7 * Math.min(1, a[i] / 150)); pd.data[i] = pd.data[i + 1] = pd.data[i + 2] = v; pd.data[i + 3] = 255; } pc.putImageData(pd, 0, 0); return p; }),
    stof: los('stof', () => { const d = doek(w, h), G = rekenStof(im, { x: 0, y: 0, s: schaal, w, h }, opties); if (G) uitGl(d.getContext('2d'), G, w, h, 0, 0); else kleurIn(s.bron, null, drie, d); return d; }) });
  stofCache.set(sleutel, s); while (stofCache.size > 60) { const [k, o] = stofCache.entries().next().value; stofCache.delete(k); stofMaat -= o.bytes || 0; o.bytes = 0; } return s;
}
const printDoeken = []; // hooguit twee print-doeken die steeds opnieuw gebruikt worden (tafel en vergrootglas)
function printDoekVan(w, h) { let i = printDoeken.findIndex(d => d.width === w && d.height === h), d = i < 0 ? doek(w, h) : printDoeken.splice(i, 1)[0]; printDoeken.unshift(d); while (printDoeken.length > 2) { const o = printDoeken.pop(); o.width = o.height = 1; } return d; }
// Tekent stof met print scherp op elke schaal. v = { x, y, s }: plek van basispunt (0, 0) en schaal op het doel. w, h = maat van het doel. zonder = alleen de stof.
function tekenVenster(c, s, lagen, v, w, h, deel) { // deel = [x0, y0, x1, y1]: alleen dat stukje van het doel
  const [d0, d1, d2, d3] = deel || [0, 0, w, h], x0 = Math.max(d0, Math.floor(v.x)), y0 = Math.max(d1, Math.floor(v.y)), x1 = Math.min(d2, Math.ceil(v.x + BW * v.s)), y1 = Math.min(d3, Math.ceil(v.y + BH * v.s)), bw = x1 - x0, bh = y1 - y0; if (bw < 1 || bh < 1) return true;
  const kijk = { x: (x0 - v.x) / v.s, y: (y0 - v.y) / v.s, s: v.s, w: bw, h: bh }; let print = null;
  if (lagen.length) { print = printDoekVan(bw, bh); const p = print.getContext('2d'); p.globalAlpha = 1; p.resetTransform(); p.clearRect(0, 0, bw, bh); p.setTransform(v.s, 0, 0, v.s, v.x - x0, v.y - y0); p.imageSmoothingQuality = 'high'; lagen.forEach(l => tekenLaag(p, l)); }
  let G = rekenStof(s.im, kijk, { ...s.opties, print }); if (!G) return false; uitGl(c, G, bw, bh, x0, y0);
  if (s.boven && print) { rekenStof(s.im, kijk, s.opties); c.save(); c.beginPath(); for (const k of s.boven) { k.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0] * v.s + v.x, q[1] * v.s + v.y)); c.closePath(); } c.clip(); uitGl(c, G, bw, bh, x0, y0); c.restore(); } return true;
}
function tekenKleding(s, lagen, schaal) {
  const w = Math.round(BW * schaal), h = Math.round(BH * schaal), uit = doek(w, h), u = uit.getContext('2d'); if (!lagen.length && schaal === s.schaal) { u.drawImage(s.stof, 0, 0); return uit; }
  if (tekenVenster(u, s, lagen, { x: 0, y: 0, s: schaal }, w, h)) return uit;
  const p = doek(w, h), c = p.getContext('2d'); c.scale(schaal, schaal); lagen.forEach(l => tekenLaag(c, l)); c.resetTransform(); const vorm = doek(w, h); vorm.getContext('2d').drawImage(p, 0, 0); // zonder grafische kaart
  c.globalCompositeOperation = 'multiply'; c.drawImage(s.plooi, 0, 0, w, h); c.globalCompositeOperation = 'destination-in'; c.drawImage(vorm, 0, 0); c.drawImage(s.masker, 0, 0, w, h); u.drawImage(s.stof, 0, 0, w, h); u.drawImage(p, 0, 0);
  if (s.boven) { u.save(); u.beginPath(); for (const v of s.boven) { v.forEach((q, i) => u[i ? 'lineTo' : 'moveTo'](q[0] * schaal, q[1] * schaal)); u.closePath(); } u.clip(); u.drawImage(s.stof, 0, 0, w, h); u.restore(); } return uit;
}
async function mock(kleding, kant, kleur, lagen, eigen, kleur2, kleur3) { // referentiefoto voor de shoot
  await zorgLagen(lagen, eigen); const s = await stof(kleding, kant, kleur, 2, kleur2, kleur3), k = tekenKleding(s, lagen, 2), d = doek(BW, BH), c = d.getContext('2d'); c.fillStyle = '#dcdfe0'; c.fillRect(0, 0, BW, BH); c.imageSmoothingQuality = 'high'; c.drawImage(k, 0, 0, BW, BH); return d.toDataURL('image/png');
}
function vak(lagen) { // omhullende van alle lagen
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const l of lagen) { const [w, h] = maat(l), a = (l.rot || 0) * Math.PI / 180, e = (l.rand || 0) + (l.open || 0) / 2 + (l.soort === 'tekst' ? l.grootte * .3 : 2) + (l.soort === 'teken' ? l.dikte * l.schaal : 0);
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = sx * (w / 2 + e), py = sy * (h / 2 + e), X = l.x + px * Math.cos(a) - py * Math.sin(a), Y = l.y + px * Math.sin(a) + py * Math.cos(a); x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); } }
  return [x0, y0, x1, y1];
}
async function printBeeld(lagen, schaal, eigen) { // losse print, doorzichtig, strak bijgesneden
  await zorgLagen(lagen, eigen); const [x0, y0, x1, y1] = vak(lagen); schaal = Math.min(schaal, 9000 / Math.max(x1 - x0, y1 - y0));
  const d = doek((x1 - x0) * schaal, (y1 - y0) * schaal), c = d.getContext('2d'); c.scale(schaal, schaal); c.translate(-x0, -y0); lagen.forEach(l => tekenLaag(c, l));
  const a = c.getImageData(0, 0, d.width, d.height).data; let l = d.width, t = d.height, r = -1, b = -1;
  for (let y = 0; y < d.height; y++) for (let x = 0; x < d.width; x++) if (a[(y * d.width + x) * 4 + 3] > 8) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
  if (r < 0) return null; const u = doek(r - l + 1, b - t + 1); u.getContext('2d').drawImage(d, -l, -t); u.schaal = schaal; return u;
}
