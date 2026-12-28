/* ==========================================================
   kenntnisse.js – Support-Tickets auf kenntnisse.html
   ========================================================== */
(() => {
const { $, $$, ruhig, tabs } = window.KT
/* ---------- Support-Tickets: Schritt für Schritt gelöst ---------- */
const faelle = [
  ['Der Drucker druckt nicht mehr.', 'Ist er im Netz erreichbar, und hängt ein Auftrag in der Warteschlange?', 'Warteschlange leeren und dem Drucker im DHCP eine feste IP-Adresse reservieren.', 'Wo man selbst sieht, ob ein Druckauftrag hängt.'],
  ['Mein zweiter Monitor bleibt schwarz.', 'Kabel, Eingang am Monitor und Dockingstation, eins nach dem anderen.', 'Dockingstation kurz vom Strom trennen, danach Firmware und Treiber aktualisieren.', 'Mit Windows + P lässt sich die Anzeige selbst umschalten.'],
  ['Ich sehe das gemeinsame Postfach nicht.', 'Fehlt die Berechtigung, oder zeigt Outlook das Postfach nur noch nicht an?', 'Zugriff in Exchange Online vergeben und Outlook neu starten.', 'Nach einer neuen Freigabe kann es etwas dauern, bis das Postfach erscheint.'],
  ['Seit Windows 11 finde ich nichts mehr.', 'Was fehlt im Alltag konkret? Meist geht es um wenige Handgriffe.', 'Startmenü nach links setzen und die wichtigsten Programme anheften.', 'Windows-Taste drücken und lostippen. So findet man jedes Programm.']]
const liste = $('#faelle'), ticket = $('#ticket')
if (liste && ticket) {
  liste.insertAdjacentHTML('beforeend', faelle.map((f, i) =>
    `<button class="fall-btn" aria-pressed="${i === 0}">«${f[0]}»</button>`).join(''))
  const geloest = new Set(), uhren = []
  function zeige(n) {
    uhren.forEach(clearTimeout); uhren.length = 0
    const f = faelle[n], schritte = $('ol', ticket), ende = $('.ticket-ende', ticket)
    schritte.innerHTML = ['Ich prüfe', 'Ich löse', 'Ich gebe weiter'].map((t, i) => `<li><b>${t}</b><p>${f[i + 1]}</p></li>`).join('')
    ende.classList.remove('da');
    const takt = ruhig.matches ? 0 : 520
    $$('li', schritte).forEach((li, i) => uhren.push(setTimeout(() => li.classList.add('da'), takt * (i + 1))))
    uhren.push(setTimeout(() => {
      ende.classList.add('da')
      geloest.add(n); $$('.fall-btn', liste)[n].classList.add('geloest')
      $('#fall-zaehler').textContent = geloest.size === faelle.length ? 'Alle vier Fälle gelöst. Danke fürs Mitmachen!' : `${geloest.size} von ${faelle.length} Fällen gelöst`
    }, takt * 4))
  }
  const leiste = tabs(liste, i => zeige(i))
  // Erst abspielen, wenn das Ticket sichtbar ist
  const start = new IntersectionObserver(e => { if (e[0].isIntersecting) { zeige(0); start.disconnect() } }, { threshold: .35 })
  start.observe(ticket)
}
})()
