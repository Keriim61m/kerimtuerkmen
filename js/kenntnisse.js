/* ==========================================================
   kenntnisse.js – Support-Tickets auf kenntnisse.html
   ========================================================== */
(() => {
const { $, $$, ruhig, tabs, haken } = window.KT
/* ---------- Support-Tickets: Schritt für Schritt gelöst ---------- */
const faelle = [
  ['Der Drucker druckt nicht mehr.', 'Ist er im Netz erreichbar, und hängt ein Auftrag in der Warteschlange?', 'Warteschlange leeren und dem Drucker im DHCP eine feste IP-Adresse reservieren.', 'Wo man selbst sieht, ob ein Druckauftrag hängt.'],
  ['Mein zweiter Monitor bleibt schwarz.', 'Kabel, Eingang am Monitor und Dockingstation, eins nach dem anderen.', 'Dockingstation kurz vom Strom trennen, danach Firmware und Treiber aktualisieren.', 'Mit Windows + P lässt sich die Anzeige selbst umschalten.'],
  ['Ich sehe das gemeinsame Postfach nicht.', 'Fehlt die Berechtigung, oder zeigt Outlook das Postfach nur noch nicht an?', 'Zugriff in Exchange Online vergeben und Outlook neu starten.', 'Nach einer neuen Freigabe kann es etwas dauern, bis das Postfach erscheint.'],
  ['Seit Windows 11 finde ich nichts mehr.', 'Was fehlt im Alltag konkret? Meist geht es um wenige Handgriffe.', 'Startmenü nach links setzen und die wichtigsten Programme anheften.', 'Windows-Taste drücken und lostippen. So findet man jedes Programm.']]
const liste = $('#faelle'), ticket = $('#ticket')
if (liste && ticket) {
  const haekchen = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.5l2.3 2.3 4.7-5"/></svg>'
  liste.insertAdjacentHTML('beforeend', faelle.map((f, i) =>
    `<button class="fall-btn" aria-pressed="${i === 0}">«${f[0]}»<i>${haekchen}</i></button>`).join(''))
  const geloest = new Set(), uhren = []
  // Zahl am Matrix42-Icon: so viele Fälle sind noch offen
  const icon = $$('.hs-flaeche .app').find(b => JSON.parse(b.dataset.app).id === 'matrix42'), zahl = document.createElement('span')
  zahl.className = 'offen-zahl'; zahl.setAttribute('aria-hidden', 'true'); zahl.textContent = faelle.length; icon?.append(zahl)
  const zaehle = () => { const n = faelle.length - geloest.size; if (n) UE.rolle(zahl, n, 500); zahl.classList.toggle('leer', !n) }
  const status = $('.t-status', ticket), statusText = $('.t-status span', ticket)
  function setzeStatus(s, text) {
    status.dataset.s = s; UE.morph(statusText, text)
  }
  function zeige(n) {
    uhren.forEach(clearTimeout); uhren.length = 0
    const f = faelle[n], schritte = $('ol', ticket), ende = $('.ticket-ende', ticket)
    $('.ticket-nr', ticket).textContent = `Fall ${n + 1} von ${faelle.length}`
    $('h3', ticket).textContent = `«${f[0]}»`
    schritte.innerHTML = ['Ich prüfe', 'Ich löse', 'Ich gebe weiter'].map((t, i) => `<li class="glas"><b>${t}</b><p>${f[i + 1]}</p></li>`).join('')
    schritte.style.setProperty('--linie', 0); ende.classList.remove('da'); $('.haken', ende).dataset.state = 'aus'
    status.dataset.s = 'offen'; statusText.textContent = 'Offen'
    const takt = ruhig.matches ? 0 : 520
    uhren.push(setTimeout(() => setzeStatus('arbeit', 'In Arbeit'), takt * .5))
    $$('li', schritte).forEach((li, i) => uhren.push(setTimeout(() => { li.classList.add('da'); schritte.style.setProperty('--linie', (i + 1) / 3) }, takt * (i + 1))))
    uhren.push(setTimeout(() => {
      setzeStatus('geloest', 'Gelöst'); ende.classList.add('da'); haken($('.haken', ende))
      geloest.add(n); zaehle(); $$('.fall-btn', liste)[n].classList.add('geloest')
      UE.rolle($('#fall-zaehler'), geloest.size === faelle.length ? 'Alle vier Fälle gelöst. Danke fürs Mitmachen!' : `${geloest.size} von ${faelle.length} Fällen gelöst`)
    }, takt * 4))
  }
  const leiste = tabs(liste, i => zeige(i))
  // Erst abspielen, wenn das Ticket sichtbar ist
  const start = new IntersectionObserver(e => { if (e[0].isIntersecting) { zeige(0); start.disconnect() } }, { threshold: .35 })
  start.observe(ticket)
}
})()
