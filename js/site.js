/* ==========================================================
   site.js – läuft auf jeder Seite
   1 Hell/Dunkel   2 Einblenden   3 Tabs   4 Karten neigen
   5 Rundgang   6 Kopieren   7 Häkchen
   Andere Skripte nutzen window.KT
   ========================================================== */
(() => {
const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const ruhig = matchMedia('(prefers-reduced-motion: reduce)')
const fein = matchMedia('(hover: hover) and (pointer: fine)')
const ms = (name, standard) => { const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)); return Number.isNaN(v) ? standard : v }
const speicher = {
  lesen(k) { try { return localStorage.getItem(k) } catch { return null } },
  schreiben(k, v) { try { localStorage.setItem(k, v) } catch {} }
}
// iOS braucht einen Touch-Listener, damit :active greift (transitions.dev 39)
document.addEventListener('touchstart', () => {}, { passive: true })

/* ---------- 1 Hell/Dunkel ---------- */
// Ohne eigene Wahl gilt die Einstellung von Gerät oder Browser, auch wenn sie sich später ändert.
// Der Knopf setzt eine eigene Wahl. Entspricht sie wieder dem Gerät, folgt die Seite wieder dem Gerät.
{
  const geraet = matchMedia('(prefers-color-scheme: dark)'), html = document.documentElement
  const zeige = dunkel => {
    html.classList.toggle('dark', dunkel); $('#thema')?.setAttribute('aria-pressed', dunkel)
    $('meta[name=theme-color]')?.setAttribute('content', dunkel ? '#0b0d14' : '#f3f4f7')
  }
  $('#thema')?.addEventListener('click', () => {
    const dunkel = !html.classList.contains('dark'); zeige(dunkel)
    if (dunkel === geraet.matches) { try { localStorage.removeItem('kt.dark') } catch {} } else speicher.schreiben('kt.dark', dunkel ? '1' : '0')
  })
  geraet.addEventListener('change', () => { if (speicher.lesen('kt.dark') === null) zeige(geraet.matches) })
  addEventListener('pageshow', e => { if (e.persisted) { const w = speicher.lesen('kt.dark'); zeige(w === null ? geraet.matches : w === '1') } })
  zeige(html.classList.contains('dark'))
}

/* ---------- Der 3D-Plan wächst aus dem angetippten Bild in die nächste Seite ---------- */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="zuhause.html"]'); if (!a || a.hash) return
  const bild = a.closest('#smarthome') ? $('.p-haus') : $('#trailer')
  if (bild) bild.style.viewTransitionName = 'haus'
})
addEventListener('pageshow', () => $$('.p-haus,#trailer').forEach(b => { b.style.viewTransitionName = '' }))

/* ---------- Aufklappen: Feld wächst, Pfeil klappt mit ---------- */
$$('.klapp > button').forEach(b => b.addEventListener('click', () => {
  const auf = b.getAttribute('aria-expanded') !== 'true'
  b.setAttribute('aria-expanded', auf); b.nextElementSibling.inert = !auf
}))
$$('.klapp-feld').forEach(f => { f.inert = true })

/* ---------- Foto auf der Kontaktseite: Punkte blinken, dann erscheint das Bild ---------- */
{
  const foto = $('.k-foto'), bild = $('img', foto || undefined)
  if (foto && bild && !ruhig.matches) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.setAttribute('aria-hidden', 'true'); foto.append(c)
    const w = foto.offsetWidth, h = foto.offsetHeight, d = Math.min(2, devicePixelRatio || 1), n = Math.max(18, Math.round(w / 13)), s = w / n, m = Math.ceil(h / s)
    c.width = w * d; c.height = h * d; x.scale(d, d)
    const grund = getComputedStyle(document.documentElement), flaeche = grund.getPropertyValue('--mut'), punkt = grund.getPropertyValue('--accent')
    const zellen = [...Array(n * m)].map((_, i) => ({ i, takt: Math.random() * 6.300, tempo: 5 + Math.random() * 7, weg: Math.random() * .55 + Math.hypot(i % n - n / 2, Math.floor(i / n) - m / 2) / n * .5 }))
    let start = 0, fertigAb = Infinity
    const male = jetzt => {
      start ||= jetzt; const t = (jetzt - start) / 1000
      if (fertigAb === Infinity && t > .75 && bild.complete) fertigAb = t // erst aufdecken, wenn das Foto geladen ist
      const p = (t - fertigAb) / .8; x.clearRect(0, 0, w, h)
      for (const z of zellen) {
        if (p > z.weg) continue
        const px = z.i % n * s, py = Math.floor(z.i / n) * s
        x.globalAlpha = 1; x.fillStyle = flaeche; x.fillRect(px, py, s + .6, s + .6)
        x.globalAlpha = .12 + .6 * Math.max(0, Math.sin(t * z.tempo + z.takt)) ** 2; x.fillStyle = punkt
        x.beginPath(); x.arc(px + s / 2, py + s / 2, s * .16, 0, 7); x.fill()
      }
      if (p < 1.200) requestAnimationFrame(male); else c.remove()
    }
    requestAnimationFrame(male); setTimeout(() => c.remove(), 6000)
  }
}

/* ---------- 2 Einblenden beim Scrollen ---------- */
const beobachter = new IntersectionObserver(eintraege => eintraege.forEach(e => {
  if (!e.isIntersecting) return
  e.target.classList.add('is-shown'); beobachter.unobserve(e.target)
}), { rootMargin: '0px 0px -8% 0px' })
function einblenden(wurzel = document) {
  $$('[data-reveal]:not(.is-shown)', wurzel).forEach(el => {
    if (el.style.getPropertyValue('--i') === '') {
      const geschwister = [...el.parentElement.children].filter(k => k.hasAttribute('data-reveal'))
      el.style.setProperty('--i', Math.max(0, geschwister.indexOf(el)))
    }
    beobachter.observe(el)
  })
}

/* ---------- 3 Tabs mit gleitender Markierung (transitions.dev 16) ---------- */
function tabs(leiste, beiWechsel) {
  const pille = leiste.querySelector('.tabs-pille')
  const knoepfe = $$('[role=tab],[aria-pressed]', leiste).filter(k => k !== pille)
  const attr = knoepfe[0]?.hasAttribute('aria-selected') ? 'aria-selected' : 'aria-pressed'
  function setzen(knopf, animiert) {
    const cs = getComputedStyle(pille)
    const stil = { transform: `translate(${knopf.offsetLeft - parseFloat(cs.left)}px,${knopf.offsetTop - parseFloat(cs.top)}px)`,
      width: knopf.offsetWidth + 'px', height: knopf.offsetHeight + 'px' }
    if (!animiert) {
      const vorher = pille.style.transition
      pille.style.transition = 'none'; Object.assign(pille.style, stil); void pille.offsetWidth; pille.style.transition = vorher
    } else {
      const cs1 = new DOMMatrix(cs.transform), von = { x: cs1.e, y: cs1.f, w: pille.offsetWidth, h: pille.offsetHeight }
      Object.assign(pille.style, stil)
      // Dehnen und Federn nur bei gefüllter Markierung, nicht bei der Linie der Startseite
      if (von.w && cs.backgroundImage + cs.backgroundColor !== 'nonergba(0, 0, 0, 0)') { const m = new DOMMatrix(stil.transform); UE.quetsch(pille, von, { x: m.e, y: m.f, w: knopf.offsetWidth, h: knopf.offsetHeight }) }
    }
  }
  const aktiv = () => knoepfe.find(k => k.getAttribute(attr) === 'true') || knoepfe[0]
  function waehlen(knopf, animiert = true) {
    knoepfe.forEach(k => k.setAttribute(attr, k === knopf))
    setzen(knopf, animiert)
    beiWechsel?.(knoepfe.indexOf(knopf), knopf)
  }
  knoepfe.forEach(k => k.addEventListener('click', () => waehlen(k)))
  // Pfeiltasten bei echten Tablisten
  leiste.addEventListener('keydown', e => {
    if (attr !== 'aria-selected' || !/Arrow(Left|Right)/.test(e.key)) return
    const i = knoepfe.indexOf(aktiv()), n = knoepfe[(i + (e.key === 'ArrowRight' ? 1 : -1) + knoepfe.length) % knoepfe.length]
    n.focus(); waehlen(n)
  })
  requestAnimationFrame(() => setzen(aktiv(), false))
  addEventListener('resize', () => setzen(aktiv(), false))
  document.fonts?.ready.then(() => setzen(aktiv(), false))
  return { waehlen, neu: () => setzen(aktiv(), false) }
}

/* ---------- 4 Karten neigen sich zur Maus (transitions.dev 19) ---------- */
function neigen(karte, max = 8) {
  if (!fein.matches) return
  if (!karte.querySelector('.glanz')) karte.insertAdjacentHTML('beforeend', '<span class="glanz" aria-hidden="true"></span>')
  karte.addEventListener('pointermove', e => {
    if (ruhig.matches) return
    const r = karte.getBoundingClientRect()
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    karte.classList.add('neigt')
    karte.style.setProperty('--ry', ((px - .5) * max).toFixed(2) + 'deg')
    karte.style.setProperty('--rx', ((.5 - py) * max).toFixed(2) + 'deg')
    karte.style.setProperty('--gx', (px * 100).toFixed(1) + '%')
    karte.style.setProperty('--gy', (py * 100).toFixed(1) + '%')
  })
  karte.addEventListener('pointerleave', () => {
    karte.classList.remove('neigt'); karte.style.setProperty('--rx', '0deg'); karte.style.setProperty('--ry', '0deg')
  })
}

/* ---------- 5 Rundgang: zählt nur Seiten, die wirklich besucht wurden ---------- */
const SEITEN = ['start', 'projekte', 'kenntnisse', 'werdegang', 'kontakt']
const NAMEN = { start: 'Startseite', projekte: 'Projekte', kenntnisse: 'Kenntnisse', werdegang: 'Werdegang', kontakt: 'Kontakt' }
const LINKS = { start: 'index.html', projekte: 'projekte.html', kenntnisse: 'kenntnisse.html', werdegang: 'werdegang.html', kontakt: 'kontakt.html' }
const hier = document.body.dataset.seite
const sitzung = { lesen(k) { try { return sessionStorage.getItem(k) } catch { return null } }, schreiben(k, v) { try { sessionStorage.setItem(k, v) } catch {} } }
/* Jeder neue Besuch beginnt bei null. Neu ist ein Besuch, wenn man die Adresse öffnet,
   von einer anderen Website kommt oder länger als 30 Minuten weg war. */
const PAUSE = 30 * 60 * 1000
try { localStorage.removeItem('kt.rundgang'); localStorage.removeItem('kt.gefeiert') } catch {} // alte, dauerhafte Speicherung
const zuLange = () => Date.now() - (+sitzung.lesen('kt.zeit') || 0) > PAUSE
const melde = () => sitzung.schreiben('kt.zeit', Date.now())
const vergessen = () => ['kt.rundgang', 'kt.gefeiert', 'kt.insel'].forEach(k => sitzung.schreiben(k, ''))
{
  const art = performance.getEntriesByType?.('navigation')[0]?.type || 'navigate'
  const vonHier = sitzung.lesen('kt.intern') === '1' || document.referrer.startsWith(location.origin + '/')
  if (zuLange() || (art === 'navigate' && !vonHier)) vergessen()
  sitzung.schreiben('kt.intern', ''); melde()
}
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]')
  if (e.target.closest?.('#sprache') || (a && a.origin === location.origin)) sitzung.schreiben('kt.intern', '1')
}, true)
/* ---------- Kleiner Hinweis auf Helligkeit und Sprache: ein einziges Mal, stört nicht, geht von selbst weg ---------- */
{
  const dauerhaft = k => { try { return localStorage.getItem(k) } catch { return '1' } } // ohne Speicher lieber gar nicht zeigen
  const thema = $('#thema'), sprache = $('#sprache'), kopf = $('.kopfzeile')
  const bekannt = () => ['kt.hinweis', 'kt.dark', 'kt.sprache'].some(k => dauerhaft(k) !== null)
  const merke = () => { try { localStorage.setItem('kt.hinweis', '1') } catch {} }
  let kasten = null, uhr = 0
  const weg = () => {
    clearTimeout(uhr); if (!kasten) return
    const k = kasten; kasten = null; k.classList.remove('da'); kopf.classList.remove('zeigt-knoepfe')
    removeEventListener('keydown', taste); setTimeout(() => k.remove(), 360)
  }
  const taste = e => { if (e.key === 'Escape') weg() }
  const warten = ms => { clearTimeout(uhr); uhr = setTimeout(weg, ms) }
  const zeigen = () => {
    if (bekannt()) return
    // Nicht dazwischenfunken: verdeckter Tab, Eingabe, offenes Fenster oder Popup
    if (document.hidden || document.activeElement?.matches('input,textarea') || $('.belohnung') || $('.app-fenster:not([hidden])')) { uhr = setTimeout(zeigen, 3000); return }
    merke()
    const dunkel = document.documentElement.classList.contains('dark'), fremd = !window.KT_t && !/^de/i.test(navigator.language || 'de')
    const [frage, wo] = fremd ? [`Prefer English or ${dunkel ? 'light' : 'dark'} mode?`, 'Switch up here'] : [`Lieber ${dunkel ? 'hell' : 'dunkel'} oder auf Englisch?`, 'Hier oben umschalten']
    kasten = document.createElement('div'); kasten.className = 'knopf-tipp'; kasten.setAttribute('role', 'status'); if (fremd) kasten.lang = 'en'
    kasten.innerHTML = `<p><b>${frage}</b><span>${wo}</span></p><button type="button" aria-label="${fremd ? 'Close hint' : 'Hinweis schliessen'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>`
    kopf.append(kasten)
    // Pfeil zeigt genau zwischen die beiden Knöpfe, der Kasten bleibt im Bild
    const a = sprache.getBoundingClientRect(), b = thema.getBoundingClientRect(), mitte = (a.left + b.right) / 2, br = kasten.offsetWidth
    const links = Math.max(12, Math.min(mitte - br / 2, document.documentElement.clientWidth - br - 12))
    kasten.style.left = links + 'px'; kasten.style.setProperty('--pfeil', mitte - links + 'px')
    void kasten.offsetWidth; kasten.classList.add('da'); kopf.classList.add('zeigt-knoepfe')
    addEventListener('keydown', taste)
    $('button', kasten).addEventListener('click', weg)
    kasten.addEventListener('pointerenter', () => clearTimeout(uhr)); kasten.addEventListener('pointerleave', () => warten(2500))
    kasten.addEventListener('focusin', () => clearTimeout(uhr)); kasten.addEventListener('focusout', () => warten(2500))
    warten(7000)
  }
  if (thema && sprache && kopf) {
    for (const k of [thema, sprache]) k.addEventListener('click', () => { merke(); weg() }) // schon gefunden
    addEventListener('resize', weg)
    if (!bekannt()) uhr = setTimeout(zeigen, 4000)
  }
}
let gesehen = new Set((sitzung.lesen('kt.rundgang') || '').split(',').filter(s => SEITEN.includes(s)))
const insel = $('#insel')
let inselAus = sitzung.lesen('kt.insel') === 'zu', feierZeigen = false, fussSichtbar = false, planSichtbar = false
function rundgang() {
  const vorher = gesehen.size
  if (SEITEN.includes(hier)) gesehen.add(hier) // Unterseiten wie der 3D-Plan zählen nicht
  sitzung.schreiben('kt.rundgang', [...gesehen].join(','))
  const anzahl = gesehen.size, alles = anzahl === SEITEN.length
  $('.fortschritt span')?.style.setProperty('--wert', anzahl / SEITEN.length)
  $('.fortschritt')?.setAttribute('aria-valuenow', anzahl)
  const naechste = SEITEN.find(s => !gesehen.has(s))
  // Block in der Fusszeile
  const box = $('.rundgang')
  if (box) {
    $$('.schritte-rg a', box).forEach(a => a.classList.toggle('gesehen', gesehen.has(a.dataset.seite)))
    const zahl = $('#rg-zahl', box)
    if (vorher && vorher < anzahl) { // zählt sichtbar weiter, sobald man unten ankommt
      zahl.textContent = vorher
      new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); setTimeout(() => UE.rolle(zahl, anzahl), 350) } }, { threshold: 1 }).observe(zahl)
    } else zahl.textContent = anzahl
    if (naechste) { $('.naechste', box).href = LINKS[naechste]; $('.naechste span', box).textContent = 'Weiter zu ' + NAMEN[naechste] }
    box.classList.toggle('alles', alles)
    $('#rg-text', box).textContent = alles ? 'Du hast alle fünf Seiten gesehen. Danke fürs Reinschauen!' : 'Jede Seite, die du öffnest, wird hier abgehakt.'
    if (alles) haken($('.fertig .haken', box))
  }
  // Schwebende Leiste
  if (insel) {
    insel.style.setProperty('--rw', anzahl / SEITEN.length * 100)
    $('.insel-zahl', insel).textContent = `${anzahl} von ${SEITEN.length}`
    if (naechste) { $('.insel-weiter', insel).href = LINKS[naechste]; $('.insel-weiter span', insel).textContent = 'Weiter zu ' + NAMEN[naechste] }
    insel.classList.toggle('alles', alles)
  }
  // Abschluss feiern, einmal pro Besuch
  if (alles && sitzung.lesen('kt.gefeiert') !== '1') {
    sitzung.schreiben('kt.gefeiert', '1')
    // Bilder zuerst laden, damit die Lampen wirklich nacheinander angehen
    Promise.race([Promise.all([0, 1, 2, 3, 4, 5].map(n => { const b = new Image(); b.src = `img/haus-klein-${n}.webp`; return b.decode().catch(() => {}) })), new Promise(r => setTimeout(r, 2500))]).then(() => setTimeout(belohnung, 600))
  }
  inselPruefen()
}
function inselPruefen() {
  if (!insel) return
  const alles = gesehen.size === SEITEN.length
  const zeigen = feierZeigen || (!alles && !inselAus && !fussSichtbar && !planSichtbar && scrollY > innerHeight * .45)
  insel.hidden = !zeigen
}
addEventListener('scroll', inselPruefen, { passive: true })
if ($('.rundgang')) new IntersectionObserver(e => { fussSichtbar = e[0].isIntersecting; inselPruefen() }).observe($('.rundgang'))
for (const el of $$('#haus')) new IntersectionObserver(e => { planSichtbar = e[0].isIntersecting; inselPruefen() }).observe(el)
const kopfMessen = () => document.documentElement.style.setProperty('--kopfhoehe', ($('.kopfzeile')?.offsetHeight || 68) + 'px')
kopfMessen(); addEventListener('resize', kopfMessen)
$('.insel-zu')?.addEventListener('click', () => { inselAus = true; feierZeigen = false; sitzung.schreiben('kt.insel', 'zu'); inselPruefen() })
// Tab blieb offen und wird nach langer Pause wieder angeschaut (häufig auf dem Handy)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return melde()
  if (zuLange()) { vergessen(); gesehen = new Set(); inselAus = false; rundgang() }
  melde()
})

/* ---------- Belohnung: kurzes Fenster nach der fünften Seite ---------- */
function belohnung() {
  const mail = hier === 'kontakt', vorher = document.activeElement
  const box = document.createElement('div'); box.className = 'belohnung'
  // Kleines Haus aus dem 3D-Plan: für jede besuchte Seite geht eine Lampe an, der Ring zählt mit
  const haus = [0, 1, 2, 3, 4, 5].map(n => `<img${n ? ` class="b-lampe" style="--n:${n - 1}"` : ''} src="img/haus-klein-${n}.webp" width="720" height="452" alt="">`).join('')
  const sterne = [[8, 22], [17, 58], [26, 12], [41, 7], [60, 14], [74, 8], [84, 34], [93, 16], [91, 62], [6, 78]]
  box.innerHTML = `<div class="b-karte" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="b-titel" aria-describedby="b-text">
    <div class="b-nacht" aria-hidden="true">${sterne.map(([x, y], i) => `<i style="left:${x}%;top:${y}%;--n:${i}"></i>`).join('')}<b class="b-schnuppe"></b></div>
    <div class="b-haus" aria-hidden="true"><div>${haus}</div></div>
    <svg class="b-ring" viewBox="0 0 120 120" aria-hidden="true"><circle class="b-grund" cx="60" cy="60" r="60"/><circle class="b-spur" cx="60" cy="60" r="46"/>${SEITEN.map((_, i) => `<circle class="b-teil" style="--n:${i}" cx="60" cy="60" r="46" pathLength="100" transform="rotate(${-90 + i * 72} 60 60)"/>`).join('')}<circle class="b-voll" cx="60" cy="60" r="51"/><circle class="b-loch" cx="60" cy="60" r="41"/><path class="b-haken" pathLength="100" d="M40 62l14 14 27-30"/></svg>
    <h2 id="b-titel">Alle Lichter an!</h2><p id="b-text">Du hast alle fünf Seiten besucht. Danke, dass du da warst.</p>
    <div class="aktionen"><a class="btn btn--haupt btn--klein" href="${mail ? 'mailto:kerimtuerkmen@hotmail.com' : 'kontakt.html'}">${mail ? 'E-Mail schreiben' : 'Kontakt aufnehmen'}</a><button type="button" class="btn btn--klein">Weiter stöbern</button></div></div>`
  document.body.append(box); void box.offsetWidth; box.classList.add('da')
  const karte = $('.b-karte', box), zu = $('button', box), fokus = [$('a', box), zu]
  let uhr = 0
  const funken = setTimeout(() => konfetti($('.b-haus', box)), 2150) // erst wenn alle Lampen brennen
  const schliessen = () => {
    clearTimeout(uhr); clearTimeout(funken); removeEventListener('keydown', taste); box.classList.remove('da')
    if (box.contains(document.activeElement)) vorher?.focus?.({ preventScroll: true })
    setTimeout(() => box.remove(), 320)
  }
  const starten = () => { clearTimeout(uhr); uhr = setTimeout(schliessen, 10000) } // schliesst sich von selbst
  const taste = e => {
    clearTimeout(uhr)
    if (e.key === 'Escape') schliessen()
    if (e.key === 'Tab') { e.preventDefault(); fokus[document.activeElement === fokus[0] ? 1 : 0].focus() }
  }
  addEventListener('keydown', taste)
  zu.addEventListener('click', schliessen); fokus[0].addEventListener('click', schliessen)
  box.addEventListener('click', e => { if (e.target === box) schliessen() })
  karte.addEventListener('pointerenter', () => clearTimeout(uhr)); karte.addEventListener('pointerleave', starten)
  karte.focus({ preventScroll: true }); starten()
}

/* ---------- Konfetti: 8 Sekunden, dann verblasst es ---------- */
function konfetti(quelle) { // Sterne und Funken steigen aus dem Haus auf
  if (ruhig.matches) return
  const leinwand = document.createElement('canvas'); leinwand.className = 'konfetti'; leinwand.setAttribute('aria-hidden', 'true')
  document.body.append(leinwand)
  const ctx = leinwand.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1)
  const groesse = () => { leinwand.width = innerWidth * dpr; leinwand.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
  groesse(); addEventListener('resize', groesse)
  const farben = ['#ffd27a', '#ffe9b8', '#ff9f5a', '#8f7bff', '#7edfff', '#ffffff']
  const stern = new Path2D('M0-1Q.16-.16 1 0Q.16.16 0 1Q-.16.16-1 0Q-.16-.16 0-1Z')
  const teile = []
  function salve(anzahl, x, y, winkel, streuung, tempo) {
    for (let i = 0; i < anzahl; i++) {
      const w = winkel + (Math.random() - .5) * streuung, v = tempo * (.55 + Math.random() * .6)
      teile.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, g: .2 + Math.random() * .08, dreh: Math.random() * 6, dv: (Math.random() - .5) * .3,
        wackel: Math.random() * 6, b: 7 + Math.random() * 6, h: 4 + Math.random() * 5, rund: Math.random() < .35, farbe: farben[i % farben.length] })
    }
  }
  const r = quelle.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * .45
  salve(44, x, y, -Math.PI / 2, 2.1, 13)
  setTimeout(() => { salve(16, x - r.width * .3, y, -Math.PI * .62, 1, 10); salve(16, x + r.width * .3, y, -Math.PI * .38, 1, 10) }, 260)
  const start = performance.now(); let vorher = start
  function bild(jetzt) {
    const t = jetzt - start, dt = Math.min(2.5, (jetzt - vorher) / 16.7); vorher = jetzt
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    ctx.globalAlpha = t < 2200 ? 1 : Math.max(0, 1 - (t - 2200) / 1600)
    for (const p of teile) {
      p.vx *= .992 ** dt; p.vy = Math.min(p.vy + p.g * dt, 7); p.x += (p.vx + Math.sin(p.wackel += .08 * dt) * .8) * dt; p.y += p.vy * dt; p.dreh += p.dv * dt
      if (p.y > innerHeight + 30) continue
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.dreh); ctx.fillStyle = p.farbe
      if (p.rund) { ctx.beginPath(); ctx.arc(0, 0, p.h / 3, 0, 7); ctx.fill() } else { const k = p.b * (.75 + .35 * Math.sin(p.wackel)); ctx.scale(k, k); ctx.fill(stern) }
      ctx.restore()
    }
    if (t < 3800) requestAnimationFrame(bild); else { removeEventListener('resize', groesse); leinwand.remove() }
  }
  requestAnimationFrame(bild)
}

/* ---------- 6 Kopieren (transitions.dev 53) ---------- */
function kopieren(box) {
  const knopf = $('.kopier-btn', box), tipp = $('.tipp', box), text = $('span', tipp), wert = $('code', box).dataset.wert
  const ctx = document.createElement('canvas').getContext('2d')
  let tauschT, zurueckT, schliessT
  const breite = t => { const cs = getComputedStyle(text); ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; return Math.ceil(ctx.measureText(t).width) + 24 }
  const zeigen = an => tipp.dataset.state = an ? 'open' : 'closed'
  function beschriften(t) {
    tipp.style.setProperty('--tip-w', breite(t) + 'px'); text.classList.add('tausch'); clearTimeout(tauschT)
    tauschT = setTimeout(() => { text.textContent = t; text.classList.remove('tausch') }, ms('--copy-text', 180))
  }
  tipp.style.setProperty('--tip-w', breite(text.textContent) + 'px')
  knopf.addEventListener('pointerenter', () => { clearTimeout(schliessT); zeigen(true) })
  knopf.addEventListener('pointerleave', () => { if (box.dataset.state !== 'kopiert') zeigen(false) })
  knopf.addEventListener('focus', () => zeigen(true)); knopf.addEventListener('blur', () => box.dataset.state !== 'kopiert' && zeigen(false))
  knopf.addEventListener('click', async () => {
    let ok = true
    try { await navigator.clipboard.writeText(wert) } catch { ok = false }
    box.dataset.state = ok ? 'kopiert' : ''; zeigen(true); beschriften(ok ? 'Kopiert' : 'Bitte von Hand kopieren')
    clearTimeout(zurueckT)
    zurueckT = setTimeout(() => {
      box.dataset.state = ''; beschriften('Link kopieren')
      schliessT = setTimeout(() => { if (!knopf.matches(':hover,:focus-visible')) zeigen(false) }, 600)
    }, ms('--copy-revert', 1500))
  })
}

/* ---------- 7 Häkchen abspielen (transitions.dev 10) ---------- */
function haken(el) { if (!el) return; el.dataset.state = 'aus'; void el.offsetWidth; el.dataset.state = 'in' }

/* ---------- Titel in Wörter teilen, damit sie einzeln einblenden ---------- */
function woerter(titel) {
  let n = 0
  const teile = knoten => [...knoten.childNodes].forEach(k => {
    if (k.nodeType === 3) {
      const frag = document.createDocumentFragment()
      k.textContent.split(/(\s+)/).forEach(t => {
        if (!t) return
        if (/^\s+$/.test(t)) frag.append(t)
        else { const s = document.createElement('span'); s.className = 'wort'; s.style.setProperty('--w', n++); s.textContent = t; frag.append(s) }
      })
      k.replaceWith(frag)
    } else if (k.nodeType === 1) teile(k)
  })
  teile(titel); titel.classList.add('woerter')
}
$$('h1[data-reveal],h2[data-reveal]').forEach(woerter)

/* ---------- Menü: Glas-Linse antippen, halten und auf eine andere Seite ziehen ---------- */
{
  const leiste = $('.links')
  if (leiste) {
    const ziele = $$('a', leiste), hierLink = $('a[aria-current]', leiste)
    const linse = document.createElement('span'); linse.className = 'linse'; linse.setAttribute('aria-hidden', 'true'); leiste.append(linse); leiste.classList.add('mit-linse')
    let griff = null, unter = null, sperre = false
    const setze = (x, breite) => { linse.style.width = breite + 'px'; linse.style.transform = `translateX(${x}px)` }
    const auf = a => { if (a) setze(a.offsetLeft, a.offsetWidth) }
    const markiere = a => { unter = a; ziele.forEach(z => z.classList.toggle('unter', z === a)) }
    const ruhe = animiert => {
      if (!animiert) linse.style.transition = 'none'
      markiere(null); auf(hierLink); linse.classList.toggle('da', !!hierLink)
      if (!animiert) { void linse.offsetWidth; linse.style.transition = '' }
    }
    const lage = a => ({ x: a.offsetLeft, y: 0, w: a.offsetWidth, h: linse.offsetHeight })
    // Von der letzten Seite her gleiten, damit das Menü über den Seitenwechsel hinweg weiterläuft
    const woher = ziele.find(a => a.getAttribute('href') === sitzung.lesen('kt.linse'))
    if (hierLink) sitzung.schreiben('kt.linse', hierLink.getAttribute('href'))
    if (woher && hierLink && woher !== hierLink) (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => UE.quetsch(linse, lage(woher), lage(hierLink))))
    ruhe(false); document.fonts?.ready.then(() => { if (!griff) ruhe(false) }); addEventListener('resize', () => ruhe(false))
    addEventListener('pageshow', e => { if (e.persisted) { sperre = false; ruhe(false) } }) // zurück im Browser
    leiste.addEventListener('dragstart', e => e.preventDefault())
    leiste.addEventListener('contextmenu', e => { if (griff) e.preventDefault() })          // langes Drücken auf dem Handy
    leiste.addEventListener('pointerdown', e => {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || sperre) return
      const a = e.target.closest('a'); if (!a) return
      griff = { id: e.pointerId, x0: e.clientX, gezogen: false, start: a, v: e.clientX }
      if (!linse.classList.contains('da')) { linse.style.transition = 'none'; auf(a); void linse.offsetWidth; linse.style.transition = ''; linse.classList.add('da') }
      auf(a); markiere(a); linse.classList.add('gehalten')
    })
    addEventListener('pointermove', e => {
      if (!griff || e.pointerId !== griff.id) return
      if (!griff.gezogen) {
        if (Math.abs(e.clientX - griff.x0) < 6) return
        griff.gezogen = true; leiste.setPointerCapture?.(griff.id); leiste.classList.add('am-ziehen'); linse.classList.add('zieht')
      }
      const r = leiste.getBoundingClientRect(), x = e.clientX - r.left - leiste.clientLeft
      const nah = ziele.reduce((a, b) => Math.abs(b.offsetLeft + b.offsetWidth / 2 - x) < Math.abs(a.offsetLeft + a.offsetWidth / 2 - x) ? b : a)
      const letzte = ziele[ziele.length - 1], b = nah.offsetWidth
      const links = Math.max(ziele[0].offsetLeft, Math.min(letzte.offsetLeft + letzte.offsetWidth - b, x - b / 2))
      const zug = ruhig.matches ? 0 : Math.min(.16, Math.abs(e.clientX - griff.v) / 90), neigung = ruhig.matches ? 0 : Math.max(-14, Math.min(14, (griff.v - e.clientX) * 1.300)); griff.v = e.clientX // dehnt sich beim schnellen Ziehen
      linse.style.width = b + 'px'; linse.style.transform = `translateX(${links}px) scale(${1 + zug},${1 - zug * .6}) skewX(${neigung}deg)` // lehnt sich beim Ziehen in die Kurve
      if (nah !== unter) { markiere(nah); navigator.vibrate?.(8) }
    })
    const ende = (e, abbruch) => {
      if (!griff || e.pointerId !== griff.id) return
      const g = griff, ziel = unter; griff = null
      leiste.classList.remove('am-ziehen'); linse.classList.remove('gehalten', 'zieht')
      if (abbruch) return ruhe(true)
      if (!g.gezogen) { if (e.target.closest?.('a') !== g.start) ruhe(true); return } // normaler Klick: der Link übernimmt
      const stopp = c => { c.preventDefault(); c.stopPropagation() }
      leiste.addEventListener('click', stopp, { capture: true, once: true }); setTimeout(() => leiste.removeEventListener('click', stopp, true), 60)
      if (!ziel || ziel === hierLink) return ruhe(true)
      auf(ziel); sperre = true; sitzung.schreiben('kt.intern', '1')
      setTimeout(() => { location.href = ziel.href }, ruhig.matches ? 0 : 260)
    }
    addEventListener('pointerup', e => ende(e, false)); addEventListener('pointercancel', e => ende(e, true))
  }
}

/* ---------- E-Mail-Adresse kopieren (Kontakt) ---------- */
{
  let zurueck = 0
  $('.mail-kopie')?.addEventListener('click', async e => {
    const b = e.currentTarget, text = $('span', b), feld = b.parentElement
    let ok = true
    try { await navigator.clipboard.writeText(b.dataset.mail) } catch { ok = false; getSelection().selectAllChildren($('a span', feld)) } // dann wenigstens markieren
    clearTimeout(zurueck)
    UE.morph(text, ok ? 'Kopiert' : 'Markiert')
    feld.classList.toggle('kopiert', ok) // Symbol wird zum grünen Häkchen, das Feld bleibt gleich gross
    zurueck = setTimeout(() => { feld.classList.remove('kopiert'); UE.morph(text, 'Kopieren') }, 2400)
  })
}

/* ---------- Immer die neueste Version zeigen ----------
   Browser behalten Seiten bis zu 10 Minuten. Passt die Version nicht zu version.txt, wird einmal neu geladen. */
{
  const meine = $('meta[name=version]')?.content
  if (meine && /^https?:$/.test(location.protocol)) fetch('version.txt?' + Date.now(), { cache: 'no-store' })
    .then(r => r.ok ? r.text() : '').then(neu => {
      neu = neu.trim()
      if (!/^\w{6,12}$/.test(neu) || neu === meine || sitzung.lesen('kt.version') === neu) return
      sitzung.schreiben('kt.version', neu); sitzung.schreiben('kt.intern', '1'); location.reload()
    }).catch(() => {})
}

/* ---------- Start ---------- */
document.documentElement.classList.add('js')
einblenden()
$$('[data-neigen]').forEach(k => neigen(k))
$$('.kopieren').forEach(kopieren)
rundgang()
window.KT = { $, $$, ruhig, tabs, neigen, einblenden, haken, ms, konfetti }
})()
