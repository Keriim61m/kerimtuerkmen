/* ==========================================================
   uebergaenge.js – kleine, sorgfältige Übergänge für alle Seiten
   morph   Wort wechselt, gemeinsame Buchstaben gleiten an ihren Platz
   rolle   Ziffern rollen einzeln weiter wie bei einem Zählwerk
   flug    ein Element fliegt im Bogen zum Ziel
   geist   ein Fenster wird in sein Icon gesogen (wie auf dem Mac)
   quetsch eine Markierung dehnt sich unterwegs und federt am Ziel
   Bei «Bewegung reduzieren» wechselt alles ohne Animation.
   ========================================================== */
(() => {
const ruhig = matchMedia('(prefers-reduced-motion: reduce)')
const t = s => window.KT_t ? window.KT_t(s) : s // englische Fassung (en.js)
const WEICH = 'cubic-bezier(.22,1,.36,1)'
const laufend = new WeakMap()
const beende = el => laufend.get(el)?.()

function buchstaben(text) { return [...text].map(z => { const s = document.createElement('span'); s.className = 'ue-z'; s.textContent = z; return s }) }
// Längste gemeinsame Folge: welche Buchstaben bleiben?
function gemeinsam(a, b) {
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const paare = new Map(); let i = 0, j = 0
  while (i < n && j < m) { if (a[i] === b[j]) paare.set(j++, i++); else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++ }
  return paare
}

function morph(el, text) {
  if (!el) return
  beende(el)
  const neu = t(text), alt = el.textContent
  if (alt === neu) return
  if (ruhig.matches || !el.offsetParent) { el.textContent = neu; return }
  const kiste = document.createElement('span'); kiste.className = 'ue-kiste'
  const altZ = buchstaben(alt); kiste.append(...altZ); el.replaceChildren(kiste)
  const r0 = kiste.getBoundingClientRect(), altX = altZ.map(s => s.getBoundingClientRect().left - r0.left)
  const neuZ = buchstaben(neu); kiste.replaceChildren(...neuZ)
  const r1 = kiste.getBoundingClientRect(), neuX = neuZ.map(s => s.getBoundingClientRect().left - r1.left)
  const paare = gemeinsam([...alt], [...neu]), bleibt = new Set(paare.values()), opt = { duration: 420, easing: WEICH, fill: 'backwards' }
  el.setAttribute('aria-label', neu)
  neuZ.forEach((s, j) => {
    if (paare.has(j)) s.animate([{ transform: `translateX(${altX[paare.get(j)] - neuX[j]}px)` }, { transform: 'none' }], opt)
    else s.animate([{ opacity: 0, filter: 'blur(6px)', transform: 'scale(.7)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { ...opt, delay: 90 + j * 9 })
  })
  altZ.forEach((s, i) => {
    if (bleibt.has(i)) return
    s.classList.add('ue-weg'); s.style.left = altX[i] + 'px'; kiste.append(s)
    s.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(6px)' }], { duration: 200, easing: 'ease-out', fill: 'forwards' })
  })
  kiste.animate([{ width: r0.width + 'px' }, { width: r1.width + 'px' }], opt)
  const fertig = () => { clearTimeout(uhr); laufend.delete(el); el.removeAttribute('aria-label'); el.textContent = neu }
  const uhr = setTimeout(fertig, 540 + neu.length * 9); laufend.set(el, fertig)
}

function rolle(el, text, dauer = 900) {
  if (!el) return
  beende(el)
  const neu = t(String(text)), alt = el.textContent
  if (alt === neu) return
  const passt = alt.length === neu.length && [...neu].every((z, i) => z === alt[i] || (/\d/.test(z) && /\d/.test(alt[i])))
  if (!passt) return morph(el, neu)
  if (ruhig.matches || !el.offsetParent) { el.textContent = neu; return }
  const frag = document.createDocumentFragment(), n = neu.length
  el.setAttribute('aria-label', neu)
  let spaetestens = 0
  ;[...neu].forEach((z, i) => {
    if (z === alt[i]) return frag.append(z)
    const folge = []; for (let d = +alt[i]; ; d = (d + 1) % 10) { folge.push(d); if (d === +z) break }
    const fach = document.createElement('span'); fach.className = 'ue-fach'
    const band = document.createElement('span'); band.className = 'ue-band'; band.append(...folge.map(d => Object.assign(document.createElement('span'), { textContent: d })))
    fach.append(Object.assign(document.createElement('span'), { className: 'ue-halt', textContent: z }), band); frag.append(fach)
    const warte = (n - 1 - i) * 70, d = dauer * (.65 + .35 * folge.length / 10); spaetestens = Math.max(spaetestens, warte + d)
    band.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-100 * (folge.length - 1) / folge.length}%)` }], { duration: d, delay: warte, easing: 'cubic-bezier(.3,.9,.3,1)', fill: 'both' })
    band.animate([{ filter: 'blur(0)' }, { filter: 'blur(3.500px)', offset: .22 }, { filter: 'blur(0)', offset: .75 }, { filter: 'blur(0)' }], { duration: d, delay: warte })
  })
  el.replaceChildren(frag)
  const fertig = () => { clearTimeout(uhr); laufend.delete(el); el.removeAttribute('aria-label'); el.textContent = neu }
  const uhr = setTimeout(fertig, spaetestens + 60); laufend.set(el, fertig)
}

// Fliegt als Kopie im Bogen vom Start zum Ziel
function flug(von, nach, dauer = 560) {
  if (ruhig.matches) return Promise.resolve()
  const a = von.getBoundingClientRect(), b = nach.getBoundingClientRect(), k = von.cloneNode(true)
  k.removeAttribute('id'); k.setAttribute('aria-hidden', 'true'); k.tabIndex = -1; k.classList.add('ue-flug')
  const cs = getComputedStyle(von)
  Object.assign(k.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', background: cs.backgroundColor, color: cs.color, borderRadius: cs.borderRadius, font: cs.font, padding: cs.padding })
  document.body.append(k)
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2
  const hoch = Math.min(130, 50 + Math.hypot(dx, dy) * .22), bilder = []
  for (let i = 0; i <= 24; i++) {
    const p = i / 24, x = dx * p, y = dy * p - hoch * 4 * p * (1 - p)
    bilder.push({ transform: `translate(${x}px,${y}px) rotate(${Math.sign(dx || 1) * 7 * Math.sin(p * Math.PI)}deg) scale(${1 + .1 * Math.sin(p * Math.PI)})`, opacity: p > .9 ? 1 - (p - .9) * 6 : 1 })
  }
  return k.animate(bilder, { duration: dauer, easing: 'cubic-bezier(.45,.05,.35,1)' }).finished.catch(() => {}).then(() => k.remove())
}

// Zerlegt das Fenster in waagrechte Streifen und zieht sie wie durch einen Trichter ins Ziel
function geist(fenster, ziel, dauer = 560) {
  if (ruhig.matches) return Promise.resolve()
  const w = fenster.offsetWidth, h = fenster.offsetHeight, N = Math.round(h / (innerWidth < 700 ? 9 : 6)), eltern = fenster.offsetParent
  const e = eltern.getBoundingClientRect(), f = fenster.getBoundingClientRect(), z = ziel.getBoundingClientRect()
  const x0 = f.left - e.left - eltern.clientLeft, y0 = f.top - e.top - eltern.clientTop
  const zx = z.left - f.left + z.width / 2, zy = z.top - f.top + z.height / 2, unten = zy > h / 2
  const huelle = document.createElement('div'); huelle.className = 'ue-geist'; huelle.setAttribute('aria-hidden', 'true')
  Object.assign(huelle.style, { left: x0 + 'px', top: y0 + 'px', width: w + 'px', height: h + 'px' })
  const muster = fenster.cloneNode(true); muster.querySelectorAll('[id]').forEach(n => n.removeAttribute('id')); muster.removeAttribute('role')
  Object.assign(muster.style, { left: 0, top: 0, width: w + 'px', height: h + 'px', boxShadow: 'none' })
  const s = h / N, streifen = [...Array(N)].map((_, i) => {
    const d = document.createElement('div'), k = muster.cloneNode(true)
    Object.assign(d.style, { top: i * s + 'px', height: s + 1 + 'px' }); k.style.top = -i * s + 'px'; d.append(k); huelle.append(d); return d
  })
  fenster.after(huelle); fenster.style.visibility = 'hidden'
  const weich = p => p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2
  return new Promise(fertig => {
    const start = performance.now()
    const bild = jetzt => {
      const p = Math.min(1, (jetzt - start) / dauer)
      streifen.forEach((d, i) => {
        const fern = (unten ? N - 1 - i : i) / (N - 1)                                // 0 = Seite beim Ziel
        const eng = weich(Math.max(0, Math.min(1, p * 2.1 - fern * .75)))             // erst schmal werden …
        const kante = y => { const f = unten ? 1 - y / h : y / h; return y + (zy - y) * weich(Math.max(0, Math.min(1, (p - .22) * 1.95 - f * .52))) } // … dann nachrutschen
        const a = kante(i * s), b = kante((i + 1) * s), zug = weich(Math.max(0, Math.min(1, (p - .22) * 1.95 - fern * .52)))
        const breite = 1 + (z.width / w * .5 - 1) * eng
        d.style.transform = `translate(${(zx - w / 2) * eng}px,${a - i * s}px) scale(${breite},${Math.max(.02, (b - a) / s)})`
        d.style.opacity = zug > .85 ? (1 - zug) / .15 : 1
      })
      if (p < 1) requestAnimationFrame(bild)
      else { huelle.remove(); fenster.style.visibility = ''; ziel.animate([{ scale: 1 }, { scale: '1.200 .86', offset: .3 }, { scale: '.93 1.080', offset: .62 }, { scale: 1 }], { duration: 380, easing: 'ease-out' }); fertig() }
    }
    requestAnimationFrame(bild)
  })
}

// von/nach: { x, y, w, h } – Bewegung mit Dehnen und Nachfedern
function quetsch(el, von, nach) {
  if (ruhig.matches) return
  const dx = nach.x - von.x, dy = nach.y - von.y, quer = Math.abs(dx) >= Math.abs(dy), kraft = Math.min(1, Math.hypot(dx, dy) / 130)
  if (kraft < .05) return
  const s = (a, b) => quer ? `scale(${a},${b})` : `scale(${1 + (b - 1) * .25},${1 + (a - 1) * .8})`
  const st = (q, a, b) => ({ transform: `translate(${von.x + dx * q}px,${von.y + dy * q}px) ${s(1 + a * kraft, 1 + b * kraft)}`, width: von.w + (nach.w - von.w) * Math.min(1, q) + 'px', height: von.h + (nach.h - von.h) * Math.min(1, q) + 'px' })
  el.animate([{ ...st(0, 0, 0), easing: 'cubic-bezier(.5,0,.8,.6)' }, { ...st(.45, .34, -.26), offset: .3, easing: 'cubic-bezier(.2,.5,.4,1)' }, { ...st(1, -.17, .16), offset: .6, easing: 'ease-in-out' }, { ...st(1, .06, -.05), offset: .8, easing: 'ease-in-out' }, st(1, 0, 0)], { duration: 540 })
}

window.UE = { morph, rolle, flug, geist, quetsch }
})()
