// Drops: jij kiest de naam. Daaromheen: datum, verhaal, logo, kleding en wat er wanneer moet gebeuren.
const AANLOOP = [[21, 'Vormen, prints en maten staan vast'], [14, 'Foto’s zijn gemaakt en gekozen'], [10, 'Eerste teaser, zonder de kleding te laten zien'], [7, 'Naam en datum bekendmaken'], [3, 'Alle stukken laten zien, met prijs'], [0, 'Drop staat live']];
const dagVoor = (d, n) => { const q = new Date(d + 'T12:00'); q.setDate(q.getDate() - n); return q; }, dagTekst = q => q.toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'long' });

// ---------- filmlook ----------
const FILM = { '': ['Gewoon', 'Schoon en scherp'], warm: ['Warme 35 mm', 'Fijne korrel, warme huid'], flits: ['Wegwerpcamera', 'Hard flitslicht, donkere hoeken'], nacht: ['Nachtfilm', 'Koele schaduw, gloed rond lampen'], zw: ['Zwart-wit, ruw', 'Grove korrel, hard contrast'], oud: ['Verbleekte foto', 'Flets, als uit een oude la'], acht: ['Super 8', 'Zacht, grof, met stof'] };
const fotoSrc = f => f.film ? `/film/${f.film}/${f.beeld}` : '/beeld/' + f.beeld;

function drops() {
  const e = $('#blad'), lijst = () => STAAT.drops || [], van = b => lijst().find(d => d.id === b.closest('[data-drop]').dataset.drop);
  const nog = d => {
    if (!d.datum) return 'Nog geen datum';
    const n = Math.round((new Date(d.datum + 'T12:00') - new Date(vandaag() + 'T12:00')) / 864e5);
    return n > 1 ? `Over ${n} dagen` : n === 1 ? 'Morgen' : n === 0 ? 'Vandaag' : `${datum(d.datum)} geweest`;
  };
  const kies = (d, soort, l, beeld, leeg) => l.length ? `<div class="drop-keus" data-kies="${soort}">${l.map(x => {
    const aan = soort === 'logo' ? d.logo === x.id : d.ontwerpen.includes(x.id);
    return `<button type="button" data-id="${x.id}" aria-pressed="${aan}" title="${h(x.naam)}"><img src="${beeld(x)}" alt="" loading="lazy"><span>${h(x.naam)}</span></button>`;
  }).join('')}</div>` : `<p class="uitleg">${leeg}</p>`;
  const stappen = d => AANLOOP.map(([n, t], i) => `<label class="vink"><input type="checkbox" data-stap="${i}" ${d.klaar.includes(i) ? 'checked' : ''}><span>${t}<small>${d.datum ? dagTekst(dagVoor(d.datum, n)) : n ? `${n} dagen ervoor` : 'op de dag zelf'}</small></span></label>`).join('');
  const blok = d => `<section class="stap drop" data-drop="${d.id}">
    <div class="drop-kop"><input class="drop-naam" data-v="naam" maxlength="60" value="${h(d.naam)}" placeholder="Geef deze drop een naam" aria-label="Naam van de drop"><b class="drop-nog">${nog(d)}</b>${ico('weg', 'Verwijder drop', 'data-weg')}</div>
    <div class="drop-rij"><label class="veld">Datum<input type="date" data-v="datum" value="${h(d.datum)}"></label><label class="veld">Naam van de campagne<input type="text" data-v="campagne" maxlength="60" value="${h(d.campagne || '')}" placeholder="Bijvoorbeeld Debuut"></label><label class="veld">Waar gaat deze drop over?<input type="text" data-v="zin" maxlength="240" value="${h(d.zin)}" placeholder="Eén zin die je op elke post kunt zetten"></label></div>
    <div class="groep"><h3>Logo voor deze drop</h3>${kies(d, 'logo', STAAT.logos, l => '/beeld/' + l.beeld, 'Maak eerst een logo.')}</div>
    <div class="groep"><h3>Kleding in deze drop</h3>${kies(d, 'ontwerpen', STAAT.ontwerpen, o => `/beeld/${o.mock.voor}?${o.gewijzigd}`, 'Maak eerst een ontwerp.')}</div>
    <div class="groep"><h3>Fotostijl van deze drop</h3><div class="filmkeus">${Object.entries(FILM).map(([i, [n, u]]) => `<button type="button" data-film="${i}" aria-pressed="${(d.film || '').split('-')[0] === i}"><b>${n}</b><small>${u}</small></button>`).join('')}</div><p class="uitleg">Nieuwe foto’s van deze kleding krijgen deze stijl vanzelf. Per foto kun je hem altijd veranderen.</p>${d.ontwerpen.length ? '<button type="button" class="knop klein" data-overal style="justify-self:start">Zet ook op foto’s die er al zijn</button>' : ''}</div>
    <div class="groep"><h3>Aanloop</h3><div class="drop-stappen">${stappen(d)}</div></div></section>`;
  const teken = () => {
    e.innerHTML = `<div class="pagina"><div class="bovenaan"><div><h1>Drops</h1><p>Elke drop krijgt een naam die jij kiest. Alles wat je hier invult, wordt meteen bewaard.</p></div><button class="knop hoofd" id="nieuwdrop">Nieuwe drop</button></div>
      ${lijst().map(blok).join('') || '<div class="leegblad"><h2>Je eerste drop</h2><p>Kies een naam, een datum en de stukken die erin zitten.</p></div>'}</div>`;
  };
  const stuur = async d => { try { const r = await api('/api/drops', d); await haal(); return r; } catch (x) { meld(x.message, true); } };
  teken();
  e.onclick = async ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'nieuwdrop') { b.disabled = true; const r = await stuur({}); teken(); if (r) $(`[data-drop="${r.id}"] .drop-naam`)?.focus(); return; }
    if (b.dataset.weg !== undefined) { const d = van(b); return weghaal(b, () => doe(async () => { await api('/api/verwijder', { soort: 'drops', id: d.id }); await haal(); teken(); }, 'Drop verwijderd. Kleding en logo’s blijven bewaard.')); }
    if (b.dataset.film !== undefined) { const d = van(b); d.film = b.dataset.film ? b.dataset.film + '-70' : ''; $$('button', b.parentElement).forEach(q => q.setAttribute('aria-pressed', q === b)); return stuur(d); }
    if (b.dataset.overal !== undefined) { const d = van(b); if (await stuur({ ...d, film_overal: true })) meld('Alle foto’s van deze drop hebben nu deze stijl.'); return; }
    const g = b.closest('[data-kies]'); if (!g) return;
    const d = van(b), id = b.dataset.id, aan = b.getAttribute('aria-pressed') !== 'true';
    if (g.dataset.kies === 'logo') { d.logo = aan ? id : null; $$('button', g).forEach(q => q.setAttribute('aria-pressed', q.dataset.id === d.logo)); }
    else { d.ontwerpen = aan ? [...d.ontwerpen, id] : d.ontwerpen.filter(q => q !== id); b.setAttribute('aria-pressed', aan); }
    stuur(d);
  };
  e.onchange = async ev => {
    const i = ev.target, s = i.closest('[data-drop]'); if (!s) return; const d = van(i);
    if (i.dataset.v) { d[i.dataset.v] = i.value.trim(); if (i.dataset.v === 'datum') { $('.drop-nog', s).textContent = nog(d); $('.drop-stappen', s).innerHTML = stappen(d); } }
    else if (i.dataset.stap) { const n = +i.dataset.stap; d.klaar = i.checked ? [...d.klaar, n] : d.klaar.filter(q => q !== n); }
    else return;
    stuur(d);
  };
  return { sluit() { e.onchange = null; } };
}
