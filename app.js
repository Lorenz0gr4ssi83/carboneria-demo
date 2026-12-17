// Carboneria Gastronomica - interfaccia (PC e cellulare)
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const euro = (n) => "€ " + Number(n || 0).toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dataOra = (s) => s ? new Date(s).toLocaleString("it-IT", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "";
const CATEGORIE = { vino: "Vino", olio: "Olio", altro: "Altro" };
const SLOGAN = "Il vino buono ha bisogno di tempo. Noi gli diamo anche compagnia.";
const STORIA = "Nato in Romagna, cresciuto un calice alla volta: oggi è il gruppo d'acquisto più grande della zona.";
const fotoDi = (p) => p.foto || segnapostoDi(p);
const app = $("#app");
const conta = (n, uno, tanti) => n + " " + (n === 1 ? uno : tanti);
// icone a linea, sobrie, al posto delle emoji
const ICONE = {
  vetrina: '<path d="M9 3h6l-1 6a3 3 0 0 1-4 0zM12 12v7M8 21h8"/>',
  carrello: '<path d="M3 4h2l2 11h11l2-8H6"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  ordini: '<path d="M4 7l8-4 8 4v10l-8 4-8-4z M4 7l8 4 8-4 M12 11v10"/>',
  "miei-vini": '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.6 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>', messaggi: '<path d="M3 4h13v9H8l-5 4z"/><path d="M19 9h2v9l-3-2.5h-7V13"/>',
  avvisi: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
  profilo: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  "mia-area": '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  "mappa-aree": '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14"/>',
  utenti: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c1-3.5 3.5-5 7-5s6 1.5 7 5M16 4a3.5 3.5 0 0 1 0 7M18 15c2 .5 3.5 2 4 5"/>',
  "ordini-area": '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9z M8.5 11h7 M8.5 15h5"/>',
  gruppi: '<path d="M3 9h18v11H3z M3 9l3-5h12l3 5 M8 9v11 M16 9v11"/>',
  archivio: '<path d="M10 2h4v5l2 3v12H8V10l2-3z M8 14h8"/>',
  voti: '<circle cx="12" cy="14" r="6"/><path d="M8.5 3l3.5 5 3.5-5"/><path d="M12 11l1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2L9 13.3l2-.3z"/>',
  finanze: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  statistiche: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  agenti: '<circle cx="12" cy="7" r="3.5"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6 M12 15l-1.5 3 1.5 3 1.5-3z"/>',
  amministratori: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/>',
  ricevuti: '<path d="M3 9h18v11H3z M3 9l3-5h12l3 5 M12 12v5 M9.5 14.5L12 17l2.5-2.5"/>',
  rappresentanti: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3 M3 12h18"/>',
  fornitori: '<path d="M3 21V9l9-5 9 5v12 M8 21v-6h8v6 M3 21h18"/>',
  listino: '<path d="M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4"/>',
  "miei-gruppi": '<path d="M3 9h18v11H3z M3 9l3-5h12l3 5 M8 9v11 M16 9v11"/>',
  "chat-interna": '<path d="M3 4h13v9H8l-5 4z"/><path d="M19 9h2v9l-3-2.5h-7V13"/>',
  "ordini-agente": '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9z M8.5 11h7 M8.5 15h5"/>',
  account: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c1-3.5 3.5-5 7-5 1.5 0 2.8.3 3.9.8"/><rect x="14" y="14" width="8" height="7" rx="1.5"/><path d="M16 14v-2a2 2 0 0 1 4 0v2"/>',
};
Object.assign(ICONE, {
  carta: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h4"/>',
  satispay: '<circle cx="12" cy="12" r="8"/><path d="M9 14l3-4 3 4"/>',
  telefono: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  banca: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
});
const icona = (k) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE[k] || ""}</svg>`;

let io = null;
let token = localStorage.getItem("token");

async function chiama(metodo, url, corpo) {
  const r = await fetch(url, { method: metodo, headers: { "Content-Type": "application/json", Authorization: "Bearer " + (token || "") },
    body: corpo ? JSON.stringify(corpo) : undefined });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && token) { esci(true); throw new Error(d.errore); }
  if (!r.ok) { const e = new Error(d.errore || "Qualcosa non ha funzionato."); e.stato = r.status; throw e; }
  return d;
}
function avviso(t, tipo = "") {
  const a = $("#avviso"); a.textContent = t; a.className = "avviso visibile " + tipo;
  clearTimeout(avviso.t); avviso.t = setTimeout(() => (a.className = "avviso"), tipo === "errore" ? 9000 : 3200); // gli errori restano il tempo di leggerli
}
function conferma(testo, si = "Sì, elimina") {
  return new Promise((ok) => {
    const d = document.createElement("div"); d.className = "velo";
    d.innerHTML = `<div class="dialogo"><p>${esc(testo)}</p><div class="riga-bottoni"><button class="secondario">Annulla</button><button class="pericolo">${esc(si)}</button></div></div>`;
    document.body.appendChild(d);
    const chiudi = (v) => { d.remove(); ok(v); };
    d.querySelector(".secondario").onclick = () => chiudi(false);
    d.querySelector(".pericolo").onclick = () => chiudi(true);
  });
}
function esci(scaduto) {
  if (!scaduto) chiama("POST", "/api/esci").catch(() => {});
  token = null; io = null; localStorage.removeItem("token"); localStorage.removeItem("tokenPlus"); location.hash = "#/accedi"; mostra();
}

// ---------- carrello (salvato sul dispositivo) ----------
const carrello = {
  leggi() { try { return JSON.parse(localStorage.getItem("carrello") || "{}"); } catch { return {}; } },
  scrivi(c) { localStorage.setItem("carrello", JSON.stringify(c)); aggiornaContatori(); },
  righe(gid) { const c = this.leggi(); return c.gruppo === gid ? c.righe || {} : {}; },
  imposta(gid, pid, q) { let c = this.leggi(); if (c.gruppo !== gid) c = { gruppo: gid, righe: {} }; if (q > 0) c.righe[pid] = q; else delete c.righe[pid]; this.scrivi(c); },
  svuota() { this.scrivi({}); },
  pezzi() { return Object.values(this.leggi().righe || {}).reduce((s, q) => s + q, 0); },
};

// ---------- notifiche ----------
let nonLette = 0;
async function controllaNotifiche() {
  if (!token) return;
  try {
    const lista = await chiama("GET", "/api/notifiche");
    nonLette = lista.filter((n) => !n.letta).length;
    const viste = new Set(JSON.parse(localStorage.getItem("notificheMostrate") || "[]"));
    const nuove = lista.filter((n) => !n.letta && !viste.has(n.id));
    if (nuove.length && "Notification" in window && Notification.permission === "granted" && navigator.serviceWorker) {
      const reg = await navigator.serviceWorker.ready;
      nuove.slice(0, 3).forEach((n) => reg.showNotification(n.titolo, { body: n.testo, icon: "logo.jpg", badge: "logo.jpg", data: { link: n.link }, tag: n.id }));
    }
    nuove.forEach((n) => viste.add(n.id));
    localStorage.setItem("notificheMostrate", JSON.stringify([...viste].slice(-300)));
    aggiornaContatori();
  } catch {}
}
function aggiornaContatori() {
  const b = $('[data-badge="avvisi"]'); if (b) { b.textContent = nonLette; b.hidden = !nonLette; }
  const c = $('[data-badge="carrello"]'); if (c) { const n = carrello.pezzi(); c.textContent = n; c.hidden = !n; }
}
setInterval(controllaNotifiche, 20000);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

// ---------- struttura ----------
const MENU = {
  utente: [["vetrina", "Vetrina", ""], ["carrello", "Carrello", "", "carrello"], ["ordini", "Ordini", ""], ["miei-vini", "I miei vini", ""], ["chat", "Chat", ""], ["avvisi", "Avvisi", "", "avvisi"], ["profilo", "Profilo", ""]],
  agente: [["mia-area", "La mia area", ""], ["utenti", "Clienti", ""], ["ordini-area", "Ordini", ""], ["ricevuti", "Gruppi ricevuti", ""], ["vetrina", "Vetrina", ""], ["archivio", "Vini", ""], ["messaggi", "Messaggi", ""], ["voti", "Voti", ""], ["finanze", "Finanze", ""], ["statistiche", "Statistiche", ""], ["avvisi", "Avvisi", "", "avvisi"], ["profilo", "Profilo", ""]],
  admin: [["gruppi", "Gruppi", ""], ["vetrina", "Vetrina", ""], ["archivio", "Archivio vini", ""], ["mappa-aree", "Mappa aree", ""], ["agenti", "Sub-amministratori", ""], ["rappresentanti", "Agenti", ""], ["utenti", "Clienti", ""], ["ordini-area", "Ordini", ""], ["messaggi", "Messaggi", ""], ["voti", "Voti", ""], ["finanze", "Finanze", ""], ["statistiche", "Statistiche", ""], ["amministratori", "Amministratori", ""], ["avvisi", "Avvisi", "", "avvisi"], ["profilo", "Profilo", ""]],
  rappresentante: [["fornitori", "Fornitori", ""], ["listino", "Listino", ""], ["miei-gruppi", "Gruppi", ""], ["ordini-agente", "Ordini", ""], ["chat-interna", "Messaggi", ""], ["statistiche", "Statistiche", ""], ["avvisi", "Avvisi", "", "avvisi"], ["profilo", "Profilo", ""]],
};
// tab raggruppati (ordine di Lorenzo, 07/12): in alto i gruppi, sotto il titolo le pagine del gruppo aperto
const GRUPPI_MENU = {
  admin: [["vendite", "Vendite", ["gruppi", "ordini-area", "utenti", "vetrina"]], ["vini", "Vini", ["archivio"]], ["rete", "Rete", ["mappa-aree", "agenti", "rappresentanti", "amministratori"]],
    ["comunica", "Comunicazioni", ["messaggi", "avvisi", "voti"]], ["conti", "Conti", ["finanze", "statistiche"]], ["profilo", "Profilo", ["profilo"]]],
  agente: [["area", "Area", ["mia-area", "utenti"]], ["vendite", "Vendite", ["ordini-area", "ricevuti", "vetrina"]], ["vini", "Vini", ["archivio"]],
    ["comunica", "Comunicazioni", ["messaggi", "avvisi", "voti"]], ["conti", "Conti", ["finanze", "statistiche"]], ["profilo", "Profilo", ["profilo"]]],
};
// Amministratore+ (ordine di Lorenzo, 15/12): ruolo «admin» con «super»; solo le cose che gli altri profili non possono fare:
// gli ordini di tutti e gli account (per la privacy non entra nel profilo degli altri); il resto lo fa l'Amministratore
MENU.adminplus = [["ordini-area", "Ordini", ""], ["account", "Account", ""], ["avvisi", "Avvisi", "", "avvisi"], ["profilo", "Profilo", ""]];
GRUPPI_MENU.adminplus = [["ordini", "Ordini", ["ordini-area"]], ["account", "Account", ["account"]], ["avvisi", "Avvisi", ["avvisi"]], ["profilo", "Profilo", ["profilo"]]];
const chiaveRuolo = () => (io && io.ruolo === "admin" && io.super ? "adminplus" : io.ruolo);
const RUOLO = { utente: "", agente: "Sub-amministratore", rappresentante: "Agente", admin: "Amministratore", adminplus: "Amministratore+" };
// versione Demo (Avvia Demo.cmd): i 5 profili dell'app con i loro nomi
let DEMO = false;
const PROFILI_DEMO = [["adminplus", "Amministratore+", "Paolo Rinaldi"], ["admin", "Amministratore", "Enzo Buonocore"], ["agente", "Sub-amministratore", "Matteo Fabbri"], ["rappresentante", "Agente", "Stefano Raimondo"], ["utente", "Utente", "Lorenzo Grassi"]];
// Demo: passa a un altro profilo senza uscire, con menu, permessi e dati di quel profilo
async function cambiaProfiloDemo(ruolo) {
  if (!io || ruolo === chiaveRuolo()) return;
  const r = await chiama("POST", "/api/demo/entra", { ruolo }).catch((e) => avviso(e.message, "errore"));
  if (!r) return;
  if (typeof statoAnalisi !== "undefined") { statoAnalisi.livelli = []; statoAnalisi.filtri = {}; }
  localStorage.removeItem("tokenPlus"); // cambio profilo Demo: niente «Torna al tuo profilo» rimasto da «Entra» dell'Amministratore+
  const prima = location.hash; entra(r);
  if (location.hash === prima) route();
}

function barraScorre() {
  const m = document.querySelector(".menu"); if (!m) return;
  const segna = () => { const piu = m.scrollWidth - m.clientWidth > 4;
    m.classList.toggle("altro-destra", piu && m.scrollLeft < m.scrollWidth - m.clientWidth - 4); m.classList.toggle("altro-sinistra", piu && m.scrollLeft > 4); };
  const al = m.querySelector("[data-altro]");
  if (al) al.addEventListener("click", (e) => { e.preventDefault(); const ap = m.classList.toggle("aperto"); al.querySelector("span:last-child").textContent = ap ? "Chiudi" : "Altro"; segna(); });
  const a = m.querySelector("a.attivo"); if (a && m.scrollWidth > m.clientWidth) m.scrollLeft = a.offsetLeft - (m.clientWidth - a.offsetWidth) / 2;
  m.addEventListener("scroll", segna, { passive: true }); segna();
}
function cornice(pagina, html) {
  const tutte = MENU[chiaveRuolo()], gm = GRUPPI_MENU[chiaveRuolo()];
  const nomeDi = Object.fromEntries(tutte.map((v) => [v[0], v]));
  // con i gruppi: in alto un tab per gruppo (porta alla sua prima pagina), il gruppo della pagina aperta è attivo
  const gAperto = gm ? gm.find(([, , l]) => l.includes(pagina)) || null : null;
  const voci = gm ? gm.map(([k, t, l]) => [l[0], t, "", l.includes("avvisi") ? "avvisi" : (nomeDi[l[0]] || [])[3], k]) : tutte;
  const paginaVera = pagina;
  if (gAperto) pagina = gAperto[2][0];
  const sotto = gAperto && gAperto[2].length > 1 ? `<nav class="sottomenu" aria-label="${esc(gAperto[1])}">${gAperto[2].map((k) => `<a href="#/${k}" class="${k === paginaVera ? "attivo" : ""}">${esc(nomeDi[k][1])}</a>`).join("")}</nav>` : "";
  html = sotto + html;
  app.innerHTML = `
    <header class="testata ${voci.length > 8 ? "molti" : ""}">
      <a class="marchio" href="#/${voci[0][0]}"><img src="logo.jpg" alt="Logo"><small>Carboneria Gastronomica</small></a>
      ${RUOLO[chiaveRuolo()] ? `<span class="ruolo">${RUOLO[chiaveRuolo()]}</span>` : ""}
      <nav class="menu ${voci.length > 7 ? "lunga" : ""}">${voci.map(([k, t, i, b]) => `<a href="#/${k}" class="${k === pagina ? "attivo" : ""}"><span class="ico">${icona(k)}</span><span>${t}</span>${b ? `<em data-badge="${b}" hidden></em>` : ""}</a>`).join("")}${voci.length > 7 ? `<a href="#" class="voce-altro" data-altro><span class="ico"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></span><span>Altro</span></a>` : ""}</nav>
    </header>
    ${DEMO ? `<div class="barra-demo"><span>Versione Demo · profilo:</span><span class="profili-demo">${PROFILI_DEMO.map(([r, t, n]) => `<button type="button" data-profilo-demo="${r}" class="${r === chiaveRuolo() ? "attivo" : ""}" aria-pressed="${r === chiaveRuolo()}"><b>${t}</b> ${n}</button>`).join("")}</span></div>` : ""}
    ${barraAlPosto()}
    <main class="contenuto">${html}</main>`;
  attivaBarraAlPosto();
  if (DEMO) $$("[data-profilo-demo]").forEach((b) => (b.onclick = () => cambiaProfiloDemo(b.dataset.profiloDemo)));
  aggiornaContatori();
  barraScorre();
}

// ---------- accesso e registrazione ----------
function paginaAccesso(scheda = "accedi") {
  const parametri = new URLSearchParams(location.hash.split("?")[1] || "");
  app.innerHTML = `
    <div class="ingresso">
      <div class="ingresso-logo"><img src="logo.jpg" alt="Logo"><h1>Carboneria Gastronomica</h1><p class="slogan">${SLOGAN}</p><p class="storia">${STORIA}</p><img class="foto-accesso" src="grafica/accesso.jpg" alt=""></div>
      <div class="scheda-ingresso">
        <div class="linguette">
          <a href="#/accedi" class="${scheda === "accedi" ? "attiva" : ""}">Entra</a>
          <a href="#/registrati" class="${scheda === "registrati" ? "attiva" : ""}">Registrati</a>
          <a href="#/invito" class="${scheda === "invito" ? "attiva" : ""}">Ho un invito</a>
        </div>
        <div id="corpo-ingresso"></div>
      </div>
    </div>`;
  const c = $("#corpo-ingresso");
  if (scheda === "accedi") {
    c.innerHTML = `<form id="f">
      <label>Mail<input name="email" type="email" autocomplete="username" required></label>
      <label>Password<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="primario largo">Entra</button></form>`;
    $("#f").onsubmit = async (e) => { e.preventDefault(); entra(await chiama("POST", "/api/accedi", dati(e.target)).catch(errForm)); };
    // versione Demo: un pulsante per profilo, con i dati di esempio di ottobre-novembre
    if (DEMO) {
      c.insertAdjacentHTML("afterbegin", `<div class="demo-profili"><b>Versione Demo</b><p class="nota">Scegli il profilo con cui entrare: vedi menu, pagine e permessi di quel profilo.</p>
        ${PROFILI_DEMO.map(([r, t, n]) => `<button type="button" class="secondario largo" data-demo="${r}"><span>${t}</span><small>${n}</small></button>`).join("")}</div>`);
      $$("[data-demo]", c).forEach((b) => (b.onclick = async () => entra(await chiama("POST", "/api/demo/entra", { ruolo: b.dataset.demo }).catch(errForm))));
    }
  }
  if (scheda === "registrati") {
    c.innerHTML = `<form id="f">
      <div class="due"><label>Nome *<input name="nome" required autocomplete="given-name"></label><label>Cognome *<input name="cognome" required autocomplete="family-name"></label></div>
      <div class="due"><label>Cellulare *<input name="cellulare" type="tel" required autocomplete="tel"></label><label>Mail *<input name="email" type="email" required autocomplete="email"></label></div>
      <label>Comune di consegna *${campoComune()}</label>
      <label>Indirizzo<input name="indirizzo" autocomplete="street-address"></label>
      <label>Password * <small>(almeno 8 caratteri)</small><input name="password" type="password" minlength="8" required autocomplete="new-password"></label>
      <label class="spunta"><input type="checkbox" name="maggiorenne" required> Dichiaro di essere maggiorenne</label>
      <p class="nota">* dati obbligatori</p>
      <button class="primario largo">Crea il mio profilo</button></form>`;
    attivaComune(c);
    $("#f").onsubmit = async (e) => { e.preventDefault(); const d = dati(e.target); d.maggiorenne = e.target.maggiorenne.checked; entra(await chiama("POST", "/api/registrati", d).catch(errForm)); };
  }
  if (scheda === "invito") {
    c.innerHTML = `<form id="fc"><p class="nota">Sub-amministratori e agenti si registrano solo con il codice d'invito ricevuto dall'amministratore.</p>
      <label>Codice d'invito<input name="codice" required value="${esc(parametri.get("codice") || "")}" style="text-transform:uppercase"></label>
      <button class="primario largo">Continua</button></form><div id="passo2"></div>`;
    const verifica = async (codice) => {
      const inv = await chiama("GET", "/api/invito?codice=" + encodeURIComponent(codice)).catch(errForm); if (!inv) return;
      $("#fc").hidden = true;
      $("#passo2").innerHTML = `<div class="riquadro-aree" ${inv.aree.length ? "" : "hidden"}><b>Le tue aree</b>${inv.aree.map((a) => `<span class="pastiglia">${esc(a.nome)}${a.principale ? " ★" : ""}</span>`).join("")}
        <small>★ = sub-amministratore principale</small></div>
        <form id="f"><input type="hidden" name="codice" value="${esc(codice)}">
        <div class="due"><label>Nome *<input name="nome" required></label><label>Cognome *<input name="cognome" required></label></div>
        <div class="due"><label>Data di nascita *<input name="dataNascita" type="date" required></label><label>Codice fiscale *<input name="codiceFiscale" required maxlength="16" style="text-transform:uppercase"></label></div>
        <label>Indirizzo di residenza *<input name="indirizzo" required></label>
        <label>Comune di residenza *${campoComune()}</label>
        <div class="due"><label>Cellulare *<input name="cellulare" type="tel" required></label><label>Mail *<input name="email" type="email" required value="${esc(inv.email)}"></label></div>
        <label>Password * <small>(almeno 8 caratteri)</small><input name="password" type="password" minlength="8" required></label>
        <p class="nota">* tutti i dati sono obbligatori</p>
        <button class="primario largo">Completa la registrazione</button></form>`;
      attivaComune($("#passo2"));
      $("#f").onsubmit = async (e) => { e.preventDefault(); entra(await chiama("POST", "/api/registra-agente", dati(e.target)).catch(errForm)); };
    };
    $("#fc").onsubmit = (e) => { e.preventDefault(); verifica(e.target.codice.value.trim()); };
    if (parametri.get("codice")) verifica(parametri.get("codice"));
  }
}
function dati(form) { const o = {}; new FormData(form).forEach((v, k) => (o[k] = typeof v === "string" ? v.trim() : v)); return o; }
function errForm(e) { avviso(e.message, "errore"); return null; }
function entra(r) {
  if (!r) return;
  token = r.token; localStorage.setItem("token", token); io = r.utente;
  location.hash = "#/" + MENU[chiaveRuolo()][0][0]; controllaNotifiche();
}

// campo comune con ricerca nell'elenco ISTAT
let ELENCO = null;
function campoComune(valore = "", nome = "") {
  return `<div class="campo-comune"><input class="cerca-comune" placeholder="Scrivi il nome del comune…" value="${esc(nome)}" autocomplete="off" required>
    <input type="hidden" name="comune" value="${esc(valore)}"><ul class="suggerimenti"></ul></div>`;
}
function attivaComune(radice) {
  $$(".campo-comune", radice).forEach((box) => {
    const inp = $(".cerca-comune", box), nas = $('input[name="comune"]', box), ul = $("ul", box);
    inp.oninput = async () => {
      nas.value = ""; const t = inp.value.trim().toLowerCase(); if (t.length < 2) { ul.innerHTML = ""; return; }
      ELENCO ||= await (await fetch("geo/elenco-comuni.json")).json();
      const prov = await provinceIndice();
      const ris = ELENCO.filter((c) => c[1].toLowerCase().startsWith(t)).slice(0, 8);
      ul.innerHTML = ris.map((c) => `<li data-c="${c[0]}" data-n="${esc(c[1] + " (" + prov[c[2]] + ")")}"><b>${esc(c[1])}</b><small>${esc(prov[c[2]] || "")}</small></li>`).join("");
      $$("li", ul).forEach((li) => (li.onclick = () => { nas.value = li.dataset.c; inp.value = li.dataset.n; ul.innerHTML = ""; inp.setCustomValidity(""); }));
    };
    inp.onblur = () => setTimeout(() => { ul.innerHTML = ""; inp.setCustomValidity(nas.value ? "" : "Scegli il comune dall'elenco"); }, 200);
  });
}
let PROV = null;
async function provinceIndice() {
  if (!PROV) { const l = await (await fetch("geo/province.json")).json(); PROV = {}; l.forEach((p) => (PROV[p.c] = p.s)); }
  return PROV;
}

// ---------- UTENTE ----------
const partitaScelta = () => { const s = localStorage.getItem("partita"); return s ? "?gruppo=" + encodeURIComponent(s) : ""; };
async function paginaVetrina() {
  const v = await chiama("GET", "/api/vetrina" + partitaScelta());
  // gruppi in arrivo (17/12): sempre in vetrina, con la data di apertura
  const arrivo = (v.inArrivo || []).length ? `<section class="in-arrivo"><h3>In arrivo</h3>${v.inArrivo.map((x) =>
    `<div class="arrivo"><b>${esc(x.titolo)}</b><small>${esc(x.codice || "")}</small><span>Apre il ${dataOra(x.inizio)} · chiude il ${dataOra(x.fine)}</span>${x.descrizione ? `<p>${esc(x.descrizione)}</p>` : ""}</div>`).join("")}</section>` : "";
  if (!v.gruppo) {
    return cornice("vetrina", `<div class="vuoto-grande"><img src="logo.jpg" alt=""><h2>Nessun gruppo aperto</h2>
      <p>${v.prossimo ? "Il prossimo gruppo, «" + esc(v.prossimo.titolo) + "», apre il " + dataOra(v.prossimo.inizio) + "." : "Ti avviseremo appena esce il prossimo gruppo d'acquisto."}</p></div>${arrivo}`);
  }
  const g = v.gruppo, righe = carrello.righe(g.id);
  localStorage.setItem("partita", g.id);
  const scelta = (v.aperti || []).length > 1 ? `<nav class="partite" aria-label="Gruppi d'acquisto aperti">${v.aperti.map((x) =>
    `<button class="partita ${x.id === g.id ? "attiva" : ""}" data-partita="${x.id}"><b>${esc(x.titolo)}</b><small>${esc(x.codice || "")} · chiude ${dataOra(x.fine)}</small></button>`).join("")}</nav>` : "";
  const cats = Object.keys(CATEGORIE).filter((k) => v.prodotti.some((p) => p.categoria === k));
  // anteprima (ordine di Lorenzo, 15/12): amministratore e sub-amministratore vedono la vetrina come i clienti, ma non comprano
  const compra = io.ruolo === "utente";
  cornice("vetrina", `${scelta}
    <section class="eroe">
      <div><span class="occhiello">Gruppo d'acquisto aperto · ${esc(g.codice || "")}</span><h1>${esc(g.titolo)}</h1><p>${esc(g.descrizione)}</p></div>
      <div class="conto"><small>Chiude tra</small><b id="conto">…</b><small>${dataOra(g.fine)}</small></div>
    </section>
    ${arrivo}
    <div class="firma"><p class="slogan">${SLOGAN}</p><p class="storia">${STORIA}</p></div>
    <div class="filtri">${["tutti", ...cats].map((k, i) => `<button class="filtro ${i ? "" : "attivo"}" data-c="${k}">${k === "tutti" ? "Tutti" : CATEGORIE[k]}</button>`).join("")}</div>
    <section class="prodotti">${v.prodotti.map((p) => `
      <article class="prodotto" data-cat="${p.categoria}">
        <div class="foto" data-scheda="${p.vinoId}" title="Apri la scheda del vino"><img src="${esc(fotoDi(p))}" data-ripiego="${esc(segnapostoDi(p))}" alt="${esc(p.nome)}" loading="lazy"></div>
        <div class="dati"><span class="etichetta-cat">${CATEGORIE[p.categoria]}</span><h3 data-scheda="${p.vinoId}">${esc(p.nome)}</h3><p>${esc(p.descrizione)}</p>
          <div class="acquista"><b class="prezzo">${euro(p.prezzo)}</b>${compra ? `
            <div class="quantita" data-id="${p.id}"><button data-d="-1" aria-label="Meno">−</button><input type="number" min="0" max="999" value="${righe[p.id] || 0}" aria-label="Quantità"><button data-d="1" aria-label="Più">+</button></div>` : ""}
          </div>
          ${compra ? `<button class="primario largo aggiungi" data-id="${p.id}">${righe[p.id] ? "Aggiorna il carrello" : "Aggiungi al carrello"}</button>` : ""}
        </div>
      </article>`).join("")}</section>
    ${compra ? `<a href="#/carrello" class="barra-carrello" id="barra" hidden></a>` : ""}`);
  const aggiornaBarra = () => {
    if (!compra) return;
    const r = carrello.righe(g.id), n = Object.values(r).reduce((s, q) => s + q, 0);
    const tot = Object.entries(r).reduce((s, [pid, q]) => s + q * ((v.prodotti.find((p) => p.id === pid) || {}).prezzo || 0), 0);
    const b = $("#barra"); b.hidden = !n; b.innerHTML = `<span><span class="ico-pag">${icona("carrello")}</span> ${n} ${n === 1 ? "pezzo" : "pezzi"} · <b>${euro(tot)}</b></span><span>Vai al carrello ›</span>`;
  };
  aggiornaBarra();
  $$(".quantita").forEach((q) => {
    const inp = $("input", q);
    $$("button", q).forEach((b) => (b.onclick = () => { inp.value = Math.max(0, Math.min(999, (parseInt(inp.value) || 0) + Number(b.dataset.d))); }));
  });
  $$(".aggiungi").forEach((b) => (b.onclick = () => {
    const q = parseInt($(`.quantita[data-id="${b.dataset.id}"] input`).value) || 0;
    carrello.imposta(g.id, b.dataset.id, q);
    b.textContent = q ? "Aggiorna il carrello" : "Aggiungi al carrello";
    avviso(q ? "Nel carrello: " + q + " × " + v.prodotti.find((p) => p.id === b.dataset.id).nome : "Tolto dal carrello", "ok");
    aggiornaBarra();
  }));
  $$(".filtro").forEach((f) => (f.onclick = () => {
    $$(".filtro").forEach((x) => x.classList.toggle("attivo", x === f));
    $$(".prodotto").forEach((p) => (p.hidden = f.dataset.c !== "tutti" && p.dataset.cat !== f.dataset.c));
  }));
  const fine = new Date(g.fine).getTime();
  const tic = () => {
    const el = $("#conto"); if (!el) return clearInterval(t);
    const s = Math.max(0, Math.floor((fine - Date.now()) / 1000));
    const gg = Math.floor(s / 86400), hh = Math.floor((s % 86400) / 3600), mm = Math.floor((s % 3600) / 60);
    el.textContent = gg ? `${gg} g ${hh} h` : `${hh} h ${mm} min`;
    el.parentElement.classList.toggle("urgente", s < 5 * 3600);
  };
  const t = setInterval(tic, 30000); tic();
  $$("[data-partita]").forEach((b) => b.addEventListener("click", () => { localStorage.setItem("partita", b.dataset.partita); paginaVetrina(); }));
}

async function paginaCarrello() {
  const [v, buoni] = await Promise.all([chiama("GET", "/api/vetrina" + partitaScelta()), chiama("GET", "/api/buoni")]);
  const credito = buoni.reduce((s, b) => s + b.residuo, 0);
  const r = v.gruppo ? carrello.righe(v.gruppo.id) : {};
  const righe = Object.entries(r).map(([pid, q]) => ({ p: v.prodotti.find((x) => x.id === pid), q })).filter((x) => x.p);
  if (!righe.length) return cornice("carrello", `<div class="vuoto-grande"><img src="logo.jpg" alt=""><h2>Il carrello è vuoto</h2><p>Scegli le quantità nella vetrina e aggiungi i prodotti.</p><a class="primario" href="#/vetrina">Vai alla vetrina</a></div>`);
  const tot = righe.reduce((s, x) => s + x.p.prezzo * x.q, 0);
  cornice("carrello", `<h1 class="titolo">Il tuo carrello</h1>
    <div class="carrello">
      <section class="righe-carrello">${righe.map(({ p, q }) => `
        <div class="riga-carrello"><img src="${esc(fotoDi(p))}" data-ripiego="${esc(segnapostoDi(p))}" alt=""><div><b>${esc(p.nome)}</b><small>${euro(p.prezzo)} a bottiglia</small></div>
          <div class="quantita" data-id="${p.id}"><button data-d="-1">−</button><input type="number" value="${q}" min="0" max="999"><button data-d="1">+</button></div>
          <b class="importo">${euro(p.prezzo * q)}</b></div>`).join("")}
      </section>
      <aside class="riepilogo">
        <div class="totale"><span>Totale</span><b>${euro(tot)}</b></div>
        <h3>Come vuoi pagare?</h3>
        <div class="metodi">${[["carta", "Carta di credito", "carta"], ["satispay", "Satispay", "satispay"], ["googlepay", "Google Pay", "telefono"], ["applepay", "Apple Pay", "telefono"], ["bonifico", "Bonifico bancario", "banca"]]
          .map(([k, t, i], n) => `<label class="metodo"><input type="radio" name="pag" value="${k}" ${n ? "" : "checked"}><span class="ico-pag">${icona(i)}</span>${t}</label>`).join("")}</div>
        ${credito > 0 ? `<label class="spunta buono"><input type="checkbox" id="usa-buoni" checked> Usa i tuoi buoni: ${euro(credito)} di credito</label>` : ""}
        <p class="nota" id="nota-bon" hidden>Con il bonifico l'ordine è confermato quando arriva il pagamento.</p>
        <button class="primario largo" id="invia">Invia l'ordine</button>
        <p class="nota">Prova: il pagamento è simulato, nessun addebito reale.</p>
      </aside>
    </div>`);
  $$(".riga-carrello .quantita").forEach((qd) => {
    const inp = $("input", qd);
    const salva = () => { carrello.imposta(v.gruppo.id, qd.dataset.id, Math.max(0, parseInt(inp.value) || 0)); paginaCarrello(); };
    $$("button", qd).forEach((b) => (b.onclick = () => { inp.value = Math.max(0, (parseInt(inp.value) || 0) + Number(b.dataset.d)); salva(); }));
    inp.onchange = salva;
  });
  $$('input[name="pag"]').forEach((x) => (x.onchange = () => ($("#nota-bon").hidden = x.value !== "bonifico" || !x.checked)));
  $("#invia").onclick = async () => {
    const pag = $('input[name="pag"]:checked').value;
    const o = await chiama("POST", "/api/ordini", { gruppoId: v.gruppo.id, pagamento: pag, usaBuoni: !!($("#usa-buoni") && $("#usa-buoni").checked), righe: righe.map(({ p, q }) => ({ prodottoId: p.id, quantita: q })) }).catch(errForm);
    if (!o) return;
    carrello.svuota(); avviso("Ordine " + o.codice + " inviato", "ok"); location.hash = "#/ordini";
  };
}

const SEQUENZA = ["Ordine inviato", "In attesa di bonifico", "Pagamento confermato", "Gruppo chiuso", "Ordinato al produttore", "Arrivato in magazzino", "In consegna", "Consegnato"];
const tappeDi = (o) => SEQUENZA.filter((x) => x !== "In attesa di bonifico" || o.pagamento === "Bonifico bancario");
function prossimoDi(o) { const t = tappeDi(o), i = t.indexOf(o.stato); return i >= 0 && i < t.length - 1 ? t[i + 1] : null; }
const pagatoOrdine = (o) => SEQUENZA.indexOf(o.stato) >= SEQUENZA.indexOf("Pagamento confermato");
// soldi entrati davvero per un ordine (come nel server): servono nella pagina dell'agente e nella proposta di annullo al cliente
const incassatoDi = (o) => o.incassato ?? Math.round((o.totale - (o.sconto || 0)) * 100) / 100;
const classeStato = (o) => o.stato === "Annullato" ? "s-annullato" : o.stato === "In attesa di bonifico" || o.daPagare > 0 ? "s-attesa" : o.stato === "Consegnato" ? "s-fine" : "";
const restituito = (o) => o.annullato && o.annullato.importo > 0 ? (o.annullato.restituzione === "buono" ? `Restituiti ${euro(o.annullato.importo)} con un buono` : `Rimborso di ${euro(o.annullato.importo)}`) : "";
async function paginaOrdini() {
  const lista = await chiama("GET", "/api/ordini");
  cornice("ordini", `<h1 class="titolo">I miei ordini</h1>
    ${lista.length ? lista.map((o) => `<article class="ordine apribile" data-ordine="${o.id}" title="Clic per il riepilogo dei vini">
      <header><b class="codice">${esc(o.codice)}</b><span class="stato ${classeStato(o)}">${o.daPagare > 0 ? "Differenza da pagare" : esc(o.stato)}</span></header>
      <small>Partita ${esc(o.partita || "")} · ${esc(o.gruppo)} · ${dataOra(o.creato)} · ${esc(o.pagamento)}</small>
      ${linea(o)}
      <ul>${o.righe.map((r) => `<li><span>${r.quantita} × ${esc(r.nome)}</span><span>${euro(r.prezzo * r.quantita)}</span></li>`).join("")}</ul>
      ${o.modificaProposta && o.modificaProposta.annulla ? `<div class="proposta"><b>Il tuo referente propone di annullare l'ordine</b><p>Motivo indicato dal tuo referente: ${esc(o.modificaProposta.motivo)}</p>
        <p>${pagatoOrdine(o) ? `Quello che hai pagato, ${euro(incassatoDi(o))}, ti torna ${o.modificaProposta.restituzione === "buono" ? "come buono per il prossimo acquisto" : "con un rimborso"}.` : "Non hai ancora pagato niente: l'ordine si chiude e basta."}</p>` : o.modificaProposta ? `<div class="proposta"><b>Il tuo referente propone una modifica</b><p>Motivo indicato dal tuo referente: ${esc(o.modificaProposta.motivo)}</p>
        <ul>${o.modificaProposta.righe.map((r) => `<li><span>${r.quantita} × ${esc(r.nome)}</span><span>${euro(r.prezzo * r.quantita)}</span></li>`).join("")}</ul>
        <p>Nuovo totale <b>${euro(o.modificaProposta.totale)}</b> (prima ${euro(o.totale)})${o.modificaProposta.totale < o.totale && pagatoOrdine(o) ? (o.modificaProposta.restituzione === "rimborso" ? " · la differenza ti viene rimborsata" : " · la differenza diventa un buono") : ""}${o.modificaProposta.totale > o.totale ? " · la differenza è da pagare" : ""}</p>` : ""}${o.modificaProposta ? `
        <div class="riga-bottoni"><button class="primario" data-ok="${o.id}"${o.modificaProposta.annulla ? " data-annullo" : ""}>Autorizzo</button><button class="secondario" data-no="${o.id}">Rifiuto</button></div></div>` : ""}
      ${o.sconto ? `<p class="nota">Buoni usati: ${euro(o.sconto)} · pagato ${euro(o.daPagareOra)}</p>` : ""}
      ${o.stato === "Annullato" ? `<p class="nota">Ordine annullato il ${new Date(o.annullato.quando).toLocaleDateString("it-IT", { dateStyle: "long" })}${restituito(o) ? " · " + restituito(o) : ""}${o.rimborso ? (o.rimborso.fatto ? " (fatto)" : " (in arrivo)") : ""}.</p>` : o.rimborso ? `<p class="nota">Rimborso di ${euro(o.rimborso.importo)} ${o.rimborso.fatto ? "fatto" : "in arrivo"}.</p>` : ""}
      ${o.buonoEmesso ? `<p class="nota">Buono emesso: ${esc(o.buonoEmesso)}</p>` : ""}${o.daPagare > 0 ? (o.differenzaBonifico ? `<p class="nota">Differenza di ${euro(o.daPagare)}: bonifico in attesa di arrivo.</p>`
        : `<div class="paga-differenza"><b>Differenza da pagare: ${euro(o.daPagare)}</b><p class="nota">La modifica che hai autorizzato aumenta il totale.</p>
        <div class="riga-bottoni"><select aria-label="Come pagare la differenza"><option value="carta">Carta di credito</option><option value="satispay">Satispay</option><option value="googlepay">Google Pay</option><option value="applepay">Apple Pay</option><option value="bonifico">Bonifico bancario</option></select>
        <button class="primario" data-paga-diff="${o.id}">Paga ${euro(o.daPagare)}</button></div></div>`) : ""}
      <footer><span>${o.stato === "Consegnato" ? "Consegnato il <b>" + new Date((o.storia.find((x) => x.stato === "Consegnato") || {}).quando).toLocaleDateString("it-IT", { dateStyle: "long" }) + "</b>" : o.consegnaPrevista ? "Consegna prevista: <b>" + new Date(o.consegnaPrevista).toLocaleDateString("it-IT", { dateStyle: "long" }) + "</b>" : ""}</span><b>${euro(o.totale)}</b></footer>
    </article>`).join("") : `<div class="vuoto-grande"><img src="logo.jpg" alt=""><h2>Nessun ordine</h2><p>Qui trovi lo storico dei tuoi acquisti.</p></div>`}`);
  attivaRisposte();
  $$("article.ordine[data-ordine]").forEach((a) => a.addEventListener("click", (e) => {
    if (e.target.closest("button, select, input, a")) return;
    riepilogoOrdine(lista.find((o) => o.id === a.dataset.ordine));
  }));
}
function attivaRisposte() {
  $$("[data-paga-diff]").forEach((b) => (b.onclick = async () => {
    const pag = b.closest(".paga-differenza").querySelector("select").value;
    if (await chiama("POST", `/api/ordini/${b.dataset.pagaDiff}/differenza`, { pagamento: pag }).catch(errForm)) {
      avviso(pag === "bonifico" ? "Bonifico segnalato: il tuo referente lo conferma quando arriva" : "Differenza pagata", "ok"); paginaOrdini(); }
  }));
  $$("[data-ok],[data-no]").forEach((b) => (b.onclick = async () => {
    const ok = !!b.dataset.ok;
    // l'annullo non si può più disfare: prima una conferma
    if (ok && b.hasAttribute("data-annullo") && !(await conferma("Annullare l'ordine? Dopo non si può più tornare indietro.", "Sì, annulla l'ordine"))) return;
    const r = await chiama("POST", `/api/ordini/${b.dataset.ok || b.dataset.no}/modifica`, { accetta: ok }).catch(errForm);
    if (r) { avviso(ok ? (r.stato === "Annullato" ? "Ordine annullato" : "Modifica autorizzata") : "Modifica rifiutata", "ok"); paginaOrdini(); }
  }));
}
// riepilogo di un ordine: vini comprati con quantità, prezzo per bottiglia e totale (si apre con un clic sull'ordine)
function riepilogoOrdine(o) {
  if (!o) return;
  const righe = o.stato === "Annullato" && o.righeAnnullate ? o.righeAnnullate : o.righe;
  const tot = righe.reduce((s, r) => s + r.prezzo * r.quantita, 0);
  const d = document.createElement("div"); d.className = "velo";
  d.innerHTML = `<div class="dialogo largo-d riepilogo-ordine"><h3>Ordine ${esc(o.codice)}</h3>
    <p class="nota">${o.cliente ? esc(o.cliente) + " · " : ""}${esc(o.gruppo || "")} · ${esc(o.stato)}</p>
    <table><thead><tr><th>Vino</th><th>Bottiglie</th><th>Prezzo per bottiglia</th><th>Totale</th></tr></thead>
    <tbody>${righe.map((r) => `<tr><td>${esc(r.nome)}</td><td>${r.quantita}</td><td>${euro(r.prezzo)}</td><td>${euro(r.prezzo * r.quantita)}</td></tr>`).join("")}</tbody>
    <tfoot><tr><td colspan="3">Totale dell'ordine</td><td>${euro(tot)}</td></tr></tfoot></table>
    <div class="riga-bottoni"><button class="primario" type="button">Chiudi</button></div></div>`;
  document.body.appendChild(d);
  const chiudi = () => d.remove();
  d.querySelector("button").onclick = chiudi; d.onclick = (e) => { if (e.target === d) chiudi(); };
}
function linea(o) {
  if (o.stato === "Annullato") return "";
  const t = tappeDi(o), at = t.indexOf(o.stato);
  const quando = (p) => { const x = (o.storia || []).find((s) => s.stato === p); return x ? new Date(x.quando).toLocaleDateString("it-IT", { day: "numeric", month: "short" }) : ""; };
  return `<ol class="linea">${t.map((p, i) => `<li class="${i < at ? "fatto" : i === at ? "fatto attuale" : ""}"><i></i><span>${p}</span><em>${quando(p)}${p === "In consegna" && o.consegnaPrevista && o.stato !== "Consegnato" ? (quando(p) ? " · " : "") + "prevista " + new Date(o.consegnaPrevista).toLocaleDateString("it-IT", { day: "numeric", month: "short" }) : ""}</em></li>`).join("")}</ol>`;
}

async function paginaAvvisi() {
  const lista = await chiama("GET", "/api/notifiche");
  cornice("avvisi", `<div class="titolo-riga"><h1 class="titolo">Avvisi</h1>${permessoBottone()}</div>
    ${lista.length ? `<div class="avvisi">${lista.map((n) => `<a class="avviso-riga ${n.letta ? "" : "nuovo"}" href="${esc(n.link || "#/avvisi")}"><b>${esc(n.titolo)}</b><span>${esc(n.testo)}</span><small>${dataOra(n.quando)}</small></a>`).join("")}</div>`
      : `<div class="vuoto-grande"><h2>Nessun avviso</h2></div>`}`);
  attivaPermesso();
  if (lista.some((n) => !n.letta)) { await chiama("POST", "/api/notifiche/lette"); nonLette = 0; aggiornaContatori(); }
}
function permessoBottone() {
  if (!("Notification" in window)) return "";
  return Notification.permission === "granted" ? `<span class="nota">Notifiche attive su questo dispositivo</span>` : `<button class="secondario" id="permesso"><span class="ico-pag">${icona("avvisi")}</span> Attiva le notifiche</button>`;
}
function attivaPermesso() {
  const b = $("#permesso"); if (b) b.onclick = async () => { await Notification.requestPermission(); avviso(Notification.permission === "granted" ? "Notifiche attivate" : "Notifiche non attivate"); route(); };
}

async function paginaProfilo() {
  io = await chiama("GET", "/api/io");
  const ag = io.ruolo === "agente" || io.ruolo === "rappresentante";
  cornice("profilo", `<h1 class="titolo">Il mio profilo</h1>
    <div class="griglia-profilo">
      <form id="f" class="pannello">
        <h3>I miei dati</h3>
        <div class="due"><label>Nome *<input name="nome" value="${esc(io.nome)}" required></label><label>Cognome *<input name="cognome" value="${esc(io.cognome)}" required></label></div>
        <div class="due"><label>Cellulare *<input name="cellulare" value="${esc(io.cellulare)}" required></label><label>Mail *<input name="email" type="email" value="${esc(io.email)}" required></label></div>
        ${ag ? `<div class="due"><label>Data di nascita *<input name="dataNascita" type="date" value="${esc(io.dataNascita)}" required></label><label>Codice fiscale *<input name="codiceFiscale" value="${esc(io.codiceFiscale)}" required></label></div>` : ""}
        ${io.ruolo !== "admin" ? `<label>Comune${ag ? " *" : ""}${campoComune(io.comune, io.nomeComune)}</label><label>Indirizzo${ag ? " *" : ""}<input name="indirizzo" value="${esc(io.indirizzo)}"></label>` : ""}
        <details><summary>Cambia password</summary><div class="due"><label>Password attuale<input name="vecchiaPassword" type="password"></label><label>Nuova password<input name="nuovaPassword" type="password" minlength="8"></label></div></details>
        <button class="primario">Salva</button>
      </form>
      <div class="pannello">
        ${io.agente ? `<h3>Il tuo referente · ${esc(io.agente.ruolo || "")}</h3><p><b>${esc(io.agente.nome)}</b><br>${esc(io.agente.cellulare)}<br>${esc(io.agente.email)}</p>` : ""}
        ${ag && io.aree ? `<h3>Le mie aree</h3><p>${io.aree.map((a) => `<span class="pastiglia">${esc(a.nome)}${a.principale ? " ★" : ""}</span>`).join("")}</p>` : ""}
        <h3>Notifiche</h3><p>${permessoBottone() || "Questo programma di navigazione non gestisce le notifiche."}</p>
        <h3>Installa l'app</h3><p class="nota">Sul cellulare: menu del programma di navigazione › «Aggiungi a schermata Home». Su iPhone le notifiche arrivano solo dopo questo passaggio.</p>
        <button class="secondario" id="esci">Esci</button>
      </div>
    </div>`);
  attivaComune(app); attivaPermesso();
  $("#esci").onclick = () => esci();
  $("#f").onsubmit = async (e) => { e.preventDefault(); const r = await chiama("PUT", "/api/io", dati(e.target)).catch(errForm); if (r) { avviso("Dati salvati", "ok"); io = r; } };
}

// ---------- AGENTE e AMMINISTRATORE ----------
async function paginaMiaArea() {
  const [m, me] = await Promise.all([chiama("GET", "/api/mappa"), chiama("GET", "/api/io")]);
  cornice("mia-area", `<h1 class="titolo">La mia area di vendita</h1>
    <p>${me.aree.map((a) => `<span class="pastiglia">${esc(a.nome)}${a.principale ? " ★ principale" : ""}</span>`).join("") || "Nessuna area assegnata."}</p>
    <div id="mappa"></div>`);
  // se le zone dell'agente stanno in una sola regione, la mappa si apre già su quella regione, con la sua area colorata
  const regioni = new Set(m.assegnazioni.filter((a) => !a.agenteId || a.agenteId === me.id).map((a) => (a.tipo === "regione" ? a.codice : a.dentro && a.dentro.regione)).filter(Boolean));
  new Mappa($("#mappa"), { modo: "vedi", mia: true, assegnazioni: m.assegnazioni, agenti: m.agenti, livello: regioni.size === 1 ? { tipo: "regione", codice: [...regioni][0] } : undefined });
}

async function paginaUtenti() {
  const r = await chiama("GET", "/api/area/utenti");
  // amministratore (ordine di Lorenzo, 17/12): tutti i clienti, a chi è assegnato ognuno e la possibilità di cambiarlo
  const admin = !Array.isArray(r), lista = admin ? r.clienti : r;
  const scelta = (u) => `<select class="assegna" data-cliente="${u.id}" aria-label="Assegnato a"><option value="">Amministratore</option>${r.sub.map((s) =>
    `<option value="${s.id}" ${s.id === u.gestoreId ? "selected" : ""}>${esc(s.nome)} · sub-amministratore</option>`).join("")}</select>${u.areaDi !== u.gestore ? `<small>Area di ${esc(u.areaDi)}</small>` : ""}`;
  cornice("utenti", `<h1 class="titolo">${admin ? "Clienti" : "I miei clienti"} <small>(${lista.length})</small></h1>
    ${admin ? `<p class="nota">Di default i clienti sono tuoi, in tutta Italia. Le aree date a un sub-amministratore valgono per i clienti nuovi; chi c'era già resta tuo finché non lo assegni. Puoi tenere tuo anche un cliente nell'area di un sub-amministratore.</p>` : ""}
    <div class="tabella"><table><thead><tr><th>Nome</th><th>Comune</th><th>Cellulare</th><th>Mail</th><th>Ordini</th>${admin ? "<th>Assegnato a</th>" : ""}</tr></thead>
    <tbody>${lista.map((u) => `<tr><td>${esc(u.nome)} ${esc(u.cognome)}</td><td>${esc(u.nomeComune)}</td><td>${esc(u.cellulare)}</td><td>${esc(u.email)}</td><td>${u.ordini}</td>${admin ? `<td data-l="Assegnato a">${scelta(u)}</td>` : ""}</tr>`).join("") || `<tr><td colspan="6">Nessun cliente.</td></tr>`}</tbody></table></div>`);
  $$("select.assegna").forEach((s) => (s.onchange = async () => {
    const x = await chiama("PUT", "/api/area/utenti/" + s.dataset.cliente + "/gestore", { gestoreId: s.value }).catch((e) => avviso(e.message, "errore"));
    if (x) { avviso("Cliente assegnato a " + x.gestore, "ok"); paginaUtenti(); }
  }));
}

async function paginaOrdiniArea(cerca = "") {
  const lista = await chiama("GET", "/api/area/ordini");
  const tot = lista.filter(pagatoOrdine).reduce((s, o) => s + incassatoDi(o), 0);
  const attesa = lista.filter((o) => o.stato === "In attesa di bonifico");
  cornice("ordini-area", `<h1 class="titolo">Ordini ${io.ruolo === "agente" ? "della mia area" : ""}</h1>
    <div class="numeri quattro"><div><small>Ordini</small><b>${lista.length}</b></div><div><small>Incassato</small><b>${euro(tot)}</b></div><div><small>Bonifici da ricevere</small><b>${attesa.length} · ${euro(attesa.reduce((s, o) => s + o.totale, 0))}</b></div><div><small>Differenze da incassare</small><b>${euro(lista.reduce((s, o) => s + (o.daPagare > 0 ? o.daPagare : 0), 0))}</b></div></div>
    <div class="filtri-vini"><input type="search" id="cerca-codice" placeholder="Cerca per codice (es. GA-2026-11-0002) o cliente…" value="${esc(cerca)}"></div>
    <div class="tabella"><table><thead><tr><th>Codice</th><th>Cliente</th><th>Pagamento</th><th>Totale</th><th>Stato</th><th>Prossima tappa</th><th></th></tr></thead>
    <tbody id="righe-ordini"></tbody></table></div>`);
  const righe = (l) => l.map((o) => { const dopo = prossimoDi(o); return `<tr class="apribile" data-ordine="${o.id}" title="Clic per il riepilogo dei vini"><td><b class="codice">${esc(o.codice)}</b><small>${esc(o.gruppo)}</small></td>
      <td>${esc(o.cliente)}<small>${esc(o.comune)}</small></td><td>${esc(o.pagamento)}</td><td>${euro(o.totale)}${pagatoOrdine(o) && Math.abs(incassatoDi(o) - o.totale) > 0.005 ? `<small>Incassati ${euro(incassatoDi(o))}${o.sconto ? " · buono usato " + euro(o.sconto) : ""}${o.buonoEmesso ? " · reso con buono" : ""}</small>` : ""}${restituito(o) && !(o.rimborso && !o.rimborso.fatto) ? `<small>${restituito(o)}${o.rimborso ? " · fatto" : ""}</small>` : ""}${o.rimborso && !o.rimborso.fatto ? `<small class="da-incassare">Rimborso da fare ${euro(o.rimborso.importo)}</small><button class="secondario piccolo" data-rimborso="${o.id}">Rimborso fatto</button>` : ""}${o.daPagare > 0 ? `<small class="da-incassare">Da incassare ${euro(o.daPagare)}${o.differenzaBonifico ? " (bonifico)" : ""}</small>` : ""}${o.differenzaBonifico && o.daPagare > 0 ? `<button class="secondario piccolo" data-diff-ok="${o.id}">Bonifico ricevuto</button>` : ""}</td>
      <td><span class="stato ${classeStato(o)}">${esc(o.stato)}</span>${o.daPagare > 0 ? `<small class="da-incassare">Differenza da pagare</small>` : ""}${o.consegnaPrevista && o.stato !== "Consegnato" ? `<small>Consegna prevista ${new Date(o.consegnaPrevista).toLocaleDateString("it-IT")}</small>` : ""}</td>
      <td>${o.stato === "Annullato" ? `<small>Annullato</small>` : dopo === "Consegnato" && o.modificaProposta ? `<small>Si consegna dopo la risposta del cliente</small>` : dopo === "Gruppo chiuso" ? `<small>Passa da solo a «Gruppo chiuso» alla chiusura della partita</small>` : dopo ? `<div class="avanza">${dopo === "In consegna" ? `<input type="date" class="data-consegna" aria-label="Consegna prevista">` : ""}
        <button class="primario piccolo" data-avanza="${o.id}" data-stato="${esc(dopo)}">${dopo === "Pagamento confermato" && o.stato === "In attesa di bonifico" ? "Bonifico ricevuto" : "Passa a: " + esc(dopo)}</button></div>` : `<small>Completato</small>`}</td>
      <td>${o.stato === "Consegnato" || o.stato === "Annullato" ? "" : o.modificaProposta ? `<small>${o.modificaProposta.annulla ? "Annullo" : "Modifica"} in attesa del cliente</small>` : `<button class="secondario piccolo" data-mod="${o.id}">Modifica</button>`}</td></tr>`; }).join("") || `<tr><td colspan="7">Nessun ordine.</td></tr>`;
  const mostra = () => {
    const t = $("#cerca-codice").value.trim().toLowerCase();
    $("#righe-ordini").innerHTML = righe(lista.filter((o) => !t || o.codice.toLowerCase().includes(t) || o.cliente.toLowerCase().includes(t)));
    $$("tr[data-ordine]").forEach((tr) => tr.addEventListener("click", (e) => {
      if (e.target.closest("button, select, input, a")) return;
      riepilogoOrdine(lista.find((o) => o.id === tr.dataset.ordine));
    }));
    $$("[data-mod]").forEach((b) => (b.onclick = () => editorModifica(lista.find((o) => o.id === b.dataset.mod), () => paginaOrdiniArea($("#cerca-codice").value))));
    $$("[data-rimborso]").forEach((b) => (b.onclick = async () => {
      if (await chiama("POST", `/api/area/ordini/${b.dataset.rimborso}/rimborso-fatto`).catch(errForm)) { avviso("Rimborso segnato come fatto", "ok"); paginaOrdiniArea($("#cerca-codice").value); }
    }));
    $$("[data-diff-ok]").forEach((b) => (b.onclick = async () => {
      if (await chiama("POST", `/api/area/ordini/${b.dataset.diffOk}/differenza-ricevuta`).catch(errForm)) { avviso("Differenza incassata", "ok"); paginaOrdiniArea($("#cerca-codice").value); }
    }));
    $$("[data-avanza]").forEach((b) => (b.onclick = async () => {
      const d = b.parentElement.querySelector(".data-consegna");
      if (d && !d.value) return avviso("Indica la data di consegna prevista.", "errore");
      const corpo = { stato: b.dataset.stato }; if (d) corpo.consegnaPrevista = d.value;
      if (await chiama("POST", `/api/area/ordini/${b.dataset.avanza}/stato`, corpo).catch(errForm)) { avviso("Stato aggiornato: il cliente riceve la notifica", "ok"); paginaOrdiniArea($("#cerca-codice").value); }
    }));
  };
  $("#cerca-codice").oninput = mostra; mostra();
}

// gruppi d'acquisto (amministratore, o agente con delega)
async function paginaGruppi() {
  const lista = await chiama("GET", "/api/gruppi");
  let agenti = [];
  if (io.ruolo === "admin") agenti = (await chiama("GET", "/api/agenti")).agenti;
  const adesso = Date.now();
  const statoG = (g) => !g.pubblicato ? ["Bozza", "bozza"] : new Date(g.fine) < adesso ? ["Chiuso", "chiuso"] : new Date(g.inizio) > adesso ? ["Programmato", "prog"] : ["Aperto", "aperto"];
  cornice("gruppi", `<div class="titolo-riga"><h1 class="titolo">Gruppi d'acquisto <small>· le partite del mese</small></h1>${io.ruolo === "admin" ? `<button class="primario" id="nuovo">+ Nuovo gruppo</button>` : ""}</div>
    ${io.ruolo === "agente" && !lista.length ? `<p class="nota">Nessun gruppo ti è stato affidato dall'amministratore.</p>` : ""}
    <div id="editor"></div>
    <div class="gruppi">${lista.map((g) => { const [t, c] = statoG(g); return `<article class="gruppo">
      <header><b>${esc(g.titolo)}</b><span class="stato g-${c}">${t}</span></header><b class="codice">${esc(g.codice || "")}</b>
      <small>Dal ${dataOra(g.inizio)} al ${dataOra(g.fine)} · ${conta(g.prodotti.length, "prodotto", "prodotti")} · ${conta(g.ordini, "ordine", "ordini")}${(g.agentiIds || []).length ? " · " + conta(g.agentiIds.length, "agente", "agenti") : ""}${(g.sub || []).length ? " · " + conta(g.sub.length, "sub-amministratore", "sub-amministratori") : ""}</small>
      <div class="miniature">${g.prodotti.slice(0, 8).map((p) => `<img src="${esc(fotoDi(p))}" data-ripiego="${esc(segnapostoDi(p))}" title="${esc(p.nome)}" data-scheda="${p.vinoId}">`).join("")}</div>
      <button class="secondario" data-apri="${g.id}">Apri e modifica</button></article>`; }).join("")}</div>`);
  const nuovo = $("#nuovo");
  if (nuovo) nuovo.onclick = () => editorGruppo(null, agenti);
  $$("[data-apri]").forEach((b) => (b.onclick = () => editorGruppo(lista.find((g) => g.id === b.dataset.apri), agenti)));
}
const perInput = (s) => { if (!s) return ""; const d = new Date(s); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
function editorGruppo(g, agenti) {
  const ed = $("#editor");
  ed.innerHTML = `<section class="pannello editor">
    <h2>${g ? "Modifica il gruppo <span class=\"codice\">" + esc(g.codice) + "</span>" : "Nuovo gruppo d'acquisto"}</h2>${g ? "" : `<p class="nota">Il codice della partita (es. GA-2026-11) si genera da solo al salvataggio.</p>`}
    <form id="fg">
      <label>Nome del gruppo *<input name="titolo" value="${esc(g?.titolo)}" placeholder="Es. Gruppo di gennaio" required></label>
      <label>Descrizione<textarea name="descrizione" rows="2">${esc(g?.descrizione)}</textarea></label>
      <div class="due"><label>Inizio (data e ora) *<input name="inizio" type="datetime-local" value="${perInput(g?.inizio)}" required></label>
      <label>Fine (data e ora) *<input name="fine" type="datetime-local" value="${perInput(g?.fine)}" required></label></div>
      ${io.ruolo === "admin" ? `<div id="struttura-gruppo"></div>` : ""}
      <div class="riga-bottoni"><button class="primario">Salva</button>${g && !g.pubblicato ? `<button type="button" class="oro" id="pubblica">Pubblica e avvisa i clienti</button>` : ""}
      ${g && io.ruolo === "admin" ? `<button type="button" class="pericolo" id="elimina">Elimina il gruppo</button>` : ""}<button type="button" class="secondario" id="chiudi">Chiudi</button></div>
    </form>
    ${g ? `<div id="selezione"></div>` : ""}
  </section>`;
  ed.scrollIntoView({ behavior: "smooth" });
  if (io.ruolo === "admin") sezioneStruttura(g);
  $("#chiudi").onclick = () => (ed.innerHTML = "");
  $("#fg").onsubmit = async (e) => {
    e.preventDefault(); const d = { ...dati(e.target), ...leggiStruttura() }; delete d.agente;
    d.inizio = new Date(d.inizio).toISOString(); d.fine = new Date(d.fine).toISOString();
    const r = await chiama(g ? "PUT" : "POST", "/api/gruppi" + (g ? "/" + g.id : ""), d).catch(errForm);
    if (r) { avviso("Gruppo salvato", "ok"); await paginaGruppi(); editorGruppo((await chiama("GET", "/api/gruppi")).find((x) => x.id === r.id), agenti); }
  };
  const pb = $("#pubblica");
  if (pb) pb.onclick = async () => {
    if (await chiama("POST", `/api/gruppi/${g.id}/pubblica`).catch(errForm)) { avviso("Gruppo pubblicato: i clienti ricevono la notifica", "ok"); paginaGruppi(); }
  };
  const el = $("#elimina");
  if (el) el.onclick = async () => {
    if (!(await conferma("Eliminare il gruppo «" + g.titolo + "» e i suoi prodotti?"))) return;
    if (await chiama("DELETE", "/api/gruppi/" + g.id).catch(errForm)) { avviso("Gruppo eliminato", "ok"); paginaGruppi(); }
  };
  if (!g) return;
  sezioneSelezione(g, agenti);
}
function riduciFoto(file) {
  return new Promise((ok) => {
    const img = new Image(); img.onload = () => {
      const k = Math.min(1, 1200 / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", 0.85));
    };
    img.src = URL.createObjectURL(file);
  });
}

// mappa generale delle aree (amministratore)
async function paginaMappaAree() {
  const m = await chiama("GET", "/api/mappa");
  const per = {};
  m.assegnazioni.forEach((a) => (per[a.tipo + ":" + a.codice] ||= { nome: a.nome, tipo: a.tipo, codice: a.codice, lista: [] }).lista.push(a));
  const nomeAg = (id) => (m.agenti.find((x) => x.id === id) || {}).nome || "";
  cornice("mappa-aree", `<h1 class="titolo">Mappa delle aree</h1>
    ${m.avvisi ? `<p class="allarme">⚠ ${esc(m.avvisi)}</p>` : ""}
    <div class="due-colonne"><div id="mappa"></div>
    <aside class="pannello"><h3>Aree assegnate</h3>
      ${Object.values(per).map((z) => `<div class="zona-riga"><b>${esc(z.nome)}</b><small>${z.tipo}</small>
        ${z.lista.map((a) => `<label class="spunta"><input type="radio" name="p-${z.tipo}-${z.codice}" ${a.principale ? "checked" : ""} data-tipo="${z.tipo}" data-codice="${z.codice}" data-agente="${a.agenteId}"> ${esc(nomeAg(a.agenteId))} ${a.principale ? "<em>principale</em>" : ""}</label>`).join("")}</div>`).join("") || "<p>Nessuna area assegnata. Invita un sub-amministratore dalla pagina Sub-amministratori.</p>"}
      <p class="nota">Ogni area ha un solo sub-amministratore principale: sceglilo con il pallino.</p></aside></div>`);
  new Mappa($("#mappa"), { modo: "vedi", assegnazioni: m.assegnazioni, agenti: m.agenti });
  $$(".zona-riga input").forEach((r) => (r.onchange = async () => {
    if (await chiama("POST", "/api/principale", { tipo: r.dataset.tipo, codice: r.dataset.codice, agenteId: r.dataset.agente }).catch(errForm)) { avviso("Sub-amministratore principale aggiornato", "ok"); paginaMappaAree(); }
  }));
}

// agenti e inviti (amministratore)
async function paginaAgenti() {
  const [d, m] = await Promise.all([chiama("GET", "/api/agenti"), chiama("GET", "/api/mappa")]);
  cornice("agenti", `<div class="titolo-riga"><h1 class="titolo">Sub-amministratori</h1><button class="primario" id="invita">+ Invita un sub-amministratore</button></div>
    <div id="editor"></div>
    <div class="gruppi">${d.agenti.map((a) => `<article class="gruppo"><header><b>${esc(a.nome)} ${esc(a.cognome)}</b></header>
      <small>${esc(a.email)} · ${esc(a.cellulare)} · ${esc(a.nomeComune)}</small>
      <p>${a.aree.map((x) => `<span class="pastiglia">${esc(x.nome)}${x.principale ? " ★" : ""}</span>`).join("") || "Nessuna area"}</p>
      <button class="secondario" data-aree="${a.id}">Cambia le aree</button></article>`).join("") || "<p>Nessun sub-amministratore registrato.</p>"}</div>
    ${d.inviti.length ? `<h2>Inviti in attesa</h2><div class="tabella"><table><thead><tr><th>Mail</th><th>Codice</th><th>Aree</th><th></th></tr></thead><tbody>
      ${d.inviti.map((i) => `<tr><td>${esc(i.email)}</td><td><b class="codice">${i.codice}</b></td><td>${i.aree.map((a) => esc(a.nome) + (a.principale ? " ★" : "")).join(", ")}</td><td><button class="pericolo piccolo" data-annulla="${i.id}">Annulla</button></td></tr>`).join("")}</tbody></table></div>` : ""}`);
  $("#invita").onclick = () => editorAree(null, d, m);
  $$("[data-aree]").forEach((b) => (b.onclick = () => editorAree(d.agenti.find((a) => a.id === b.dataset.aree), d, m)));
  $$("[data-annulla]").forEach((b) => (b.onclick = async () => {
    if (!(await conferma("Annullare questo invito? Il codice non funzionerà più.", "Sì, annulla"))) return;
    await chiama("DELETE", "/api/inviti/" + b.dataset.annulla).catch(errForm); paginaAgenti();
  }));
}
function editorAree(agente, d, m) {
  const ed = $("#editor");
  const sel = new Map();
  if (agente) agente.aree.forEach((a) => sel.set(a.tipo + ":" + a.codice, { ...a, regione: a.tipo === "regione" ? a.codice : a.dentro.regione, provincia: a.tipo === "provincia" ? a.codice : a.dentro.provincia }));
  const altri = m.assegnazioni.filter((a) => !agente || a.agenteId !== agente.id);
  ed.innerHTML = `<section class="pannello editor"><h2>${agente ? "Aree di " + esc(agente.nome + " " + agente.cognome) : "Invita un nuovo sub-amministratore"}</h2>
    ${agente ? "" : `<label>Mail del sub-amministratore *<input id="mail" type="email" placeholder="nome@esempio.it" required></label>`}
    <div class="due-colonne"><div id="mappa-sel"></div>
    <aside><h3>Aree scelte</h3><div id="scelte"></div>
      <p class="nota">★ = sub-amministratore principale. Un'area senza altri sub-amministratori ha per forza lui come principale.</p>
      <div class="riga-bottoni"><button class="primario" id="salva-aree">${agente ? "Salva le aree" : "Crea l'invito"}</button><button class="secondario" id="chiudi">Chiudi</button></div>
      <div id="esito"></div></aside></div></section>`;
  ed.scrollIntoView({ behavior: "smooth" });
  const occupata = (s) => altri.some((a) => a.tipo === s.tipo && a.codice === s.codice);
  const elenco = () => {
    $("#scelte").innerHTML = [...sel.values()].map((s) => {
      if (!occupata(s)) s.principale = true;
      return `<div class="scelta"><span>${esc(s.nome)} <small>${s.tipo}</small></span>
        <label class="spunta"><input type="checkbox" data-k="${s.tipo}:${s.codice}" ${s.principale ? "checked" : ""} ${occupata(s) ? "" : "disabled"}> ★ principale</label>
        <button class="piccolo secondario" data-via="${s.tipo}:${s.codice}" aria-label="Togli">✕</button></div>`;
    }).join("") || `<p class="nota">Tocca la mappa o cerca un nome per aggiungere regioni, province o comuni.</p>`;
    $$("#scelte input").forEach((c) => (c.onchange = () => (sel.get(c.dataset.k).principale = c.checked)));
    $$("#scelte [data-via]").forEach((b) => (b.onclick = () => { sel.delete(b.dataset.via); mappa.aggiorna({ selezione: sel }); elenco(); }));
  };
  const mappa = new Mappa($("#mappa-sel"), { modo: "scegli", selezione: sel, assegnazioni: altri, agenti: m.agenti, onCambia: elenco });
  elenco();
  $("#chiudi").onclick = () => (ed.innerHTML = "");
  $("#salva-aree").onclick = async () => {
    const aree = [...sel.values()].map(({ tipo, codice, nome, principale }) => ({ tipo, codice, nome, principale }));
    if (agente) {
      if (await chiama("PUT", `/api/agenti/${agente.id}/aree`, { aree }).catch(errForm)) { avviso("Aree salvate", "ok"); paginaAgenti(); }
      return;
    }
    const inv = await chiama("POST", "/api/inviti", { email: $("#mail").value, aree }).catch(errForm);
    if (!inv) return;
    const link = location.origin + "/#/invito?codice=" + inv.codice;
    $("#esito").innerHTML = `<div class="invito-pronto"><b>Invito pronto</b><p>Manda al sub-amministratore questo codice:</p><span class="codice grande">${inv.codice}</span>
      <p class="nota">Oppure il collegamento: ${esc(link)}</p><button class="secondario" id="copia">Copia il messaggio</button></div>`;
    $("#copia").onclick = () => navigator.clipboard.writeText(`Ciao, ti invito come sub-amministratore di Carboneria Gastronomica. Apri ${link} oppure entra nell'app, scegli «Ho un invito» e scrivi il codice ${inv.codice}.`).then(() => avviso("Messaggio copiato", "ok"));
  };
}

async function paginaAmministratori() {
  const lista = await chiama("GET", "/api/amministratori");
  cornice("amministratori", `<h1 class="titolo">Amministratori</h1>
    <div class="due-colonne"><div class="tabella"><table><thead><tr><th>Nome</th><th>Mail</th><th>Cellulare</th></tr></thead>
      <tbody>${lista.map((a) => `<tr><td>${esc(a.nome)} ${esc(a.cognome)}${a.super ? " <small>Amministratore+</small>" : ""}</td><td>${esc(a.email)}</td><td>${esc(a.cellulare)}</td></tr>`).join("")}</tbody></table></div>
    <form id="f" class="pannello"><h3>Aggiungi un amministratore</h3><p class="nota">Vede e gestisce tutto, come te.</p>
      <div class="due"><label>Nome *<input name="nome" required></label><label>Cognome *<input name="cognome" required></label></div>
      <div class="due"><label>Cellulare *<input name="cellulare" required></label><label>Mail *<input name="email" type="email" required></label></div>
      <label>Password iniziale *<input name="password" type="password" minlength="8" required></label>
      ${io.super ? `<label class="spunta"><input type="checkbox" name="plus"> Amministratore+ (gestisce anche gli account di tutti)</label>` : ""}
      <button class="primario">Aggiungi</button></form></div>`);
  $("#f").onsubmit = async (e) => { e.preventDefault(); const d = dati(e.target); d.plus = !!(e.target.plus && e.target.plus.checked); if (await chiama("POST", "/api/amministratori", d).catch(errForm)) { avviso("Amministratore aggiunto", "ok"); paginaAmministratori(); } };
}

// ---------- navigazione ----------
const PAGINE = {
  utente: { vetrina: paginaVetrina, carrello: paginaCarrello, ordini: paginaOrdini, "miei-vini": paginaMieiVini, chat: paginaChat, avvisi: paginaAvvisi, profilo: paginaProfilo },
  agente: { "mia-area": paginaMiaArea, utenti: paginaUtenti, "ordini-area": paginaOrdiniArea, ricevuti: paginaGruppiRicevuti, vetrina: paginaVetrina, archivio: paginaArchivio, messaggi: paginaMessaggi, voti: paginaVoti, finanze: paginaFinanze, statistiche: paginaStatistiche, avvisi: paginaAvvisi, profilo: paginaProfilo },
  rappresentante: { fornitori: paginaFornitori, listino: paginaListino, "miei-gruppi": paginaMieiGruppi, "ordini-agente": paginaOrdiniAgente, "chat-interna": paginaChatInterna, statistiche: paginaAnalisi, avvisi: paginaAvvisi, profilo: paginaProfilo },
  admin: { gruppi: paginaGruppi, vetrina: paginaVetrina, archivio: paginaArchivio, "mappa-aree": paginaMappaAree, agenti: paginaAgenti, rappresentanti: paginaRappresentanti, utenti: paginaUtenti, "ordini-area": paginaOrdiniArea, amministratori: paginaAmministratori, messaggi: paginaMessaggi, voti: paginaVoti, finanze: paginaFinanze, statistiche: paginaStatistiche, avvisi: paginaAvvisi, profilo: paginaProfilo },
};
async function route() {
  const nome = (location.hash.replace("#/", "").split("?")[0]) || "";
  if (!token) return paginaAccesso(["registrati", "invito"].includes(nome) ? nome : "accedi");
  if (!io) { try { io = await chiama("GET", "/api/io"); } catch { return; } }
  const pag = PAGINE[chiaveRuolo()];
  const f = pag[nome] || pag[MENU[chiaveRuolo()][0][0]];
  try { await f(); } catch (e) { avviso(e.message, "errore"); }
  window.scrollTo(0, 0);
}
// Amministratore+: solo le pagine del suo menu (ordini, account, avvisi, profilo)
PAGINE.adminplus = { "ordini-area": PAGINE.admin["ordini-area"], account: paginaAccount, avvisi: PAGINE.admin.avvisi, profilo: PAGINE.admin.profilo };
function mostra() { route(); }
// spazio unificatore nei testi mostrati (mai nei campi da compilare): «100 g», «1 kg», «€ 4,00», «29 novembre» non vanno mai a capo a metà
const UNITA = /(\d) (g|kg|l|cl|ml|pz|pezzi|bottiglia|bottiglie|gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\b|€ (?=\d)/g;
function unisci(n) {
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let t;
  while ((t = w.nextNode())) { const v = t.data.replace(UNITA, (m, d, u) => (d ? d + "\u00a0" + u : "€\u00a0")); if (v !== t.data) t.data = v; }
}
new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => unisci(n.nodeType === 3 ? n.parentNode : n)))).observe(document.body, { childList: true, subtree: true });
window.addEventListener("hashchange", route);
fetch("/api/demo").then((r) => r.json()).then((d) => (DEMO = !!d.demo)).catch(() => {}).finally(() => route().then(controllaNotifiche));
