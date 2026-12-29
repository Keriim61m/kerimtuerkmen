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
$('#thema')?.addEventListener('click', () => {
  const dunkel = document.documentElement.classList.toggle('dark')
  $('#thema').setAttribute('aria-pressed', dunkel)
  speicher.schreiben('kt.dark', dunkel ? '1' : '0')
})
$('#thema')?.setAttribute('aria-pressed', document.documentElement.classList.contains('dark'))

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
    setTimeout(() => { belohnung(); konfetti() }, 700)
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
  box.innerHTML = `<div class="b-karte" role="dialog" aria-modal="true" aria-labelledby="b-titel" aria-describedby="b-text">
    <svg class="b-ring" viewBox="0 0 120 120" aria-hidden="true"><circle class="b-spur" cx="60" cy="60" r="50"/>${SEITEN.map((_, i) => `<circle class="b-teil" style="--n:${i}" cx="60" cy="60" r="50" pathLength="100" transform="rotate(${-90 + i * 72} 60 60)"/>`).join('')}<circle class="b-voll" cx="60" cy="60" r="54.500"/><circle class="b-loch" cx="60" cy="60" r="45.500"/><path class="b-haken" pathLength="100" d="M40 62l14 14 27-30"/></svg>
    <h2 id="b-titel">Geschafft!</h2><p id="b-text">Du hast alle fünf Seiten angeschaut. Danke, dass du dir die Zeit genommen hast.</p>
    <div class="aktionen"><a class="btn btn--haupt" href="${mail ? 'mailto:kerimtuerkmen@hotmail.com' : 'kontakt.html'}">${mail ? 'E-Mail schreiben' : 'Kontakt aufnehmen'}</a><button type="button" class="btn">Weiter stöbern</button></div></div>`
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
  const farben = ['#5241cd', '#7d57ea', '#43bcff', '#64ffd1', '#ffce78', '#ff7eb6', '#ffffff']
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
      const zug = ruhig.matches ? 0 : Math.min(.16, Math.abs(e.clientX - griff.v) / 90); griff.v = e.clientX // dehnt sich beim schnellen Ziehen
      linse.style.width = b + 'px'; linse.style.transform = `translateX(${links}px) scale(${1 + zug},${1 - zug * .6})`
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
  UE.morph(b, ok ? 'Kopiert' : 'Bitte von Hand kopieren')
  setTimeout(() => UE.morph(b, 'Adresse kopieren'), 2000)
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
einblenden()
$$('[data-neigen]').forEach(k => neigen(k))
$$('.kopieren').forEach(kopieren)
rundgang()
window.KT = { $, $$, ruhig, tabs, neigen, einblenden, haken, ms, konfetti }
})()
