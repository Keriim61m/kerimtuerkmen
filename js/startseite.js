/* ==========================================================
   startseite.js – nur für index.html
   1 Begrüssung   2 IT-Alltag-Tabs
   ========================================================== */
(() => {
const { $, $$, ruhig, tabs, neigen, haken, ms } = window.KT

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

/* ---------- 2 IT-Alltag: Berufspraxis oder eigene Projekte ---------- */
const pfeil = '<svg class="pfeil" viewBox="0 0 16 16" aria-hidden="true"><g><path class="schaft" d="M3 8h8"/><path class="arm oben" d="M7 4l4 4"/><path class="arm unten" d="M7 12l4-4"/></g></svg>'
const gruppen = [
  [['kenntnisse.html#skill0', 'node4.webp', 'Service Desk', 'Störungen aufnehmen, Ursachen eingrenzen und Leute bis zur Lösung begleiten.'],
   ['projekte.html#rollout', 'node0.webp', 'Windows-11-Rollout', 'Geräte umgestellt und Mitarbeitende direkt am Arbeitsplatz unterstützt.'],
   ['projekte.html#schulung', 'node2.webp', 'IT-Schulungen', 'IT-Grundlagen für Mitarbeitende bei Brack.Alltron, erklärt am Arbeitsalltag.']],
  [['projekte.html#projekt0', 'node1.webp', 'Familien-NAS', 'Eine gemeinsame Ablage für die Familie, in Windows als Netzlaufwerk eingebunden.'],
   ['zuhause.html', 'haus-base.webp', 'Smart Home', 'Apple Home und Home Assistant, die zusammen funktionieren sollen.'],
   ['projekte.html#projekt2', 'router.svg', 'Heimnetz', 'LAN für feste Geräte und stabiles WLAN bis ins letzte Zimmer.']]]
const raster = $('#alltag-karten')
function karten(i) {
  raster.innerHTML = gruppen[i].map(([href, bild, titel, text], k) =>
    `<a class="karte" href="${href}" style="--i:${k}"><figure><img src="img/${bild}" alt=""></figure><div class="text"><h3>${titel}</h3><p>${text}</p><span class="ansehen">Ansehen${pfeil}</span></div></a>`).join('')
  $$('.karte', raster).forEach(k => neigen(k))
}
if (raster) {
  tabs($('#alltag-tabs'), i => {
    raster.classList.add('wechselt')
    setTimeout(() => { karten(i); requestAnimationFrame(() => raster.classList.remove('wechselt')) }, ruhig.matches ? 0 : ms('--duration-quick', 150))
  })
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
