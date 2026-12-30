/* ==========================================================
   apps.js – «Meine Apps» auf kenntnisse.html
   Icons poppen auf, Uhrzeit läuft live, Suche filtert,
   ein Icon öffnet sich wie eine App (Zoom aus dem Icon)
   und zeigt die Erfahrung als drei Ringe.
   ========================================================== */
(() => {
const { $, $$, ruhig } = window.KT
const hs = $('#homescreen'); if (!hs) return
const knoepfe = $$('.app', hs)
const fenster = $('.app-fenster', hs)
const liste = $$('.hs-flaeche .app', hs)          // Reihenfolge zum Blättern (ohne Dock-Duplikate)
const daten = b => JSON.parse(b.dataset.app)

// Gestaffeltes Aufpoppen, sobald der Homescreen sichtbar wird
// Die Icons fächern sich aus der Mitte ihres Ordners auf, eines nach dem anderen
$$('.hs-flaeche .ordner, .hs-dock', hs).forEach((ordner, o) => {
  const m = ordner.getBoundingClientRect()
  $$('.app', ordner).forEach((b, i) => {
    const k = $('.kachel', b), r = k.getBoundingClientRect()
    k.style.setProperty('--i', i + o * 3); k.style.setProperty('--dx', (m.left + m.width / 2 - r.left - r.width / 2) * .7 + 'px'); k.style.setProperty('--dy', (m.top + m.height / 2 - r.top - r.height / 2) * .7 + 'px')
  })
})
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { hs.classList.add('da'); o.disconnect() } }, { threshold: .3 }).observe(hs)

// Icons mit der Maus herumziehen: sie hängen leicht nach, neigen sich und federn zurück.
// Über dem Dock losgelassen, öffnet sich die App.
if (!ruhig.matches && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const dock = $('.hs-dock', hs)
  for (const b of liste) {
    const k = $('.kachel', b)
    b.addEventListener('dragstart', e => e.preventDefault())
    b.addEventListener('pointerdown', e => {
      if (e.button || e.pointerType !== 'mouse') return
      const x0 = e.clientX, y0 = e.clientY, s = { x: 0, y: 0, vx: 0, vy: 0, zx: 0, zy: 0, hat: true }; let zieht = false, lief = 0
      const ueber = e => { const r = dock.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom }
      const bild = () => {
        const f = s.hat ? .32 : .14, d = s.hat ? .52 : .74
        s.vx = (s.vx + (s.zx - s.x) * f) * d; s.vy = (s.vy + (s.zy - s.y) * f) * d; s.x += s.vx; s.y += s.vy
        k.style.translate = `${s.x}px ${s.y}px`; k.style.rotate = Math.max(-22, Math.min(22, s.vx * 1.100)) + 'deg'
        if (s.hat || Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.vx) + Math.abs(s.vy) > .4) lief = requestAnimationFrame(bild)
        else { k.style.translate = k.style.rotate = ''; b.classList.remove('gezogen') }
      }
      const bewege = e => {
        s.zx = e.clientX - x0; s.zy = e.clientY - y0
        if (!zieht && Math.hypot(s.zx, s.zy) > 6) { zieht = true; b.classList.add('gezogen', 'in-hand'); lief = requestAnimationFrame(bild) }
        if (zieht) dock.classList.toggle('nimmt', ueber(e))
      }
      const los = e => {
        removeEventListener('pointermove', bewege); removeEventListener('pointerup', los); removeEventListener('pointercancel', los)
        if (!zieht) return
        const rein = e.type === 'pointerup' && ueber(e); s.hat = false; s.zx = s.zy = 0; b.classList.remove('in-hand'); dock.classList.remove('nimmt')
        const halt = c => { c.preventDefault(); c.stopPropagation() }
        addEventListener('click', halt, { capture: true, once: true }); setTimeout(() => removeEventListener('click', halt, true), 50)
        if (rein) setTimeout(() => { cancelAnimationFrame(lief); k.style.translate = k.style.rotate = ''; b.classList.remove('gezogen'); oeffne(b) }, 260)
      }
      addEventListener('pointermove', bewege); addEventListener('pointerup', los); addEventListener('pointercancel', los)
    })
  }
}

// Uhrzeit in der Statusleiste (Schweizer Zeit)
const zeit = $('.hs-zeit', hs)
const tick = () => { zeit.textContent = new Intl.DateTimeFormat('de-CH', { hour: 'numeric', minute: '2-digit', timeZone: 'Europe/Zurich' }).format(new Date()) }
tick(); setInterval(tick, 20000)

// Suche
const suche = $('.hs-suche input', hs), leer = $('.hs-leer', hs)
const feld = $('.hs-suche', hs), leeren = $('.hs-weg', hs)
leeren.addEventListener('click', () => { suche.value = ''; suche.dispatchEvent(new Event('input')); suche.focus() })
suche.addEventListener('input', () => {
  feld.classList.toggle('voll', !!suche.value)
  const q = suche.value.trim().toLowerCase(); let treffer = 0
  hs.classList.toggle('sucht', !!q)
  for (const b of knoepfe) {
    const d = daten(b), ja = !q || (d.name + ' ' + d.gruppe + ' ' + d.orte.join(' ')).toLowerCase().includes(q)
    b.classList.toggle('treffer', ja); if (ja && liste.includes(b)) treffer++
  }
  leer.hidden = !q || treffer > 0
})
suche.addEventListener('keydown', e => {
  if (e.key === 'Enter') { const b = liste.find(b => b.classList.contains('treffer')); if (b && suche.value.trim()) oeffne(b) }
  if (e.key === 'Escape') { suche.value = ''; suche.dispatchEvent(new Event('input')) }
})

// App-Fenster
const U = r => 2 * Math.PI * r
const ringe = [['r1', 84], ['r2', 62], ['r3', 40]].map(([k, r]) => { const c = $(`.r-wert.${k}`, fenster); c.style.strokeDasharray = U(r); c.style.strokeDashoffset = U(r); return [c, r] })
let offen = null, index = 0, schliesst = false

const gross = s => s ? s[0].toUpperCase() + s.slice(1) : ''
function fuellen(b) {
  const d = daten(b)
  const logo = $('.af-logo', fenster), quelle = $('.kachel', b)
  logo.className = quelle.className + ' af-logo'; logo.style.cssText = quelle.getAttribute('style') || ''; logo.innerHTML = quelle.innerHTML
  $('.af-gruppe', fenster).textContent = d.gruppe
  $('#af-name', fenster).textContent = d.name
  $('.af-mitte', fenster).hidden = !d.dauer // ohne Angaben keine Ringe zeigen
  $('.af-dauer', fenster).textContent = d.dauer || ''
  $('.af-einsatz', fenster).textContent = gross(d.einsatz)
  $('.af-koennen', fenster).textContent = gross(d.koennen)
  $('.af-text', fenster).textContent = d.text
  $('.af-orte', fenster).innerHTML = d.orte.map(o => `<li>${o}</li>`).join('')
  index = liste.indexOf(liste.find(x => daten(x).id === d.id))
  UE.rolle($('.af-pos', fenster), `${index + 1} von ${liste.length}`, 500)
  // Ringe erst leeren, dann füllen
  ringe.forEach(([c, r]) => { c.style.transition = 'none'; c.style.strokeDashoffset = U(r) })
  fenster.getBoundingClientRect()
  const werte = [d.r1, d.r2, d.r3]
  requestAnimationFrame(() => ringe.forEach(([c, r], i) => { c.style.transition = ''; c.style.strokeDashoffset = U(r) * (1 - Math.max(.03, werte[i] || 0)) }))
}

// Zielfläche: der ganze Homescreen mit etwas Rand
function ziel() {
  // Fenster füllt den sichtbaren Teil des Homescreens (auf dem Handy ist er höher als der Bildschirm)
  const p = hs.getBoundingClientRect(), rand = innerWidth < 700 ? 8 : 16
  const kopf = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--kopfhoehe')) || 70
  const oben = Math.max(p.top + rand, kopf + 10), unten = Math.min(p.bottom - rand, innerHeight - 10)
  let h = Math.max(Math.min(560, p.height - 2 * rand), unten - oben); h = Math.min(h, p.height - 2 * rand, 760)
  const y = Math.min(Math.max(oben - p.top, rand), p.height - rand - h)
  return { x: rand, y, w: p.width - 2 * rand, h }
}
function quellRechteck(b) { const p = hs.getBoundingClientRect(), k = $('.kachel', b).getBoundingClientRect(); return { x: k.left - p.left, y: k.top - p.top, w: k.width, h: k.height } }
function setze(r) { Object.assign(fenster.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }) }

function oeffne(b) {
  offen = b; fuellen(b); document.body.classList.add('app-offen')
  const z = ziel(); setze(z); fenster.hidden = false
  const ueber = hs.getBoundingClientRect().top + z.y + z.h - (innerHeight - 12)
  if (ueber > 0) scrollBy({ top: ueber, behavior: ruhig.matches ? 'auto' : 'smooth' })
  if (!ruhig.matches) {
    const q = quellRechteck(b)
    fenster.animate([
      { transform: `translate(${q.x - z.x}px,${q.y - z.y}px) scale(${q.w / z.w},${q.h / z.h})`, borderRadius: '90px', opacity: .6 },
      { transform: 'none', borderRadius: '30px', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(0.22,1,0.36,1)' })
    $('.af-inhalt', fenster).animate([{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1 }], { duration: 480 })
    $('.hs-flaeche', hs).animate([{ scale: 1, filter: 'blur(0)' }, { scale: .94, filter: 'blur(4px)' }], { duration: 480, easing: 'ease-out', fill: 'forwards' })
  }
  $('.af-zu', fenster).focus({ preventScroll: true })
}
function schliesse() {
  if (!offen) return
  if (schliesst) return
  const b = liste[index] || offen
  const fertig = () => { fenster.hidden = true; document.body.classList.remove('app-offen'); $$('.hs-flaeche', hs).forEach(f => f.getAnimations().forEach(a => a.cancel())); b.focus({ preventScroll: true }); offen = null }
  if (ruhig.matches) return fertig()
  $('.hs-flaeche', hs).animate([{ scale: .94, filter: 'blur(4px)' }, { scale: 1, filter: 'blur(0)' }], { duration: 380, easing: 'ease-out', fill: 'forwards' })
  schliesst = true
  UE.geist(fenster, $('.kachel', b)).then(() => { schliesst = false; fertig() }) // wird in sein Icon gesogen
}
function blaettern(s) {
  const neu = liste[(index + s + liste.length) % liste.length]; offen = neu
  const inhalt = $('.af-inhalt', fenster)
  if (ruhig.matches) return fuellen(neu)
  inhalt.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-s * 24}px)` }], { duration: 140, easing: 'ease-in' }).onfinish = () => {
    fuellen(neu)
    inhalt.animate([{ opacity: 0, transform: `translateX(${s * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.22,1,0.36,1)' })
  }
}

knoepfe.forEach(b => b.addEventListener('click', () => oeffne(b)))
$('.af-zu', fenster).addEventListener('click', schliesse)
$('.af-zurueck', fenster).addEventListener('click', () => blaettern(-1))
$('.af-weiter', fenster).addEventListener('click', () => blaettern(1))
fenster.addEventListener('keydown', e => {
  if (e.key === 'Escape') schliesse()
  if (e.key === 'ArrowRight') blaettern(1)
  if (e.key === 'ArrowLeft') blaettern(-1)
  if (e.key === 'Tab') {   // Fokus im Fenster halten
    const f = $$('button', fenster), erst = f[0], letzt = f[f.length - 1]
    if (e.shiftKey && document.activeElement === erst) { e.preventDefault(); letzt.focus() }
    else if (!e.shiftKey && document.activeElement === letzt) { e.preventDefault(); erst.focus() }
  }
})
// Wischen nach links/rechts blättert, nach unten schliesst
let start = null
fenster.addEventListener('touchstart', e => { start = [e.touches[0].clientX, e.touches[0].clientY] }, { passive: true })
fenster.addEventListener('touchend', e => {
  if (!start) return; const dx = e.changedTouches[0].clientX - start[0], dy = e.changedTouches[0].clientY - start[1]; start = null
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) blaettern(dx < 0 ? 1 : -1)
  else if (dy > 90 && $('.af-inhalt', fenster).scrollTop <= 0) schliesse()
})
addEventListener('resize', () => { if (offen) setze(ziel()) })
})()
