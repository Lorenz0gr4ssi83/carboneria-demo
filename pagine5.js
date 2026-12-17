// Carboneria Gastronomica - modifiche del 15/12 (ordine di Lorenzo): chat tra amministratori, sub-amministratori e agenti,
// ordini dell'agente ai suoi prezzi, gestione account dell'Amministratore+.

// ---------- conversazioni (correzione di Lorenzo, 15/12): un solo riquadro. In alto la categoria di account con cui si può scrivere,
// sotto i nomi disponibili, prima quelli con una conversazione aperta. Un clic apre la chat nello stesso riquadro. ----------
const CATEGORIE_CHAT = { admin: [["clienti", "Clienti"], ["Sub-amministratore", "Sub-amministratori"], ["Agente", "Agenti"]],
  agente: [["clienti", "Clienti"], ["Agente", "Agenti"], ["Amministratore", "Amministratori"]],
  rappresentante: [["Amministratore", "Amministratori"], ["Sub-amministratore", "Sub-amministratori"]] };
async function pannelloConversazioni(pagina) {
  const q = new URLSearchParams(location.hash.split("?")[1] || "");
  const cats = CATEGORIE_CHAT[io.ruolo], conClienti = cats.some(([k]) => k === "clienti");
  const [cl, int] = await Promise.all([conClienti ? chiama("GET", "/api/chat") : null, chiama("GET", "/api/chat-interna")]);
  const cliente = q.get("cliente"), con = q.get("con");
  const cat = q.get("cat") || (cliente ? "clienti" : con ? ((int.contatti.find((c) => c.id === con) || {}).ruolo || "").replace("+", "") : cats[0][0]);
  const link = (k, v) => "#/" + pagina + "?cat=" + encodeURIComponent(cat) + (k ? "&" + k + "=" + v : "");
  // nomi della categoria, sempre visibili (correzione di Lorenzo, 15/12: anche con una chat aperta si sceglie il nome qui):
  // prima le conversazioni aperte (le più recenti in alto), poi gli altri in ordine alfabetico; il nome della chat aperta è evidenziato
  const voci = cat === "clienti"
    ? cl.clienti.map((c) => { const v = cl.conversazioni.find((x) => x.clienteId === c.id); return { id: c.id, k: "cliente", nome: c.nome, sotto: v ? v.comune : "", ultimo: v && v.ultimo, nonLetti: v ? v.nonLetti : 0 }; })
    : int.contatti.filter((c) => c.ruolo.replace("+", "") === cat).map((c) => ({ id: c.id, k: "con", nome: c.nome, sotto: c.ruolo, ultimo: c.ultimo, nonLetti: c.nonLetti }));
  voci.sort((a, b) => (b.ultimo ? 1 : 0) - (a.ultimo ? 1 : 0) || String(b.ultimo?.quando || "").localeCompare(String(a.ultimo?.quando || "")) || a.nome.localeCompare(b.nome));
  const aperta = cliente || con;
  voci.forEach((v) => { if (v.id === aperta) v.nonLetti = 0; }); // la chat aperta si segna come letta: niente numero rosso sul suo nome
  const elenco = `<div class="conversazioni ${aperta ? "compatta" : ""}">${voci.map((v) => `<a href="${link(v.k, v.id)}" class="conv ${v.nonLetti ? "nuovo" : ""} ${v.id === aperta ? "aperta" : ""}">
      <b>${esc(v.nome)}</b>${v.sotto ? `<small>${esc(v.sotto)}</small>` : ""}<span>${v.ultimo ? esc(v.ultimo.testo.slice(0, 70)) : "Nessun messaggio"}</span>${v.nonLetti ? `<em>${v.nonLetti}</em>` : ""}</a>`).join("") || `<p class="nota">Nessuno in questa categoria.</p>`}</div>`;
  let corpo = elenco;
  if (cliente) {
    const th = await chiama("GET", "/api/chat?cliente=" + cliente), nome = (cl.clienti.find((c) => c.id === cliente) || {}).nome || "";
    corpo += `<h3 class="titolo-chat">Chat con ${esc(nome)}</h3><div class="chat"><div class="flusso">${bolle(th.messaggi, "agente")}</div>
      <form id="fm" class="scrivi"><select name="ordine" aria-label="Ordine"><option value="">Nessun ordine</option>${(th.ordini || []).map((c) => `<option>${esc(c)}</option>`).join("")}</select><input name="testo" placeholder="Scrivi un messaggio…" autocomplete="off"><button class="primario">Invia</button></form></div>`;
  } else if (con) {
    const p = int.contatti.find((c) => c.id === con) || {}, th = await chiama("GET", "/api/chat-interna?con=" + con);
    corpo += `<h3 class="titolo-chat">Chat con ${esc(p.nome || "")} <small>· ${esc(p.ruolo || "")}</small></h3><div class="chat"><div class="flusso">${th.messaggi.map((x) => `<div class="bolla ${x.mio ? "mia" : ""}"><span>${esc(x.testo)}</span><small>${dataOra(x.quando)}</small></div>`).join("") || `<p class="nota centro">Nessun messaggio. Scrivi qui sotto.</p>`}</div>
      <form id="fm" class="scrivi"><input name="testo" placeholder="Scrivi un messaggio…" autocomplete="off"><button class="primario">Invia</button></form></div>`;
  }
  const titolo = "Conversazioni";  const html = `<div class="pannello" id="conversazioni">
    <div class="titolo-riga"><h3>${titolo}</h3>
      <select id="categoria-chat" aria-label="Con chi">${cats.map(([k, t]) => `<option value="${esc(k)}" ${k === cat ? "selected" : ""}>${t}</option>`).join("")}</select></div>
    ${corpo}</div>`;
  const attiva = () => {
    $("#categoria-chat").onchange = (e) => { location.hash = "#/" + pagina + "?cat=" + encodeURIComponent(e.target.value); };
    const f = $("#conversazioni .flusso"); if (f) f.scrollTop = f.scrollHeight;
    const fm = $("#fm");
    if (fm) fm.onsubmit = async (e) => { e.preventDefault();
      const ok = cliente ? await chiama("POST", "/api/chat", { clienteId: cliente, testo: e.target.testo.value, ordine: e.target.ordine.value }).catch(errForm)
        : await chiama("POST", "/api/chat-interna", { aId: con, testo: e.target.testo.value }).catch(errForm);
      if (ok) route(); };
  };
  return { html, attiva };
}
async function paginaChatInterna() {
  const r = await pannelloConversazioni("chat-interna");
  cornice("chat-interna", `<h1 class="titolo">Messaggi</h1>${r.html}`);
  r.attiva();
}
// ---------- agente: ordini dei gruppi con i suoi vini ----------
async function paginaOrdiniAgente() {
  const lista = await chiama("GET", "/api/ordini-agente");
  const imp = (x) => (x == null ? "non determinabile" : euro(x));
  cornice("ordini-agente", `<h1 class="titolo">Ordini dei gruppi</h1>
    <p class="nota">Solo le righe dei tuoi vini. Gli importi sono calcolati sui tuoi prezzi e sui tuoi sconti (costo netto × bottiglie); i totali contano solo gli ordini pagati.</p>
    ${lista.map((g) => `<section class="pannello ricevuto"><header class="titolo-riga"><h2>${esc(g.titolo)} <span class="codice">${esc(g.codice)}</span></h2>
        <span><b>${g.bottiglie}</b> ${g.bottiglie === 1 ? "bottiglia" : "bottiglie"} · <b>${imp(g.totale)}</b></span></header>
      <div class="tabella"><table class="listino"><thead><tr><th>Ordine</th><th>Stato</th><th>Vino</th><th>Bottiglie</th><th>Tuo prezzo</th>${TESTA_SCONTI}<th>Costo netto</th><th>Importo</th></tr></thead><tbody>
      ${g.ordini.flatMap((o) => o.righe.map((r, i) => `<tr>${i ? `<td></td><td></td>` : `<td><b class="codice">${esc(o.codice)}</b><small>${dataOra(o.creato)}</small></td><td data-l="Stato">${esc(o.stato)}</td>`}
        <td data-l="Vino"><b>${esc(r.nome)}</b><small>${esc(r.cantina)}</small></td><td data-l="Bottiglie">${r.quantita}</td><td data-l="Tuo prezzo">${r.prezzo == null ? "non registrato" : euro(r.prezzo)}</td>
        ${celleScontiVista(r.sconti, r.sconti == null)}<td data-l="Costo netto">${imp(r.netto)}</td><td data-l="Importo"><b>${imp(r.importo)}</b></td></tr>`)).join("")}
      </tbody></table></div></section>`).join("") || `<p class="nota">Nessun ordine con i tuoi vini.</p>`}`);
}

// ---------- Amministratore+: account di tutti ----------
async function paginaAccount() {
  const d = await chiama("GET", "/api/account");
  const STATO = { attivo: ["Attivo", "aperto"], sospeso: ["Sospeso", "prog"], bloccato: ["Bloccato", "chiuso"] };
  cornice("account", `<h1 class="titolo">Account <small>(${d.account.length})</small></h1>
    <p class="nota">Come Amministratore+ gestisci gli account di tutti: nuova password se l'hanno dimenticata, sospendere, bloccare, cancellare. Ogni operazione resta scritta nel registro.</p>
    <div class="filtri"><input id="cerca-acc" placeholder="Cerca per nome, mail o tipo…"></div>
    <div class="tabella"><table class="listino" id="tab-acc"><thead><tr><th>Nome</th><th>Tipo</th><th>Mail</th><th>Stato</th><th></th></tr></thead><tbody>
    ${d.account.map((a) => { const [t, c] = STATO[a.stato]; return `<tr data-cerca="${esc((a.nome + " " + a.email + " " + a.ruolo).toLowerCase())}">
      <td><b>${esc(a.nome)}</b>${a.io ? "<small>sei tu</small>" : ""}</td><td data-l="Tipo">${esc(a.ruolo)}</td><td data-l="Mail">${esc(a.email)}</td>
      <td data-l="Stato"><span class="stato g-${c}">${t}</span></td>
      <td>${a.io ? "" : `<div class="riga-bottoni">
        <button class="secondario piccolo" data-pw="${a.id}">Nuova password</button>
        ${a.stato === "attivo" ? `<button class="secondario piccolo" data-stato="sospeso" data-id="${a.id}">Sospendi</button><button class="secondario piccolo" data-stato="bloccato" data-id="${a.id}">Blocca</button>`
          : `<button class="secondario piccolo" data-stato="attivo" data-id="${a.id}">Riattiva</button>`}
        ${a.ruoloCodice === "admin" ? `<button class="secondario piccolo" data-plus="${a.super ? "" : "1"}" data-id="${a.id}">${a.super ? "Togli Amministratore+" : "Rendi Amministratore+"}</button>` : ""}
        <button class="pericolo piccolo" data-canc="${a.id}">Cancella</button></div>`}</td></tr>`; }).join("")}</tbody></table></div>
    <h3 style="margin-top:28px">Registro</h3>
    ${d.registro.length ? `<div class="tabella"><table><thead><tr><th>Quando</th><th>Chi</th><th>Cosa</th><th>Account</th></tr></thead><tbody>
      ${d.registro.map((r) => `<tr><td>${dataOra(r.quando)}</td><td>${esc(r.da)}</td><td>${esc(r.azione)}</td><td>${esc(r.a)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="nota">Ancora nessuna operazione.</p>`}`);
  const nome = (id) => d.account.find((a) => a.id === id).nome;
  $("#cerca-acc").oninput = (e) => { const t = e.target.value.trim().toLowerCase(); $$("#tab-acc tbody tr").forEach((tr) => (tr.hidden = !!t && !tr.dataset.cerca.includes(t))); };
  $$("[data-pw]").forEach((b) => (b.onclick = async () => {
    if (!(await conferma("Creo una nuova password per " + nome(b.dataset.pw) + "? Quella di prima non varrà più.", "Sì, crea"))) return;
    const r = await chiama("POST", "/api/account/" + b.dataset.pw + "/password").catch(errForm); if (!r) return;
    await conferma("Nuova password di " + nome(b.dataset.pw) + ": " + r.password + " — comunicala alla persona: la potrà cambiare dal suo Profilo.", "Fatto");
    paginaAccount();
  }));
  $$("[data-stato]").forEach((b) => (b.onclick = async () => {
    const s = b.dataset.stato, testo = { sospeso: "Sospendo", bloccato: "Blocco", attivo: "Riattivo" }[s];
    if (!(await conferma(testo + " l'account di " + nome(b.dataset.id) + "?" + (s === "attivo" ? "" : " Non potrà più entrare finché non lo riattivi."), "Sì, " + testo.toLowerCase()))) return;
    if (await chiama("PUT", "/api/account/" + b.dataset.id + "/stato", { stato: s }).catch(errForm)) { avviso("Account " + (s === "attivo" ? "riattivato" : s), "ok"); paginaAccount(); }
  }));
  $$("[data-plus]").forEach((b) => (b.onclick = async () => {
    const plus = !!b.dataset.plus;
    if (!(await conferma((plus ? "Rendo Amministratore+ " : "Tolgo Amministratore+ a ") + nome(b.dataset.id) + "?", "Sì, conferma"))) return;
    if (await chiama("PUT", "/api/account/" + b.dataset.id + "/plus", { plus }).catch(errForm)) paginaAccount();
  }));
  $$("[data-canc]").forEach((b) => (b.onclick = async () => {
    if (!(await conferma("Cancello per sempre l'account di " + nome(b.dataset.canc) + "? Non si può annullare.", "Sì, cancella"))) return;
    if (await chiama("DELETE", "/api/account/" + b.dataset.canc).catch(errForm)) { avviso("Account cancellato", "ok"); paginaAccount(); }
  }));
}
// barra «Stai usando il profilo di …» dopo «Entra»: torna al proprio account
function barraAlPosto() {
  const t = localStorage.getItem("tokenPlus"); if (!t || !io || !token || t === token) return "";
  return `<div class="barra-demo"><span>Stai usando il profilo di <b>${esc(io.nome + " " + io.cognome)}</b> come Amministratore+.</span><button type="button" class="secondario piccolo" id="torna-plus">Torna al tuo profilo</button></div>`;
}
function attivaBarraAlPosto() {
  const b = $("#torna-plus"); if (!b) return;
  b.onclick = async () => { const t = localStorage.getItem("tokenPlus"); localStorage.removeItem("tokenPlus");
    chiama("POST", "/api/esci").catch(() => {}); token = t; localStorage.setItem("token", t); io = null; location.hash = "#/account"; route(); };
}
