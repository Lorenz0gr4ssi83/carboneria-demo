// Carboneria Gastronomica - struttura con sub-amministratori e agenti dei fornitori (ordine di Lorenzo, 02/12)
// Agente: fornitori (cantine e distribuzioni), listino (costo per l'amministratore, sconto, prezzo di rivendita), gruppi con i suoi vini.
// Sub-amministratore: gruppi ricevuti con il costo già aumentato del mark-up. Amministratore: agenti, agenti e sub-amministratori nel gruppo.
// Statistiche: analisi in tempo reale con filtri e raggruppamenti.
const perc = (n) => Number(n || 0).toLocaleString("it-IT", { maximumFractionDigits: 2 }) + " %";
const numIt = (n) => Number(n || 0).toFixed(2).replace(".", ",");
// sconti a cascata (ordine di Lorenzo, 07/12): «10% + 5% + 2%» uno dopo l'altro, non sommati → 100 € diventano 83,79 € (16,21 %)
const scontiLetti = (t) => String(t ?? "").split("+").map((s) => s.replace(/%/g, "").trim().replace(",", ".")).filter((s) => s !== "").map(Number);
const fattoreDi = (t) => scontiLetti(t).reduce((f, x) => f * (1 - (Number.isFinite(x) ? x : 0) / 100), 1);
// catena salvata (v.sconti) o sconto unico dei dati di prima (v.sconto)
const catenaTesto = (v) => (v && v.scontoTesto) || (v && Number(v.sconto) ? numIt(v.sconto).replace(/,00$/, "") + "%" : "");
const scontoCella = (v) => { const c = catenaTesto(v); return !c ? "0 %" : c.includes("+") ? `${esc(c)}<small>effettivo ${perc(v.sconto)}</small>` : perc(v.sconto); };

// ---------- AGENTE: fornitori ----------
async function paginaFornitori() {
  const lista = await chiama("GET", "/api/fornitori");
  cornice("fornitori", `<div class="titolo-riga"><h1 class="titolo">I miei fornitori</h1><button class="primario" id="nuovo">+ Nuovo fornitore</button></div>
    <p class="nota">Le cantine vinicole e le distribuzioni vini che rappresenti. I loro vini li metti nel tuo listino.</p>
    <div id="editor"></div>
    <div class="tabella"><table class="listino"><thead><tr><th>Fornitore</th><th>Tipo</th><th>Zona</th><th>Vini nel listino</th><th></th></tr></thead><tbody>
    ${lista.map((f) => `<tr><td><b>${esc(f.nome)}</b>${f.contatto ? `<small>${esc(f.contatto)}</small>` : ""}</td><td data-l="Tipo">${esc(f.tipo)}</td><td data-l="Zona">${esc([f.regione, f.nazione].filter(Boolean).join(", "))}</td><td data-l="Vini nel listino">${f.vini}</td>
      <td><button class="secondario piccolo" data-mod="${f.id}">Modifica</button></td></tr>`).join("") || `<tr><td colspan="5">Nessun fornitore: aggiungi la prima cantina o distribuzione.</td></tr>`}</tbody></table></div>`);
  const editor = (f) => {
    $("#editor").innerHTML = `<form id="ff" class="pannello editor"><h2>${f ? "Modifica " + esc(f.nome) : "Nuovo fornitore"}</h2>
      <div class="due"><label>Nome *<input name="nome" value="${esc(f?.nome)}" required></label>
      <label>Tipo *<select name="tipo">${["Cantina vinicola", "Distribuzione vini"].map((t) => `<option ${f?.tipo === t ? "selected" : ""}>${t}</option>`).join("")}</select></label></div>
      <div class="due"><label>Regione<input name="regione" value="${esc(f?.regione)}"></label><label>Nazione<input name="nazione" value="${esc(f?.nazione || "Italia")}"></label></div>
      <label>Contatto<input name="contatto" value="${esc(f?.contatto)}" placeholder="Referente, telefono, mail"></label>
      <div class="riga-bottoni"><button class="primario">Salva</button><button type="button" class="secondario" id="chiudi">Chiudi</button></div></form>`;
    $("#chiudi").onclick = () => ($("#editor").innerHTML = "");
    $("#ff").onsubmit = async (e) => { e.preventDefault();
      if (await chiama(f ? "PUT" : "POST", "/api/fornitori" + (f ? "/" + f.id : ""), dati(e.target)).catch(errForm)) { avviso("Fornitore salvato", "ok"); paginaFornitori(); } };
  };
  $("#nuovo").onclick = () => editor(null);
  $$("[data-mod]").forEach((b) => (b.onclick = () => editor(lista.find((f) => f.id === b.dataset.mod))));
}

// ---------- AGENTE: listino ----------
async function paginaListino() {
  const d = await chiama("GET", "/api/listino");
  cornice("listino", `<div class="titolo-riga"><h1 class="titolo">Il mio listino</h1>${d.fornitori.length ? `<div class="riga-bottoni"><button class="secondario" id="importa">Importa listino da file</button><button class="primario" id="nuovo">+ Nuovo vino</button></div>` : ""}</div>
    <p class="nota">Il listino è tua responsabilità: per ogni vino il costo per l'amministratore (il tuo prezzo), gli sconti a cascata e il prezzo di rivendita verso il gruppo. La scheda e la foto di ogni vino le carichi cliccando sul nome.</p>
    ${d.fornitori.length ? "" : `<p class="allarme">Prima aggiungi un fornitore nella pagina «Fornitori».</p>`}
    <div id="editor"></div>
    <div class="tabella"><table class="listino"><thead><tr><th>Vino</th><th>Fornitore</th><th>Costo per l'amministratore</th>${TESTA_SCONTI}<th>Costo netto</th><th>Prezzo di rivendita</th><th></th></tr></thead><tbody>
    ${d.vini.map((v) => `<tr><td><b data-scheda="${v.id}">${esc(v.nome)}</b><small>${esc([v.cantina, v.tipologia, v.anno].filter(Boolean).join(" · "))}</small><small class="codice">${esc(v.codice || "")}</small></td><td data-l="Fornitore">${esc(v.fornitore)}</td>
      <td data-l="Costo per l'amministratore">${euro(v.costo)}</td>${celleScontiVista(catenaTesto(v))}<td data-l="Costo netto">${euro(v.costoNetto)}</td><td data-l="Prezzo di rivendita"><b>${euro(v.prezzoRif)}</b></td>
      <td><button class="secondario piccolo" data-mod="${v.id}">Modifica</button></td></tr>`).join("") || `<tr><td colspan="9">Nessun vino nel listino.</td></tr>`}</tbody></table></div>`);
  const editor = (v) => {
    $("#editor").innerHTML = `<form id="fv" class="pannello editor"><h2>${v ? "Modifica " + esc(v.nome) : "Nuovo vino nel listino"}</h2>
      <div class="due"><label>Fornitore *<select name="fornitoreId">${d.fornitori.map((f) => `<option value="${f.id}" ${v?.fornitoreId === f.id ? "selected" : ""}>${esc(f.nome)}</option>`).join("")}</select></label>
      <label>Nome del vino *<input name="nome" value="${esc(v?.nome)}" required></label></div>
      <div class="due"><label>Cantina * <small>(per una distribuzione: il produttore)</small><input name="cantina" value="${esc(v?.cantina)}" required></label>
      <label>Tipologia *<select name="tipologia">${d.tipologie.map((t) => `<option ${v?.tipologia === t ? "selected" : ""}>${t}</option>`).join("")}</select></label></div>
      <div class="tre"><label>Nazione *<input name="nazione" value="${esc(v?.nazione || "Italia")}" required></label><label>Regione *<input name="regione" value="${esc(v?.regione)}" required></label><label>Anno *<input name="anno" inputmode="numeric" value="${esc(v?.anno)}" required></label></div>
      <div class="due"><label>Costo per l'amministratore € *<input name="costo" inputmode="decimal" value="${v ? numIt(v.costo) : ""}" required></label>
      <label>Prezzo di rivendita verso il gruppo € *<input name="prezzoRif" inputmode="decimal" value="${v ? numIt(v.prezzoRif) : ""}" required></label></div>
      ${campiSconti(catenaTesto(v))}
      <p class="nota" id="calcolo"></p>
      <label>Descrizione<textarea name="descrizione" rows="2">${esc(v?.descrizione)}</textarea></label>
      <div class="riga-bottoni"><button class="primario">Salva</button><button type="button" class="secondario" id="chiudi">Chiudi</button></div></form>`;
    const f = $("#fv"), n = (k) => Number(String(f[k].value).replace(",", ".")) || 0;
    const calcola = () => { const fs = fattoreDi(scontiDaForm(f)), netto = Math.round(Number((n("costo") * fs * 100).toFixed(6))) / 100;
      $("#calcolo").textContent = "Costo netto per l'amministratore: " + euro(netto) + " · margine sul prezzo di rivendita: " + euro(n("prezzoRif") - netto); };
    ["costo", "s1", "s2", "s3", "prezzoRif"].forEach((k) => (f[k].oninput = calcola)); calcola();
    $("#chiudi").onclick = () => ($("#editor").innerHTML = "");
    f.onsubmit = async (e) => { e.preventDefault();
      if (await chiama(v ? "PUT" : "POST", "/api/listino" + (v ? "/" + v.id : ""), conScontiDaForm(e.target, dati(e.target))).catch(errForm)) { avviso("Listino salvato", "ok"); paginaListino(); } };
    $("#editor").scrollIntoView({ behavior: "smooth" });
  };
  const nb = $("#nuovo"); if (nb) nb.onclick = () => editor(null);
  const ib = $("#importa"); if (ib) ib.onclick = () => importaListino({ agente: true, contenitore: "#editor", fornitori: d.fornitori, dopo: paginaListino });
  $$("[data-mod]").forEach((b) => (b.onclick = () => editor(d.vini.find((x) => x.id === b.dataset.mod))));
}

// ---------- AGENTE: gruppi in cui entrano i suoi vini ----------
const statoGruppo = (g) => { const a = Date.now(); return !g.pubblicato ? ["Bozza", "bozza"] : new Date(g.fine) < a ? ["Chiuso", "chiuso"] : new Date(g.inizio) > a ? ["Programmato", "prog"] : ["Aperto", "aperto"]; };
async function paginaMieiGruppi() {
  const lista = await chiama("GET", "/api/miei-gruppi");
  cornice("miei-gruppi", `<h1 class="titolo">Gruppi d'acquisto con i miei vini</h1>
    <p class="nota">L'amministratore sceglie ogni mese gli agenti e i vini. Qui vedi i tuoi vini in ogni gruppo e le bottiglie vendute.</p>
    <div class="gruppi">${lista.map((g) => { const [t, c] = statoGruppo(g); return `<article class="gruppo"><header><b>${esc(g.titolo)}</b><span class="stato g-${c}">${t}</span></header>
      <b class="codice">${esc(g.codice)}</b><small>Dal ${dataOra(g.inizio)} al ${dataOra(g.fine)}</small>
      <table><tbody>${g.prodotti.map((p) => `<tr><td><span data-scheda="${p.vinoId}">${esc(p.nome)}</span><small>${esc(p.cantina)}</small></td><td>${euro(p.prezzo)}</td><td><b>${p.bottiglie}</b> ${p.bottiglie === 1 ? "bottiglia" : "bottiglie"}</td></tr>`).join("") || `<tr><td>Nessun tuo vino in questo gruppo.</td></tr>`}</tbody></table></article>`; }).join("")
      || `<p class="nota">Nessun gruppo con i tuoi vini.</p>`}</div>`);
}

// ---------- SUB-AMMINISTRATORE: gruppi ricevuti dall'amministratore ----------
async function paginaGruppiRicevuti() {
  const lista = await chiama("GET", "/api/gruppi-ricevuti");
  cornice("ricevuti", `<h1 class="titolo">Gruppi ricevuti</h1>
    <p class="nota">I gruppi che l'amministratore ti ha mandato per i tuoi clienti: stessi agenti e stessi vini. Il prezzo ai clienti è quello di rivendita; il tuo guadagno è il prezzo meno il tuo costo netto.</p>
    ${lista.map((g) => { const [t, c] = statoGruppo(g); return `<section class="pannello ricevuto"><header class="titolo-riga"><h2>${esc(g.titolo)} <span class="codice">${esc(g.codice)}</span></h2><span class="stato g-${c}">${t}</span></header>
      <p class="nota">Dal ${dataOra(g.inizio)} al ${dataOra(g.fine)}${g.agenti.length ? " · agenti: " + g.agenti.map(esc).join(", ") : ""}</p>
      <div class="tabella"><table class="listino"><thead><tr><th>Vino</th><th>Costo</th>${TESTA_SCONTI}<th>Costo netto</th><th>Prezzo ai clienti</th><th>Guadagno a bottiglia</th></tr></thead><tbody>
      ${g.prodotti.map((p) => `<tr><td><b data-scheda="${p.vinoId}">${esc(p.nome)}</b><small>${esc([p.cantina, p.tipologia].filter(Boolean).join(" · "))}</small></td><td data-l="Costo">${p.costo == null ? "non determinabile" : euro(p.costo)}</td>${celleScontiVista(catenaTesto(p))}<td data-l="Costo netto">${p.costoNetto == null ? "non determinabile" : euro(p.costoNetto)}</td><td data-l="Prezzo ai clienti"><b>${euro(p.prezzo)}</b></td><td data-l="Guadagno a bottiglia" class="piu">${p.guadagno == null ? "non determinabile" : euro(p.guadagno)}</td></tr>`).join("")}</tbody></table></div></section>`; }).join("")
      || `<p class="nota">L'amministratore non ti ha ancora mandato gruppi.</p>`}`);
}

// ---------- AMMINISTRATORE: agenti dei fornitori ----------
async function paginaRappresentanti() {
  const d = await chiama("GET", "/api/rappresentanti");
  cornice("rappresentanti", `<div class="titolo-riga"><h1 class="titolo">Agenti</h1><button class="primario" id="invita">+ Invita un agente</button></div>
    <p class="nota">Gli agenti non hanno clienti: rappresentano cantine vinicole e distribuzioni vini e tengono aggiornati i loro listini.</p>
    <div id="esito"></div>
    <div class="gruppi">${d.agenti.map((a) => `<article class="gruppo"><header><b>${esc(a.nome)} ${esc(a.cognome)}</b></header><small>${esc(a.email)} · ${esc(a.cellulare)}</small>
      <table><tbody>${a.fornitori.map((f) => `<tr><td>${esc(f.nome)}<small>${esc(f.tipo)}</small></td><td>${conta(f.vini, "vino", "vini")}</td></tr>`).join("") || "<tr><td>Nessun fornitore.</td></tr>"}</tbody></table></article>`).join("") || "<p>Nessun agente registrato.</p>"}</div>
    ${d.inviti.length ? `<h2>Inviti in attesa</h2><p>${d.inviti.map((i) => `<span class="pastiglia">${esc(i.email)} · ${esc(i.codice)}</span>`).join("")}</p>` : ""}`);
  $("#invita").onclick = () => {
    $("#esito").innerHTML = `<form id="fi" class="pannello editor"><h2>Invita un agente</h2><label>Mail dell'agente *<input name="email" type="email" required></label>
      <div class="riga-bottoni"><button class="primario">Crea l'invito</button></div></form>`;
    $("#fi").onsubmit = async (e) => { e.preventDefault();
      const inv = await chiama("POST", "/api/inviti", { email: e.target.email.value, ruolo: "rappresentante" }).catch(errForm); if (!inv) return;
      $("#esito").innerHTML = `<div class="invito-pronto"><b>Invito pronto</b><p>Manda all'agente questo codice:</p><span class="codice grande">${esc(inv.codice)}</span><p class="nota">Nell'app sceglie «Ho un invito» e lo scrive.</p></div>`; };
  };
}

// ---------- AMMINISTRATORE: agenti e sub-amministratori del gruppo, con il mark-up ----------
async function sezioneStruttura(g) {
  const box = $("#struttura-gruppo"); if (!box) return;
  const [r, s] = await Promise.all([chiama("GET", "/api/rappresentanti"), chiama("GET", "/api/agenti")]);
  const sub = new Map((g?.sub || []).map((x) => [x.subId, x.markup]));
  box.innerHTML = `<fieldset class="scelte"><legend>Agenti del gruppo</legend><p class="nota">Si possono aggiungere solo i vini delle aziende degli agenti scelti.</p>
      ${r.agenti.map((a) => `<label class="spunta"><input type="checkbox" name="agente" value="${a.id}" ${(g?.agentiIds || []).includes(a.id) ? "checked" : ""}> ${esc(a.nome)} ${esc(a.cognome)} <small>${a.fornitori.map((f) => esc(f.nome)).join(", ")}</small></label>`).join("") || "<p class=\"nota\">Nessun agente.</p>"}</fieldset>
    <fieldset class="scelte"><legend>Sub-amministratori (facoltativo)</legend><p class="nota">Mandano lo stesso gruppo ai loro clienti. Il mark-up in € a bottiglia è il tuo guadagno sui loro clienti: lo vedi solo tu, il prezzo ai clienti non cambia.</p>
      ${s.agenti.map((a) => `<div class="riga-sub"><label class="spunta"><input type="checkbox" name="sub" value="${a.id}" ${sub.has(a.id) ? "checked" : ""}> ${esc(a.nome)} ${esc(a.cognome)} <small>${a.aree.map((x) => esc(x.nome)).join(", ")}</small></label>
        <label>Mark-up € a bottiglia<input class="markup" data-sub="${a.id}" inputmode="decimal" value="${numIt(sub.get(a.id) || 0)}"></label></div>`).join("") || "<p class=\"nota\">Nessun sub-amministratore.</p>"}</fieldset>`;
}
function leggiStruttura() {
  const box = $("#struttura-gruppo"); if (!box || !box.innerHTML) return {};
  return { agentiIds: $$("input[name=agente]:checked", box).map((x) => x.value),
    sub: $$("input[name=sub]:checked", box).map((x) => ({ subId: x.value, markup: $(`.markup[data-sub="${x.value}"]`, box).value.replace(",", ".") })) };
}

// ---------- STATISTICHE: analisi in tempo reale ----------
const statoAnalisi = { livelli: [], filtri: {} };
// grafico incrociato (ordine di Lorenzo, 07/12): con «Raggruppa per» e «poi per» ogni barra del venduto è divisa per la seconda voce
// (le 6 voci più vendute hanno un colore ciascuna, le altre insieme in «Altre»)
function graficoIncrociato(albero, nomeSecondo) {
  const top = albero.slice(0, 10); if (!top.length) return "";
  const per = new Map(); top.forEach((n) => n.figli.forEach((f) => per.set(f.nome, (per.get(f.nome) || 0) + f.t.venduto)));
  const prime = [...per].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k), altre = per.size > prime.length;
  const col = (k) => { const i = prime.indexOf(k); return i < 0 ? "c-altre" : "c" + i; };
  const mx = Math.max(1, ...top.map((n) => n.t.venduto));
  return `<p class="legenda-grafico"><span class="nota">Venduto per ${esc(nomeSecondo.toLowerCase())}:</span>${prime.map((k) => `<span><i class="q ${col(k)}"></i>${esc(k)}</span>`).join("")}${altre ? `<span><i class="q c-altre"></i>Altre</span>` : ""}</p>`
    + top.map((n) => { const seg = new Map(); n.figli.forEach((f) => { const c = col(f.nome); seg.set(c, (seg.get(c) || 0) + f.t.venduto); });
      return `<div class="riga-grafico incrociato"><span>${esc(n.nome)}</span><div><span class="pila" style="width:${(n.t.venduto / mx) * 100}%">${[...prime.map(col), "c-altre"].filter((c) => seg.get(c) > 0).map((c) => `<i class="${c}" style="width:${(seg.get(c) / n.t.venduto) * 100}%" title="${esc(c === "c-altre" ? "Altre" : prime[Number(c.slice(1))])}: ${euro(seg.get(c))}"></i>`).join("")}</span></div><b>${euro(n.t.venduto)}</b></div>`; }).join("");
}
async function montaAnalisi(box) {
  let d;
  const disegna = () => {
    const dimNome = Object.fromEntries(d.dimensioni);
    // al cambio di profilo restano solo raggruppamenti e filtri che quel profilo può usare
    statoAnalisi.livelli = statoAnalisi.livelli.filter((k) => !k || dimNome[k]);
    statoAnalisi.filtri = Object.fromEntries(Object.entries(statoAnalisi.filtri).filter(([k]) => dimNome[k]));
    const valori = (k) => [...new Set(d.righe.map((r) => r[k]))].sort((a, b) => String(a).localeCompare(String(b), "it"));
    const righe = d.righe.filter((r) => Object.entries(statoAnalisi.filtri).every(([k, v]) => !v || r[k] === v));
    if (!statoAnalisi.livelli.length) statoAnalisi.livelli = [d.dimensioni.some(([k]) => k === "sub") ? "sub" : "gruppo"];
    const liv = statoAnalisi.livelli.filter(Boolean);
    const somma = (l) => { const t = {}; d.misure.forEach(([k]) => (t[k] = l.some((r) => r[k] == null) ? null : Math.round(l.reduce((s, r) => s + (r[k] || 0), 0) * 100) / 100)); return t; };
    const fmt = (k, v) => (v == null ? "non determinabile" : k === "bottiglie" ? String(v) : euro(v));
    const tot = somma(righe), maxV = (l) => Math.max(1, ...l.map((x) => x.t.venduto));
    const raggruppa = (l, i) => { const k = liv[i]; const per = new Map(); l.forEach((r) => { if (!per.has(r[k])) per.set(r[k], []); per.get(r[k]).push(r); });
      return [...per].map(([nome, rr]) => ({ nome, t: somma(rr), figli: i + 1 < liv.length ? raggruppa(rr, i + 1) : [] })).sort((a, b) => b.t.venduto - a.t.venduto); };
    const albero = liv.length ? raggruppa(righe, 0) : [];
    const html = (nodi, i) => { const mx = maxV(nodi); return nodi.map((n) => `<tr class="livello-${i}"><td><span class="rientro" style="padding-left:${i * 18}px">${esc(n.nome)}</span><i class="quota" style="width:${(n.t.venduto / mx) * 100}%"></i></td>${d.misure.map(([k, t]) => `<td data-l="${esc(t)}">${fmt(k, n.t[k])}</td>`).join("")}</tr>${html(n.figli, i + 1)}`).join(""); };
    box.innerHTML = `<section class="pannello analisi"><div class="titolo-riga"><h2>Analisi delle vendite</h2><small class="nota" id="aggiornato">In tempo reale · aggiornato alle ${new Date(d.aggiornato).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</small></div>
      <div class="numeri ${d.misure.length > 4 ? "sei" : "quattro"}">${d.misure.map(([k, t]) => `<div><small>${esc(t)}</small><b>${fmt(k, tot[k])}</b></div>`).join("")}</div>
      <div class="comandi-analisi"><div class="livelli">${d.dimensioni.map((_, i) => i).filter((i) => i <= liv.length && i < d.dimensioni.length).map((i) => `<label>${i === 0 ? "Raggruppa per" : "poi per"}<select data-livello="${i}"><option value="">${i === 0 ? "Scegli" : "Nessuno"}</option>${d.dimensioni.map(([k, t]) => `<option value="${k}" ${statoAnalisi.livelli[i] === k ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`).join("")}</div>
        <details ${Object.values(statoAnalisi.filtri).some(Boolean) ? "open" : ""}><summary>Filtri${Object.values(statoAnalisi.filtri).filter(Boolean).length ? " (" + Object.values(statoAnalisi.filtri).filter(Boolean).length + ")" : ""}</summary><div class="filtri-analisi">${d.dimensioni.map(([k, t]) => `<label>${esc(t)}<select data-filtro="${k}"><option value="">Tutti</option>${valori(k).map((v) => `<option ${statoAnalisi.filtri[k] === v ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>`).join("")}</div>
        <button type="button" class="secondario piccolo" id="azzera">Togli i filtri</button></details></div>
      <div class="grafico-analisi" aria-label="Grafico">${liv.length > 1 ? graficoIncrociato(albero, dimNome[liv[1]]) : (() => { const top = albero.slice(0, 10), mx = maxV(top), kg = d.misure.find(([k]) => k === "guadagno") ? "guadagno" : "costo";
        const tg = (d.misure.find(([k]) => k === kg) || [, ""])[1];
        return top.length ? `<p class="legenda-grafico"><span><i class="q venduto"></i>Venduto</span><span><i class="q secondo"></i>${esc(tg)}</span></p>` + top.map((n) => `<div class="riga-grafico"><span>${esc(n.nome)}</span><div><i class="venduto" style="width:${(n.t.venduto / mx) * 100}%"></i><i class="secondo" style="width:${(Math.max(0, n.t[kg] || 0) / mx) * 100}%"></i></div><b>${euro(n.t.venduto)}</b></div>`).join("") : ""; })()}</div>
      <div class="tabella"><table class="tabella-analisi"><thead><tr><th>${liv.map((k) => esc(dimNome[k])).join(" › ") || "Voce"}</th>${d.misure.map(([, t]) => `<th>${esc(t)}</th>`).join("")}</tr></thead>
        <tbody>${html(albero, 0) || `<tr><td colspan="${d.misure.length + 1}">Nessuna vendita con questi filtri.</td></tr>`}</tbody>
        <tfoot><tr><td>Totale</td>${d.misure.map(([k, t]) => `<td data-l="${esc(t)}">${fmt(k, tot[k])}</td>`).join("")}</tr></tfoot></table></div></section>`;
    $$("[data-livello]", box).forEach((s) => (s.onchange = () => { statoAnalisi.livelli[Number(s.dataset.livello)] = s.value; disegna(); }));
    $$("[data-filtro]", box).forEach((s) => (s.onchange = () => { statoAnalisi.filtri[s.dataset.filtro] = s.value; disegna(); }));
    $("#azzera", box).onclick = () => { statoAnalisi.filtri = {}; disegna(); };
  };
  d = await chiama("GET", "/api/analisi"); disegna();
  // tempo reale: si aggiorna da solo finché la pagina resta aperta
  clearInterval(montaAnalisi.t);
  montaAnalisi.t = setInterval(async () => {
    if (!document.body.contains(box)) return clearInterval(montaAnalisi.t);
    if (box.contains(document.activeElement) && document.activeElement.tagName === "SELECT") return;
    try { const n = await chiama("GET", "/api/analisi"); if (JSON.stringify(n.righe) !== JSON.stringify(d.righe)) { d = n; disegna(); } else { const a = $("#aggiornato", box); if (a) a.textContent = "In tempo reale · aggiornato alle " + new Date(n.aggiornato).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", second: "2-digit" }); } } catch {}
  }, 5000);
}
async function paginaAnalisi() {
  cornice("statistiche", `<h1 class="titolo">Statistiche dei miei vini</h1><div id="analisi"></div>`);
  await montaAnalisi($("#analisi"));
}
