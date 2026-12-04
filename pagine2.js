// Pagine aggiunte: i miei vini, chat, messaggi e comunicazioni, voti, finanze, statistiche, modifiche degli ordini

// ---------- cliente: i miei vini (preferiti e classifica personale) ----------
async function paginaMieiVini() {
  const lista = await chiama("GET", "/api/miei-vini");
  const stelle = (k, v) => `<div class="stelle" data-k="${esc(k)}">${[1, 2, 3, 4, 5].map((n) => `<button class="${n <= v ? "piena" : ""}" data-v="${n}" aria-label="${n} su 5">★</button>`).join("")}</div>`;
  cornice("miei-vini", `<h1 class="titolo">I miei vini</h1>
    <p class="nota">La tua classifica dei vini già comprati. Vota da 1 a 5 stelle e segna con il cuore i preferiti: ti avvisiamo quando tornano in vendita.</p>
    ${lista.length ? filtriHtml(lista) + `<ol class="classifica" id="lista-mv"></ol>`
      : `<div class="vuoto-grande"><img src="logo.jpg" alt=""><h2>Ancora nessun acquisto</h2><p>Dopo il primo ordine pagato potrai votare i vini e segnare i preferiti.</p></div>`}`);
  if (!lista.length) return;
  attivaFiltri(app, lista, (l) => {
    $("#lista-mv").innerHTML = l.map((x) => `<li data-nome="${esc(x.nome)}">
      <span class="posto">${x.voto ? lista.indexOf(x) + 1 : "–"}</span><img src="${esc(x.foto || segnapostoDi(x))}" data-ripiego="${esc(segnapostoDi(x))}" alt="">
      <div class="testo"><b>${esc(x.nome)}</b><small>${sottotitoloVino(x)}</small><small>Comprati: ${x.quantita}</small>${stelle(x.chiave, x.voto)}</div>
      <button class="cuore ${x.preferito ? "acceso" : ""}" data-k="${esc(x.chiave)}" aria-label="Preferito">${x.preferito ? "♥" : "♡"}</button></li>`).join("")
      || `<li class="vuoto-filtri">Nessun vino con questi filtri.</li>`;
    $$(".stelle button").forEach((b) => (b.onclick = async () => {
      const k = b.parentElement.dataset.k, nome = b.closest("li").dataset.nome;
      if (await chiama("POST", "/api/voti", { chiave: k, nome, voto: Number(b.dataset.v) }).catch(errForm)) { avviso("Voto salvato", "ok"); paginaMieiVini(); }
    }));
    $$(".cuore").forEach((b) => (b.onclick = async () => {
      const on = !b.classList.contains("acceso");
      if (await chiama("POST", "/api/preferiti", { chiave: b.dataset.k, preferito: on }).catch(errForm)) { avviso(on ? "Aggiunto ai preferiti: ti avvisiamo quando torna in vendita" : "Tolto dai preferiti", "ok"); paginaMieiVini(); }
    }));
  });
}

// ---------- chat privata ----------
function bolle(messaggi, io) {
  return messaggi.map((x) => `<div class="bolla ${x.da === io ? "mia" : ""}">${x.ordine ? `<b class="codice">${esc(x.ordine)}</b>` : ""}<span>${esc(x.testo)}</span><small>${x.da === "agente" && io === "cliente" ? esc(x.nomeAgente || "Referente") + " · " : ""}${dataOra(x.quando)}</small></div>`).join("")
    || `<p class="nota centro">Nessun messaggio. Scrivi qui sotto.</p>`;
}
async function paginaChat() {
  const d = await chiama("GET", "/api/chat");
  cornice("chat", `<h1 class="titolo">Chat con il tuo referente</h1>
    ${d.agente ? `<p class="nota">Scrivi a <b>${esc(d.agente)}</b>: i messaggi sono privati.</p>` : `<p class="allarme">Non hai ancora un referente.</p>`}
    <div class="chat"><div class="flusso">${bolle(d.messaggi, "cliente")}</div>
    <form id="fm" class="scrivi"><select name="ordine" aria-label="Ordine"><option value="">Nessun ordine</option>${(d.ordini || []).map((c) => `<option>${esc(c)}</option>`).join("")}</select><input name="testo" placeholder="Scrivi un messaggio…" autocomplete="off" ${d.agente ? "" : "disabled"}><button class="primario" ${d.agente ? "" : "disabled"}>Invia</button></form></div>`);
  const f = $(".flusso"); f.scrollTop = f.scrollHeight;
  $("#fm").onsubmit = async (e) => { e.preventDefault(); if (await chiama("POST", "/api/chat", { testo: e.target.testo.value, ordine: e.target.ordine.value }).catch(errForm)) paginaChat(); };
}
async function paginaMessaggi() {
  const sel = new URLSearchParams(location.hash.split("?")[1] || "").get("cliente");
  const [d, com] = await Promise.all([chiama("GET", "/api/chat"), chiama("GET", "/api/comunicazioni")]);
  const thread = sel ? await chiama("GET", "/api/chat?cliente=" + sel) : null;
  const nomeSel = sel ? (d.clienti.find((c) => c.id === sel) || {}).nome : "";
  cornice("messaggi", `<h1 class="titolo">Messaggi</h1>
    <div class="due-colonne larga">
      <div class="pannello">
        <div class="titolo-riga"><h3>${sel ? "Chat con " + esc(nomeSel) : "Conversazioni"}</h3>
          <select id="nuova"><option value="">Scrivi a un cliente…</option>${d.clienti.map((c) => `<option value="${c.id}" ${c.id === sel ? "selected" : ""}>${esc(c.nome)}</option>`).join("")}</select></div>
        ${sel ? `<div class="chat"><div class="flusso">${bolle(thread.messaggi, "agente")}</div>
          <form id="fm" class="scrivi"><select name="ordine" aria-label="Ordine"><option value="">Nessun ordine</option>${(thread.ordini || []).map((c) => `<option>${esc(c)}</option>`).join("")}</select><input name="testo" placeholder="Rispondi…" autocomplete="off"><button class="primario">Invia</button></form></div>
          <a href="#/messaggi" class="nota">‹ Tutte le conversazioni</a>`
        : `<div class="conversazioni">${d.conversazioni.map((c) => `<a href="#/messaggi?cliente=${c.clienteId}" class="conv ${c.nonLetti ? "nuovo" : ""}">
            <b>${esc(c.cliente)}</b><small>${esc(c.comune)}</small><span>${esc(c.ultimo.testo.slice(0, 70))}</span>${c.nonLetti ? `<em>${c.nonLetti}</em>` : ""}</a>`).join("") || `<p class="nota">Nessuna conversazione.</p>`}</div>`}
      </div>
      <form id="fc" class="pannello"><h3>Comunicazione a tutto il gruppo</h3>
        <p class="nota">${io.ruolo === "admin" ? "Arriva a tutti i clienti." : "Arriva a tutti i clienti della tua area."}</p>
        <label>Titolo *<input name="titolo" required></label><label>Testo *<textarea name="testo" rows="4" required></textarea></label>
        <button class="primario">Manda a tutti</button>
        ${com.length ? `<h3>Già inviate</h3>${com.slice(0, 5).map((c) => `<p class="nota"><b>${esc(c.titolo)}</b> · ${dataOra(c.quando)} · ${c.destinatari} clienti</p>`).join("")}` : ""}
      </form></div>`);
  $("#nuova").onchange = (e) => { if (e.target.value) location.hash = "#/messaggi?cliente=" + e.target.value; };
  const f = $(".flusso"); if (f) f.scrollTop = f.scrollHeight;
  const fm = $("#fm");
  if (fm) fm.onsubmit = async (e) => { e.preventDefault(); if (await chiama("POST", "/api/chat", { clienteId: sel, testo: e.target.testo.value, ordine: e.target.ordine.value }).catch(errForm)) paginaMessaggi(); };
  $("#fc").onsubmit = async (e) => { e.preventDefault(); const r = await chiama("POST", "/api/comunicazioni", dati(e.target)).catch(errForm); if (r) { avviso("Inviata a " + r.destinatari + " clienti", "ok"); paginaMessaggi(); } };
}

// ---------- voti anonimi ----------
async function paginaVoti() {
  const lista = await chiama("GET", "/api/area/voti");
  cornice("voti", `<h1 class="titolo">Voti dei clienti</h1><p class="nota">I voti sono anonimi: si vedono solo la media, il numero di voti e i commenti.</p>
    <div class="tabella"><table><thead><tr><th>Prodotto</th><th>Media</th><th>Voti</th><th>Commenti</th></tr></thead><tbody>
    ${lista.map((v) => `<tr><td>${esc(v.nome)}</td><td><span class="media">${"★".repeat(Math.round(v.media))}<i>${"★".repeat(5 - Math.round(v.media))}</i></span> ${String(v.media).replace(".", ",")}</td><td>${v.numero}</td><td>${v.note.map(esc).join("<br>")}</td></tr>`).join("") || `<tr><td colspan="4">Ancora nessun voto.</td></tr>`}
    </tbody></table></div>`);
}

// ---------- finanze ----------
async function paginaFinanze() {
  const d = await chiama("GET", "/api/finanze");
  const oggi = new Date().toISOString().slice(0, 10);
  cornice("finanze", `<h1 class="titolo">Finanze</h1>
    <div class="numeri quattro"><div><small>Incassi dagli ordini</small><b>${euro(d.incassiOrdini)}</b></div><div><small>Bonifici e differenze da ricevere</small><b>${euro(d.bonificiAttesi + (d.differenzeDaIncassare || 0))}</b>${d.differenzeDaIncassare ? `<small>di cui differenze ${euro(d.differenzeDaIncassare)} (${(d.ordiniConDifferenza || []).map((x) => esc(x.codice)).join(", ")})</small>` : ""}</div>
      <div><small>Altre entrate</small><b>${euro(d.entrate)}</b></div><div><small>Costi</small><b>${euro(d.uscite)}</b></div></div>
    <h2>Incassi dagli ordini</h2>
    <div class="tabella"><table><thead><tr><th>Codice ordine</th><th>Cliente</th><th>Data</th><th>Importo</th></tr></thead><tbody>
      ${(d.incassi || []).map((x) => `<tr><td><b class="codice">${esc(x.codice)}</b></td><td>${esc(x.cliente)}</td><td>${new Date(x.data).toLocaleDateString("it-IT")}</td><td class="piu">+ ${euro(x.importo)}</td></tr>`).join("") || `<tr><td colspan="4">Nessun incasso.</td></tr>`}</tbody></table></div>
    <h2>Fatture, pagamenti e spese</h2>
    <div class="due-colonne larga">
      <div class="tabella"><table><thead><tr><th>Data</th><th>Tipo</th><th>Numero</th><th>Controparte e descrizione</th><th>Importo</th><th></th></tr></thead><tbody>
        ${d.movimenti.map((x) => `<tr><td>${new Date(x.data).toLocaleDateString("it-IT")}</td><td>${esc(x.tipo)}</td><td>${esc(x.numero)}</td><td>${esc(x.controparte)}<small>${esc(x.descrizione)}</small></td>
          <td class="${["Fattura emessa", "Incasso"].includes(x.tipo) ? "piu" : "meno"}">${["Fattura emessa", "Incasso"].includes(x.tipo) ? "+" : "−"} ${euro(x.importo)}</td>
          <td><button class="pericolo piccolo" data-via="${x.id}">Elimina</button></td></tr>`).join("") || `<tr><td colspan="6">Nessun movimento registrato.</td></tr>`}</tbody></table></div>
      <form id="ff" class="pannello"><h3>Registra un movimento</h3>
        <label>Tipo *<select name="tipo">${["Fattura emessa", "Fattura ricevuta", "Nota di credito", "Pagamento", "Incasso", "Spesa generale"].map((t) => `<option>${t}</option>`).join("")}</select></label>
        <div class="due"><label>Data *<input name="data" type="date" value="${oggi}" required></label><label>Importo € *<input name="importo" inputmode="decimal" required></label></div>
        <div class="due"><label>Numero documento<input name="numero"></label><label>Controparte<input name="controparte" placeholder="Produttore, cliente…"></label></div>
        <label>Descrizione<input name="descrizione"></label><button class="primario">Registra</button></form></div>`);
  $("#ff").onsubmit = async (e) => { e.preventDefault(); if (await chiama("POST", "/api/finanze", dati(e.target)).catch(errForm)) { avviso("Movimento registrato", "ok"); paginaFinanze(); } };
  $$("[data-via]").forEach((b) => (b.onclick = async () => {
    if (!(await conferma("Eliminare questo movimento?"))) return;
    if (await chiama("DELETE", "/api/finanze/" + b.dataset.via).catch(errForm)) paginaFinanze();
  }));
}

// ---------- statistiche ----------
async function paginaStatistiche() {
  const s = await chiama("GET", "/api/statistiche");
  const barre = (l, campo, fmt) => { const max = Math.max(1, ...l.map((x) => x[campo])); return [...l].sort((a, b) => b[campo] - a[campo]).slice(0, 10).map((x) => `<div class="barra"><span>${esc(x.nome)}</span><div><i style="width:${(x[campo] / max) * 100}%"></i></div><b>${fmt(x[campo])}</b></div>`).join("") || `<p class="nota">Nessun dato.</p>`; };
  cornice("statistiche", `<div class="titolo-riga"><h1 class="titolo">Statistiche ${io.ruolo === "agente" ? "della mia area" : ""}</h1>
      <div class="riga-bottoni esporta"><select id="formato-esp"><option value="xlsx">Excel</option><option value="pptx">PowerPoint</option><option value="docx">Word</option><option value="html">HTML</option></select><button class="primario" id="scarica-stat">Scarica</button></div></div>
    <div id="analisi"></div>
    <h2>Riepilogo ${io.ruolo === "agente" ? "dei miei clienti" : "di tutti i clienti"}</h2>
    <div class="numeri quattro"><div><small>Venduto</small><b>${euro(s.venduto)}</b></div><div><small>Ordini saldati</small><b>${s.saldati ?? s.ordini}</b>${s.ordini - (s.saldati ?? s.ordini) ? `<small>più ${s.ordini - s.saldati} con ${euro(s.daIncassare)} da incassare</small>` : ""}</div>
      <div><small>Clienti che hanno comprato</small><b>${s.clientiAttivi} su ${s.clientiTotali}</b></div><div><small>Scontrino medio</small><b>${euro(s.ordini ? s.venduto / s.ordini : 0)}</b></div></div>
    <div class="griglia-stat">
      <section class="pannello"><h3>Prodotti più venduti (pezzi)</h3>${barre(s.prodotti, "quantita", (v) => v)}</section>
      <section class="pannello"><h3>Clienti (importo)</h3>${barre(s.clienti, "importo", euro)}</section>
      <section class="pannello"><h3>Gruppi d'acquisto (importo)</h3>${barre(s.gruppi, "importo", euro)}</section>
      <section class="pannello"><h3>Ordini ai produttori</h3><p class="nota">Partite chiuse, un ordine per cantina.</p>
        <table><tbody>${(s.ordiniProduttori || []).map((x) => `<tr><td><b class="codice">${esc(x.codice)}</b><small>${esc(x.cantina)} · partita ${esc(x.partita)}</small></td><td>${x.righe.map((r) => r.quantita + " × " + esc(r.nome)).join("<br>")}</td></tr>`).join("") || "<tr><td>Nessuna partita chiusa.</td></tr>"}</tbody></table></section>
      <section class="pannello"><h3>Da ordinare ai produttori</h3><p class="nota">Ordini pagati non ancora passati ai produttori.</p>
        <table><tbody>${s.daOrdinare.map((x) => `<tr><td>${esc(x.nome)}<small>${esc(x.gruppo)}</small></td><td><b>${x.quantita}</b> ${x.quantita === 1 ? "pezzo" : "pezzi"}</td></tr>`).join("") || "<tr><td>Niente da ordinare.</td></tr>"}</tbody></table></section>
    </div>
    <h2>${io.ruolo === "admin" ? "Sub-amministratori" : "Riepilogo degli altri sub-amministratori"}</h2>
    <div class="tabella"><table class="stretta"><thead><tr><th>Sub-amministratore</th><th>Clienti</th><th>Ordini pagati</th><th>Venduto</th></tr></thead><tbody>
      ${s.altriAgenti.map((a) => `<tr><td>${esc(a.agente)}</td><td>${a.clienti}</td><td>${a.ordini}</td><td>${euro(a.venduto)}</td></tr>`).join("") || `<tr><td colspan="4">Nessun altro sub-amministratore.</td></tr>`}</tbody></table></div>`);
  montaAnalisi($("#analisi"));
  // esportazione: il file lo prepara il server (sul PC) e il browser lo scarica
  $("#scarica-stat").onclick = async () => {
    const fmt = $("#formato-esp").value;
    const r = await fetch("/api/statistiche/esporta", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ formato: fmt, statistiche: s }) });
    if (!r.ok) return avviso((await r.json().catch(() => ({}))).errore || "Esportazione non riuscita", "errore");
    const nome = (r.headers.get("Content-Disposition") || "").match(/filename="([^"]+)"/)?.[1] || "Statistiche." + fmt;
    const a = document.createElement("a"); a.href = URL.createObjectURL(await r.blob()); a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    avviso("Scaricato: " + nome, "ok");
  };
}

// ---------- modifica di un ordine (agente) ----------
function editorModifica(o, dopo) {
  const d = document.createElement("div"); d.className = "velo";
  d.innerHTML = `<form class="dialogo largo-d"><h3>Modifica dell'ordine ${esc(o.codice)}</h3>
    <p class="nota">Si fa solo su richiesta del cliente: la modifica vale quando lui la autorizza nell'app.</p>
    ${o.righe.map((r) => `<div class="riga-mod"><span>${esc(r.nome)}<small>${euro(r.prezzo)} l'uno</small></span><input type="number" min="0" max="999" value="${r.quantita}" data-p="${r.prodottoId}"></div>`).join("")}
    <label>Motivo (cosa ha chiesto il cliente) *<input name="motivo" required></label>
    <p class="nota">Con quantità 0 la riga si toglie; con 0 su tutte le righe l'ordine si annulla.</p>
    <label>Se il totale cala, quello già pagato torna al cliente come
      <select name="restituzione"><option value="buono">buono per il prossimo acquisto</option><option value="rimborso">rimborso</option></select></label>
    <p class="nota esito-mod"></p>
    <div class="riga-bottoni"><button type="button" class="secondario" data-chiudi>Chiudi</button><button type="button" class="pericolo" data-annulla-ordine>Annulla ordine</button><button class="primario">Manda al cliente</button></div></form>`;
  document.body.appendChild(d);
  $("[data-chiudi]", d).onclick = () => d.remove();
  const aggiorna = () => { const tutte0 = $$("input[data-p]", d).every((i) => Number(i.value) === 0);
    $(".esito-mod", d).textContent = tutte0 ? "Tutte le quantità sono a zero: al cliente arriva la richiesta di annullare l'ordine." : "";
    $("button.primario", d).textContent = tutte0 ? "Manda l'annullo al cliente" : "Manda al cliente"; };
  $$("input[data-p]", d).forEach((i) => (i.oninput = aggiorna));
  $("[data-annulla-ordine]", d).onclick = () => { $$("input[data-p]", d).forEach((i) => (i.value = 0)); aggiorna(); $("input[name=motivo]", d).focus(); };
  $("form", d).onsubmit = async (e) => {
    e.preventDefault();
    const righe = $$("input[data-p]", d).map((i) => ({ prodottoId: i.dataset.p, quantita: Number(i.value) }));
    const r = await chiama("POST", `/api/area/ordini/${o.id}/modifica`, { righe, motivo: e.target.motivo.value, restituzione: e.target.restituzione.value }).catch(errForm);
    if (r) { d.remove(); avviso((r.modificaProposta && r.modificaProposta.annulla ? "Annullo mandato" : "Modifica mandata") + ": aspetta l'autorizzazione del cliente", "ok"); dopo(); }
  };
}
