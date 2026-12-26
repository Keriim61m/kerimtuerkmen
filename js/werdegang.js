/* ==========================================================
   werdegang.js – Wanderung durch den Aargau (werdegang.html)
   Die Landschaft ist in Blender gerendert (Morgen, Mittag, Abend).
   Beim Scrollen: Weg zeichnet sich, Wanderer läuft mit, Kamera folgt
   und steigt mit dem Weg, Alpen und Wolken verschieben sich (Parallaxe),
   die Tageszeit blendet über, Wegweiser springen auf.
   Die Texte kommen aus der Liste «Stationen im Detail».
   ========================================================== */
(() => {
const { $, $$, ruhig } = window.KT
const reise = $('#reise'); if (!reise) return
const buehne = $('.buehne', reise), welt = $('.welt', reise)
const weg = $('#weg', reise), schein = $('.weg-schein', reise), wanderer = $('.wanderer', reise), hupf = $('.wanderer-hupf', reise)
const schichten = $$('.lage[data-k]', reise).map(el => ({ el, k: parseFloat(el.dataset.k) })).filter(s => s.k > 0)
const zeit = name => $$(`.z-${name}`, reise)
const mittag = zeit('mittag'), abend = zeit('abend')
const licht = { morgen: $('.l-morgen', reise), mittag: $('.l-mittag', reise), abend: $('.l-abend', reise) }
const B = 2400, H = 1400, laenge = weg.getTotalLength()

// Stationen in zeitlicher Reihenfolge (älteste zuerst)
const daten = $$('.stationen > ol > li').reverse().map(li => ({
  datum: $('time', li).textContent, titel: $('h3', li).textContent, ort: $('small', li).textContent, text: $('p', li).textContent }))
// Position jeder Station auf dem Weg (als Anteil der Weglänge)
const halte = $$('.halt', reise).map(c => {
  const x = +c.getAttribute('cx'), y = +c.getAttribute('cy'); let best = 0, d = 1e9
  for (let l = 0; l <= laenge; l += 3) { const p = weg.getPointAtLength(l), e = (p.x - x) ** 2 + (p.y - y) ** 2; if (e < d) { d = e; best = l } }
  return best / laenge })

// Scroll -> Wegfortschritt: zwischen den Stationen wandern, an jeder kurz verweilen
const teile = halte.length, rast = .32
function wegAnteil(p) {
  const s = Math.min(teile - 1e-6, p * teile), i = Math.floor(s), f = s - i
  const von = i ? halte[i - 1] : 0, bis = halte[i]
  const t = f < 1 - rast ? (f / (1 - rast)) : 1
  const e = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
  return { anteil: von + (bis - von) * e, station: t >= 1 ? i : i - 1 }
}

// Tageszeit: 0 = Morgen, 1 = Mittag, 2 = Abend (weich überblendet)
const glatt = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
function tageszeit(p) { return { mittag: glatt(.1, .34, p), abend: glatt(.66, .92, p) } }

let aktuell = -2
function zeigeStation(i) {
  if (i === aktuell) return; aktuell = i
  $$('.wegweiser,.halt', reise).forEach(w => w.classList.toggle('erreicht', +w.dataset.station <= i))
  $$('.reise-punkte li', reise).forEach((li, k) => { li.classList.toggle('erreicht', k <= i); li.classList.toggle('jetzt', k === i) })
  const karte = $('.station-karte', reise)
  if (i < 0) { karte.classList.remove('da'); return }
  karte.classList.add('wechsel')
  setTimeout(() => {
    const d = daten[i]
    $('.sk-nr', karte).textContent = `Station ${i + 1} von ${daten.length}`
    $('time', karte).textContent = d.datum; $('.sk-titel', karte).textContent = d.titel
    $('.sk-ort', karte).textContent = d.ort; $('.sk-text', karte).textContent = d.text
    karte.classList.add('da'); karte.classList.remove('wechsel')
  }, karte.classList.contains('da') ? 180 : 0)
}

const begrenzt = (v, a, b) => Math.min(b, Math.max(a, v))
function zeichne() {
  const r = reise.getBoundingClientRect()
  const p = begrenzt(-r.top / (r.height - buehne.offsetHeight), 0, 1)
  const { anteil, station } = wegAnteil(p)
  // Weg und Wanderer
  const rest = laenge * (1 - anteil)
  weg.style.strokeDashoffset = rest; schein.style.setProperty('--rest', rest)
  const pt = weg.getPointAtLength(anteil * laenge)
  hupf.setAttribute('transform', `translate(0 ${ruhig.matches ? 0 : -Math.abs(Math.sin(anteil * laenge / 22)) * 7})`)
  wanderer.setAttribute('transform', `translate(${pt.x} ${pt.y - 38})`)

  // Kamera: folgt dem Wanderer und steigt mit dem Weg; oben erscheinen die Alpen
  const bw = buehne.clientWidth, bh = buehne.clientHeight, seiten = bw / bh, hoch = seiten < 1
  let vbH = hoch ? 1000 : 1260, vbB = vbH * seiten
  if (vbB > B) { vbB = B; vbH = B / seiten }
  const kx = begrenzt(pt.x + vbB * (hoch ? 0 : .1), vbB / 2, B - vbB / 2)
  const ky = begrenzt(hoch ? pt.y + vbH * .1 - 260 * glatt(.7, .98, p) : pt.y - 480, vbH / 2, H - vbH / 2)
  const s = bh / vbH
  welt.style.transform = `translate3d(${(-(kx - vbB / 2) * s).toFixed(2)}px,${(-(ky - vbH / 2) * s).toFixed(2)}px,0) scale(${s.toFixed(4)})`
  // Parallaxe: Ferne bewegt sich langsamer als der Vordergrund
  for (const { el, k } of schichten) el.style.transform = `translate3d(${((kx - B / 2) * k).toFixed(1)}px,${((ky - H / 2) * k * .5).toFixed(1)}px,0)`

  // Tageszeit
  const tz = tageszeit(p)
  for (const el of mittag) el.style.opacity = tz.mittag
  for (const el of abend) el.style.opacity = tz.abend
  licht.morgen.style.opacity = (1 - tz.mittag) * .9
  licht.mittag.style.opacity = tz.mittag * (1 - tz.abend)
  licht.abend.style.opacity = tz.abend * .85
  reise.classList.toggle('qualm', tz.mittag < .6 || tz.abend > .5)
  reise.classList.toggle('unterwegs', p > .02)
  zeigeStation(station)
}
let wartet = false
const anfrage = () => { if (!wartet) { wartet = true; requestAnimationFrame(() => { wartet = false; zeichne() }) } }
weg.style.strokeDasharray = laenge; schein.style.setProperty('--laenge', laenge)
addEventListener('scroll', anfrage, { passive: true }); addEventListener('resize', anfrage)
zeichne()
})()
