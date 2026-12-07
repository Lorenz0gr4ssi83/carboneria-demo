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
      <form id="fc" class="pannello"><h3>${io.ruolo === "admin" ? "Messaggio a tutti" : "Comunicazione a tutto il gruppo"}</h3>
        ${io.ruolo === "admin" ? `<label>A chi *<select name="a"><option value="tutti">Tutti</option><option value="clienti">Solo i clienti</option><option value="sub">Solo i sub-amministratori</option><option value="agenti">Solo gli agenti</option></select></label>
          <p class="nota">«Tutti» vuol dire clienti, sub-amministratori, agenti e gli altri amministratori: il messaggio arriva nei loro Avvisi.</p>`
          : `<p class="nota">Arriva a tutti i clienti della tua area.</p>`}
        <label>Titolo *<input name="titolo" required></label><label>Testo *<textarea name="testo" rows="4" required></textarea></label>
        <button class="primario">Manda</button>
        ${com.length ? `<h3>Già inviati</h3>${com.slice(0, 5).map((c) => `<p class="nota"><b>${esc(c.titolo)}</b> · ${dataOra(c.quando)} · ${c.destinatari} destinatari (${esc(c.a || "clienti")})</p>`).join("")}` : ""}
      </form></div>`);
  $("#nuova").onchange = (e) => { if (e.target.value) location.hash = "#/messaggi?cliente=" + e.target.value; };
  const f = $(".flusso"); if (f) f.scrollTop = f.scrollHeight;
  const fm = $("#fm");
  if (fm) fm.onsubmit = async (e) => { e.preventDefault(); if (await chiama("POST", "/api/chat", { clienteId: sel, testo: e.target.testo.value, ordine: e.target.ordine.value }).catch(errForm)) paginaMessaggi(); };
  $("#fc").onsubmit = async (e) => { e.preventDefault(); const r = await chiama("POST", "/api/comunicazioni", dati(e.target)).catch(errForm); if (r) { avviso("Inviato a " + r.destinatari + " " + (r.a === "tutti" ? "persone" : r.a), "ok"); paginaMessaggi(); } };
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
// analisi finanziaria per mese (ordine di Lorenzo, 07/12), con guadagno e cassa tenuti separati (correzione di Frankie e Natasha):
// GUADAGNO (competenza) = vendite (ordini pagati) + altri ricavi − costo della merce dal listino − quota dei sub-amministratori − spese generali − altri costi.
//   Altri ricavi = fatture emesse − note di credito emesse NON collegate a un ordine (quelle collegate sono la stessa vendita, già contata).
//   Altri costi = fatture ricevute − note di credito ricevute NON segnate «merce del listino» (la merce è già nel costo del listino).
//   Se in un mese una vendita non ha il costo nel listino, guadagno e percentuale di quel mese (e del totale) sono «non determinabili».
// CASSA = incassi degli ordini + incassi registrati − pagamenti registrati − spese generali. Le fatture non sono cassa finché non c'è l'incasso o il pagamento.
function analisiFinanziaria(d, an) {
  const admin = io.ruolo === "admin", mesi = new Map();
  const m = (k) => { if (!mesi.has(k)) mesi.set(k, { k, vendite: 0, ricavi: 0, merce: 0, quotaSub: 0, spese: 0, altriCosti: 0, incMov: 0, pagamenti: 0, nonDet: 0 }); return mesi.get(k); };
  (d.incassi || []).forEach((x) => (m(String(x.data).slice(0, 7)).vendite += x.importo));
  (d.movimenti || []).forEach((x) => { const r = m(String(x.data).slice(0, 7));
    if (x.tipo === "Fattura emessa") { if (!x.ordine) r.ricavi += x.importo; }
    else if (x.tipo === "Nota di credito emessa" || x.tipo === "Nota di credito") { if (!x.ordine) r.ricavi -= x.importo; }
    else if (x.tipo === "Fattura ricevuta") { if (!x.merce) r.altriCosti += x.importo; }
    else if (x.tipo === "Nota di credito ricevuta") { if (!x.merce) r.altriCosti -= x.importo; }
    else if (x.tipo === "Spesa generale") r.spese += x.importo;
    else if (x.tipo === "Incasso") r.incMov += x.importo; else if (x.tipo === "Pagamento") r.pagamenti += x.importo; });
  (an.righe || []).forEach((x) => { const r = m(x.meseK); if (x.costo == null) r.nonDet++; else r.merce += x.costo; if (admin) r.quotaSub += x.guadagnoSub || 0; });
  const t2 = (x) => Math.round(x * 100) / 100;
  let saldo = 0;
  const righe = [...mesi.values()].filter((r) => r.k).sort((a, b) => a.k.localeCompare(b.k)).map((r) => {
    const ricaviTot = t2(r.vendite + r.ricavi), costiTot = t2(r.merce + r.quotaSub + r.spese + r.altriCosti);
    // senza il costo di qualche vendita il guadagno del mese non si può determinare (null, mai zero)
    const guad = r.nonDet ? null : t2(ricaviTot - costiTot);
    const cassaIn = t2(r.vendite + r.incMov), cassaOut = t2(r.pagamenti + r.spese), flusso = t2(cassaIn - cassaOut); saldo = t2(saldo + flusso);
    return { ...r, nome: new Date(r.k + "-15").toLocaleDateString("it-IT", { month: "long", year: "numeric" }), ricaviTot, costiTot, guad, perc: guad != null && ricaviTot ? (guad / ricaviTot) * 100 : null, cassaIn, cassaOut, flusso, saldo };
  });
  const somma = (k) => t2(righe.reduce((s, r) => s + r[k], 0));
  const tot = Object.fromEntries(["vendite", "ricavi", "ricaviTot", "merce", "quotaSub", "spese", "altriCosti", "costiTot", "incMov", "pagamenti", "cassaIn", "cassaOut", "flusso", "nonDet"].map((k) => [k, somma(k)]));
  tot.guad = tot.nonDet ? null : t2(tot.ricaviTot - tot.costiTot);
  const pc = (v) => (v == null ? "non determinabile" : v.toLocaleString("it-IT", { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + " %");
  const eg = (v) => (v == null ? "non determinabile" : euro(v));
  // grafico: per ogni mese ricavi e costi (competenza) affiancati, linea del saldo di cassa progressivo
  const W = 720, H = 260, sx = 60, sy = 20, gh = 190, n = Math.max(1, righe.length), passo = (W - sx - 20) / n;
  const costi = (r) => r.costiTot;
  const vals = righe.flatMap((r) => [r.ricaviTot, costi(r), r.saldo, 0]), max = Math.max(1, ...vals), min = Math.min(0, ...vals), sc = (v) => sy + gh - ((v - min) / (max - min)) * gh;
  const tacche = [0, 0.25, 0.5, 0.75, 1].map((f) => min + f * (max - min));
  const svg = `<svg class="grafico-finanze" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ricavi, costi e saldo di cassa per mese">
    ${tacche.map((v) => `<line x1="${sx}" x2="${W - 10}" y1="${sc(v)}" y2="${sc(v)}" class="griglia"/><text x="${sx - 6}" y="${sc(v) + 4}" text-anchor="end">${Math.round(v).toLocaleString("it-IT")} €</text>`).join("")}
    ${righe.map((r, i) => { const x = sx + i * passo + passo * 0.15, b = passo * 0.32, c = costi(r);
      return `<rect x="${x}" y="${sc(Math.max(0, r.ricaviTot))}" width="${b}" height="${Math.abs(sc(r.ricaviTot) - sc(0))}" class="entrate"><title>${r.nome}: ricavi ${euro(r.ricaviTot)}</title></rect>
        <rect x="${x + b + 2}" y="${sc(Math.max(0, c))}" width="${b}" height="${Math.abs(sc(c) - sc(0))}" class="uscite"><title>${r.nome}: costi ${euro(c)}</title></rect>
        <text x="${sx + i * passo + passo / 2}" y="${H - 22}" text-anchor="middle">${esc(r.nome)}</text>`; }).join("")}
    <polyline class="saldo" points="${righe.map((r, i) => `${sx + i * passo + passo / 2},${sc(r.saldo)}`).join(" ")}"/>
    ${righe.map((r, i) => `<circle class="saldo" cx="${sx + i * passo + passo / 2}" cy="${sc(r.saldo)}" r="4"><title>${r.nome}: saldo di cassa ${euro(r.saldo)}</title></circle>`).join("")}
  </svg>`;
  return `<section class="pannello analisi-fin"><h2>Analisi finanziaria</h2>
    <div class="numeri quattro"><div><small>Ricavi</small><b>${euro(tot.ricaviTot)}</b><small>vendite ${euro(tot.vendite)} · altri ricavi ${euro(tot.ricavi)}</small></div>
      <div><small>Costi</small><b>${euro(tot.costiTot)}</b><small>merce ${euro(tot.merce)}${admin ? " · sub-amministratori " + euro(tot.quotaSub) : ""} · spese generali ${euro(tot.spese)} · altri costi ${euro(tot.altriCosti)}</small></div>
      <div><small>Guadagno</small><b class="${tot.guad != null && tot.guad < 0 ? "meno" : "piu"}">${eg(tot.guad)}</b><small>${tot.guad == null ? tot.nonDet + " righe vendute senza costo nel listino" : pc(tot.ricaviTot ? (tot.guad / tot.ricaviTot) * 100 : null) + " sui ricavi"}</small></div>
      <div><small>Saldo di cassa</small><b class="${tot.flusso < 0 ? "meno" : "piu"}">${euro(tot.flusso)}</b><small>incassato ${euro(tot.cassaIn)} · pagato ${euro(tot.cassaOut)}</small></div></div>
    ${righe.length ? `<p class="legenda-grafico"><span><i class="q entrate"></i>Ricavi</span><span><i class="q uscite"></i>Costi</span><span><i class="q saldo"></i>Saldo di cassa progressivo</span></p>${svg}` : `<p class="nota">Ancora nessun movimento.</p>`}
    <h3>Guadagno per mese</h3>
    <div class="tabella"><table class="tabella-fin"><thead><tr><th>Mese</th><th>Vendite</th><th>Altri ricavi</th><th>Costo merce</th>${admin ? "<th>Quota sub-amministratori</th>" : ""}<th>Spese generali</th><th>Altri costi</th><th>Guadagno</th><th>Guadagno %</th></tr></thead><tbody>
      ${righe.map((r) => `<tr><td>${esc(r.nome)}</td><td data-l="Vendite">${euro(r.vendite)}</td><td data-l="Altri ricavi">${euro(r.ricavi)}</td><td data-l="Costo merce">${euro(r.merce)}${r.nonDet ? `<small>${r.nonDet} righe senza costo</small>` : ""}</td>${admin ? `<td data-l="Quota sub-amministratori">${euro(r.quotaSub)}</td>` : ""}<td data-l="Spese generali">${euro(r.spese)}</td><td data-l="Altri costi">${euro(r.altriCosti)}</td>
        <td data-l="Guadagno" class="${r.guad != null && r.guad < 0 ? "meno" : "piu"}"><b>${eg(r.guad)}</b></td><td data-l="Guadagno %">${pc(r.perc)}</td></tr>`).join("") || `<tr><td colspan="9">Nessun dato.</td></tr>`}</tbody></table></div>
    <h3>Flusso di cassa per mese</h3>
    <div class="tabella"><table class="tabella-fin"><thead><tr><th>Mese</th><th>Incassi degli ordini</th><th>Altri incassi</th><th>Pagamenti</th><th>Spese generali</th><th>Flusso di cassa</th><th>Saldo progressivo</th></tr></thead><tbody>
      ${righe.map((r) => `<tr><td>${esc(r.nome)}</td><td data-l="Incassi degli ordini">${euro(r.vendite)}</td><td data-l="Altri incassi">${euro(r.incMov)}</td><td data-l="Pagamenti">${euro(r.pagamenti)}</td><td data-l="Spese generali">${euro(r.spese)}</td>
        <td data-l="Flusso di cassa" class="${r.flusso < 0 ? "meno" : "piu"}">${euro(r.flusso)}</td><td data-l="Saldo progressivo"><b>${euro(r.saldo)}</b></td></tr>`).join("") || `<tr><td colspan="7">Nessun dato.</td></tr>`}</tbody></table></div>
    <p class="nota">Guadagno = vendite + altri ricavi − costo della merce (listino)${admin ? " − quota dei sub-amministratori" : ""} − spese generali − altri costi. Altri ricavi = fatture emesse meno note di credito emesse non collegate a un ordine (quelle collegate sono vendite già contate). Altri costi = fatture ricevute meno note di credito ricevute non segnate come merce del listino. Cassa = incassi degli ordini + altri incassi − pagamenti − spese generali: le fatture contano in cassa solo quando si registra l'incasso o il pagamento.${tot.nonDet ? " Se una vendita non ha il costo nel listino, il guadagno di quel mese non è determinabile." : ""}</p></section>`;
}
async function paginaFinanze() {
  const [d, an] = await Promise.all([chiama("GET", "/api/finanze"), chiama("GET", "/api/analisi").catch(() => ({ righe: [] }))]);
  const oggi = new Date().toISOString().slice(0, 10);
  cornice("finanze", `<h1 class="titolo">Finanze</h1>
    <div class="numeri quattro"><div><small>Incassi dagli ordini</small><b>${euro(d.incassiOrdini)}</b></div><div><small>Bonifici e differenze da ricevere</small><b>${euro(d.bonificiAttesi + (d.differenzeDaIncassare || 0))}</b>${d.differenzeDaIncassare ? `<small>di cui differenze ${euro(d.differenzeDaIncassare)} (${(d.ordiniConDifferenza || []).map((x) => esc(x.codice)).join(", ")})</small>` : ""}</div>
      <div><small>Altre entrate</small><b>${euro(d.entrate)}</b></div><div><small>Costi</small><b>${euro(d.uscite)}</b></div></div>
    ${analisiFinanziaria(d, an)}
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
        <label>Tipo *<select name="tipo">${["Fattura emessa", "Fattura ricevuta", "Nota di credito emessa", "Nota di credito ricevuta", "Pagamento", "Incasso", "Spesa generale"].map((t) => `<option>${t}</option>`).join("")}</select></label>
        <div class="due"><label>Data *<input name="data" type="date" value="${oggi}" required></label><label>Importo € *<input name="importo" inputmode="decimal" required></label></div>
        <div class="due"><label>Numero documento<input name="numero"></label><label>Controparte<input name="controparte" placeholder="Produttore, cliente…"></label></div>
        <label id="mov-ordine">Codice ordine <small>(se la fattura o la nota è di un ordine: la vendita è già contata)</small><input name="ordine" placeholder="GA-2026-11-0001"></label>
        <label id="mov-merce" class="spunta" hidden><input type="checkbox" name="merce"> Merce del listino <small>(il costo è già quello del listino)</small></label>
        <label>Descrizione<input name="descrizione"></label><button class="primario">Registra</button></form></div>`);
  // il codice ordine serve per fatture e note emesse, la spunta «merce» per fatture e note ricevute
  const tipoMov = () => { const t = $("#ff").tipo.value; $("#mov-ordine").hidden = !/emess/.test(t); $("#mov-merce").hidden = !/ricevut/.test(t); };
  $("#ff").tipo.onchange = tipoMov; tipoMov();
  $("#ff").onsubmit = async (e) => { e.preventDefault(); const f = e.target, c = { ...dati(f), merce: f.merce.checked && !$("#mov-merce").hidden, ordine: $("#mov-ordine").hidden ? "" : f.ordine.value };
    if (await chiama("POST", "/api/finanze", c).catch(errForm)) { avviso("Movimento registrato", "ok"); paginaFinanze(); } };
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
