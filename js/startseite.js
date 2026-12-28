/* ==========================================================
   startseite.js – nur für index.html
   Vorschau des 3D-Plans und die Antworten auf «Wo klemmt es gerade?»
   ========================================================== */
(() => {
const { $, $$, ruhig } = window.KT

/* ---------- Vorschau zum 3D-Plan: ein Tag im Zeitraffer ---------- */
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

/* ---------- Wo klemmt es: Problem antippen, Kerim antwortet ---------- */
const hilfe = $('#hilfe')
if (hilfe) {
  const ANTWORTEN = [
    'Nur bei dir oder bei allen? Nur bei dir schaue ich mir das Gerät an, bei allen den Router.',
    'Der Klassiker. Zuerst schaue ich in die Warteschlange, oft hängt dort ein alter Auftrag. Danach prüfe ich Verbindung und Treiber.',
    'Kein Stress. Ich prüfe kurz, ob du es wirklich bist, und setze es zurück. Das neue wählst nur du.',
    'Ehrliche Frage: Wann hast du ihn zuletzt neu gestartet? Wenn das nicht hilft, schaue ich, was im Hintergrund alles läuft.']
  const antwort = $('.h-antwort', hilfe), knoepfe = $$('.h-wahl button', hilfe)
  knoepfe.forEach((b, i) => b.addEventListener('click', () => {
    knoepfe.forEach(k => k.setAttribute('aria-pressed', k === b)); antwort.textContent = ANTWORTEN[i]
  }))
}
})()
