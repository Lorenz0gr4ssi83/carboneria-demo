// Carboneria Gastronomica - «Importa scheda vino» letto nel browser (Demo online, dove non c'è il programma del PC).
// Stesse regole di strumenti/scheda.py: PDF con testo letto con pdf.js, foto lette con Tesseract (italiano); le voci che la scheda non riporta restano vuote.
const SB_VOCI = ["nome", "cantina", "denominazione", "annata", "vitigni", "gradazione", "formato", "zona", "vinificazione", "degustazione", "abbinamenti", "temperatura"];
const SB_ETICHETTE = [
  [/temperatura (di )?servizio|servire a/, "temperatura"],
  [/variet[àa] (di |delle )?uve|^variet[àa]$|vitign[oi]|uvaggio|uve\b/, "vitigni"],
  [/gradazione( alcolica)?|grado alcolico|titolo alcolometrico|alcol\b|alc\./, "gradazione"],
  [/bottigli[ae]\b|format[oi]\b|capacit[àa] bottiglia/, "formato"],
  [/area di produzione|zona di produzione|zona\b|provenienza|territorio/, "zona"],
  [/vinificazione|note tecniche/, "vinificazione"],
  [/affinamento|invecchiamento in|maturazione/, "affinamento"],
  [/note di degustazione|degustazione|caratteristiche organolettiche|esame organolettico/, "degustazione"],
  [/abbinament[oi]|accostament[oi]|a tavola/, "abbinamenti"],
  [/^annata\b|^vendemmia\b/, "annata"],
  [/denominazione/, "denominazione"],
  [/capacit[àa] di invecchiamento|^di invecchiamento|potenziale|prima annata|natura del|natura del terreno|anno di impianto|sistema di allevamento|tipo di coltivazione|epoca di vendemmia|densit[àa] di impianto|resa\b|scheda tecnica|altitudine|esposizione|terreno|resa in vino/, null],
];
const SB_FRASI = { "temperatura di servizio": "temperatura", "temperatura di servizio consigliata": "temperatura", "varietà delle uve": "vitigni", "vitigni": "vitigni", "uvaggio": "vitigni", "gradazione alcolica": "gradazione",
  "titolo alcolometrico": "gradazione", "bottiglie": "formato", "formato": "formato", "formati": "formato", "area di produzione": "zona",
  "zona di produzione": "zona", "vinificazione": "vinificazione", "affinamento": "affinamento", "note di degustazione": "degustazione",
  "caratteristiche organolettiche": "degustazione", "abbinamenti": "abbinamenti", "abbinamento": "abbinamenti", "annata": "annata", "denominazione": "denominazione",
  "capacità di invecchiamento": null, "prima annata di produzione": null, "natura del terreno": null, "anno di impianto dei vigneti": null,
  "sistema di allevamento": null, "tipo di coltivazione": null, "epoca di vendemmia": null, "densità di impianto": null,
  "resa in vino (litri-ettaro)": null, "resa in vino": null, "scheda tecnica": null, "altitudine": null, "esposizione": null };

const sbScript = {};
function sbCaricaScript(src) {
  return (sbScript[src] ||= new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { delete sbScript[src]; no(new Error("Libreria non raggiungibile")); }; document.head.appendChild(s); }));
}
// somiglianza tra due testi (0–1), come difflib in scheda.py
function sbSimile(a, b) {
  if (a === b) return 1; const m = a.length, n = b.length; if (!m || !n) return 0;
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
  return 1 - p[n] / Math.max(m, n);
}
function sbPulisci(t) {
  t = t.replace(/′/g, "°").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/î/g, "i").replace(/Î/g, "I");
  // gradi scritti «25/26' c» o «25/26° c»: temperatura in °C
  t = t.replace(/(\d)\s*['°]\s*[cC]\b/g, "$1 °C");
  // gradi letti come apostrofo («25/26' c») e «Il» letto «ll» a inizio frase
  t = t.replace(/(\d)'(?=\s?[cC]\b)/g, "$1°").replace(/(^|[.;:]\s+)ll\b/g, "$1Il");
  t = t.replace(/([a-zà-ü])(S\.\s?S\.)/g, "$1 $2");
  t = t.replace(/\b[lI](?=\d)/g, "1").replace(/\b([DI])\.0\.([CPGT])/g, "$1.O.$2");
  // «ml» dopo un numero letto male dall'OCR («3000:nl», «30001nl», «3000rnl»)
  t = t.replace(/\b(\d{2,}?)[1lI]?[:.;]?\s?(?:rn|n|m)[l1I]\b/g, "$1ml");
  t = t.replace(/\b\d[\dODoIl]*\d/g, (x) => x.replace(/[Oo]/g, "0").replace(/D/g, "0").replace(/[Il]/g, "1"));
  t = t.replace(/([,;])(?=[A-Za-zÀ-ü])/g, "$1 ").replace(/([a-zà-ü]{2})\.(?=[A-Z][a-zà-ü])/g, "$1. ");
  return t.replace(/\s+/g, " ").trim();
}
// note di degustazione scritte per parti («Aspetto: …», «Profumo: …», «Sapore: …»): si uniscono nella stessa voce
const SB_DEGUSTA = /^(aspetto|colore|profumo|bouquet|sapore|gusto|olfatto|al naso|al palato|in bocca|esame (visivo|olfattivo|gustativo))$/;
function sbVoceDi(testo) {
  // riga «Voce: valore» (schede in PDF): la voce è la parte prima dei due punti
  const dp = testo.indexOf(":"), pre = dp > 1 ? testo.slice(0, dp).trim().toLowerCase().replace(/\s+/g, " ") : "";
  if (pre && pre.length <= 40 && dp < testo.trim().length - 1 && /^[A-ZÀ-Ü]/.test(testo.trim())) {
    if (SB_DEGUSTA.test(pre)) return [true, "degustazione+"];
    const [e, v] = sbVoceDi(pre); if (e) return [e, v];
    // altra voce della scheda (es. «Superficie vigneto: …»): ferma il valore della voce sopra, ma non entra nella scheda
    if (/^[a-zà-ü][a-zà-ü' ]{2,}$/.test(pre) && pre.split(" ").length <= 5) return [true, null];
  }
  const t =testo.trim().toLowerCase().replace(/:$/, "").trim().replace(/\s+/g, " ");
  if (t.length > 45) return [false, null];
  for (const [pat, v] of SB_ETICHETTE) { const m = pat.exec(t); if (m && m.index <= 2 && t.length - (m.index + m[0].length) <= 6 && t.length < 32) return [true, v]; }
  let best = null, bv = 0.8; for (const f of Object.keys(SB_FRASI)) { const s = sbSimile(t, f); if (s >= bv) { bv = s; best = f; } }
  return best !== null ? [true, SB_FRASI[best]] : [false, null];
}
// righe = [x0, y0, x1, y1, testo]: stessa logica di estrai() in scheda.py
function sbEstrai(righe) {
  const bottiglia = righe.bottiglia;
  righe = righe.filter((r) => r[4]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const campi = Object.fromEntries(SB_VOCI.map((k) => [k, ""]));
  const etichette = []; righe.forEach((r, i) => { const [e, v] = sbVoceDi(r[4]); if (e) etichette.push([i, r, v]); });
  const usate = new Set(etichette.map((e) => e[0]));
  let affinamento = "";
  for (const [, r, voce] of etichette) {
    const [x0, y0] = r;
    const prossima = Math.min(1e9, ...etichette.filter((e) => e[1][1] > y0 + 1 && Math.abs(e[1][0] - x0) < 40).map((e) => e[1][1]));
    // valore = righe sotto l'etichetta, nella stessa colonna, finché non c'è uno stacco grande (piè di pagina, altra voce)
    // nelle righe «Voce: valore» il seguito del valore può essere rientrato sotto il valore («rovere francese…» sotto «Affinamento: …»)
    const rientro = /^[^:]{3,45}:\s*\S/.test(r[4]) ? 0.5 * (r[2] - r[0]) : 0;
    const sotto = righe.filter((q, j) => !usate.has(j) && q[1] > y0 + 1 && q[1] < prossima && (Math.abs(q[0] - x0) < 40 || (q[0] > x0 && q[0] - x0 < rientro)) && q[1] - y0 < 400);
    let fondo = r[3]; const hr = Math.max(8, r[3] - r[1]), presi = [];
    for (const q of sotto) { if (q[1] - fondo > 2.2 * hr) break; presi.push(q); fondo = Math.max(fondo, q[3]); }
    let val = presi.map((q) => q[4]);
    const m = /^[^:]{3,45}:\s*(.+)$/.exec(r[4]); if (m) val = [m[1], ...val];
    // un'altra voce sulla stessa riga («Barbera 100%; esposizione: ovest») non fa parte del valore
    const testo = val.join(" ").replace(/\s+/g, " ").trim().replace(/;\s*[a-zà-ü][a-zà-ü ]{2,30}:.*$/i, "");
    if (!voce || !testo) continue;
    if (voce === "affinamento") affinamento = testo;
    else if (voce === "degustazione+") campi.degustazione = (campi.degustazione ? campi.degustazione + " " : "") + r[4].split(":")[0].trim() + ": " + testo.replace(/[.\s]*$/, ".");
    else if (!campi[voce]) campi[voce] = testo;
  }
  if (affinamento) campi.vinificazione = campi.vinificazione ? (campi.vinificazione + " Affinamento: " + affinamento).trim() : "Affinamento: " + affinamento;
  const resto = righe.filter((q, j) => !usate.has(j));
  const libero = resto.map((q, n) => {
    const largh = Math.max(1, ...resto.filter((w) => Math.abs(w[0] - q[0]) < 40).map((w) => w[2] - w[0]));
    const dopo = resto.slice(n + 1).find((w) => Math.abs(w[0] - q[0]) < 40);
    const stacco = !!dopo && dopo[1] - q[3] > 0.4 * (q[3] - q[1]);
    return q[4] + (q[2] - q[0] < 0.8 * largh || stacco ? " ¶" : "");
  }).join(" ");
  if (!campi.denominazione) {
    const reSigla = /\b(D\.?O\.?C\.?G\.?|D\.?O\.?C\.?|D\.?O\.?P\.?|I\.?G\.?T\.?|I\.?G\.?P\.?)/;
    for (let j = 0; j < righe.length; j++) {
      const q = righe[j]; if (!/\b(D\.?O\.?C\.?G|D\.?O\.?C|D\.?O\.?P|I\.?G\.?T|I\.?G\.?P)\b/.test(q[4])) continue;
      let titolo = righe.slice(Math.max(0, j - 4), j).filter((w) => w[4] === w[4].toUpperCase() && /[A-Z]/.test(w[4]) && w[4].length > 3 && Math.abs(w[0] - q[0]) < 40);
      // il nome del vino è la scritta più grande sopra la sigla: le righe piccole (linea della cantina) non ne fanno parte; se è più piccola della sigla non è un titolo
      const hMax = Math.max(0, ...titolo.map((w) => w[3] - w[1]));
      titolo = hMax >= 1.1 * (q[3] - q[1]) ? titolo.filter((w) => w[3] - w[1] >= 0.7 * hMax).map((w) => w[4]) : [];
      const piccole = new Set(["del", "della", "dei", "delle", "di", "da", "d'", "e", "in", "al", "alla"]);
      const tit = titolo.join(" ").toLowerCase().split(/\s+/).filter(Boolean).map((w, i) => (i && piccole.has(w) ? w : w[0].toUpperCase() + w.slice(1))).join(" ");
      // il titolo vale solo se letto bene (almeno due parole vere): altrimenti resta il nome del vino già in archivio
      const titoloBuono = tit.split(" ").filter((w) => /^[A-Za-zÀ-ü']{3,}$/.test(w)).length >= 2;
      campi.denominazione = ((titoloBuono ? tit + " " : "") + reSigla.exec(q[4])[1]).trim();
      if (titoloBuono && !campi.nome) campi.nome = tit;
      break;
    }
  }
  // denominazione scritta per intero (etichette, schede senza sigla): si riporta alla sigla
  const perIntero = [[/origine\s+controllata\s+e\s+garantita/i, "DOCG"], [/origine\s+controllata/i, "DOC"], [/origine\s+protetta/i, "DOP"],
    [/indicazione\s+geografica\s+tipica/i, "IGT"], [/indicazione\s+geografica\s+protetta/i, "IGP"]];
  if (!campi.denominazione || /^(di\s+)?origine|^denominazione/i.test(campi.denominazione)) {
    const tutto = righe.map((q) => q[4]).join(" "), s = perIntero.find(([re]) => re.test(tutto));
    if (s) campi.denominazione = s[1];
  }
  const hMed = righe.map((q) => q[3] - q[1]).sort((a, b) => a - b)[Math.floor(righe.length / 2)] || 10;
  const titolo = (s) => s.toLowerCase().split(/\s+/).filter(Boolean).map((w, i) => (i && /^(del|della|dei|delle|di|da|d'|e|in|al|alla)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1))).join(" ");
  // nome del vino scritto in grande con la sigla accanto («Etna Rosso DOC»), fuori dalle righe «voce: valore»
  if (!campi.nome) {
    const q = righe.find((q) => !/:/.test(q[4]) && q[3] - q[1] >= 1.4 * hMed && /^([A-Za-zÀ-ü' ]{3,}?)\s+(D\.?O\.?C\.?G\.?|D\.?O\.?C\.?|D\.?O\.?P\.?|I\.?G\.?T\.?|I\.?G\.?P\.?)$/.test(q[4]));
    if (q) campi.nome = q[4].replace(/\s+(D\.?O\.?C\.?G\.?|D\.?O\.?C\.?|D\.?O\.?P\.?|I\.?G\.?T\.?|I\.?G\.?P\.?)$/, "").trim();
  }
  if (!campi.degustazione) campi.degustazione = libero.split(/\s*¶\s*/).filter((f) => /\b(profum\w*|sapore|colore|bouquet|al naso|in bocca|al palato|gusto)\b/i.test(f)).join(" ").trim();
  if (!campi.cantina) {
    const m = /\b(?:Azienda|Cantina|Cantine|Tenuta)\s+(?:(?:Vitivinicola|Agricola|Vinicola)\s+)?([A-ZÀ-Ü][\wÀ-ü']*(?: [A-ZÀ-Ü][\wÀ-ü']*){0,5}?)(?=\s*(?:\||,|S\.\s?S\.|\bVia\b|\bLoc|\d|$))/.exec(libero);
    if (m) campi.cantina = m[1].replace(/(S\.?S|Via|Loc)$/, "").trim();
  }
  // cantina scritta in grande in cima alla pagina («TENUTA DELLE TERRE NERE»), sulla stessa riga anche se spezzata
  if (!campi.cantina) {
    const grandi = righe.filter((q) => q[3] - q[1] >= 1.6 * hMed && !/\d/.test(q[4]) && /[A-Za-zÀ-ü]{3,}/.test(q[4]));
    if (grandi.length) {
      const su = grandi[0], riga = grandi.filter((q) => Math.abs(q[1] - su[1]) < 0.5 * (su[3] - su[1])).sort((a, b) => a[0] - b[0]).map((q) => q[4]).join(" ");
      if (riga !== campi.nome && !/^(D\.?O|I\.?G)/.test(riga)) campi.cantina = titolo(riga);
    }
  }
  // foto della bottiglia: cantina e nome letti dall'etichetta
  if (bottiglia) { if (!campi.cantina) campi.cantina = sbNomeEtichetta(bottiglia.cantina); if (!campi.nome) campi.nome = sbNomeEtichetta(bottiglia.nome); }
  for (const k of Object.keys(campi)) campi[k] = campi[k].replace(/\s*¶\s*/g, " ").trim().replace(/^[ |\-·]+|[ |\-·,;]+$/g, "");
  // formati: un numero letto male in fondo all'elenco («S000:nl», «000121») quando i formati raddoppiano (375, 750, 1500 → 3000)
  // si completa con il doppio del precedente e si segnala da controllare
  campi.dubbi = [];
  if (campi.formato) {
    const fm = campi.formato.replace(/\s*ml\s*$/i, "").split(/\s*,\s*/).filter(Boolean), n = (x) => (/^(\d{3,5})\s?(ml)?$/i.exec(x) || [])[1];
    for (let i = 2; i < fm.length; i++) {
      if (n(fm[i]) || !n(fm[i - 1]) || !n(fm[i - 2]) || +n(fm[i - 1]) !== 2 * +n(fm[i - 2]) || !/0{2,}/.test(fm[i])) continue;
      campi.dubbi.push(`formato «${fm[i]}» letto come ${2 * +n(fm[i - 1])} ml`); fm[i] = String(2 * +n(fm[i - 1]));
    }
    campi.formato = fm.map((x) => x.replace(/\s?ml$/i, "")).join(", ") + (fm.every((x) => n(x)) ? " ml" : "");
  }
  // la temperatura si tiene solo se è una temperatura (es. 16/18°, 16-18 °C)
  if (campi.temperatura && !/\d{1,2}\s*(°|[\/\-–]\s*\d{1,2})/.test(campi.temperatura)) campi.temperatura = "";
  campi.temperatura = campi.temperatura.replace(/(\d{1,2})\s*[\/\-–]\s*(\d{1,2})\s*°?\s*C?.*$/, "$1–$2 °C");
  // formato scritto nel testo, senza la voce «Bottiglie» («120.000 bottiglie (0,75 l)», «bottiglia da 75 cl»): si porta in ml
  if (!campi.formato) {
    const m = /bottigli[ae]\s*(?:da\s*)?\(?\s*(\d+(?:[.,]\d+)?)\s*(l|lt|litri|cl|ml)\b/i.exec(righe.map((q) => q[4]).join(" "));
    if (m) { const n = parseFloat(m[1].replace(",", ".")), u = m[2].toLowerCase(), ml = Math.round(u === "ml" ? n : u === "cl" ? n * 10 : n * 1000); if (SB_ML.includes(ml)) campi.formato = ml + " ml"; }
  }
  campi.formato = sbFormato(campi.formato);
  return campi;
}
// formati della bottiglia: si ricompongono dai formati standard (in ml), perché l'OCR scambia le cifre con lettere («S000:nl» = 3000 ml)
const SB_ML = [187, 200, 250, 375, 500, 750, 1000, 1500, 3000, 4500, 5000, 6000, 9000, 12000, 15000, 18000];
function sbFormato(v) {
  if (!v || !/ml\b|\bcl\b|\d{3}/i.test(v)) return v;
  const lettere = { S: "35", s: "35", O: "0", o: "0", D: "0", Q: "0", l: "1", I: "1", i: "1", B: "8", Z: "2", z: "2", G: "6", b: "6" };
  const presi = [];
  for (const tok of v.split(/[,;\/]|\s+e\s+/)) {
    const core = (/[\dSsOoDQlIiBZzGb]{3,5}/.exec(tok.replace(/\s/g, "").replace(/(m|rn|n)[l1I]$/, "")) || [""])[0];
    if (!/\d/.test(core)) continue;
    // ogni lettera prende le cifre che le somigliano; vale solo un numero che è un formato standard
    let cand = [""];
    for (const c of core) cand = cand.flatMap((p) => (/\d/.test(c) ? [c] : (lettere[c] || "").split("")).map((d) => p + d));
    const std = cand.map(Number).filter((n) => SB_ML.includes(n));
    if (!std.length) continue;
    // tra due formati possibili vale quello che segue l'elenco (le bottiglie vanno per doppi: 375, 750, 1500, 3000)
    const prima = presi[presi.length - 1];
    presi.push(std.find((n) => prima && n === 2 * prima) || std.find((n) => !prima || n > prima) || std[0]);
  }
  return presi.length ? presi.join(", ") + " ml" : v;
}
async function sbRighePdf(file) {
  await sbCaricaScript("https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const out = [], vuote = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const pag = await doc.getPage(n), vp = pag.getViewport({ scale: 1 });
    const pezzi = (await pag.getTextContent()).items.filter((it) => it.str.trim()).map((it) => {
      const h = Math.hypot(it.transform[2], it.transform[3]) || 10, x = it.transform[4], y = vp.height - it.transform[5] - h;
      return { x, y, x1: x + it.width, h, t: it.str };
    }).sort((a, b) => a.y - b.y || a.x - b.x);
    const righe = [];
    for (const p of pezzi) {
      const r = righe.find((r) => Math.abs(r.y - p.y) < 0.5 * p.h && p.x - r.x1 < 1.5 * p.h && p.x >= r.x - 1);
      if (r) { r.t += (p.x - r.x1 > 0.15 * p.h ? " " : "") + p.t; r.x1 = Math.max(r.x1, p.x1); } else righe.push({ ...p });
    }
    if (!righe.length) vuote.push(pag);
    for (const r of righe) out.push([r.x, r.y + (n - 1) * 5000, r.x1, r.y + r.h + (n - 1) * 5000, sbPulisci(r.t)]);
  }
  // PDF fatto solo di immagini: si leggono le pagine come foto
  for (const pag of out.length ? [] : vuote) {
    const vp = pag.getViewport({ scale: 2.5 }), cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height;
    await pag.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
    out.push(...(await sbRigheFoto(cv, 2.5 * 72 / 96)));
  }
  return out;
}
// foto o pagina scansionata: si ingrandisce (scritte piccole) e si legge con Tesseract in italiano
async function sbRigheFoto(sorgente, scala = 1) {
  await sbCaricaScript("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js");
  const im = sorgente instanceof HTMLCanvasElement ? sorgente : await createImageBitmap(sorgente);
  const W = im.width, H = im.height, k = Math.max(1, Math.min(3, 2600 / Math.max(W, H)));
  const w = await Tesseract.createWorker("ita", 1, { logger: () => {} });
  // legge un riquadro della foto (misure della foto) ingrandito «zoom» volte: grigio o canale di colore, contrasto steso, eventualmente in negativo
  const leggi = async (r, zoom, o = {}) => {
    const cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(r.w * zoom)); cv.height = Math.max(1, Math.round(r.h * zoom));
    const g = cv.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, r.x, r.y, r.w, r.h, 0, 0, cv.width, cv.height);
    const px = g.getImageData(0, 0, cv.width, cv.height);
    if (o.locale) sbSogliaLocale(px.data, cv.width, cv.height, Math.max(3, Math.round(o.locale * cv.width)), 18); else sbGrigio(px.data, o.canale, o.negativo);
    g.putImageData(px, 0, 0);
    await w.setParameters({ tessedit_pageseg_mode: o.psm || "6" });
    return (await w.recognize(cv)).data;
  };
  try {
    const dati = await leggi({ x: 0, y: 0, w: W, h: H }, k);
    const righe = await sbRileggi(sbRigheDaOcr(dati, k), leggi, W, H, k, sbParole(dati, { x: 0, y: 0 }, k));
    if (scala !== 1) for (const r of righe) for (let i = 0; i < 4; i++) r[i] /= scala;
    return righe;
  } finally { await w.terminate(); }
}
// grigio (o il canale più chiaro / più scuro: scritte chiare su fondo colorato) e contrasto steso su tutta la scala
function sbGrigio(d, canale, negativo) {
  let lo = 255, hi = 0;
  for (let i = 0; i < d.length; i += 4) {
    const y = canale === "max" ? Math.max(d[i], d[i + 1], d[i + 2]) : canale === "min" ? Math.min(d[i], d[i + 1], d[i + 2]) : 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    d[i] = d[i + 1] = d[i + 2] = y; if (y < lo) lo = y; if (y > hi) hi = y;
  }
  const s = hi > lo ? 255 / (hi - lo) : 1;
  for (let i = 0; i < d.length; i += 4) { const v = (d[i] - lo) * s; d[i] = d[i + 1] = d[i + 2] = negativo ? 255 - v : v; }
}
// etichetta della bottiglia: scritte chiare su fondo scuro o colorato (crema su rame, oro su nero). Un punto è scritta (nero) se è più chiaro
// di «d» della media del quadrato intorno (lato 2R+1): così il fondo diverso delle fasce dell'etichetta non conta, e le scritte escono nere su bianco
function sbSogliaLocale(d, W, H, R, dd) {
  const v = new Float64Array(W * H), S = new Float64Array((W + 1) * (H + 1));
  for (let i = 0; i < W * H; i++) v[i] = Math.max(d[4 * i], d[4 * i + 1], d[4 * i + 2]);
  for (let y = 0; y < H; y++) { let r = 0; for (let x = 0; x < W; x++) { r += v[y * W + x]; S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + r; } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = Math.max(0, x - R), b = Math.max(0, y - R), c = Math.min(W, x + R + 1), e = Math.min(H, y + R + 1);
    const m = (S[e * (W + 1) + c] - S[b * (W + 1) + c] - S[e * (W + 1) + a] + S[b * (W + 1) + a]) / ((c - a) * (e - b));
    const i = 4 * (y * W + x); d[i] = d[i + 1] = d[i + 2] = v[y * W + x] - m > dd ? 0 : 255;
  }
}
// parole lette da Tesseract nelle misure della foto (r = riquadro letto, z = ingrandimento)
function sbParole(data, r, z) {
  // ogni parola tiene il numero della sua riga (l), così le righe si ricompongono come le ha lette Tesseract
  return (data.lines || []).flatMap((ln, l) => (ln.words || []).filter((p) => p.text.trim() && (p.confidence >= 25 || /\d/.test(p.text)))
    .map((p) => ({ x0: r.x + p.bbox.x0 / z, y0: r.y + p.bbox.y0 / z, x1: r.x + p.bbox.x1 / z, y1: r.y + p.bbox.y1 / z, t: p.text.trim(), c: p.confidence, l })));
}
// più letture dello stesso riquadro: per ogni parola vale la lettura più sicura; parole sicure mancate dalla prima lettura si aggiungono
function sbUnisci(letture) {
  const media = (l) => l.reduce((s, p) => s + p.c, 0) / Math.max(1, l.length);
  letture = letture.filter((l) => l.length).sort((a, b) => media(b) - media(a)); if (!letture.length) return [];
  // parte di «a» coperta da «b»
  const sovr = (a, b) => { const ix = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)), iy = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    return (ix * iy) / Math.max(1, (a.x1 - a.x0) * (a.y1 - a.y0)); };
  // si parte dalla lettura più sicura; una sua parola incerta prende il testo della stessa parola (stesso posto) letta molto meglio in un'altra lettura
  const base = letture[0].map((p) => ({ ...p }));
  for (const b of base) {
    if (b.c >= 90) continue;
    for (const l of letture.slice(1)) for (const p of l) if (sovr(b, p) > 0.6 && sovr(p, b) > 0.6 && p.c >= b.c + 10 && p.c >= 85) { b.t = p.t; b.c = p.c; }
  }
  // una parola che la lettura migliore ha perso (es. «"delestages".» letta incerta) si prende dalle altre letture, al suo posto nella riga
  const extra = [];
  for (const p of letture.slice(1).flat().sort((a, b) => b.c - a.c)) {
    if (p.c < 60 || [...base, ...extra].some((b) => sovr(p, b) > 0.3 || sovr(b, p) > 0.3)) continue;
    const vicino = base.find((b) => Math.abs((b.y0 + b.y1) / 2 - (p.y0 + p.y1) / 2) < 0.5 * (b.y1 - b.y0));
    if (vicino) extra.push({ ...p, l: vicino.l });
  }
  if (!extra.length) return base;
  return [...base, ...extra].sort((a, b) => a.l - b.l || a.x0 - b.x0);
}
// parole → righe [x0, y0, x1, y1, testo]
function sbRigheDaParole(parole) {
  const righe = [];
  for (const p of [...parole].sort((a, b) => a.y0 + a.y1 - b.y0 - b.y1)) {
    const cy = (p.y0 + p.y1) / 2, r = righe.find((r) => (p.l !== undefined ? r.l === p.l : Math.abs(cy - r.cy) < 0.5 * (p.y1 - p.y0))); if (r) r.p.push(p); else righe.push({ cy, l: p.l, p: [p] });
  }
  return righe.map((r) => { r.p.sort((a, b) => a.x0 - b.x0); return [Math.min(...r.p.map((p) => p.x0)), Math.min(...r.p.map((p) => p.y0)), Math.max(...r.p.map((p) => p.x1)), Math.max(...r.p.map((p) => p.y1)), sbPulisci(r.p.map((p) => p.t).join(" "))]; })
    .filter((r) => r[4].length > 1);
}
const SB_SIGLA = /\b(D\.?O\.?C\.?G|D\.?O\.?C|D\.?O\.?P|I\.?G\.?T|I\.?G\.?P)\b/;
// riletture mirate dopo la prima lettura della pagina (leggi = funzione che legge un riquadro della foto)
async function sbRileggi(righe, leggi, W, H, k, paroleIntere = []) {
  righe.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const dentro = (q, r) => (q[1] + q[3]) / 2 > r.y && (q[1] + q[3]) / 2 < r.y + r.h && q[0] >= r.x - 2 && q[0] < r.x + r.w;
  const sostituisci = (r, nuove) => { righe = righe.filter((q) => !dentro(q, r)).concat(nuove).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
  // 1) una riga che finisce con la virgola è un elenco tagliato (es. «375, 750, 1500,» senza «3000ml»): si rilegge da sola, fino alla colonna accanto
  for (const r of righe) {
    if (!/,\s*$/.test(r[4])) continue;
    const h = r[3] - r[1], accanto = righe.filter((q) => q[0] > r[2] + h && q[1] < r[3] && q[3] > r[1]).map((q) => q[0]);
    const x1 = Math.min(W, r[2] + 12 * h, ...accanto.map((x) => x - h)), rx = Math.max(0, r[0] - h), ry = Math.max(0, r[1] - 0.4 * h);
    const rq = { x: rx, y: ry, w: Math.min(W - rx, x1 - r[0] + h), h: Math.min(H - ry, 1.8 * h) };
    if (rq.w * 2 * k < 10 || rq.h * 2 * k < 5) continue;
    const t = sbPulisci((await leggi(rq, 2 * k, { psm: "7" })).text || "");
    const prima = r[4].replace(/\s/g, "").replace(/,$/, ""), nuova = t.replace(/\s/g, "");
    if (t.length > r[4].length && sbSimile(nuova.slice(0, prima.length), prima) >= 0.8) { r[4] = t; r[2] = x1; }
  }
  // 2) nome del vino sopra la sigla («FALERNO DEL MASSICO ROSSO» sopra «D.O.P. | Rosso»): le scritte grandi si leggono meglio senza ingrandire
  const s = righe.find((q) => SB_SIGLA.test(q[4]) && !/:/.test(q[4]));
  if (s) {
    const hs = s[3] - s[1], r = { x: Math.max(0, s[0] - hs), y: Math.max(0, s[1] - 5 * hs) }; r.w = W - r.x; r.h = s[1] - 1 - r.y;
    if (r.h > 2 * hs) {
      const nuove = sbRigheDaParole(sbParole(await leggi(r, 1, { psm: "6" }), r, 1).filter((p) => p.c >= 60));
      const grandi = nuove.filter((q) => q[4] === q[4].toUpperCase() && q[4].split(/\s+/).some((w) => /^[A-ZÀ-Ü']{3,}$/.test(w)));
      if (grandi.length) sostituisci(r, nuove);
    }
  }
  // 3) testi lunghi della scheda (vinificazione, affinamento, degustazione, abbinamenti): il blocco sotto la voce si rilegge a più ingrandimenti
  const etichette = righe.map((q) => [q, sbVoceDi(q[4])]).filter(([, e]) => e[0]);
  for (const [r, [, voce]] of etichette) {
    if (!["vinificazione", "affinamento", "degustazione", "abbinamenti"].includes(voce) || /:\s*\S/.test(r[4])) continue;
    const hr = Math.max(8, r[3] - r[1]);
    const prossima = Math.min(1e9, ...etichette.filter(([e]) => e[1] > r[1] + 1 && Math.abs(e[0] - r[0]) < 40).map(([e]) => e[1]));
    const sotto = righe.filter((q) => q[1] > r[1] + 1 && q[1] < prossima && Math.abs(q[0] - r[0]) < 40 && !etichette.some(([e]) => e === q));
    let fondo = r[3]; const presi = [];
    // (qui lo stacco ammesso è più largo: la prima lettura può aver perso una riga intera del blocco)
    for (const q of sotto) { if (q[1] - fondo > 3.5 * hr) break; presi.push(q); fondo = Math.max(fondo, q[3]); }
    if (!presi.length) continue;
    const x0 = Math.max(0, Math.min(...presi.map((q) => q[0])) - 4), y0 = r[3] + 1;
    // la colonna accanto comincia oltre la fine delle righe del blocco (un pezzo di riga staccato dall'OCR, come «alcolica ha luogo», non è un'altra colonna)
    const fineBlocco = Math.max(...presi.map((q) => q[2]));
    const destra = righe.filter((q) => q[0] > fineBlocco && q[1] < fondo && q[3] > y0 && !presi.includes(q)).map((q) => q[0] - 4);
    const xmax = Math.min(W, Math.max(...presi.map((q) => q[2])) + 3 * hr, ...destra);
    const ymax = Math.min(H, prossima < 1e9 ? prossima - 0.3 * hr : fondo + 1.5 * hr, fondo + 2.2 * hr);
    const rq = { x: x0, y: y0, w: xmax - x0, h: ymax - y0 }, letture = [];
    for (const z of [1, 1.5, 2]) for (const canale of ["grigio", "min"]) letture.push(sbParole(await leggi(rq, z, { psm: "6", canale }), rq, z));
    // il blocco diventa una riga sola con il testo nell'ordine di lettura
    const parole = sbUnisci(letture);
    if (parole.length >= 3) sostituisci(rq, [[x0 + 4, y0, xmax, Math.max(...parole.map((p) => p.y1)), sbPulisci(parole.map((p) => p.t).join(" "))]]);
  }
  // 3b) paragrafo di presentazione con colore, profumo, sapore (fuori dalle voci): si rilegge a più ingrandimenti, riga per riga
  const voci = new Set(righe.filter((q) => sbVoceDi(q[4])[0]));
  const chiave = righe.find((q) => !voci.has(q) && /\b(profum\w*|sapore|colore|bouquet)\b/i.test(q[4]));
  if (chiave) {
    const col = righe.filter((q) => !voci.has(q) && Math.abs(q[0] - chiave[0]) < 40), i = col.indexOf(chiave), h = chiave[3] - chiave[1];
    let a = i, b = i;
    while (a > 0 && col[a][1] - col[a - 1][3] < 1.2 * h) a--;
    while (b < col.length - 1 && col[b + 1][1] - col[b][3] < 1.2 * h) b++;
    const par = col.slice(a, b + 1), x0 = Math.max(0, Math.min(...par.map((q) => q[0])) - 4), y0 = Math.max(0, par[0][1] - 0.3 * h);
    const rq = { x: x0, y: y0, w: Math.min(W, Math.max(...par.map((q) => q[2])) + 2 * h) - x0, h: Math.min(H, par[par.length - 1][3] + 0.3 * h) - y0 }, letture = [];
    for (const z of [1, 1.5, 2]) for (const canale of ["grigio", "min"]) letture.push(sbParole(await leggi(rq, z, { psm: "6", canale }), rq, z));
    const nuove = sbRigheDaParole(sbUnisci(letture));
    if (nuove.length >= par.length) sostituisci(rq, nuove);
  }
  // 4) foto della bottiglia (nessuna voce di scheda): l'etichetta si legge a fasce, con i canali di colore (scritte chiare su fondo rame, oro su nero)
  if (!etichette.length && righe.length < 12) {
    // le scritte dell'etichetta si rendono nere su bianco con la soglia locale e si leggono a fasce sovrapposte, a due ingrandimenti
    // (circa 1000 e 1550 punti di larghezza): valgono le parole in maiuscolo di almeno 3 lettere lette con sicurezza (60 o più)
    const fascia = Math.round(H / 8), letture = [];
    for (const z of [Math.min(3, 1000 / W), Math.min(3, 1550 / W)]) for (let y = 0; y + fascia / 2 < H; y += Math.round(fascia / 2)) {
      const rq = { x: 0, y, w: W, h: Math.min(fascia, H - y) };
      letture.push(sbParole(await leggi(rq, z, { psm: "6", locale: 0.023 }), rq, z).filter((p) => p.c >= 60 && /^[A-ZÀ-Ü']{3,}$/.test(p.t))
        // «DELMASSICO» letto attaccato: «DEL MASSICO»
        .map((p) => ({ ...p, t: p.t.replace(/^(DEL|DELLA|DELLE|DEI|DI)(?=[A-ZÀ-Ü]{4,})/, "$1 ") })));
    }
    // la stessa scritta letta in più fasce o ingrandimenti vale una volta sola: la lettura più intera, poi la più sicura
    const tutte = letture.flat().map((p) => ({ ...p, l: undefined })).sort((a, b) => b.t.length - a.t.length || b.c - a.c), prese = [];
    for (const p of tutte) if (!prese.some((q) => Math.min(p.x1, q.x1) > Math.max(p.x0, q.x0) && Math.min(p.y1, q.y1) > Math.max(p.y0, q.y0))) prese.push(p);
    // parole sulla stessa riga → righe; righe vicine una sotto l'altra = un gruppo; in alto la cantina, sotto il nome del vino
    const linee = [];
    for (const p of prese.sort((a, b) => a.y0 + a.y1 - b.y0 - b.y1)) { const cy = (p.y0 + p.y1) / 2, r = linee.find((r) => Math.abs(cy - r.cy) < 0.5 * (p.y1 - p.y0)); if (r) r.p.push(p); else linee.push({ cy, p: [p] }); }
    for (const r of linee) { r.p.sort((a, b) => a.x0 - b.x0); r.y0 = Math.min(...r.p.map((p) => p.y0)); r.y1 = Math.max(...r.p.map((p) => p.y1)); }
    const gruppi = [];
    for (const r of linee.sort((a, b) => a.y0 - b.y0)) { const g = gruppi[gruppi.length - 1]; if (g && r.y0 - g.fondo < 1.5 * (r.y1 - r.y0)) { g.r.push(r); g.fondo = r.y1; } else gruppi.push({ r: [r], fondo: r.y1 }); }
    // in un gruppo le scritte molto più piccole della più grande (es. «denominazione di origine protetta») non fanno parte del nome
    const parole = (g) => { if (!g) return []; const hm = Math.max(...g.r.map((r) => r.y1 - r.y0)); return g.r.filter((r) => r.y1 - r.y0 >= 0.45 * hm).flatMap((r) => r.p.flatMap((p) => p.t.split(" ").map((t) => ({ t, c: p.c })))); };
    righe = linee.map((r) => [r.p[0].x0, r.y0, Math.max(...r.p.map((p) => p.x1)), r.y1, r.p.map((p) => p.t).join(" ")]);
    righe.bottiglia = { cantina: parole(gruppi[0]), nome: parole(gruppi[1]) };
  }
  return righe;
}
// righe lette da Tesseract → [x0, y0, x1, y1, testo] nelle misure della foto originale (f = ingrandimento usato)
function sbRigheDaOcr(data, f) {
  const out = []; out.dubbi = [];
  // una riga di Tesseract può prendere due colonne della scheda: si divide dove lo spazio tra due parole è molto largo
  for (const l of data.lines || []) {
    // segni sparsi letti quasi a caso (disegni, bordi): si scartano; le parole incerte si segnalano da controllare
    const parole = (l.words || []).filter((w) => w.text.trim() && !(w.confidence < 60 && w.text.trim().length <= 2 && !/\d/.test(w.text)) && (w.confidence >= 25 || /\d/.test(w.text)))
      .sort((a, b) => a.bbox.x0 - b.bbox.x0);
    for (const w of parole) if (w.confidence < 70 && /[A-Za-zÀ-ü]{3,}/.test(w.text)) out.dubbi.push(w.text.trim());
    if (!parole.length) continue;
    const h = Math.max(8, l.bbox.y1 - l.bbox.y0);
    let pezzo = [parole[0]];
    const chiudi = () => { const t = sbPulisci(pezzo.map((w) => w.text).join(" "));
      if (t.length > 1) out.push([Math.min(...pezzo.map((w) => w.bbox.x0)) / f, Math.min(...pezzo.map((w) => w.bbox.y0)) / f, Math.max(...pezzo.map((w) => w.bbox.x1)) / f, Math.max(...pezzo.map((w) => w.bbox.y1)) / f, t]); };
    for (const w of parole.slice(1)) { if (w.bbox.x0 - pezzo[pezzo.length - 1].bbox.x1 > 1.6 * h) { chiudi(); pezzo = [w]; } else pezzo.push(w); }
    chiudi();
  }
  return out;
}
// nomi letti male dall'OCR («AVALONE»): ogni parola si allinea alla parola più simile del nome già in archivio; le parole non trovate restano come lette
function sbAllinea(letto, noto) {
  if (!letto || !noto) return letto;
  const pn = noto.split(/\s+/);
  // (vale anche l'inizio di parola tagliato dall'OCR: «FALERI» → «Falerno», almeno 4 lettere)
  return letto.split(/\s+/).map((p) => { let best = null, bs = 0.7; for (const q of pn) { const a = p.toLowerCase(), b = q.toLowerCase(), v = sbSimile(a, b) + (a.length >= 4 && b.startsWith(a.slice(0, 4)) ? 0.1 : 0); if (v >= bs) { bs = v; best = q; } } return best || p; }).join(" ");
}
// nome o cantina dalle parole lette sull'etichetta ({t, c}): le parole lette sicure (70 o più) restano; quelle incerte (es. «ANALONE»)
// restano solo se somigliano a una parola del nome già in archivio e prendono la sua grafia («Avallone»), altrimenti si lasciano fuori.
// Le parole che sull'etichetta non ci sono non si aggiungono mai.
function sbNomeEtichetta(parole, noto) {
  const pn = noto ? noto.split(/\s+/) : [];
  const simile = (p) => { let best = null, bs = 0.7; for (const q of pn) { const a = p.toLowerCase(), b = q.toLowerCase(), v = sbSimile(a, b) + (a.length >= 4 && b.startsWith(a.slice(0, 4)) ? 0.1 : 0); if (v >= bs) { bs = v; best = q; } } return best; };
  const prese = (parole || []).map((p) => (p.c >= 70 ? simile(p.t) || p.t : simile(p.t))).filter(Boolean);
  return prese.map((w, i) => { w = w.toLowerCase(); return i && /^(del|della|dei|delle|di|da|e|in)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1); }).join(" ");
}
async function leggiSchedaNelBrowser(file, noti = {}) {
  const est = (file.name.match(/\.[a-z0-9]+$/i) || [""])[0].toLowerCase();
  if (![".pdf", ".jpg", ".jpeg", ".png", ".webp"].includes(est)) throw new Error("Scegli la scheda della cantina: PDF o immagine (JPG, PNG).");
  let righe;
  try { righe = est === ".pdf" ? await sbRighePdf(file) : await sbRigheFoto(file); }
  catch (e) { window.__sbErrore = String(e && (e.stack || e.message) || e); throw new Error("Non sono riuscito a leggere la scheda della cantina: controlla la connessione e riprova, oppure compila la scheda a mano."); }
  if (!righe.length) throw new Error("Nella scheda non ho trovato testo da leggere.");
  window.__sbRighe = righe; // per le prove
  return sbRisultato(righe, noti, file.name);
}
function sbRisultato(righe, noti, nomeFile) {
  const campi = sbEstrai(righe), corretti = campi.dubbi || []; delete campi.dubbi;
  // foto della bottiglia: nome e cantina si ricompongono dalle parole lette sull'etichetta, con la grafia del vino in archivio per le parole incerte
  if (righe.bottiglia) for (const k of ["nome", "cantina"]) campi[k] = sbNomeEtichetta(righe.bottiglia[k], (noti || {})[k]);
  else for (const k of ["nome", "cantina"]) campi[k] = sbAllinea(campi[k], (noti || {})[k]);
  if (righe.bottiglia && (campi.nome || campi.cantina)) corretti.push("nome e cantina letti dall'etichetta della bottiglia");
  return { campi, file: nomeFile, dubbi: [...corretti, ...new Set(righe.dubbi || [])].slice(0, 20) };
}
