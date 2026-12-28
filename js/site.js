/* ==========================================================
   site.js – läuft auf jeder Seite
   Hell/Dunkel, Tabs, Rundgang mit Abschluss, Menü zum Ziehen,
   E-Mail kopieren, Versionsprüfung
   Andere Skripte nutzen window.KT
   ========================================================== */
(() => {
const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const ruhig = matchMedia('(prefers-reduced-motion: reduce)')
const speicher = {
  lesen(k) { try { return localStorage.getItem(k) } catch { return null } },
  schreiben(k, v) { try { localStorage.setItem(k, v) } catch {} }
}
// iOS braucht einen Touch-Listener, damit :active greift (transitions.dev 39)
document.addEventListener('touchstart', () => {}, { passive: true })

/* ---------- Hell/Dunkel ---------- */
$('#thema')?.addEventListener('click', () => {
  const dunkel = document.documentElement.classList.toggle('dark')
  $('#thema').setAttribute('aria-pressed', dunkel)
  speicher.schreiben('kt.dark', dunkel ? '1' : '0')
})
$('#thema')?.setAttribute('aria-pressed', document.documentElement.classList.contains('dark'))

/* ---------- Tabs mit gleitender Markierung (transitions.dev 16) ---------- */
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
    } else Object.assign(pille.style, stil)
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

/* ---------- Rundgang: zählt nur Seiten, die wirklich besucht wurden ---------- */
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
const vergessen = () => ['kt.rundgang', 'kt.gefeiert'].forEach(k => sitzung.schreiben(k, ''))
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
let gesehen = new Set((sitzung.lesen('kt.rundgang') || '').split(',').filter(s => SEITEN.includes(s)))
function rundgang() {
  if (SEITEN.includes(hier)) gesehen.add(hier) // Unterseiten wie der 3D-Plan zählen nicht
  sitzung.schreiben('kt.rundgang', [...gesehen].join(','))
  const anzahl = gesehen.size, alles = anzahl === SEITEN.length
  const naechste = SEITEN.find(s => !gesehen.has(s))
  // Block in der Fusszeile
  const box = $('.rundgang')
  if (box) {
    $$('.schritte-rg a', box).forEach(a => a.classList.toggle('gesehen', gesehen.has(a.dataset.seite)))
    $('#rg-zahl', box).textContent = anzahl
    if (naechste) { $('.naechste', box).href = LINKS[naechste]; $('.naechste span', box).textContent = 'Weiter zu ' + NAMEN[naechste] }
    box.classList.toggle('alles', alles)
    $('#rg-text', box).textContent = alles ? 'Du hast alle fünf Seiten gesehen. Danke fürs Reinschauen!' : 'Jede Seite, die du öffnest, wird hier abgehakt.'
  }
  // Abschluss feiern, einmal pro Besuch
  if (alles && sitzung.lesen('kt.gefeiert') !== '1') {
    sitzung.schreiben('kt.gefeiert', '1')
    setTimeout(() => { belohnung(); konfetti() }, 700)
  }
}
const kopfMessen = () => document.documentElement.style.setProperty('--kopfhoehe', ($('.kopfzeile')?.offsetHeight || 68) + 'px')
kopfMessen(); addEventListener('resize', kopfMessen)
// Tab blieb offen und wird nach langer Pause wieder angeschaut (häufig auf dem Handy)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return melde()
  if (zuLange()) { vergessen(); gesehen = new Set(); rundgang() }
  melde()
})

/* ---------- Belohnung: kurzes Fenster nach der fünften Seite ---------- */
function belohnung() {
  const mail = hier === 'kontakt', vorher = document.activeElement
  const box = document.createElement('div'); box.className = 'belohnung'
  box.innerHTML = `<div class="b-karte" role="dialog" aria-modal="true" aria-labelledby="b-titel" aria-describedby="b-text">
    <div class="b-lichter" aria-hidden="true">${SEITEN.map((_, i) => `<i style="--n:${i}"></i>`).join('')}</div>
    <h2 id="b-titel">Geschafft!</h2><p id="b-text">Du hast alle fünf Seiten angeschaut. Danke, dass du dir die Zeit genommen hast.</p>
    <div class="aktionen"><a class="btn" href="${mail ? 'mailto:kerimtuerkmen@hotmail.com' : 'kontakt.html'}">${mail ? 'E-Mail schreiben' : 'Kontakt aufnehmen'}</a><button type="button" class="link">Weiter stöbern</button></div></div>`
  document.body.append(box); void box.offsetWidth; box.classList.add('da')
  const karte = $('.b-karte', box), zu = $('button', box), fokus = [$('a', box), zu]
  let uhr = 0
  const schliessen = () => {
    clearTimeout(uhr); removeEventListener('keydown', taste); box.classList.remove('da')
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
  zu.focus({ preventScroll: true }); starten()
}

/* ---------- Konfetti: 8 Sekunden, dann verblasst es ---------- */
function konfetti() {
  if (ruhig.matches) return
  const leinwand = document.createElement('canvas'); leinwand.className = 'konfetti'; leinwand.setAttribute('aria-hidden', 'true')
  document.body.append(leinwand)
  const ctx = leinwand.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1)
  const groesse = () => { leinwand.width = innerWidth * dpr; leinwand.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
  groesse(); addEventListener('resize', groesse)
  const farben = ['#ffd21f', '#ffd21f', '#ffe681', '#ffffff', '#191c1f']
  const teile = []
  function salve(anzahl, x, y, winkel, streuung, tempo) {
    for (let i = 0; i < anzahl; i++) {
      const w = winkel + (Math.random() - .5) * streuung, v = tempo * (.55 + Math.random() * .6)
      teile.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, g: .32 + Math.random() * .12, dreh: Math.random() * 6, dv: (Math.random() - .5) * .3,
        wackel: Math.random() * 6, b: 7 + Math.random() * 6, h: 4 + Math.random() * 5, rund: Math.random() < .25, farbe: farben[i % farben.length] })
    }
  }
  const W = innerWidth, Hh = innerHeight
  salve(110, -10, Hh * .9, -Math.PI / 3.2, .9, 22); salve(110, W + 10, Hh * .9, -Math.PI + Math.PI / 3.2, .9, 22)
  setTimeout(() => { for (let i = 0; i < 120; i++) teile.push({ x: Math.random() * W, y: -20 - Math.random() * 200, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 2, g: .05, dreh: Math.random() * 6, dv: (Math.random() - .5) * .2, wackel: Math.random() * 6, b: 7 + Math.random() * 5, h: 4 + Math.random() * 4, rund: Math.random() < .25, farbe: farben[i % farben.length] }) }, 900)
  const start = performance.now(); let vorher = start
  function bild(jetzt) {
    const t = jetzt - start, dt = Math.min(2.5, (jetzt - vorher) / 16.7); vorher = jetzt
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    ctx.globalAlpha = t < 5500 ? 1 : Math.max(0, 1 - (t - 5500) / 2500)
    for (const p of teile) {
      p.vx *= .992 ** dt; p.vy = Math.min(p.vy + p.g * dt, 7); p.x += (p.vx + Math.sin(p.wackel += .08 * dt) * .8) * dt; p.y += p.vy * dt; p.dreh += p.dv * dt
      if (p.y > innerHeight + 30) continue
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.dreh); ctx.fillStyle = p.farbe
      if (p.rund) { ctx.beginPath(); ctx.arc(0, 0, p.h / 1.6, 0, 7); ctx.fill() } else { ctx.scale(1, Math.cos(p.wackel)); ctx.fillRect(-p.b / 2, -p.h / 2, p.b, p.h) }
      ctx.restore()
    }
    if (t < 8000) requestAnimationFrame(bild); else { removeEventListener('resize', groesse); leinwand.remove() }
  }
  requestAnimationFrame(bild)
}

/* ---------- Menü: Marke antippen, halten und auf eine andere Seite ziehen ---------- */
{
  const leiste = $('.links')
  if (leiste) {
    const ziele = $$('a', leiste), hierLink = $('a[aria-current]', leiste)
    const linse = document.createElement('span'); linse.className = 'linse'; linse.setAttribute('aria-hidden', 'true'); leiste.prepend(linse)
    let griff = null, unter = null, sperre = false
    const setze = (x, breite) => { linse.style.width = breite + 'px'; linse.style.transform = `translateX(${x}px)` }
    const auf = a => { if (a) setze(a.offsetLeft, a.offsetWidth) }
    const markiere = a => { unter = a; ziele.forEach(z => z.classList.toggle('unter', z === a)) }
    const ruhe = animiert => {
      if (!animiert) linse.style.transition = 'none'
      markiere(null); auf(hierLink); linse.classList.toggle('da', !!hierLink)
      if (!animiert) { void linse.offsetWidth; linse.style.transition = '' }
    }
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
      setze(links, b)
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
$('.mail-kopie')?.addEventListener('click', async e => {
  const b = e.currentTarget
  let ok = true
  try { await navigator.clipboard.writeText(b.dataset.mail) } catch { ok = false }
  b.textContent = ok ? 'Kopiert' : 'Bitte von Hand kopieren'
  setTimeout(() => { b.textContent = 'Adresse kopieren' }, 1800)
})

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
rundgang()
window.KT = { $, $$, ruhig, tabs }
})()
