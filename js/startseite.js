/* ==========================================================
   startseite.js – nur für index.html
   1 Begrüssung   2 Was ich mache
   ========================================================== */
(() => {
const { $, $$, ruhig, tabs, ms } = window.KT

/* ---------- 1 Begrüssung wechselt die Sprache (transitions.dev 04) ---------- */
const hallo = $('#hallo')
const worte = ['Grüezi', 'Hallo', 'Hello', 'Merhaba', 'Salut', 'Ciao']
let w = 0
if (hallo && !ruhig.matches) setInterval(() => {
  hallo.classList.add('raus')
  setTimeout(() => {
    hallo.textContent = worte[++w % worte.length]
    hallo.classList.remove('raus'); hallo.classList.add('rein'); void hallo.offsetWidth; hallo.classList.remove('rein')
  }, ms('--duration-quick', 150))
}, 2800)

/* ---------- 2 Was ich mache: Berufspraxis oder eigene Projekte ---------- */
const ticket = (n, t) => `<span style="--n:${n}"><i></i>${t}<em><b>Neu</b><b>Gelöst</b></em></span>`
const knoten = (x, y, b, t) => `<rect x="${x - b / 2}" y="${y - 15}" width="${b}" height="30" rx="10"/><text x="${x}" y="${y + 5}">${t}</text>`
const bahnen = ['M130 90L48 34', 'M130 90L212 34', 'M130 90L48 150', 'M130 90L212 150']
const gruppen = [
  [['f-desk', 'kenntnisse.html#skill0', 'Service Desk', 'Störungen aufnehmen, Ursachen eingrenzen und Leute bis zur Lösung begleiten.',
    `<span class="f-szene s-tickets">${ticket(0, 'Drucker druckt nicht')}${ticket(1, 'Postfach fehlt')}${ticket(2, 'Monitor bleibt schwarz')}</span>`],
   ['f-win', 'projekte.html#rollout', 'Windows-11-Rollout', 'Geräte umgestellt und Mitarbeitende direkt am Arbeitsplatz unterstützt.',
    `<span class="f-szene s-geraete">${[...Array(9)].map((_, n) => `<i style="--n:${n}"></i>`).join('')}</span>`],
   ['f-schule', 'projekte.html#schulung', 'IT-Schulungen', 'IT-Grundlagen für Mitarbeitende, erklärt am Arbeitsalltag.',
    '<span class="f-szene s-tasten"><span><kbd>Win</kbd>+<kbd>P</kbd></span><small>Anzeige umschalten</small></span>']],
  [['f-haus', 'projekte.html#smarthome', 'Smart Home', 'Apple Home und Home Assistant, die zusammen funktionieren sollen.',
    '<span class="f-szene s-haus"><img src="img/haus-abend.webp" width="1280" height="803" alt=""></span>'],
   ['f-nas', 'projekte.html#projekt0', 'Familien-NAS', 'Eine gemeinsame Ablage für die Familie, in Windows als Netzlaufwerk eingebunden.',
    '<span class="f-szene s-laufwerk"><b>Netzlaufwerk Familie</b><span><i></i>Gemeinsame Dokumente</span><span><i></i>Private Ordner</span></span>'],
   ['f-netz', 'projekte.html#projekt2', 'Heimnetz', 'LAN für feste Geräte und stabiles WLAN bis ins letzte Zimmer.',
    `<span class="f-szene s-netz"><svg viewBox="0 0 260 184">${bahnen.map((d, n) => `<path class="bahn" d="${d}"/><path class="puls" pathLength="100" style="animation-delay:${-n * .65}s" d="${d}"/>`).join('')}${knoten(130, 90, 70, 'Router')}${knoten(48, 34, 54, 'NAS')}${knoten(208, 34, 78, 'Apple TV')}${knoten(48, 150, 40, 'PC')}${knoten(208, 150, 70, 'iPhone')}</svg></span>`]]]
const raster = $('#alltag-karten')
function karten(i) {
  raster.innerHTML = gruppen[i].map(([art, href, titel, text, szene], k) =>
    `<a class="feld ${art}" href="${href}" style="--i:${k}"><span aria-hidden="true">${szene}</span><span class="f-pfeil" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></svg></span><span class="f-text"><h3>${titel}</h3><p>${text}</p></span></a>`).join('')
}
if (raster) {
  karten(0)
  const kopf = $('#alltag-tabs'), satz = $('#alltag-satz')
  const saetze = ['Ich löse IT-Probleme und helfe Leuten weiter.', 'Meine eigenen Projekte: Smart Home, NAS und Heimnetz.']
  let lauf = 0
  const stopp = () => kopf.classList.remove('laeuft')
  const leiste = tabs(kopf, i => {
    stopp(); clearTimeout(lauf)
    raster.style.setProperty('--richtung', i ? 1 : -1); raster.style.minHeight = raster.offsetHeight + 'px'; raster.classList.add('wechselt')
    lauf = setTimeout(() => { raster.classList.remove('wechselt'); karten(i); satz.textContent = saetze[i]; raster.style.minHeight = '' }, ruhig.matches ? 0 : 340)
  })
  // Einmal von selbst zu den eigenen Projekten wechseln, damit niemand sie verpasst.
  // Wer vorher tippt, klickt oder mit der Maus auf den Karten ist, wird nicht gestört.
  if (!ruhig.matches) {
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); kopf.classList.add('laeuft') } }, { threshold: .45 }).observe(raster)
    kopf.addEventListener('animationend', e => { if (e.animationName === 'fuellen' && kopf.classList.contains('laeuft')) leiste.waehlen($$('.tab', kopf)[1]) })
    for (const art of ['pointerdown', 'pointerenter', 'focusin']) raster.addEventListener(art, stopp, { once: true })
    kopf.addEventListener('keydown', stopp, { once: true })
  }
}

/* ---------- 3 Trailer zum 3D-Plan: ein Tag im Zeitraffer ---------- */
const trailer = $('#trailer')
if (trailer) {
  const uhr = $('.t-uhr', trailer)
  const TAG = [['18:30', 'abend', ['L1', 'L3', 'L4']], ['20:15', 'nacht', ['L2', 'tv']], ['23:00', 'nacht', ['L5']], ['06:45', 'morgen', ['L5', 'L3']], ['14:00', 'tag', []]]
  const min = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
  let nr = 0, takt = 0
  function stelle(text) { // Uhr läuft im Zeitraffer weiter, auch über Mitternacht
    const von = min(uhr.textContent), weg = (min(text) - von + 1440) % 1440, s = performance.now()
    const f = n => { const t = Math.min(1, (n - s) / 1300), m = Math.round(von + weg * (1 - (1 - t) ** 3)) % 1440; uhr.textContent = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); if (t < 1) requestAnimationFrame(f) }
    requestAnimationFrame(f)
  }
  function szene(i) {
    const [zeit, himmel, an] = TAG[i]
    trailer.dataset.zeit = himmel; if (uhr.textContent !== zeit) stelle(zeit)
    $$('.schicht', trailer).forEach(b => { const ja = an.includes(b.dataset.schicht); setTimeout(() => b.classList.toggle('an', ja), ja ? 350 + an.indexOf(b.dataset.schicht) * 380 : 0) })
  }
  szene(0)
  new IntersectionObserver(e => {
    clearInterval(takt)
    if (e[e.length - 1].isIntersecting && !ruhig.matches) takt = setInterval(() => szene(nr = (nr + 1) % TAG.length), 3800)
  }, { threshold: .2 }).observe(trailer)
}

/* ---------- 4 Support-Gespräch: Problem antippen, Kerim antwortet ---------- */
const hilfe = $('#hilfe')
if (hilfe) {
  const FAELLE = [
    ['Mein WLAN ist so langsam!', 'Nur bei dir oder bei allen? Nur bei dir schaue ich mir das Gerät an, bei allen den Router.'],
    ['Der Drucker druckt einfach nicht.', 'Der Klassiker. Zuerst schaue ich in die Warteschlange, oft hängt dort ein alter Auftrag. Danach prüfe ich Verbindung und Treiber.'],
    ['Ich habe mein Passwort vergessen …', 'Kein Stress. Ich prüfe kurz, ob du es wirklich bist, und setze es zurück. Das neue wählst nur du.'],
    ['Mein Laptop ist mega langsam.', 'Ehrliche Frage: Wann hast du ihn zuletzt neu gestartet? Wenn das nicht hilft, schaue ich, was im Hintergrund alles läuft.']]
  const frage = $('.h-frage', hilfe), antwort = $('.h-antwort p', hilfe), knoepfe = $$('.h-wahl button', hilfe)
  const neu = el => { el.classList.remove('neu'); void el.offsetWidth; el.classList.add('neu') }
  let warten = 0
  knoepfe.forEach((b, i) => b.addEventListener('click', () => {
    clearTimeout(warten)
    knoepfe.forEach(k => k.setAttribute('aria-pressed', k === b))
    frage.textContent = FAELLE[i][0]; neu(frage)
    antwort.innerHTML = '<span class="h-tippt" aria-hidden="true"><i></i><i></i><i></i></span>'
    warten = setTimeout(() => { antwort.textContent = FAELLE[i][1]; neu(antwort) }, ruhig.matches ? 0 : 950)
  }))
}

})()
