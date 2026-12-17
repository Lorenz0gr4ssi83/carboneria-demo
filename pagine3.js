// Archivio dei vini, selezione del mese dall'archivio, ricerca e filtri

// ---------- ricerca per nome e filtri combinabili ----------
const CAMPI_FILTRO = [["nazione", "Nazione"], ["regione", "Regione"], ["cantina", "Cantina"], ["tipologia", "Tipologia"], ["anno", "Anno"]];
function filtriHtml(lista) {
  const opz = (k) => [...new Set(lista.map((v) => String(v[k] ?? "")).filter(Boolean))].sort((a, b) => k === "anno" ? b - a : a.localeCompare(b));
  return `<div class="filtri-vini">
    <input type="search" class="f-cerca" placeholder="Cerca per nome…" aria-label="Cerca per nome">
    ${CAMPI_FILTRO.map(([k, t]) => `<select class="f-sel" data-k="${k}" aria-label="${t}"><option value="">${t}: tutte</option>${opz(k).map((o) => `<option>${esc(o)}</option>`).join("")}</select>`).join("")}
    <button type="button" class="secondario piccolo f-azzera">Azzera</button>
  </div>`;
}
function attivaFiltri(radice, lista, aggiorna) {
  const applica = () => {
    const t = $(".f-cerca", radice).value.trim().toLowerCase();
    const sel = Object.fromEntries($$(".f-sel", radice).map((s) => [s.dataset.k, s.value]));
    aggiorna(lista.filter((v) => (!t || v.nome.toLowerCase().includes(t)) && CAMPI_FILTRO.every(([k]) => !sel[k] || String(v[k]) === sel[k])));
  };
  $(".f-cerca", radice).oninput = applica;
  $$(".f-sel", radice).forEach((s) => (s.onchange = applica));
  $(".f-azzera", radice).onclick = () => { $(".f-cerca", radice).value = ""; $$(".f-sel", radice).forEach((s) => (s.value = "")); applica(); };
  applica();
}
// segnaposto per tipologia, finché manca la foto vera
const SEGNAPOSTO = { Bianco: "bianco", "Rosé": "rose", Bollicine: "bollicine", Spumante: "bollicine", Champagne: "champagne", Olio: "olio", Altro: "altro" };
// prodotti senza foto: immagine generica della loro categoria, con il logo completo (le foto dei prodotti le carica chi compila
// la lista dall'archivio vini, con «Carica la foto»). Le foto di categoria le fa solo Natasha: finché mancano, bianco, rosé,
// bollicine, champagne e Altro mostrano il logo completo con il nome della categoria; le foto si mettono a pari nome file.
const FOTO_SEGNAPOSTO = { vino: "grafica/segnaposto-vino-logo.jpg", olio: "grafica/segnaposto-olio-logo.jpg",
  bianco: "grafica/segnaposto-bianco-logo.jpg", rose: "grafica/segnaposto-rose-logo.jpg", bollicine: "grafica/segnaposto-bollicine-logo.jpg",
  champagne: "grafica/segnaposto-champagne-logo.jpg", altro: "grafica/segnaposto-altro-logo.jpg" };
function segnapostoDi(v) {
  const k = SEGNAPOSTO[v.tipologia] || (v.categoria === "olio" ? "olio" : v.categoria === "altro" ? "altro" : "vino");
  return FOTO_SEGNAPOSTO[k] || "grafica/segnaposto-neutro-logo.jpg";
}
const fotoVino = (v) => v.foto || segnapostoDi(v);
// foto del prodotto che manca o non si apre: compare l'immagine generica della sua categoria (con il logo completo)
function ripiega(img) {
  if (!img.dataset.ripiego) return;
  const r = img.dataset.ripiego; delete img.dataset.ripiego;
  img.src = new URL(r, location.href).href === img.src ? "grafica/segnaposto-neutro-logo.jpg" : r;
}
document.addEventListener("error", (e) => { if (e.target instanceof HTMLImageElement) ripiega(e.target); }, true);
// anche le foto già fallite prima del controllo (file cancellato, rotto o in cache): si ricontrollano a ogni pagina disegnata
const fotoRotta = (i) => i.complete && i.naturalWidth === 0 && i.getAttribute("src");
const ricontrollaFoto = () => document.querySelectorAll("img[data-ripiego]").forEach((i) => { if (fotoRotta(i)) ripiega(i); });
new MutationObserver(() => setTimeout(ricontrollaFoto, 300)).observe(document.documentElement, { childList: true, subtree: true });

const sottotitoloVino = (v) => [v.cantina, v.regione, v.nazione, v.anno].filter(Boolean).map(esc).join(" · ");

// ---------- archivio (amministratore modifica, agente consulta) ----------
async function paginaArchivio() {
  const { vini, tipologie } = await chiama("GET", "/api/vini");
  const admin = io.ruolo === "admin";
  cornice("archivio", `<div class="titolo-riga"><h1 class="titolo">${admin ? "Archivio vini" : "Vini trattati"} <small>(${vini.length})</small></h1>
      ${admin ? `<div class="riga-bottoni"><button class="secondario" id="importa-listino">Importa listino</button><button class="primario" id="nuovo-vino">+ Nuovo vino</button></div>` : ""}</div>
    ${admin ? "" : `<p class="nota">Solo consultazione.</p>`}
    <div id="editor-vino"></div>
    ${filtriHtml(vini)}
    <p class="nota" id="conteggio"></p>
    <div class="archivio" id="lista-vini"></div>`);
  attivaFiltri(app, vini, (l) => {
    $("#conteggio").textContent = l.length + " su " + vini.length;
    $("#lista-vini").innerHTML = l.map((v) => `<article class="scheda-vino">
      <img src="${esc(fotoVino(v))}" data-ripiego="${esc(segnapostoDi(v))}" alt="" data-scheda="${v.id}" title="Apri la scheda del vino">
      <div><span class="etichetta-cat">${esc(v.tipologia)}</span><h3 data-scheda="${v.id}">${esc(v.nome)}</h3><small>${sottotitoloVino(v)}</small>
        <p>${esc(v.descrizione)}</p><b class="prezzo-rif">Prezzo di riferimento ${euro(v.prezzoRif)}</b>
        ${admin ? `<button class="secondario piccolo" data-mod="${v.id}">Modifica</button>` : ""}</div></article>`).join("") || `<p class="nota">Nessun vino con questi filtri.</p>`;
    $$("[data-mod]").forEach((b) => (b.onclick = () => editorVino(vini.find((v) => v.id === b.dataset.mod), tipologie)));
  });
  const nv = $("#nuovo-vino"); if (nv) nv.onclick = () => editorVino(null, tipologie);
  const il = $("#importa-listino"); if (il) il.onclick = () => importaListino();
}
// importazione di un listino: file (PDF, Excel, CSV, HTML, Word, email) o testo incollato -> anteprima modificabile -> salvataggio
// sconti in 3 colonne (correzione di Lorenzo, 15/12): Sconto 1, Sconto 2, Sconto 3, applicati uno dopo l'altro; dal file «10% + 5% + 2%» si dividono nelle tre caselle
const TESTA_SCONTI = "<th class=\"col-sconto\">Sconto 1</th><th class=\"col-sconto\">Sconto 2</th><th class=\"col-sconto\">Sconto 3</th>";
function celleSconti(testo) {
  const p = String(testo || "").split("+").map((s) => s.replace(/%/g, "").trim()).filter(Boolean);
  const v = [p[0] || "", p[1] || "", p.slice(2).join(" + ")]; // oltre il terzo sconto (raro) restano tutti nella terza casella
  return v.map((x, i) => `<td><input data-s="${i + 1}" inputmode="decimal" aria-label="Sconto ${i + 1}" value="${esc(x)}"></td>`).join("");
}
const catenaDa = (valori) => valori.map((x) => String(x).trim()).filter((x) => x && x !== "0").map((x) => x.replace(/%/g, "").trim() + "%").join(" + ");
const scontiRiga = (tr) => catenaDa($$("[data-s]", tr).map((i) => i.value));
// le stesse 3 colonne in tutta l'app (correzione di Lorenzo, 15/12): tabelle, moduli del vino, ordini dell'agente, gruppi ricevuti
const partiSconti = (t) => { const p = String(t || "").split("+").map((s) => s.replace(/%/g, "").trim()).filter(Boolean); return [p[0] || "", p[1] || "", p.slice(2).join(" + ")]; };
const celleScontiVista = (t, nonRegistrati) => nonRegistrati ? `<td colspan="3" class="col-sconto" data-l="Sconti">non registrati</td>`
  : partiSconti(t).map((x, i) => `<td class="col-sconto" data-l="Sconto ${i + 1}">${x ? esc(x.replace(".", ",")) : "–"}</td>`).join("");
const campiSconti = (t) => `<div class="campo-sconti"><span class="etichetta-campo">Sconti a cascata <small>(uno dopo l'altro)</small></span><div class="tre-sconti">${partiSconti(t).map((x, i) => `<label>Sconto ${i + 1}<input name="s${i + 1}" inputmode="decimal" value="${esc(x)}"></label>`).join("")}</div></div>`;
const scontiDaForm = (f) => catenaDa([1, 2, 3].map((n) => (f["s" + n] ? f["s" + n].value : "")));
const conScontiDaForm = (f, d) => { d.sconto = scontiDaForm(f); delete d.s1; delete d.s2; delete d.s3; return d; };
const scontiGenerali = () => catenaDa([1, 2, 3].map((n) => ($("#imp-s" + n) || {}).value || ""));
// modo (ordine di Lorenzo, 15/12): anche l'agente importa il suo listino, solo per i suoi fornitori; il prezzo letto dal file è il suo prezzo (= costo per l'amministratore)
function importaListino(modo = {}) {
  const ag = !!modo.agente, ed = $(modo.contenitore || "#editor-vino");
  ed.innerHTML = `<form class="pannello editor" id="fi"><h2>Importa un listino</h2>
    <p class="nota">PDF con testo, Excel (.xlsx, .xls, .csv), HTML, Word (.docx, .doc) o email (.eml, .msg). Oppure incolla il testo qui sotto.</p>
    <label>File del listino<input type="file" name="file" accept=".pdf,.xlsx,.xls,.xlsm,.csv,.html,.htm,.docx,.doc,.eml,.msg,.txt,.rtf"></label>
    <label>Testo incollato (da una mail o da una pagina)<textarea name="testo" rows="4"></textarea></label>
    <div class="riga-bottoni"><button class="primario">Leggi il listino</button><button type="button" class="secondario" id="chiudi-imp">Chiudi</button></div>
    <div id="anteprima"></div></form>`;
  ed.scrollIntoView({ behavior: "smooth" });
  $("#chiudi-imp").onclick = () => (ed.innerHTML = "");
  $("#fi").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target.file.files[0], corpo = { testo: e.target.testo.value };
    if (f) { corpo.nome = f.name; corpo.dati = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.readAsDataURL(f); }); }
    const r = await chiama("POST", "/api/importa/leggi", corpo).catch(errForm); if (!r) return;
    const opz = (t) => `<option value=""${t ? "" : " selected"}>scegli…</option>` + r.tipologie.map((x) => `<option${x === t ? " selected" : ""}>${x}</option>`).join("");
    const doppi = r.righe.filter((x) => x.doppione).length;
    const dubbie = r.righe.filter((x) => !x.doppione && (x.prezzo == null || !x.tipologia || !x.produttore || (x.categoria === "Vino" && !x.annata))).length;
    $("#anteprima").innerHTML = `<h3>Anteprima: ${r.righe.length} prodotti trovati${doppi ? ` · ${doppi} possibili doppioni` : ""}${dubbie ? ` · ${dubbie} da controllare` : ""}</h3>
      <p class="nota">Controlla e correggi i campi; togli la spunta alle righe da non importare. I doppioni sono già senza spunta; le righe da controllare sono in giallo.</p>
      <div class="tabella"><table class="anteprima-import"><thead><tr><th></th><th>Nome *</th><th>Produttore e denominazione</th><th>Annata e formato</th>${ag ? `<th>Costo (tuo prezzo) € *</th>${TESTA_SCONTI}<th>Prezzo di rivendita € *</th>` : `<th>Prezzo € *</th><th>Costo €</th>${TESTA_SCONTI}`}<th>Tipologia *</th></tr></thead><tbody>
      ${r.righe.map((x, i) => { const dubbi = [x.prezzo == null && "prezzo", !x.tipologia && "tipologia", !x.produttore && "produttore", x.categoria === "Vino" && !x.annata && "annata"].filter(Boolean);
        return `<tr class="${x.doppione ? "doppione" : dubbi.length ? "dubbia" : ""}" data-i="${i}"><td><input type="checkbox" ${x.doppione ? "" : "checked"}></td>
        <td><input data-k="nome" value="${esc(x.nome)}">${x.doppione ? `<small class="da-incassare">Già presente: ${esc(x.doppione)}</small>` : dubbi.length ? `<small class="nota-dubbia">Da controllare: ${dubbi.join(", ")}</small>` : ""}</td>
        <td class="doppia"><input data-k="produttore" placeholder="Produttore" aria-label="Produttore" value="${esc(x.produttore)}"><input data-k="denominazione" placeholder="Denominazione" aria-label="Denominazione" value="${esc(x.denominazione)}"></td>
        <td class="doppia"><input data-k="annata" inputmode="numeric" placeholder="Annata" aria-label="Annata" value="${esc(x.annata)}"><input data-k="formato" placeholder="Formato" aria-label="Formato" value="${esc(x.formato)}"></td>
        ${ag ? `<td><input data-k="costo" inputmode="decimal" size="6" value="${x.prezzo == null ? "" : String(x.prezzo.toFixed(2)).replace(".", ",")}"></td>${celleSconti(x.sconto)}<td><input data-k="prezzo" inputmode="decimal" size="6" value=""></td>`
          : `<td><input data-k="prezzo" inputmode="decimal" size="6" value="${x.prezzo == null ? "" : String(x.prezzo.toFixed(2)).replace(".", ",")}"></td><td><input data-k="costo" inputmode="decimal" size="6" value=""></td>${celleSconti(x.sconto)}`}
        <td><select data-k="tipologia">${opz(x.tipologia)}</select></td></tr>`; }).join("")}</tbody></table></div>
      <div class="due"><label>${ag ? "Fornitore *" : "Fornitore (agente) dei prodotti importati"}<select id="imp-forn">${ag ? (modo.fornitori || []).map((x) => `<option value="${x.id}">${esc(x.nome)}</option>`).join("") : `<option value="">Nessuno: li assegno dopo</option>`}</select></label>
        <div><span class="etichetta-campo">Sconti di tutto il listino, a cascata <small>(valgono per le righe senza sconti)</small></span><div class="tre-sconti">${[1, 2, 3].map((n) => `<label>Sconto ${n}<input id="imp-s${n}" inputmode="decimal"></label>`).join("")}</div></div></div>
      ${ag ? `<div class="due"><label>Ricarico per il prezzo di rivendita % <small>(sul costo netto)</small><input id="imp-ricarico" inputmode="decimal" value="30"></label>
        <label>&nbsp;<button type="button" class="secondario largo" id="imp-calcola">Calcola i prezzi di rivendita che mancano</button></label></div>
        <p class="nota">Il costo è il tuo prezzo all'amministratore; gli sconti si applicano uno dopo l'altro. Il prezzo di rivendita è quello che suggerisci per il gruppo: l'amministratore decide il prezzo finale.</p>`
        : `<p class="nota">Con un fornitore scelto, ogni riga ha bisogno del costo per l'amministratore: così i vini si possono mettere nei gruppi del suo agente.</p>`}
      <div class="riga-bottoni"><button type="button" class="primario" id="salva-imp">Importa le righe spuntate</button></div>`;
    if (ag) $("#imp-calcola").onclick = () => $$("#anteprima tbody tr").forEach((tr) => {
      const c = Number(String($("[data-k=costo]", tr).value).replace(",", ".")), p = $("[data-k=prezzo]", tr), sc = scontiRiga(tr) || scontiGenerali();
      if (c > 0 && !p.value.trim()) p.value = numIt(c * fattoreDi(sc) * (1 + (Number(String($("#imp-ricarico").value).replace(",", ".")) || 0) / 100)); });
    if (!ag) chiama("GET", "/api/fornitori-tutti").then((l) => $("#imp-forn").insertAdjacentHTML("beforeend", l.map((x) => `<option value="${x.id}">${esc(x.nome)} · ${esc(x.agente)}</option>`).join(""))).catch(() => {});
    $("#salva-imp").onclick = async () => {
      const righe = $$("#anteprima tbody tr").filter((tr) => $("input[type=checkbox]", tr).checked).map((tr) => {
        const o = {}; $$("[data-k]", tr).forEach((c) => (o[c.dataset.k] = c.value.trim())); o.sconto = scontiRiga(tr); return o; });
      const manca = righe.filter((o) => !o.nome || !o.prezzo || !o.tipologia || (ag && !o.costo));
      if (!righe.length) return avviso("Nessuna riga spuntata", "errore");
      if (manca.length) return avviso("Completa nome, " + (ag ? "costo, prezzo di rivendita" : "prezzo") + " e tipologia di: " + manca.map((o) => o.nome || "riga senza nome").join(", "), "errore");
      const fornitoreId = $("#imp-forn").value;
      if (fornitoreId && righe.some((o) => !o.costo)) return avviso("Con il fornitore scelto scrivi il costo di ogni riga.", "errore");
      const s = await chiama("POST", "/api/importa/salva", { righe, fornitoreId, sconto: scontiGenerali() }).catch(errForm); if (!s) return;
      if (!s.salvati.length) return avviso("Nessun prodotto importato: " + s.scarti.join("; "), "errore");
      avviso(s.salvati.length + " prodotti importati (" + s.salvati[0] + (s.salvati.length > 1 ? " … " + s.salvati.at(-1) : "") + ")" + (s.scarti.length ? " · non importati: " + s.scarti.join("; ") : ""), s.scarti.length ? "errore" : "ok");
      (modo.dopo || paginaArchivio)();
    };
  };
}
function editorVino(v, tipologie) {
  const ed = $("#editor-vino");
  ed.innerHTML = `<form class="pannello editor" id="fv"><h2>${v ? "Modifica " + esc(v.nome) : "Nuovo vino nell'archivio"}</h2>
    <div class="vino-ed">
      <label class="carica-foto"><img src="${esc(v ? fotoVino(v) : segnapostoDi({ tipologia: tipologie[0] }))}" data-ripiego="${esc(segnapostoDi(v || { tipologia: tipologie[0] }))}" alt=""><input type="file" accept="image/jpeg,image/png,image/webp"><span>${v && v.foto ? "Cambia foto" : "Carica la foto"}</span></label>
      <div>
        <label>Nome *<input name="nome" value="${esc(v?.nome)}" required></label>
        <div class="tre"><label>Nazione *<input name="nazione" value="${esc(v?.nazione || "Italia")}" required></label>
          <label>Regione *<input name="regione" value="${esc(v?.regione)}" required></label>
          <label>Cantina *<input name="cantina" value="${esc(v?.cantina)}" required></label></div>
        <div class="tre"><label>Tipologia *<select name="tipologia">${tipologie.map((t) => `<option ${v?.tipologia === t ? "selected" : ""}>${t}</option>`).join("")}</select></label>
          <label>Anno *<input name="anno" inputmode="numeric" value="${esc(v?.anno)}" required></label>
          <label>Prezzo di riferimento € *<input name="prezzoRif" inputmode="decimal" value="${v ? Number(v.prezzoRif).toFixed(2).replace(".", ",") : ""}" required></label></div>
        ${io.ruolo === "admin" ? `<div class="tre" id="listino-vino"><label>Fornitore (agente)<select name="fornitoreId"><option value="">Nessuno</option>${v?.fornitoreId ? `<option value="${v.fornitoreId}" selected>${esc(v.fornitore)} · ${esc(v.agente)}</option>` : ""}</select></label>
          <label>Costo per l'amministratore €<input name="costo" inputmode="decimal" value="${v && v.costo ? Number(v.costo).toFixed(2).replace(".", ",") : ""}"></label>
</div>${campiSconti(catenaTesto(v))}` : ""}
        <label>Descrizione<textarea name="descrizione" rows="3">${esc(v?.descrizione)}</textarea></label>
        <div class="riga-bottoni"><button class="primario">Salva</button><button type="button" class="secondario" id="chiudi-vino">Chiudi</button></div>
      </div></div></form>`;
  ed.scrollIntoView({ behavior: "smooth" });
  // fornitore e agente del vino: servono per metterlo nei gruppi (solo i vini degli agenti scelti)
  if (io.ruolo === "admin") chiama("GET", "/api/fornitori-tutti").then((l) => { const sel = $("#listino-vino select", ed); if (sel) sel.insertAdjacentHTML("beforeend", l.filter((x) => x.id !== v?.fornitoreId).map((x) => `<option value="${x.id}">${esc(x.nome)} · ${esc(x.agente)}</option>`).join("")); }).catch(() => {});
  let fotoDati = null;
  const fi = $('input[type="file"]', ed);
  fi.onchange = async () => { fotoDati = await riduciFoto(fi.files[0]); $(".carica-foto img", ed).src = fotoDati; };
  // senza foto caricata, l'anteprima segue la tipologia scelta (immagine generica della categoria)
  $('select[name="tipologia"]', ed).onchange = (e) => { if (!fotoDati && !v?.foto) $(".carica-foto img", ed).src = segnapostoDi({ tipologia: e.target.value }); };
  $("#chiudi-vino").onclick = () => (ed.innerHTML = "");
  $("#fv").onsubmit = async (e) => {
    e.preventDefault(); const d = dati(e.target); if (e.target.s1) conScontiDaForm(e.target, d); if (fotoDati) d.fotoDati = fotoDati;
    if (await chiama(v ? "PUT" : "POST", "/api/vini" + (v ? "/" + v.id : ""), d).catch(errForm)) { avviso("Vino salvato nell'archivio", "ok"); paginaArchivio(); }
  };
}

// ---------- selezione del mese dall'archivio ----------
// manda il prezzo; se è invariato chiede di approvarlo, altrimenti il vino non entra
async function mandaPrezzo(metodo, url, corpo) {
  try { return await chiama(metodo, url, corpo); }
  catch (e) {
    if (e.stato !== 409) { avviso(e.message, "errore"); return null; }
    if (!(await conferma(e.message.replace(": va approvato.", ".") + " Approvi il prezzo invariato?", "Sì, approvo il prezzo"))) {
      avviso("Prezzo non approvato: il vino non è nella selezione", "errore"); return null;
    }
    return chiama(metodo, url, { ...corpo, confermaPrezzo: true }).catch(errForm);
  }
}
async function sezioneSelezione(g, agenti) {
  const box = $("#selezione"); if (!box) return;
  const { vini } = await chiama("GET", "/api/vini");
  const dentro = new Set(g.prodotti.map((p) => p.vinoId));
  const riapri = async () => editorGruppo((await chiama("GET", "/api/gruppi")).find((x) => x.id === g.id), agenti);
  box.innerHTML = `<h3>Prodotti della selezione <small>(${g.prodotti.length})</small></h3>
    <div class="lista-sel">${g.prodotti.map((p) => `<div class="riga-sel" data-id="${p.id}">
      <img src="${esc(fotoDi(p))}" data-ripiego="${esc(segnapostoDi(p))}" alt="" data-scheda="${p.vinoId}" title="Apri la scheda del vino"><div><b data-scheda="${p.vinoId}">${esc(p.nome)}</b><small>${sottotitoloVino(p)}</small><small>Riferimento ${euro(p.prezzoRif)}</small></div>
      <label>Prezzo €<input class="prezzo-sel" inputmode="decimal" value="${Number(p.prezzo).toFixed(2).replace(".", ",")}"></label>
      <button class="secondario piccolo salva-prezzo">Salva prezzo</button><button class="pericolo piccolo togli">Togli</button></div>`).join("") || `<p class="nota">Nessun vino: scegli dall'archivio qui sotto.</p>`}</div>
    <h3>Aggiungi dall'archivio</h3>
    <p class="nota">${(g.agentiIds || []).length ? "Solo i vini degli agenti scelti per il gruppo. " : "Scegli gli agenti del gruppo qui sopra per vedere solo i loro vini. "}Cambia il prezzo se serve. Se lo lasci uguale a quello di riferimento ti chiediamo di approvarlo.</p>
    ${filtriHtml(vini)}
    <div class="lista-sel" id="da-aggiungere"></div>`;
  $$(".riga-sel[data-id]", box).forEach((r) => {
    const p = g.prodotti.find((x) => x.id === r.dataset.id);
    $(".salva-prezzo", r).onclick = async () => {
      if (await mandaPrezzo("PUT", `/api/gruppi/${g.id}/prodotti/${p.id}`, { prezzo: $(".prezzo-sel", r).value })) { avviso("Prezzo salvato", "ok"); riapri(); }
    };
    $(".togli", r).onclick = async () => {
      if (!(await conferma("Togliere «" + p.nome + "» dalla selezione?", "Sì, togli"))) return;
      if (await chiama("DELETE", `/api/gruppi/${g.id}/prodotti/${p.id}`).catch(errForm)) riapri();
    };
  });
  attivaFiltri(box, vini.filter((v) => !dentro.has(v.id) && (g.agentiIds || []).includes(v.agenteId)), (l) => {
    $("#da-aggiungere").innerHTML = l.map((v) => `<div class="riga-sel" data-v="${v.id}">
      <img src="${esc(fotoVino(v))}" data-ripiego="${esc(segnapostoDi(v))}" alt="" data-scheda="${v.id}" title="Apri la scheda del vino"><div><b data-scheda="${v.id}">${esc(v.nome)}</b><small>${sottotitoloVino(v)}</small><small>${esc(v.tipologia)} · riferimento ${euro(v.prezzoRif)}${v.costoNetto ? " · costo netto " + euro(v.costoNetto) : ""}${v.agente ? " · agente " + esc(v.agente) : ""}</small></div>
      <label>Prezzo €<input class="prezzo-sel" inputmode="decimal" value="${Number(v.prezzoRif).toFixed(2).replace(".", ",")}"></label>
      <button class="primario piccolo aggiungi-vino">Aggiungi</button></div>`).join("") || `<p class="nota">Nessun vino da aggiungere con questi filtri.</p>`;
    $$("[data-v]", box).forEach((r) => ($(".aggiungi-vino", r).onclick = async () => {
      if (await mandaPrezzo("POST", `/api/gruppi/${g.id}/prodotti`, { vinoId: r.dataset.v, prezzo: $(".prezzo-sel", r).value })) { avviso("Vino aggiunto alla selezione", "ok"); riapri(); }
    }));
  });
}
