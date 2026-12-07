// Carboneria Gastronomica - scheda del vino (ordine di Lorenzo, 04/12).
// Clic su un vino: prima la foto della bottiglia, poi una sola animazione la allarga nella scheda standard, uguale per tutti i vini.
// Le voci che la cantina non dà restano vuote. Amministratore e agente del vino: «Carica foto» e «Importa scheda vino» nel riquadro della foto.
const VOCI_SCHEDA = [
  ["denominazione", "Denominazione"], ["annata", "Annata"], ["vitigni", "Vitigni"], ["gradazione", "Gradazione"],
  ["formato", "Formato"], ["zona", "Zona di produzione"], ["vinificazione", "Vinificazione e affinamento"],
  ["degustazione", "Note di degustazione"], ["abbinamenti", "Abbinamenti"], ["temperatura", "Temperatura di servizio"],
];
const LUNGHE = new Set(["vinificazione", "degustazione", "abbinamenti"]);

function htmlScheda(d) {
  const s = d.scheda, vuota = (k) => !String(s[k] || "").trim();
  return `<div class="std-foto">
      <img src="${esc(d.foto || segnapostoDi(d))}" data-ripiego="${esc(segnapostoDi(d))}" alt="${esc(s.nome)}">
      ${d.puoModificare ? `<div class="std-azioni"><label class="secondario piccolo">Carica foto<input type="file" accept="image/jpeg,image/png,image/webp" id="std-foto" hidden></label>
        <label class="secondario piccolo">Importa scheda vino<input type="file" accept=".pdf,image/jpeg,image/png,image/webp" id="std-importa" hidden></label></div>` : ""}
    </div>
    <div class="std-dati">
      <button type="button" class="std-chiudi" aria-label="Chiudi">×</button>
      <span class="std-cantina">${esc(s.cantina) || "&nbsp;"}</span>
      <h2>${esc(s.nome)}</h2>
      <p class="std-denominazione">${esc([s.denominazione, d.tipologia && !new RegExp("\\b" + d.tipologia + "\\b", "i").test(s.denominazione || "") ? d.tipologia : ""].filter(Boolean).join(" · "))}</p>
      <div id="std-corpo">
        <h3>Scheda del vino</h3>
        <dl class="std-voci">${VOCI_SCHEDA.map(([k, t]) => `<div class="${LUNGHE.has(k) ? "lunga" : ""}"><dt>${t}</dt><dd class="${vuota(k) ? "vuota" : ""}">${vuota(k) ? "—" : esc(s[k])}</dd></div>`).join("")}</dl>
        ${d.importata && d.importata.url ? `<p class="nota"><a href="${esc(d.importata.url)}" target="_blank" rel="noopener">Scheda originale della cantina</a></p>`
          : d.importata && d.puoModificare ? `<p class="nota">Scheda importata da «${esc(d.importata.file)}».</p>` : ""}
        ${d.puoModificare ? `<button type="button" class="secondario piccolo" id="std-modifica">Modifica la scheda</button>` : ""}
      </div>
    </div>`;
}
function moduloScheda(campi, file, dubbi) {
  return `<form id="std-form"><h3>${file ? "Dati letti da «" + esc(file) + "»: controlla e correggi" : "Modifica la scheda"}</h3>
    <p class="nota">Le voci che la scheda della cantina non riporta restano vuote.</p>
    ${dubbi && dubbi.length ? `<p class="nota std-dubbi">Parole lette con poca sicurezza, da controllare: ${dubbi.map((x) => "«" + esc(x) + "»").join(", ")}.</p>` : ""}
    <label>Nome del vino *<input name="nome" value="${esc(campi.nome)}" required></label>
    <label>Cantina<input name="cantina" value="${esc(campi.cantina)}"></label>
    ${VOCI_SCHEDA.map(([k, t]) => LUNGHE.has(k) ? `<label>${t}<textarea name="${k}" rows="3">${esc(campi[k])}</textarea></label>` : `<label>${t}<input name="${k}" value="${esc(campi[k])}"></label>`).join("")}
    <div class="riga-bottoni"><button class="primario">Salva la scheda</button><button type="button" class="secondario" id="std-annulla">Annulla</button></div></form>`;
}

async function apriScheda(vinoId, da) {
  const d = await chiama("GET", "/api/scheda/" + vinoId).catch((e) => avviso(e.message, "errore")); if (!d) return;
  document.querySelector(".velo-scheda")?.remove();
  const velo = document.createElement("div"); velo.className = "velo-scheda";
  const c = document.createElement("article"); c.className = "scheda-std"; c.innerHTML = htmlScheda(d);
  velo.appendChild(c); document.body.appendChild(velo); document.body.classList.add("con-scheda");
  // 1) la foto parte dal punto del clic; 2) diventa la bottiglia al centro; 3) una sola animazione la allarga nella scheda
  const r = (da && da.getBoundingClientRect()) || { left: innerWidth / 2 - 40, top: innerHeight / 2 - 60, width: 80, height: 120 };
  Object.assign(c.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
  c.getBoundingClientRect();
  requestAnimationFrame(() => {
    c.classList.add("bottiglia"); c.removeAttribute("style");
    setTimeout(() => c.classList.add("estesa"), 650);
  });
  const chiudi = () => { velo.classList.add("via"); document.body.classList.remove("con-scheda"); setTimeout(() => velo.remove(), 250); };
  velo.addEventListener("click", (e) => { if (e.target === velo) chiudi(); });
  const leggiFile = (f) => new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.readAsDataURL(f); });
  const collega = () => {
    c.querySelector(".std-chiudi").onclick = chiudi;
    const ff = c.querySelector("#std-foto");
    if (ff) ff.onchange = async () => {
      const dati = await riduciFoto(ff.files[0]);
      const ok = await chiama("POST", `/api/scheda/${vinoId}/foto`, { fotoDati: dati }).catch(errForm);
      if (ok) { d.foto = ok.foto; const nuova = ok.foto + "?v=" + Date.now(); c.querySelector(".std-foto img").src = nuova;
        document.querySelectorAll(`img[data-scheda="${vinoId}"], [data-scheda="${vinoId}"] img`).forEach((i) => (i.src = nuova));
        avviso("Foto caricata", "ok"); }
    };
    const fi = c.querySelector("#std-importa");
    if (fi) fi.onchange = async () => {
      const f = fi.files[0]; if (!f) return;
      avviso("Leggo la scheda della cantina…");
      // Demo online: la scheda si legge nel browser; sul PC la legge il programma dell'app
      const r2 = window.DEMO_ONLINE ? await leggiSchedaNelBrowser(f, d.scheda).catch(errForm)
        : await chiama("POST", `/api/scheda/${vinoId}/leggi`, { nome: f.name, dati: (await leggiFile(f)).split(",")[1] }).catch(errForm);
      fi.value = ""; if (!r2) return;
      // la scheda deve essere di questo vino: se nome o cantina letti non hanno nessuna parola in comune con quelli in archivio, non si importa niente
      // (le parole comuni a tanti vini, come «rosso» o «riserva», non bastano a dire che è lo stesso vino)
      const parole = (s) => String(s || "").toLowerCase().split(/[^a-zà-ü']+/).filter((w) => w.length >= 4 && !/^(rosso|rossa|bianco|bianca|rosato|riserva|superiore|classico|della|delle|degli|vino|vini|cantina|cantine|tenuta|azienda|agricola)$/.test(w));
      const diverso = (letto, noto) => parole(letto).length && parole(noto).length && !parole(letto).some((w) => parole(noto).some((q) => w === q || (w.length > 4 && q.length > 4 && (w.startsWith(q.slice(0, 5)) || q.startsWith(w.slice(0, 5))))));
      const altro = [["cantina", r2.campi.cantina, d.scheda.cantina], ["vino", r2.campi.nome, d.scheda.nome]].find(([, l, n]) => diverso(l, n));
      if (altro) { fi.value = ""; return avviso(`Questa scheda è di un altro ${altro[0]} («${altro[1]}», non «${altro[2]}»): la scheda di «${d.scheda.nome}» non cambia.`, "errore"); }
      // il nome del vino già in archivio resta: dalla scheda arrivano le altre voci
      const letti = Object.fromEntries(Object.entries(r2.campi).filter(([k, v]) => v && !(k === "nome" && d.scheda.nome)));
      // niente voci della scheda lette (es. la foto della sola bottiglia, con solo nome e cantina): si dice cosa fare, la scheda non cambia
      if (!Object.keys(letti).some((k) => k !== "nome" && k !== "cantina")) {
        const sull = [r2.campi.nome, r2.campi.cantina].filter(Boolean);
        return avviso((sull.length ? `Sull'etichetta ho letto: ${sull.join(" – ")}. ` : "") + "In questo file non ho trovato le voci della scheda. Se è la foto della bottiglia usa «Carica foto»; per la scheda scegli il PDF o la foto della scheda della cantina.", "errore");
      }
      // se dalla scheda arriva solo la sigla (es. «D.O.P.»), la denominazione è il nome del vino seguito dalla sigla
      const nomeVino = d.scheda.nome || letti.nome || "";
      if (/^(D\.?O\.?C\.?G?\.?|D\.?O\.?P\.?|I\.?G\.?[TP]\.?)$/i.test(letti.denominazione || "") && nomeVino) letti.denominazione = nomeVino + " " + letti.denominazione;
      // nel modulo ci sono solo le voci lette dal file (più il nome del vino in archivio): le voci che il file non ha restano vuote, non quelle di prima
      const vuote = Object.keys(d.scheda).filter((k) => k !== "nome" && !letti[k] && d.scheda[k]);
      modulo({ nome: nomeVino, ...letti }, r2.file, [...(vuote.length ? [`non presenti nel file: ${vuote.join(", ")}`] : []), ...(r2.dubbi || [])]);
    };
    const bm = c.querySelector("#std-modifica"); if (bm) bm.onclick = () => modulo(d.scheda, "");
  };
  const modulo = (campi, file, dubbi) => {
    const corpo = c.querySelector("#std-corpo"); corpo.innerHTML = moduloScheda(campi, file, dubbi);
    corpo.querySelector("#std-annulla").onclick = () => { c.innerHTML = htmlScheda(d); collega(); };
    corpo.querySelector("#std-form").onsubmit = async (e) => {
      e.preventDefault();
      const ok = await chiama("PUT", "/api/scheda/" + vinoId, { campi: dati(e.target), file }).catch(errForm); if (!ok) return;
      d.scheda = ok.scheda; if (file) d.importata = { ...(d.importata && d.importata.url ? { url: d.importata.url } : {}), file }; c.innerHTML = htmlScheda(d); collega(); avviso("Scheda salvata", "ok");
    };
  };
  collega();
}
// un clic su qualunque elemento con data-scheda apre la scheda di quel vino
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-scheda]"); if (!el || e.target.closest("button, input, select, a, label")) return;
  e.preventDefault(); apriScheda(el.dataset.scheda, el.querySelector("img") || el);
});
