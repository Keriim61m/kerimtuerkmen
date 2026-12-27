/* ==========================================================
   werdegang.js – Zeitleiste (werdegang.html)
   Die Linie füllt sich beim Scrollen, Punkte leuchten der Reihe nach auf.
   ========================================================== */
(() => {
const { $, $$ } = window.KT
const liste = $('#stationen'); if (!liste) return
const punkte = $$(':scope > li', liste)
let wartet = false
function zeichnen() {
  wartet = false
  const r = liste.getBoundingClientRect(), y = innerHeight * .62, ende = scrollY + innerHeight >= document.documentElement.scrollHeight - 4
  liste.style.setProperty('--weg', ende ? 1 : Math.max(0, Math.min(1, (y - r.top) / r.height)))
  punkte.forEach((li, i) => li.classList.toggle('erreicht', ende || i === 0 || li.getBoundingClientRect().top + 12 < y))
}
const melden = () => { if (!wartet) { wartet = true; requestAnimationFrame(zeichnen) } }
addEventListener('scroll', melden, { passive: true }); addEventListener('resize', melden); zeichnen()
})()
