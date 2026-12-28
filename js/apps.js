/* ==========================================================
   apps.js – «Meine Apps» auf kenntnisse.html
   Antippen zeigt rechts die Details, auf dem Handy als Blatt von unten.
   Die Angaben stehen im HTML bei jeder App in data-app.
   ========================================================== */
(() => {
const { $, $$ } = window.KT
const feld = $('#app-detail'); if (!feld) return
const apps = $$('.app'), schmal = matchMedia('(max-width: 860px)')
const gross = s => s[0].toUpperCase() + s.slice(1)
let quelle = null
function zeige(b) {
  const d = JSON.parse(b.dataset.app), kachel = $('.kachel', feld), bild = $('.kachel', b)
  apps.forEach(a => a.setAttribute('aria-pressed', a === b))
  kachel.className = bild.className; kachel.innerHTML = bild.innerHTML
  $('h3', feld).textContent = d.name; $('.d-dauer', feld).textContent = gross(d.dauer); $('.d-einsatz', feld).textContent = gross(d.einsatz)
  $('.d-koennen', feld).textContent = gross(d.koennen); $('.d-text', feld).textContent = d.text
  $('.d-orte', feld).replaceChildren(...d.orte.map(o => Object.assign(document.createElement('li'), { textContent: o })))
}
const zu = () => { feld.classList.remove('offen'); if (schmal.matches) apps.forEach(a => a.setAttribute('aria-pressed', false)); quelle?.focus({ preventScroll: true }); quelle = null }
apps.forEach(b => b.addEventListener('click', e => { zeige(b); if (schmal.matches) { quelle = b; feld.classList.add('offen'); e.stopPropagation() } }))
$('.app-zu', feld).addEventListener('click', zu)
addEventListener('keydown', e => { if (e.key === 'Escape' && quelle) zu() })
document.addEventListener('click', e => { if (quelle && !feld.contains(e.target)) zu() })
zeige(apps[0]); if (schmal.matches) apps[0].setAttribute('aria-pressed', false)
})()
