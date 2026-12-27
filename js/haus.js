/* ==========================================================
   haus.js – interaktiver 3D-Plan «So hängt mein Zuhause zusammen»
   Koordinaten stammen aus dem 3D-Modell (Zeichenfläche 1000 breit).
   Lampen und Fernseher sind eigene Licht-Bilder, die über das
   Grundbild gelegt werden. Datenpakete laufen als Lichtpunkte.
   ========================================================== */
(() => {
const haus = document.getElementById('haus')
if (!haus) return
const { ruhig, tabs } = window.KT
const PLAN = /*PLAN*/{"a":{"atv":[516.5,145.4],"router":[430.6,297.5],"nas":[929.6,332.9],"pc":[861.8,317.0],"monitor":[805.6,242.2],"homepod":[769.3,251.1],"phone":[496.7,202.7],"net":[214.2,420.3],"repeater":[594.8,328.5],"tv":[572.7,106.3],"L1":[445.5,66.1],"L2":[632.2,158.4],"L3":[171.2,208.8],"L4":[838.7,279.2],"L5":[729.6,397.1]},"k":{"atv":[[429.0,345.9],[640.4,241.8],[503.3,174.2],[506.6,156.8]],"nas":[[419.0,341.0],[407.5,346.7],[458.7,371.9],[556.2,323.9],[797.4,442.7],[914.7,384.9],[916.3,361.7]],"pc":[[420.7,343.4],[415.7,345.9],[458.7,367.0],[557.8,318.2],[747.8,411.8],[858.5,357.3]],"net":[[422.4,344.3],[290.2,409.3],[268.7,440.2],[239.0,456.9]]},"h":627.5}/*ENDE*/
const A = PLAN.a, K = PLAN.k, H = PLAN.h, NS = 'http://www.w3.org/2000/svg'
const $ = s => haus.querySelector(s), $$ = s => [...haus.querySelectorAll(s)]
const warte = t => new Promise(r => setTimeout(r, ruhig.matches ? 0 : t))
const svg = $('.netz'); svg.setAttribute('viewBox', `0 0 1000 ${H}`)
const el = (tag, attr = {}, eltern = svg) => { const e = document.createElementNS(NS, tag); for (const k in attr) e.setAttribute(k, attr[k]); eltern.append(e); return e }

/* ---------- Geräte, Lampen, Texte ---------- */
const geraete = {
  atv:      ['Apple TV', 'Zentrale', A.atv, [72, -40], 'Die Zentrale für Apple Home. Hängt am Kabel, ist immer an und gibt Befehle an die Matter-Geräte weiter.'],
  router:   ['Router', '', A.router, [0, -50], 'Verteilt alles: Kabel für die festen Geräte, WLAN für Lampen, HomePod mini, iPhone und den Repeater.'],
  nas:      ['NAS', 'Home Assistant', A.nas, [0, -64], 'Ein UGREEN-NAS. Darauf läuft Home Assistant lokal in Docker, daneben ist es die Dateiablage der Familie.'],
  homepod:  ['HomePod mini', '', A.homepod, [0, -52], 'Steht im Büro und nimmt Sprachbefehle entgegen. Gehört zum selben Zuhause wie der Apple TV.'],
  phone:    ['iPhone', '', A.phone, [-72, -30], 'Mit der Home-App schalte ich Lampen und Szenen, im WLAN auch ohne Internet.'],
  pc:       ['PC', '', A.pc, [-44, 48], 'Hängt am Kabel und öffnet die Familienablage auf dem NAS als Netzlaufwerk.'],
  repeater: ['WLAN-Repeater', '', A.repeater, [72, 24], 'Bringt das WLAN bis ins Schlafzimmer, damit auch die Nachttischlampe zuverlässig reagiert.'],
  net:      ['Internet', '', A.net, [0, 66], 'Kommt von aussen per Glasfaser. Zum Schalten der Lampen im Haus braucht es das nicht.']}
const lampen = { L1: 'Stehlampe im Wohnzimmer', L2: 'Lichtleiste hinter dem Fernseher', L3: 'Licht unter den Küchenschränken', L4: 'Schreibtischlampe im Büro', L5: 'Nachttischlampe im Schlafzimmer' }

/* ---------- Bahnen für Datenpakete ---------- */
const R = A.router
const linie = p => p.map((q, i) => (i ? 'L' : 'M') + q[0] + ' ' + q[1]).join('')
const bogen = (a, b, hoehe = 90) => `M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} ${Math.min(a[1], b[1]) - hoehe} ${b[0]} ${b[1]}`
const rev = p => [...p].reverse()
const bahnenDef = {
  'phone-r': ['wlan', bogen(A.phone, R, 70)], 'hp-r': ['wlan', bogen(A.homepod, R, 120)],
  'r-atv': ['kabel', linie([R, ...K.atv])], 'atv-r': ['kabel', linie(rev([R, ...K.atv]))],
  'nas-r': ['kabel', linie(rev([R, ...K.nas]))], 'r-nas': ['kabel', linie([R, ...K.nas])],
  'net-r': ['kabel', linie(rev([R, ...K.net]))],
  'pc-r': ['kabel', linie(rev([R, ...K.pc]))],
  'r-rp': ['wlan', bogen(R, A.repeater, 60)],
  'r-L1': ['matter', bogen(R, A.L1, 120)], 'r-L2': ['matter', bogen(R, A.L2, 80)], 'r-L3': ['matter', bogen(R, A.L3, 90)],
  'r-L4': ['matter', bogen(R, A.L4, 110)], 'rp-L5': ['matter', bogen(A.repeater, A.L5, 60)]}

// Ebenen: WLAN-Wellen, Spuren, Internet-Unterbruch, Pakete, Blitze
const gWellen = el('g', { class: 'wellen' }), gSpur = el('g', { class: 'spuren' }), gAus = el('g', { class: 'aus' })
const gLot = el('g', { class: 'lot' }), gPakete = el('g', { class: 'pakete' }), gBlitz = el('g', { class: 'blitze' })
const bahnen = {}
for (const [k, [typ, d]] of Object.entries(bahnenDef)) bahnen[k] = el('path', { d, class: 'spur ' + typ }, gSpur)
// WLAN-Wellen um Router und Repeater (abgeflacht wie der Boden)
for (const p of [R, A.repeater]) for (let i = 0; i < 3; i++)
  el('ellipse', { cx: p[0], cy: p[1] + 10, rx: 34, ry: 19, style: `animation-delay:${i * .9}s` }, gWellen)
// Internet-Unterbruch
const netzMitte = K.net[Math.min(2, K.net.length - 1)]
el('path', { d: linie([R, ...K.net]), class: 'gekappt' }, gAus)
const kreuz = el('g', { transform: `translate(${netzMitte[0]} ${netzMitte[1]})` }, gAus)
el('circle', { r: 15 }, kreuz); el('path', { d: 'M-6-6L6 6M6-6L-6 6' }, kreuz)

/* ---------- Schilder, Lampenknöpfe, Sprechblase ---------- */
for (const [k, [, , p, o]] of Object.entries(geraete)) {
  el('line', { x1: p[0], y1: p[1], x2: p[0] + o[0], y2: p[1] + o[1], 'data-lot': k }, gLot)
  el('circle', { cx: p[0], cy: p[1], r: 3.5, 'data-lot': k }, gLot)
}
const prozent = p => `left:${p[0] / 10}%;top:${p[1] / H * 100}%`
$('.schilder').innerHTML =
  Object.entries(geraete).map(([k, [n, rolle, p, o]]) =>
    `<button class="geraet${k === 'atv' ? ' zentrale' : ''}" data-g="${k}" aria-pressed="false" style="${prozent([p[0] + o[0], p[1] + o[1]])}"><b>${n}</b>${rolle ? `<small>${rolle}</small>` : ''}</button>`).join('') +
  Object.entries(lampen).map(([k, n]) =>
    `<button class="birne" data-l="${k}" aria-pressed="false" aria-label="${n}" style="${prozent(A[k])}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg></button>`).join('') +
  `<p class="sprechblase" style="${prozent([A.homepod[0] - 10, A.homepod[1] - 70])}" aria-hidden="true">«Hey Siri, Licht im Wohnzimmer an»</p>`

/* ---------- Kamera: fährt den Befehlen nach ----------
   x, y = Blickpunkt im Modell, z = Zoom. Schilder liegen ausserhalb
   der Kamera, damit sie bei jedem Zoom scharf und gleich gross bleiben. */
const szene = $('.szene'), kamera = $('.kamera')
const kam = { x: 500, y: H / 2, z: 1 }, zielK = { ...kam }
let fw = 1000, fh = 600, grund = 1, schmal = false, oben = 0 // oben: Platz unter der Auswahl
const markiert = [
  ...$$('.geraet').map(e => { const [, , p, o] = geraete[e.dataset.g]; return [e, p[0] + o[0], p[1] + o[1]] }),
  ...$$('.birne').map(e => [e, ...A[e.dataset.l]]), [$('.sprechblase'), A.homepod[0] - 10, A.homepod[1] - 70]]
function messen() { fw = szene.clientWidth; fh = szene.clientHeight; schmal = fw < 700; oben = innerWidth > 760 ? 62 : 0; grund = Math.min(fw / 1020, (fh - oben) / (H + 30)); luftGroesse(); stelle(0) }
function blick(p, z = 1) { // ohne Punkt: ganzes Haus
  if (ruhig.matches || !p) { zielK.x = 500; zielK.y = H / 2; zielK.z = 1; return }
  zielK.x = p[0]; zielK.y = p[1]; zielK.z = schmal ? z * 1.45 : z
}
function blickAuf(punkte, rand = 150) {
  const xs = punkte.map(p => p[0]), ys = punkte.map(p => p[1]), x0 = Math.min(...xs) - rand, x1 = Math.max(...xs) + rand, y0 = Math.min(...ys) - rand * .8, y1 = Math.max(...ys) + rand * .8
  const z = Math.max(1, Math.min(2, Math.min(fw / (x1 - x0), (fh - oben) / (y1 - y0)) / grund))
  if (ruhig.matches) return blick()
  zielK.x = (x0 + x1) / 2; zielK.y = (y0 + y1) / 2; zielK.z = z
}
function stelle(dt, t = 0) {
  const k = dt ? 1 - Math.exp(-dt * 2.6) : 1
  for (const a of ['x', 'y', 'z']) kam[a] += (zielK[a] - kam[a]) * k
  const atem = ruhig.matches ? 0 : 1, s = grund * kam.z * (1 + atem * Math.sin(t * .4) * .006)
  const tx = fw / 2 - kam.x * s + atem * Math.sin(t * .31) * 4, ty = (fh + oben) / 2 - kam.y * s + atem * Math.cos(t * .27) * 3
  kamera.style.transform = `translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${s.toFixed(4)})`
  for (const [e, x, y] of markiert) { e.style.left = (tx + x * s).toFixed(1) + 'px'; e.style.top = (ty + y * s).toFixed(1) + 'px' }
}
/* ---------- Luft: Sterne und Lichtstaub ---------- */
const luft = $('.luft'), lc = luft.getContext('2d')
const zufall = n => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v) }
const sterne = [...Array(110)].map((_, i) => [zufall(i + 1), zufall(i + 200) * .8, .4 + zufall(i + 400) * 1.1, zufall(i + 600) * 6])
const staub = [...Array(34)].map((_, i) => [zufall(i + 800), zufall(i + 900), .8 + zufall(i + 1000) * 1.8, .01 + zufall(i + 1100) * .025])
let sternHell = 0
function luftGroesse() { const d = Math.min(2, devicePixelRatio || 1); luft.width = fw * d; luft.height = fh * d; lc.setTransform(d, 0, 0, d, 0, 0) }
function malLuft(t, dt) {
  const soll = { morgen: .15, tag: 0, abend: .6, nacht: 1 }[haus.dataset.zeit] ?? .6
  sternHell += (soll - sternHell) * (dt ? 1 - Math.exp(-dt * 1.5) : 1)
  lc.clearRect(0, 0, fw, fh)
  const px = (500 - kam.x) * .05 * kam.z, py = (H / 2 - kam.y) * .05 * kam.z // Sterne wandern langsamer als das Haus
  if (sternHell > .02) for (const [x, y, r, p] of sterne) { lc.fillStyle = `rgba(214,228,255,${sternHell * (.45 + .4 * Math.sin(t * 1.3 + p))})`; lc.beginPath(); lc.arc(x * (fw + 80) - 40 + px, y * fh + py, r, 0, 7); lc.fill() }
  const warm = Object.keys(lampen).filter(l => zustand[l]).length / 5
  for (const m of staub) { const y = 1 - ((t * m[3] + m[1]) % 1), a = Math.sin(y * Math.PI) * .5; lc.fillStyle = warm > .3 ? `rgba(255,214,150,${a})` : `rgba(130,200,255,${a})`; lc.beginPath(); lc.arc((m[0] + Math.sin(t * .3 + m[1] * 9) * .015) * fw, y * fh, m[2], 0, 7); lc.fill() }
}

/* ---------- Zustand der Lampen ---------- */
const zustand = { L1: false, L2: false, L3: false, L4: false, L5: false, tv: false }
function schalte(k, an) {
  zustand[k] = an
  haus.querySelector(`[data-schicht="${k}"]`)?.classList.toggle('an', an)
  haus.querySelector(`.birne[data-l="${k}"]`)?.setAttribute('aria-pressed', an)
  if (k !== 'tv' && an) blitz(A[k], 'warm')
}
function alleAus() { for (const k in zustand) schalte(k, false) }

/* ---------- Ablauf-Hilfen ---------- */
let lauf = 0
const aktiv = id => id === lauf
function blitz(p, art = '') {
  if (ruhig.matches) return
  const c = el('circle', { cx: p[0], cy: p[1], r: 6, class: 'blitz ' + art }, gBlitz)
  setTimeout(() => c.remove(), 900)
}
// Ein Datenpaket fährt eine Bahn ab und zieht eine leuchtende Spur hinter sich her
function paket(name, id, folgen = true) {
  return new Promise(fertig => {
    if (!aktiv(id)) return fertig()
    const bahn = bahnen[name], laenge = bahn.getTotalLength(), typ = bahnenDef[name][0]
    bahn.classList.add('an'); bahn.style.strokeDasharray = laenge; bahn.style.strokeDashoffset = laenge
    const halo = el('circle', { r: 11, class: 'halo ' + typ }, gPakete), kern = el('circle', { r: 5, class: 'kern ' + typ }, gPakete)
    const schweif = ruhig.matches ? [] : [...Array(9)].map((_, i) => el('circle', { r: 4.6 - i * .42, class: 'schweif ' + typ, opacity: .75 - i * .08 }, gPakete))
    const weg = () => { halo.remove(); kern.remove(); schweif.forEach(c => c.remove()) }
    const dauer = ruhig.matches ? 0 : Math.max(650, Math.min(1500, laenge * 1.9)), start = performance.now()
    const schritt = jetzt => {
      if (!aktiv(id)) { weg(); return fertig() }
      const t = dauer ? Math.min(1, (jetzt - start) / dauer) : 1, e = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
      const p = bahn.getPointAtLength(e * laenge)
      for (const c of [halo, kern]) { c.setAttribute('cx', p.x); c.setAttribute('cy', p.y) }
      schweif.forEach((c, i) => { const q = bahn.getPointAtLength(Math.max(0, e * laenge - (i + 1) * 7)); c.setAttribute('cx', q.x); c.setAttribute('cy', q.y) })
      if (folgen) blick([p.x, p.y], 1.75)
      bahn.style.strokeDashoffset = laenge * (1 - e)
      if (t < 1) requestAnimationFrame(schritt)
      else { weg(); blitz([p.x, p.y]); fertig() }
    }
    requestAnimationFrame(schritt)
  })
}
const parallel = (namen, id) => Promise.all(namen.map(n => paket(n, id)))
function spurenAus() { Object.values(bahnen).forEach(b => { b.classList.remove('an'); b.style.strokeDasharray = ''; b.style.strokeDashoffset = '' }) }
function zeige(geraeteListe) { $$('[data-g],[data-lot]').forEach(b => b.classList.toggle('da', geraeteListe.includes(b.dataset.g || b.dataset.lot))) }
function schritt(i) { $$('.info li').forEach((li, k) => { li.classList.toggle('jetzt', k === i); li.classList.toggle('erledigt', k < i) }) }
const zuLampe = l => l === 'L5' ? ['r-rp', 'rp-L5'] : ['r-' + l]
async function anLampen(liste, an, id) {
  // Router schickt die Befehle gleichzeitig los; L5 geht über den Repeater
  blickAuf([R, ...liste.map(l => A[l])], liste.length > 3 ? 260 : 150)
  await Promise.all(liste.map(async l => {
    for (const b of zuLampe(l)) await paket(b, id, false)
    if (aktiv(id)) schalte(l, an)
  }))
}

/* ---------- Abläufe ---------- */
const ablaeufe = {
  app: { titel: 'Licht per App', geraete: ['phone', 'router', 'atv'], start: 'aus', schritte: [
    ['iPhone', 'Ich tippe in der Home-App auf «Alles an».'], ['Apple TV', 'Die Zentrale nimmt den Befehl über das Heimnetz entgegen.'], ['Matter', 'Sie schickt den Befehl an jede Lampe, eine nach der anderen geht an.']],
    async lauf(id) {
      schritt(0); await paket('phone-r', id); await paket('r-atv', id); blitz(A.atv)
      schritt(1); await warte(350); await paket('atv-r', id)
      schritt(2); await anLampen(['L1', 'L2', 'L3', 'L4', 'L5'], true, id) } },
  sprache: { titel: 'Sprachbefehl', geraete: ['homepod', 'router', 'atv'], start: 'aus', schritte: [
    ['HomePod mini', '«Hey Siri, Licht im Wohnzimmer an.»'], ['Apple TV', 'Die Zentrale weiss, welche Lampen im Wohnzimmer stehen.'], ['Matter', 'Nur die Stehlampe und die Lichtleiste gehen an.']],
    async lauf(id) {
      schritt(0); haus.classList.add('spricht'); await warte(1400); haus.classList.remove('spricht')
      await paket('hp-r', id); await paket('r-atv', id); blitz(A.atv)
      schritt(1); await warte(300); await paket('atv-r', id)
      schritt(2); await anLampen(['L1', 'L2'], true, id) } },
  ha: { titel: 'Home Assistant', geraete: ['nas', 'router'], start: 'aus', schritte: [
    ['NAS', 'Home Assistant läuft lokal in Docker. Diesen Teil teste ich gerade.'], ['Automatik', 'Am Abend startet ein Ablauf von selbst, ohne dass jemand eine App öffnet.'], ['Matter', 'Küche, Büro und Schlafzimmer werden hell.']],
    async lauf(id) {
      schritt(0); blitz(A.nas); await warte(400); await paket('nas-r', id)
      schritt(1); await warte(300)
      schritt(2); await anLampen(['L3', 'L4', 'L5'], true, id) } },
  film: { titel: 'Filmabend', geraete: ['phone', 'atv'], start: 'an', schritte: [
    ['iPhone', 'Ich starte die Szene «Filmabend».'], ['Apple TV', 'Der Fernseher geht an, die Zentrale schickt die Befehle los.'], ['Matter', 'Die Lampen gehen aus, nur die Lichtleiste hinter dem Fernseher bleibt.']],
    async lauf(id) {
      schritt(0); await paket('phone-r', id); await paket('r-atv', id); blitz(A.atv)
      schritt(1); schalte('tv', true); await warte(500); await paket('atv-r', id)
      schritt(2); await Promise.all([anLampen(['L1', 'L3', 'L4', 'L5'], false, id), anLampen(['L2'], true, id)]) } },
  dateien: { titel: 'Dateien', geraete: ['pc', 'router', 'nas'], start: 'halb', schritte: [
    ['PC', 'Die Familienablage erscheint in Windows als Netzlaufwerk.'], ['Router', 'Die Daten laufen über Kabel und bleiben im Heimnetz.'], ['NAS', 'Alles liegt zentral an einem Ort bei uns zu Hause.']],
    async lauf(id) {
      for (let i = 0; i < 3 && aktiv(id); i++) {
        schritt(0); await paket('pc-r', id); schritt(1); await paket('r-nas', id); schritt(2); blitz(A.nas); await warte(250) } } },
  offline: { titel: 'Ohne Internet', geraete: ['net', 'phone', 'atv'], start: 'aus', schritte: [
    ['Internet weg', 'Die Leitung nach draussen ist unterbrochen.'], ['Heimnetz läuft', 'Router, Kabel und WLAN funktionieren im Haus weiter.'], ['Licht geht', 'Matter arbeitet lokal, also lassen sich die Lampen weiter schalten.']],
    async lauf(id) {
      schritt(0); haus.classList.add('offline'); await warte(900)
      schritt(1); await paket('phone-r', id); await paket('r-atv', id); blitz(A.atv); await paket('atv-r', id)
      schritt(2); await anLampen(['L1', 'L2', 'L3', 'L4', 'L5'], true, id) } }}
// Tageszeit je Ablauf, damit der Himmel dazu passt
const ZEITEN = { app: 'abend', sprache: 'abend', ha: 'abend', film: 'nacht', dateien: 'tag', offline: 'nacht' }
const himmel = z => { haus.dataset.zeit = z }

/* ---------- Der Film: ein Beispieltag in sechs Szenen ---------- */
const TAG = [
  { uhr: '06:45', titel: 'Der Tag beginnt', zeit: 'morgen', g: ['phone', 'router', 'repeater'], text: 'Ein Tipp auf dem iPhone, und Schlafzimmer und Küche werden hell. Bis zum Nachttisch hilft der WLAN-Repeater.',
    vorher() { alleAus() }, async lauf(id) { await paket('phone-r', id); await anLampen(['L5', 'L3'], true, id) } },
  { uhr: '14:00', titel: 'Dateien für alle', zeit: 'tag', g: ['pc', 'router', 'nas'], text: 'Der PC legt Dateien auf dem NAS ab. Sie laufen nur durchs Heimnetz und bleiben bei uns zu Hause.',
    vorher() { alleAus() }, async lauf(id) { await paket('pc-r', id); await paket('r-nas', id); blitz(A.nas) } },
  { uhr: '18:30', titel: 'Es wird dunkel', zeit: 'abend', g: ['nas', 'router'], text: 'Home Assistant startet einen Ablauf von selbst. Niemand muss dafür eine App öffnen.',
    vorher() { alleAus() }, async lauf(id) { blitz(A.nas); await paket('nas-r', id); await anLampen(['L1', 'L3', 'L4'], true, id) } },
  { uhr: '20:15', titel: 'Filmabend', zeit: 'nacht', g: ['phone', 'atv', 'router'], text: 'Eine Szene genügt: Der Fernseher geht an, die Lampen gehen aus, nur die Lichtleiste bleibt.',
    vorher() { ['L1', 'L3', 'L4'].forEach(l => schalte(l, true)) }, async lauf(id) { await paket('phone-r', id); await paket('r-atv', id); if (!aktiv(id)) return; schalte('tv', true); await paket('atv-r', id); await Promise.all([anLampen(['L1', 'L3', 'L4'], false, id), anLampen(['L2'], true, id)]); if (aktiv(id)) blickAuf([A.tv, A.L1, A.phone], 90) } },
  { uhr: '21:40', titel: 'Internet weg? Egal.', zeit: 'nacht', g: ['net', 'homepod', 'atv', 'router'], text: 'Die Leitung nach draussen fällt aus. Das Licht lässt sich trotzdem schalten, weil Matter lokal arbeitet.',
    vorher() { schalte('L2', true); schalte('tv', true) }, async lauf(id) { blick(netzMitte, 1.9); await warte(700); if (!aktiv(id)) return; haus.classList.add('offline'); await warte(1300); await paket('phone-r', id); await paket('r-atv', id); await paket('atv-r', id); await anLampen(['L1', 'L3', 'L4', 'L5'], true, id) } },
  { uhr: '23:00', titel: 'Gute Nacht', zeit: 'nacht', g: ['phone', 'router'], text: 'Ein letzter Tipp, und Raum für Raum geht das Licht aus.',
    vorher() { ['L1', 'L2', 'L3', 'L4', 'L5'].forEach(l => schalte(l, true)) }, async lauf(id) { await paket('phone-r', id); blick(); for (const l of ['L2', 'L1', 'L3', 'L4', 'L5']) { if (!aktiv(id)) return; schalte('tv', false); if (l === 'L5') await paket('r-rp', id, false); await paket(l === 'L5' ? 'rp-L5' : 'r-' + l, id, false); if (aktiv(id)) schalte(l, false) } } }]
const uhr = $('.uhr'), kapitel = $('.kapitel'), auftakt = $('.auftakt'), knopf = $('.nochmal')
kapitel.innerHTML = TAG.map((k, i) => `<button type="button" data-k="${i}" aria-label="${k.uhr} Uhr: ${k.titel}"><i></i></button>`).join('')
let film = false, szeneNr = 0, laeuftFilm = false
const beschrifte = t => { knopf.dataset.zustand = t; knopf.querySelector('span').textContent = t } // Zustand separat, weil der Text übersetzt wird
function filmAus() { film = laeuftFilm = false; uhr.hidden = kapitel.hidden = true; haus.classList.remove('im-film'); beschrifte('Nochmal abspielen') }
let uhrLauf = 0
function stelleUhr(text) { // Zeiger laufen sichtbar zur neuen Zeit
  const b = uhr.querySelector('b'), min = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m }, von = b.textContent ? min(b.textContent) : min(text) - 45, bis = min(text), s = performance.now(), nr = ++uhrLauf
  if (ruhig.matches) { b.textContent = text; return }
  const f = n => { if (nr !== uhrLauf) return; const t = Math.min(1, (n - s) / 1100), e = 1 - (1 - t) ** 3, m = Math.round(von + (bis - von) * e); b.textContent = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); if (t < 1) requestAnimationFrame(f) }
  requestAnimationFrame(f)
}
async function spiele(n) {
  const id = ++lauf, k = TAG[n]; szeneNr = n; film = laeuftFilm = true
  auftakt.classList.add('weg'); haus.classList.add('im-film', 'gestartet'); haus.classList.remove('frei'); uhr.hidden = kapitel.hidden = false; beschrifte('Anhalten')
  spurenAus(); haus.classList.remove('offline', 'spricht'); zeige(k.g); himmel(k.zeit); stelleUhr(k.uhr); uhr.querySelector('span').textContent = k.titel
  $$('.geraet').forEach(b => b.setAttribute('aria-pressed', false));
  $$('.kapitel button').forEach((b, i) => { b.classList.toggle('fertig', i < n); b.classList.toggle('jetzt', i === n); b.setAttribute('aria-current', i === n) })
  $('.info').innerHTML = `<div class="einzeln glas"><b>Beispieltag, Szene ${n + 1} von ${TAG.length}</b><p>${k.text}</p></div>`
  k.vorher(); if (n !== 3 && n !== 4) schalte('tv', false)
  blick(); await warte(1500); if (!aktiv(id)) return
  await k.lauf(id); if (!aktiv(id)) return
  await warte(2600); if (!aktiv(id)) return
  if (ruhig.matches) { laeuftFilm = false; beschrifte(n < TAG.length - 1 ? 'Nächste Szene' : 'Film nochmal'); return }
  if (n < TAG.length - 1) spiele(n + 1)
  else { laeuftFilm = false; blick(); beschrifte('Film nochmal'); $$('.kapitel button').forEach(b => { b.classList.add('fertig'); b.classList.remove('jetzt') }) }
}
const namen = Object.keys(ablaeufe)
let gewaehlt = 'app'

function starte(name) {
  const id = ++lauf, a = ablaeufe[name]; gewaehlt = name
  filmAus(); auftakt.classList.add('weg'); haus.classList.add('gestartet'); haus.classList.remove('frei'); himmel(ZEITEN[name]); blick()
  spurenAus(); haus.classList.remove('offline', 'spricht'); zeige(a.geraete)
  $$('.geraet').forEach(b => b.setAttribute('aria-pressed', false))
  $('.info').innerHTML = '<ol>' + a.schritte.map(([t, x], i) => `<li class="glas" style="--i:${i}"><b>${t}</b><p>${x}</p></li>`).join('') + '</ol>'
  alleAus()
  if (a.start === 'an') ['L1', 'L2', 'L3', 'L4', 'L5'].forEach(l => schalte(l, true))
  if (a.start === 'halb') ['L2', 'L4'].forEach(l => schalte(l, true))
  warte(900).then(() => aktiv(id) && a.lauf(id)).then(() => { if (aktiv(id)) { schritt(3); return warte(1400) } }).then(() => { if (aktiv(id)) blick() })
}

/* ---------- Bedienung ---------- */
$('.modi').innerHTML = '<div class="tabs" role="tablist" aria-label="Ablauf wählen"><span class="tabs-pille" aria-hidden="true"></span>' +
  namen.map((k, i) => `<button class="tab" role="tab" aria-selected="${i === 0}">${ablaeufe[k].titel}</button>`).join('') + '</div>'
const leiste = tabs($('.modi .tabs'), i => starte(namen[i]))
knopf.addEventListener('click', () => {
  if (!film) return starte(gewaehlt)
  if (laeuftFilm) { ++lauf; laeuftFilm = false; beschrifte('Weiter'); return }
  const text = knopf.dataset.zustand
  spiele(text === 'Film nochmal' ? 0 : text === 'Nächste Szene' ? szeneNr + 1 : szeneNr)
})
$('.film').addEventListener('click', () => spiele(0))
kapitel.addEventListener('click', e => { const b = e.target.closest('button'); if (b) spiele(+b.dataset.k) })
// Tipp auf eine freie Stelle: zurück zum ganzen Haus
szene.addEventListener('click', e => { if (!e.target.closest('button') && !laeuftFilm) blick() })
$('.schilder').addEventListener('click', e => {
  const birne = e.target.closest('.birne'), geraet = e.target.closest('.geraet')
  if (birne) {
    const l = birne.dataset.l, an = !zustand[l], id = ++lauf
    filmAus(); auftakt.classList.add('weg')
    spurenAus(); haus.classList.remove('offline'); zeige(['router', ...(l === 'L5' ? ['repeater'] : [])])
    $('.info').innerHTML = `<div class="einzeln glas"><b>${lampen[l]}</b><p>Der Befehl geht vom Router${l === 'L5' ? ' über den Repeater' : ''} per Matter an die Lampe. Sie ist jetzt ${an ? 'an' : 'aus'}.</p></div>`
    anLampen([l], an, id)
  }
  if (geraet) {
    const [n, , p, , text] = geraete[geraet.dataset.g]
    ++lauf; filmAus(); auftakt.classList.add('weg'); spurenAus(); haus.classList.remove('offline', 'spricht'); zeige([geraet.dataset.g]); blick(p, 1.9)
    $$('.geraet').forEach(b => b.setAttribute('aria-pressed', b === geraet))
    $('.info').innerHTML = `<div class="einzeln glas"><b>${n}</b><p>${text}</p></div>`
  }
})

/* ---------- Auftakt: Kamera fliegt der Glasfaser nach ins Haus ---------- */
async function ankommen() {
  const id = ++lauf
  himmel('abend'); zeige([]); haus.classList.add('frei')
  if (!ruhig.matches) { Object.assign(kam, { x: A.net[0], y: A.net[1] + 20, z: schmal ? 3.6 : 3 }); blick(A.net, 2.4) }
  haus.classList.add('wach'); await warte(700)
  await paket('net-r', id)
  if (!aktiv(id)) return
  blick(); for (const l of ['L3', 'L1', 'L2', 'L4', 'L5']) { if (!aktiv(id)) return; schalte(l, true); await warte(260) }
  if (aktiv(id)) { zeige(schmal ? [] : Object.keys(geraete)); await warte(900) }
  if (aktiv(id)) auftakt.classList.add('da')
}
$('.info').innerHTML = '<div class="einzeln glas"><b>Willkommen</b><p>Starte den Film oder wähl oben einen Ablauf. Tippst du ein Gerät oder eine Lampe an, fährt die Kamera dorthin.</p></div>'
let sichtbar = false, vorher = 0, begonnen = false
function bild(n) { if (!sichtbar) return; const dt = Math.min(.05, (n - vorher) / 1000); vorher = n; stelle(dt, n / 1000); malLuft(n / 1000, dt); if (!ruhig.matches) requestAnimationFrame(bild) }
const an = () => { vorher = performance.now(); requestAnimationFrame(bild) }
new ResizeObserver(() => { messen(); malLuft(0, 0) }).observe(szene)
new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v && !sichtbar) { sichtbar = true; an() } else if (!v) sichtbar = false }).observe(szene)
messen()
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); if (!begonnen) { begonnen = true; if (!lauf) ankommen() } } }, { threshold: .2 }).observe(szene)
/* ---------- Geräteliste: Knopf fährt im Plan zum Gerät ---------- */
document.querySelectorAll('.g-zeigen').forEach(b => b.addEventListener('click', () => {
  begonnen = true; haus.classList.add('wach')
  haus.scrollIntoView({ behavior: ruhig.matches ? 'auto' : 'smooth', block: 'center' })
  $(`.geraet[data-g="${b.dataset.ziel}"]`).click()
}))
})()
