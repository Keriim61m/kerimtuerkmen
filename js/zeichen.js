/* ==========================================================
   zeichen.js – das Zeichen auf der Startseite
   Der Server ist die Mitte eines kleinen Netzwerks: Geräte
   kreisen in 3D um ihn, Lichtimpulse laufen hin und zurück.
   Maus: Szene neigt sich. Klick/Tipp: Impuls an alle Geräte.
   ========================================================== */
(() => {
const { $, ruhig } = window.KT
const box = $('.umlauf'); if (!box) return
const bild = $('img', box), hinten = $('.z-hinten', box), vorne = $('.z-vorne', box)
const H = hinten.getContext('2d'), V = vorne.getContext('2d')
const T = Math.PI * 2
// Symbole im 24er-Raster (Linien)
const SYMBOLE = [
  'M3 11.5L12 4l9 7.5M5.5 10v9.5h13V10M10 19.5v-5h4v5',                                   // Haus
  'M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.8 10.6c.8.7 1.3 1.5 1.3 2.4h5c0-.9.5-1.7 1.3-2.4A6 6 0 0 0 12 3z', // Lampe
  'M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10 16.4a3 3 0 0 1 4 0M12 19.5v.01',     // WLAN
  'M5 5.5h14v10H5zM2.5 19h19',                                                            // Laptop
  'M12 3l7.5 3v5.5c0 4.6-3 7.8-7.5 9.5-4.500-1.7-7.500-4.900-7.500-9.500V6zM8.800 12l2.300 2.300 4.200-4.500', // Schild
  'M4 14v-2a8 8 0 0 1 16 0v2M4 13.500h3v5H4zM17 13.500h3v5h-3zM20 18.500q0 2.500-5 2.500'            // Headset
].map(d => new Path2D(d))
const geraete = SYMBOLE.map((p, i) => ({ p, ring: i % 2, a: Math.floor(i / 2) / 3 * T + (i % 2) * T / 6, glut: 0 }))
const RINGE = [{ rot: -.34, v: .16 }, { rot: .34, v: -.13 }]
// Punktnetz auf einer Kugel (Fibonacci-Verteilung), Nachbarn sind verbunden
const N = 54, punkte = [...Array(N)].map((_, i) => { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), w = i * 2.39996; return [Math.cos(w) * r, y, Math.sin(w) * r] })
const kanten = []
for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const [a, b] = [punkte[i], punkte[j]]; if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < .56) kanten.push([i, j]) }

let S = 0, dpr = 1, mx = 0, my = 0, zx = 0, zy = 0, zeit = 0, vorher = 0, laeuft = false, naechster = .4, reihe = 0
const pakete = [], wellen = []
const groesse = () => { S = box.clientWidth; dpr = Math.min(2, devicePixelRatio || 1); for (const c of [hinten, vorne]) { c.width = c.height = Math.round(S * dpr) } if (!laeuft) malen() }

function ort(g) {
  const r = RINGE[g.ring], a = g.a + zeit * r.v, x = Math.cos(a) * .445, y = Math.sin(a) * .165, rot = r.rot + zx * .12
  return { x: (.5 + x * Math.cos(rot) - y * Math.sin(rot)) * S, y: (.53 + x * Math.sin(rot) + y * Math.cos(rot) + zy * .02) * S, z: Math.sin(a) }
}
// Weg vom Server zum Gerät: vorne ab dem Sockel, hinten ab dem Deckel
function weg(o, t) {
  const sx = .5 * S, sy = (o.z > 0 ? .72 : .3) * S, kx = (sx + o.x) / 2, ky = (sy + o.y) / 2 + (o.z > 0 ? .07 : -.09) * S, u = 1 - t
  return [u * u * sx + 2 * u * t * kx + t * t * o.x, u * u * sy + 2 * u * t * ky + t * t * o.y]
}
function senden(i, zurueck = false) { pakete.push({ i, t: 0, zurueck }) }

function malen() {
  const dunkel = document.documentElement.classList.contains('dark')
  const lila = dunkel ? '174,161,255' : '82,65,205', blau = dunkel ? '67,200,255' : '20,132,230', flaeche = dunkel ? '#1b2033' : '#ffffff'
  for (const c of [H, V]) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, S, S); c.lineCap = c.lineJoin = 'round' }
  const m = S / 2
  // 1 Schein und Kugelnetz
  let g = H.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0, `rgba(${lila},${dunkel ? .42 : .3})`); g.addColorStop(.55, `rgba(${blau},.1)`); g.addColorStop(1, `rgba(${blau},0)`)
  H.fillStyle = g; H.fillRect(0, 0, S, S)
  const wy = zeit * .12 + zx * .5, wx = -.3 + zy * .35, cy = Math.cos(wy), sy = Math.sin(wy), cx = Math.cos(wx), sx = Math.sin(wx)
  const q = punkte.map(([x, y, z]) => { const X = x * cy + z * sy, Z = z * cy - x * sy; return [m + X * S * .43, m + (y * cx - Z * sx) * S * .43, y * sx + Z * cx] })
  H.lineWidth = 1
  for (const [i, j] of kanten) { const tiefe = (q[i][2] + q[j][2]) / 4 + .5; H.strokeStyle = `rgba(${lila},${.05 + tiefe * .2})`; H.beginPath(); H.moveTo(q[i][0], q[i][1]); H.lineTo(q[j][0], q[j][1]); H.stroke() }
  q.forEach(([x, y, z], i) => { const f = .5 + .5 * Math.sin(zeit * 1.6 + i * 1.7); H.fillStyle = `rgba(${i % 4 ? lila : blau},${.2 + (z + 1) * .2 + f * .2})`; H.beginPath(); H.arc(x, y, (1 + (z + 1) * .7) * S / 480, 0, T); H.fill() })
  // 2 Umlaufbahnen: hintere Hälfte hinter dem Server, vordere davor
  RINGE.forEach((r, i) => { for (const [c, a, b, al] of [[H, Math.PI, T, .22], [V, 0, Math.PI, .5]]) {
    c.strokeStyle = `rgba(${i ? blau : lila},${al})`; c.lineWidth = 1.4; c.beginPath(); c.ellipse(m, (.53 + zy * .02) * S, .445 * S, .165 * S, r.rot + zx * .12, a, b); c.stroke() } })
  // 3 Wellen unter dem Sockel
  for (const w of wellen) { H.strokeStyle = `rgba(${blau},${(1 - w.t) * .7})`; H.lineWidth = 2.5 * (1 - w.t) + .5; H.beginPath(); H.ellipse(m, .68 * S, (.2 + w.t * .28) * S, (.11 + w.t * .15) * S, 0, 0, T); H.stroke() }
  // 4 Lichtimpulse
  const orte = geraete.map(ort)
  for (const p of pakete) {
    const o = orte[p.i], c = o.z > 0 ? V : H, auf = Math.sin(Math.min(1, p.t) * Math.PI), kopf = p.zurueck ? 1 - p.t : p.t
    c.strokeStyle = `rgba(${blau},${.28 * auf})`; c.lineWidth = 1.5; c.beginPath(); for (let k = 0; k <= 20; k++) { const [x, y] = weg(o, k / 20); k ? c.lineTo(x, y) : c.moveTo(x, y) } c.stroke()
    for (let k = 0; k < 12; k++) { const t = kopf + (p.zurueck ? 1 : -1) * k * .022; if (t < 0 || t > 1) continue; const [x, y] = weg(o, t); c.fillStyle = `rgba(${blau},${(1 - k / 12) * .9})`; c.beginPath(); c.arc(x, y, (3.6 - k * .24) * S / 480, 0, T); c.fill() }
  }
  // 5 Geräte: vorne gross und klar, hinten klein und blass
  geraete.map((x, i) => [x, orte[i]]).sort((a, b) => a[1].z - b[1].z).forEach(([d, o]) => {
    const c = o.z > 0 ? V : H, n = (o.z + 1) / 2, r = (.034 + n * .016) * S
    c.save(); c.globalAlpha = .5 + n * .5; c.translate(o.x, o.y)
    if (d.glut > .02) { const s = c.createRadialGradient(0, 0, r * .6, 0, 0, r * 2.3); s.addColorStop(0, `rgba(${blau},${d.glut * .6})`); s.addColorStop(1, `rgba(${blau},0)`); c.fillStyle = s; c.beginPath(); c.arc(0, 0, r * 2.3, 0, T); c.fill() }
    c.shadowColor = 'rgba(20,16,80,.28)'; c.shadowBlur = 14 * n * dpr; c.shadowOffsetY = 5 * n * dpr
    c.fillStyle = flaeche; c.beginPath(); c.arc(0, 0, r, 0, T); c.fill(); c.shadowColor = 'transparent'
    if (d.glut > .02) { c.fillStyle = `rgba(${dunkel ? '40,120,235' : '64,72,224'},${d.glut})`; c.fill() }
    c.strokeStyle = `rgba(${lila},${.3 + d.glut * .5})`; c.lineWidth = 1.2; c.stroke()
    const k = r * 1.12 / 24; c.scale(k, k); c.translate(-12, -12); c.lineWidth = 1.9; c.strokeStyle = d.glut > .5 ? '#fff' : `rgb(${lila})`; c.stroke(d.p)
    c.restore()
  })
}
function schritt(dt) {
  zeit += dt; zx += (mx - zx) * Math.min(1, dt * 4); zy += (my - zy) * Math.min(1, dt * 4)
  bild.style.transform = `perspective(900px) rotateY(${(zx * 9).toFixed(2)}deg) rotateX(${(-zy * 7).toFixed(2)}deg)`
  if ((naechster -= dt) < 0) { senden([0, 3, 4, 1, 2, 5][reihe++ % 6]); naechster = 1.15 }
  for (const p of [...pakete]) if ((p.t += dt * .95) >= 1) {
    pakete.splice(pakete.indexOf(p), 1)
    if (p.zurueck) wellen.push({ t: 0 }); else { geraete[p.i].glut = 1; if (reihe % 2) senden(p.i, true) }
  }
  for (const w of [...wellen]) if ((w.t += dt * .7) >= 1) wellen.splice(wellen.indexOf(w), 1)
  for (const g of geraete) g.glut *= Math.exp(-dt * 1.3)
}
function lauf(t) { if (!laeuft) return; const dt = Math.min(.05, (t - vorher) / 1000); vorher = t; schritt(dt); malen(); requestAnimationFrame(lauf) }
let sichtbar = false
function pruefen() { const an = sichtbar && !document.hidden && !ruhig.matches; if (an && !laeuft) { laeuft = true; vorher = performance.now(); requestAnimationFrame(lauf) } else if (!an) laeuft = false }
new IntersectionObserver(e => { sichtbar = e[0].isIntersecting; pruefen() }).observe(box)
document.addEventListener('visibilitychange', pruefen); ruhig.addEventListener('change', pruefen)
new ResizeObserver(groesse).observe(box)
new MutationObserver(() => { if (!laeuft) malen() }).observe(document.documentElement, { attributeFilter: ['class'] })
addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = box.getBoundingClientRect(); mx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / innerWidth * 2)); my = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / innerHeight * 2)) }, { passive: true })
box.addEventListener('click', () => { if (ruhig.matches || pakete.length > 12) return; wellen.push({ t: 0 }); geraete.forEach((_, i) => senden(i)) })
groesse()
})()
