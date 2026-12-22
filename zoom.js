// Zoomen en verschuiven op een canvas. Gedeeld door de ontwerptafel en de vervorm-motor.
// Alles in apparaatpixels van het canvas. Schermplek = basisplek * k + [x, y], waarbij basisplek jouw eigen passende weergave is.
function zoomer(el, { teken, max = 16, magSchuiven = () => false } = {}) {
  const Z = { k: 1, x: 0, y: 0 }, af = [], dpr = () => devicePixelRatio || 1, vingers = new Map(); let spatie = false, sleep = null, knijp = null;
  const plek = e => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) * dpr(), (e.clientY - r.top) * dpr()]; };
  const klem = () => { if (Z.k <= 1.0001) { Z.k = 1; Z.x = Z.y = 0; return; } const w = el.width, h = el.height; Z.x = Math.min(w * .5, Math.max(w * .5 - w * Z.k, Z.x)); Z.y = Math.min(h * .5, Math.max(h * .5 - h * Z.k, Z.y)); };
  const klaar = () => { klem(); teken?.(); };
  const op = (soort, f, doel = el, opt) => { doel.addEventListener(soort, f, opt); af.push(() => doel.removeEventListener(soort, f, opt)); };
  const uit = {
    get k() { return Z.k; }, get x() { return Z.x; }, get y() { return Z.y; },
    get bezig() { return !!(sleep || knijp || spatie); }, // eigen muisacties overslaan zolang dit waar is
    naar(k, px = el.width / 2, py = el.height / 2) { k = Math.max(1, Math.min(max, k)); const f = k / Z.k; Z.x = px - (px - Z.x) * f; Z.y = py - (py - Z.y) * f; Z.k = k; klaar(); },
    schuif(dx, dy) { Z.x += dx; Z.y += dy; klaar(); },
    vak(x0, y0, x1, y1, rand = 1.6) { const k = Math.max(1, Math.min(max, Math.min(el.width / ((x1 - x0) * rand), el.height / ((y1 - y0) * rand)))); Z.k = k; Z.x = el.width / 2 - (x0 + x1) / 2 * k; Z.y = el.height / 2 - (y0 + y1) / 2 * k; klaar(); }, // basisplekken beeldvullend tonen
    terug() { Z.k = 1; Z.x = Z.y = 0; klaar(); },
    basis: (px, py) => [(px - Z.x) / Z.k, (py - Z.y) / Z.k], scherm: (bx, by) => [bx * Z.k + Z.x, by * Z.k + Z.y],
    weg() { af.forEach(f => f()); }
  };
  // Muiswiel zoomt. Trackpad: knijpen zoomt, met twee vingers schuiven verschuift. Past alles nog in beeld, dan valt er niets te schuiven en zoomt op en neer schuiven ook (zolang die ene veeg duurt).
  let veeg = 0, veegZoom = false; op('wheel', e => { e.preventDefault(); const p = plek(e), s = e.deltaMode ? 16 : 1, wd = e.wheelDeltaY || 0, muis = !!e.deltaMode || !e.deltaX && (Math.abs(e.deltaY) >= 100 || wd && wd % 120 === 0 && Math.abs(wd + 3 * e.deltaY) > 1);
    if (e.timeStamp - veeg > 220) veegZoom = Z.k <= 1.0001 && Math.abs(e.deltaY) > Math.abs(e.deltaX); veeg = e.timeStamp;
    if (e.ctrlKey || e.metaKey) uit.naar(Z.k * Math.exp(-e.deltaY * s * (e.ctrlKey && !muis ? .01 : .002)), ...p); else if (muis) uit.naar(Z.k * Math.exp(Math.max(-.5, Math.min(.5, Math.abs(e.deltaY) >= 100 ? -e.deltaY * s * .002 : wd / 120 * .16))), ...p); else if (veegZoom) uit.naar(Z.k * Math.exp(-e.deltaY * .006), ...p); else uit.schuif(-e.deltaX * s * dpr(), -e.deltaY * s * dpr()); }, el, { passive: false });
  op('pointerdown', e => { if (e.pointerType === 'touch') { vingers.set(e.pointerId, plek(e)); if (vingers.size === 2) { const [a, b] = [...vingers.values()]; knijp = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k: Z.k }; e.stopImmediatePropagation(); return; } }
    if (e.button === 1 || spatie || Z.k > 1 && magSchuiven(e)) { e.preventDefault(); sleep = plek(e); try { el.setPointerCapture(e.pointerId); } catch { } e.stopImmediatePropagation(); } }, el, true);
  op('pointermove', e => { if (vingers.has(e.pointerId)) vingers.set(e.pointerId, plek(e)); if (knijp && vingers.size === 2) { const [a, b] = [...vingers.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; Z.x += m[0] - knijp.m[0]; Z.y += m[1] - knijp.m[1]; knijp.m = m; uit.naar(knijp.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / knijp.d, ...m); e.stopImmediatePropagation(); return; }
    if (sleep) { const p = plek(e); uit.schuif(p[0] - sleep[0], p[1] - sleep[1]); sleep = p; e.stopImmediatePropagation(); } }, el, true);
  const los = e => { vingers.delete(e.pointerId); if (knijp && vingers.size < 2) { knijp = null; e.stopImmediatePropagation(); } if (sleep) { sleep = null; e.stopImmediatePropagation(); } }; op('pointerup', los, el, true); op('pointercancel', los, el, true);
  const invoer = e => /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName);
  op('keydown', e => { if (e.code === 'Space' && !invoer(e)) { e.preventDefault(); spatie = true; el.style.cursor = 'grab'; } }, window); op('keyup', e => { if (e.code === 'Space') { spatie = false; el.style.cursor = ''; } }, window); op('blur', () => { spatie = false; el.style.cursor = ''; }, window);
  return uit;
}
