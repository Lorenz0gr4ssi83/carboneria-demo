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
// denominazioni con più parole, per completare il nome letto a pezzi sull'etichetta della bottiglia
const SB_DENOMINAZIONI = ["Falerno del Massico", "Aglianico del Vulture", "Aglianico del Taburno", "Taurasi", "Greco di Tufo", "Fiano di Avellino",
  "Lacryma Christi del Vesuvio", "Etna Rosso", "Etna Bianco", "Cerasuolo di Vittoria", "Nero d'Avola", "Cirò Rosso", "Primitivo di Manduria",
  "Salice Salentino", "Castel del Monte", "Montepulciano d'Abruzzo", "Trebbiano d'Abruzzo", "Cesanese del Piglio", "Verdicchio dei Castelli di Jesi",
  "Rosso Conero", "Rosso Piceno", "Sagrantino di Montefalco", "Montefalco Rosso", "Brunello di Montalcino", "Rosso di Montalcino",
  "Vino Nobile di Montepulciano", "Chianti Classico", "Morellino di Scansano", "Bolgheri Rosso", "Vernaccia di San Gimignano",
  "Sangiovese di Romagna", "Romagna Sangiovese", "Albana di Romagna", "Lambrusco di Sorbara", "Lambrusco Grasparossa di Castelvetro",
  "Gutturnio", "Barbera d'Alba", "Barbera d'Asti", "Barbera del Monferrato", "Dolcetto d'Alba", "Nebbiolo d'Alba", "Langhe Nebbiolo",
  "Barolo", "Barbaresco", "Roero Arneis", "Gavi di Gavi", "Moscato d'Asti", "Valpolicella Classico", "Amarone della Valpolicella",
  "Soave Classico", "Bardolino Classico", "Lugana", "Franciacorta", "Valtellina Superiore", "Teroldego Rotaliano", "Collio Friulano",
  "Prosecco di Valdobbiadene", "Cannonau di Sardegna", "Vermentino di Gallura", "Vermentino di Sardegna", "Carignano del Sulcis"];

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
  // ettolitri letti «hi» dopo un numero («35 hi» → «35 hl») e parole delle schede tecniche lette con una lettera in più («trimontaggi»)
  t = t.replace(/(\d)\s?hi\b/g, "$1 hl").replace(/\btrimontaggi\b/gi, "rimontaggi").replace(/\bmimerosi\b/gi, "numerosi").replace(/\bborriglia\b/gi, "bottiglia");
  // punto e virgola letto come due punti prima di «il restante» («nuove per un terzo: il restante 50%»)
  t = t.replace(/:\s(?=il restante\b)/g, "; ");
  // titoli con le lettere staccate («N O T E  T E C N I C H E :») → «NOTE TECNICHE:»
  t = t.replace(/(?:\b[A-ZÀ-Ü] ){3,}[A-ZÀ-Ü]\b/g, (m) => m.replace(/ {2,}/g, "\u0000").replace(/ /g, "").replace(/\u0000/g, " "));
  t = t.replace(/^NOTETECNICHE/, "NOTE TECNICHE").replace(/^CARATTERISTICHEORGANOLETTICHE/, "CARATTERISTICHE ORGANOLETTICHE");
  t = t.replace(/′/g, "°").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/î/g, "i").replace(/Î/g, "I");
  t = t.replace(/([a-zà-ü])(S\.\s?S\.)/g, "$1 $2");
  t = t.replace(/\b[lI](?=\d)/g, "1").replace(/\b([DI])\.0\.([CPGT])/g, "$1.O.$2");
  // «ml» dopo un numero letto male dall'OCR («3000:nl», «30001nl», «3000rnl»)
  t = t.replace(/\b(\d{2,}?)[1lI]?[:.;]?\s?(?:rn|n|m)[l1I]\b/g, "$1ml");
  t = t.replace(/\b\d[\dODoIl]*\d/g, (x) => x.replace(/[Oo]/g, "0").replace(/D/g, "0").replace(/[Il]/g, "1"));
  t = t.replace(/([,;])(?=[A-Za-zÀ-ü])/g, "$1 ").replace(/([a-zà-ü]{2})\.(?=[A-Z][a-zà-ü])/g, "$1. ");
  // «25/26° c», «25/26 e» → «25/26 °C»; «ll vino» a inizio frase → «Il vino»
  t = t.replace(/\b(\d{2}\/\d{2})['°]?\s?[ce]\b(?=\s+per\b)/g, "$1 °C").replace(/(^|[.!?]\s+|")ll\b/g, "$1Il");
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
// titolo di una voce della scheda: comincia con la maiuscola (una riga in minuscolo continua il testo sopra, es. «affinamento in bottiglia.»)
function sbTitoloVoce(t) { return /^\s*[A-ZÀ-Ü]/.test(t || "") ? sbVoceDi(t) : [false, null]; }
// righe = [x0, y0, x1, y1, testo]: stessa logica di estrai() in scheda.py
function sbEstrai(righe) {
  righe = righe.filter((r) => r[4]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const campi = Object.fromEntries(SB_VOCI.map((k) => [k, ""]));
  const etichette = []; righe.forEach((r, i) => { const [e, v] = sbTitoloVoce(r[4]); if (e) etichette.push([i, r, v]); });
  const usate = new Set(etichette.map((e) => e[0]));
  let affinamento = "";
  for (const [, r, voce] of etichette) {
    const [x0, y0] = r;
    const prossima = Math.min(1e9, ...etichette.filter((e) => e[1][1] > y0 + 1 && Math.abs(e[1][0] - x0) < 40).map((e) => e[1][1]));
    // valore = righe sotto l'etichetta, nella stessa colonna, finché non c'è uno stacco grande (piè di pagina, altra voce)
    // riga «Voce: valore» (PDF): il seguito del valore può essere rientrato sotto il valore (es. «Affinamento: …» e sotto «rovere francese. …»)
    const rientro = /^[^:]{3,45}:\s*\S/.test(r[4]) ? 0.35 * (r[2] - r[0]) : 0;
    // intestazione centrata senza colonna accanto (es. «NOTE TECNICHE:» sopra un paragrafo a tutta larghezza): il valore è il paragrafo sotto, a qualunque rientro
    const hr0 = Math.max(8, r[3] - r[1]);
    const centrata = /:\s*$|^[^:]*$/.test(r[4]) && !etichette.some((e) => e[1] !== r && Math.abs(e[1][1] - y0) < 3 * hr0 && Math.abs(e[1][0] - x0) >= 40)
      && righe.some((q) => q[1] > r[3] && q[1] - r[3] < 3 * hr0 && q[0] < x0 - 40 && q[2] > r[2] + 40);
    const sotto = righe.filter((q, j) => !usate.has(j) && q[1] > y0 + 1 && q[1] < prossima && (centrata || Math.abs(q[0] - x0) < 40 || (q[0] > x0 && q[0] - x0 < rientro)) && q[1] - y0 < 400);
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
  // degustazione senza voce: le frasi intere che parlano di profumo e sapore (un paragrafo continuo non si spezza a metà frase;
  // «ricco di colore» o «gusto» da soli non bastano: il testo sul vigneto non è una nota di degustazione)
  // testo libero per le frasi: colonna per colonna (le righe di colonne diverse non si mescolano), paragrafi divisi solo da uno stacco vero
  const colonne = [];
  for (const q of resto) { const c = colonne.find((c) => Math.abs(c.x - q[0]) < 40); if (c) c.r.push(q); else colonne.push({ x: q[0], r: [q] }); }
  const frasi = colonne.flatMap((c) => c.r.map((q, n) => q[4] + (c.r[n + 1] && c.r[n + 1][1] - q[3] > 0.9 * (q[3] - q[1]) ? " ¶" : "")).join(" ").split(/\s*¶\s*/))
    .flatMap((p) => p.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ü])/));
  if (!campi.degustazione) campi.degustazione = frasi
    .filter((f) => /\b(profum[oi]|sapore|bouquet|al naso|in bocca|al palato)\b/i.test(f)).join(" ").trim();
  // il colore scritto dentro una frase del testo («il Falerno, di colore rosso profondo, nasce da …») entra in testa alle note di degustazione
  if (campi.degustazione && !/\bcolore\b/i.test(campi.degustazione)) {
    const col = /\bdi colore\s+([a-zà-ü]+(?:\s+[a-zà-ü]+){0,2})\s*[,.;]/i.exec(righe.map((q) => q[4]).join(" "));
    if (col) campi.degustazione = "Colore " + col[1].toLowerCase() + ". " + campi.degustazione;
  }
  // vinificazione senza voce (titolo disegnato, non scritto): le frasi intere su macerazione, fermentazione e affinamento
  if (!campi.vinificazione) campi.vinificazione = frasi
    .filter((f) => /\b(maceraz\w*|fermentaz\w*|vinificat\w*|affina\w*|barrique\w*|svinat\w*|pressatur\w*)\b/i.test(f)).join(" ").trim();
  if (!campi.cantina) {
    const m = /\b(?:Azienda|Cantina|Cantine|Tenuta)\s+(?:(?:Vitivinicola|Agricola|Vinicola)\s+)?([A-ZÀ-Ü][\wÀ-ü']*(?: [A-ZÀ-Ü][\wÀ-ü']*){0,5}?)(?=\s*(?:\||,|S\.\s?S\.|\bVia\b|\bLoc|\d|$))/.exec(libero);
    if (m) campi.cantina = m[1].replace(/(S\.?S|Via|Loc)$/, "").trim();
  }
  for (const k of Object.keys(campi)) campi[k] = campi[k].replace(/\s*¶\s*/g, " ").trim().replace(/^[ |\-·]+|[ |\-·,;]+$/g, "");
  // formati: un numero letto male in fondo all'elenco («S000:nl», «000121») quando i formati raddoppiano (375, 750, 1500 → 3000)
  // si completa con il doppio del precedente e si segnala da controllare
  campi.dubbi = [];
  // formato scritto solo nella produzione («120.000 bottiglie (0,75 l)») → «750 ml»
  if (!campi.formato) {
    const fb = /bottiglie\s*\((\d+[,.]\d+)\s*l\)/i.exec(righe.map((q) => q[4]).join(" "));
    if (fb) campi.formato = Math.round(parseFloat(fb[1].replace(",", ".")) * 1000) + " ml";
  }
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
  let im = sorgente;
  if (!(im instanceof HTMLCanvasElement)) { im = await createImageBitmap(sorgente); }
  const k = Math.max(1, Math.min(3, 2600 / Math.max(im.width, im.height)));
  const cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
  const g = cv.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, cv.width, cv.height);
  // grigio: le scritte piccole e chiare delle schede (foto WhatsApp) si leggono meglio
  const px = g.getImageData(0, 0, cv.width, cv.height), d = px.data;
  let lo = 255, hi = 0;
  for (let i = 0; i < d.length; i += 4) { const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; d[i] = d[i + 1] = d[i + 2] = y; if (y < lo) lo = y; if (y > hi) hi = y; }
  // contrasto steso su tutta la scala (come «normalize» della prova in Node)
  const s = hi > lo ? 255 / (hi - lo) : 1; for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = (d[i] - lo) * s;
  g.putImageData(px, 0, 0);
  const w = await Tesseract.createWorker("ita", 1, { logger: () => {} });
  try {
    const f = k * scala, righe = sbRigheDaOcr((await w.recognize(cv)).data, f);
    // una riga che finisce con la virgola è un elenco tagliato (es. «375, 750, 1500,» senza «3000ml»): si rilegge da sola, fino alla colonna accanto
    await w.setParameters({ tessedit_pageseg_mode: "7" });
    for (const r of righe) {
      if (!/,\s*$/.test(r[4])) continue;
      const h = r[3] - r[1], accanto = righe.filter((q) => q[0] > r[2] + h && q[1] < r[3] && q[3] > r[1]).map((q) => q[0]);
      const x1 = Math.min(cv.width / f, r[2] + 12 * h, ...accanto.map((x) => x - h));
      const rect = { left: Math.max(0, Math.round((r[0] - h) * f)), top: Math.max(0, Math.round((r[1] - 0.4 * h) * f)) };
      rect.width = Math.min(cv.width - rect.left, Math.round((x1 - r[0] + h) * f)); rect.height = Math.min(cv.height - rect.top, Math.round(1.8 * h * f));
      if (rect.width < 10 || rect.height < 5) continue;
      // il pezzo di riga si ingrandisce ancora (×2): le cifre piccole (3000) si leggono meglio
      const pz = document.createElement("canvas"); pz.width = rect.width * 2; pz.height = rect.height * 2;
      const gp = pz.getContext("2d"); gp.imageSmoothingQuality = "high"; gp.drawImage(cv, rect.left, rect.top, rect.width, rect.height, 0, 0, pz.width, pz.height);
      const t = sbPulisci((await w.recognize(pz)).data.text || "");
      const prima = r[4].replace(/\s/g, "").replace(/,$/, "");
      const nuova = t.replace(/\s/g, "");
      if (t.length > r[4].length && sbSimile(nuova.slice(0, prima.length), prima) >= 0.8) { r[4] = t; r[2] = x1; }
    }
    // seconda lettura alla grandezza vera della foto: titolo, paragrafi lunghi, etichetta della bottiglia
    if (scala === 1) {
      await w.setParameters({ tessedit_pageseg_mode: "6" });
      const leggi = async (z, s, inv) => {
        const c = document.createElement("canvas"); c.width = Math.max(4, Math.round(z.w * s)); c.height = Math.max(4, Math.round(z.h * s));
        const gc = c.getContext("2d"); gc.imageSmoothingQuality = "high"; gc.drawImage(im, z.x, z.y, z.w, z.h, 0, 0, c.width, c.height);
        sbGrigio(c, inv); return (await w.recognize(c)).data;
      };
      await sbRiletture(righe, leggi, im.width, im.height);
    }
    return righe;
  } finally { await w.terminate(); }
}
// grigio con il contrasto steso su tutta la scala (inv: colori invertiti, per le scritte chiare su fondo scuro)
function sbGrigio(c, inv) {
  const g = c.getContext("2d"), px = g.getImageData(0, 0, c.width, c.height), d = px.data; let lo = 255, hi = 0;
  if (inv === "locale") { sbSogliaLocale(d, c.width, c.height, Math.max(3, Math.round(0.023 * c.width)), 18); return g.putImageData(px, 0, 0); }
  // «blu»: lettere chiare su fondo color rame (il rame ha poco blu)
  for (let i = 0; i < d.length; i += 4) { const y = inv === "blu" ? Math.max(0, d[i + 2] - 0.35 * d[i]) : 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; d[i] = y; if (y < lo) lo = y; if (y > hi) hi = y; }
  const s = hi > lo ? 255 / (hi - lo) : 1;
  for (let i = 0; i < d.length; i += 4) { const v = (d[i] - lo) * s; d[i] = d[i + 1] = d[i + 2] = inv ? 255 - v : v; }
  g.putImageData(px, 0, 0);
}
// etichetta della bottiglia: scritte chiare su fondo scuro o colorato (crema su rame, oro su nero). Un punto è scritta (nero) se è più chiaro
// di «dd» della media del quadrato intorno (lato 2R+1): così il fondo diverso delle fasce dell'etichetta non conta, e le scritte escono nere su bianco
function sbSogliaLocale(d, W, H, R, dd) {
  const v = new Float64Array(W * H), S = new Float64Array((W + 1) * (H + 1));
  for (let i = 0; i < W * H; i++) v[i] = Math.max(d[4 * i], d[4 * i + 1], d[4 * i + 2]);
  for (let y = 0; y < H; y++) { let r = 0; for (let x = 0; x < W; x++) { r += v[y * W + x]; S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + r; } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = Math.max(0, x - R), b = Math.max(0, y - R), c = Math.min(W, x + R + 1), e = Math.min(H, y + R + 1);
    const m = (S[e * (W + 1) + c] - S[b * (W + 1) + c] - S[e * (W + 1) + a] + S[b * (W + 1) + a]) / ((c - a) * (e - b));
    const i = 4 * (y * W + x); d[i] = d[i + 1] = d[i + 2] = v[y * W + x] - m > dd ? 0 : 255; d[i + 3] = 255;
  }
}
// seconda lettura di alcuni pezzi della foto. leggi(zona, ingrandimento, invertita) → { text, words }; W, H = misure della foto
async function sbRiletture(righe, leggi, W, H) {
  const sigla = /\b(D\.?O\.?C\.?G|D\.?O\.?C|D\.?O\.?P|I\.?G\.?T|I\.?G\.?P)\b/;
  // 1) titolo del vino: le scritte grandi sopra la sigla (es. «FALERNO DEL MASSICO ROSSO» sopra «D.O.P. | Rosso»)
  const sg = righe.find((q) => sigla.test(q[4]) && !q[4].includes(":"));
  if (sg) {
    const h = sg[3] - sg[1], x = Math.max(0, sg[0] - h), y = Math.max(0, sg[1] - 4.2 * h);
    const parole = String((await leggi({ x, y, w: W - x, h: sg[1] - y }, 1)).text || "").replace(/\s+/g, " ").trim().split(" ").filter((p) => /^[A-ZÀ-Ü']{2,}$/.test(p));
    if (parole.length >= 2 && parole.some((p) => p.length >= 5)) righe.titolo = parole.join(" ");
  }
  // 2) paragrafi lunghi (vinificazione, affinamento, degustazione, abbinamenti): riletti in un pezzo solo, alla grandezza vera
  for (const r of righe.slice()) {
    const [e, voce] = sbTitoloVoce(r[4]); if (!e || !["vinificazione", "affinamento", "degustazione", "abbinamenti"].includes(voce)) continue;
    const h = Math.max(8, r[3] - r[1]), sotto = []; let fondo = r[3];
    for (const q of righe.filter((q) => q[4] && q[1] > r[1] + 1 && Math.abs(q[0] - r[0]) < 40).sort((a, b) => a[1] - b[1])) {
      if (sbTitoloVoce(q[4])[0] || q[1] - fondo > 2.2 * h) break; sotto.push(q); fondo = Math.max(fondo, q[3]); }
    if (sotto.length < 3) continue;
    const x0 = Math.max(0, Math.min(...sotto.map((q) => q[0])) - 4), x1 = Math.min(W, Math.max(...sotto.map((q) => q[2])) + 6), y0 = Math.max(0, sotto[0][1] - 3);
    const t = sbPulisci(String((await leggi({ x: x0, y: y0, w: x1 - x0, h: Math.min(H, fondo + 4) - y0 }, 1)).text || ""));
    if (t.length < 0.6 * sotto.map((q) => q[4]).join(" ").length) continue;
    for (const q of sotto) q[4] = "";
    Object.assign(sotto[0], [x0, sotto[0][1], x1, fondo, t]);
  }
  // 3) foto della sola bottiglia (poche parole lette): l'etichetta si legge a fasce, con la soglia locale
  const n = righe.map((q) => q[4]).join(" ").split(/\s+/).filter((p) => /[A-Za-zÀ-ü]{3,}/.test(p)).length;
  if (n < 8) {
    // cantina senza archivio: le scritte dell'etichetta si rendono nere su bianco con la soglia locale (crema su rame, oro su nero)
    // e si leggono a fasce sovrapposte larghe quanto la foto, a due ingrandimenti; valgono le parole maiuscole di almeno 3 lettere lette con sicurezza
    const fascia = Math.round(H / 8), prese = [];
    for (const z of [Math.min(3, 1000 / W), Math.min(3, 1550 / W)]) for (let y = 0; y + fascia / 2 < H; y += Math.round(fascia / 2)) {
      const d = await leggi({ x: 0, y, w: W, h: Math.min(fascia, H - y) }, z, "locale");
      for (const p of d.words || []) if (p.confidence >= 60 && /^[A-ZÀ-Ü']{3,}$/.test(p.text.trim())) {
        const q = { t: p.text.trim(), c: p.confidence, x0: p.bbox.x0 / z, x1: p.bbox.x1 / z, y0: y + p.bbox.y0 / z, y1: y + p.bbox.y1 / z };
        // la stessa scritta letta in più fasce vale una volta: la lettura più intera, poi la più sicura
        const j = prese.findIndex((o) => Math.min(o.x1, q.x1) > Math.max(o.x0, q.x0) && Math.min(o.y1, q.y1) > Math.max(o.y0, q.y0));
        if (j < 0) prese.push(q); else if (q.t.length > prese[j].t.length || (q.t.length === prese[j].t.length && q.c > prese[j].c)) prese[j] = q;
      }
    }
    // parole sulla stessa riga → righe; righe vicine una sotto l'altra = un gruppo; il primo gruppo dall'alto è la cantina, il secondo il nome
    const linee = [];
    for (const p of prese.sort((a, b) => a.y0 + a.y1 - b.y0 - b.y1)) { const cy = (p.y0 + p.y1) / 2, r = linee.find((r) => Math.abs(cy - r.cy) < 0.5 * (p.y1 - p.y0)); if (r) r.p.push(p); else linee.push({ cy, p: [p] }); }
    for (const r of linee) { r.p.sort((a, b) => a.x0 - b.x0); r.y0 = Math.min(...r.p.map((p) => p.y0)); r.y1 = Math.max(...r.p.map((p) => p.y1)); }
    const gruppi = [];
    for (const r of linee.sort((a, b) => a.y0 - b.y0)) { const g = gruppi[gruppi.length - 1]; if (g && r.y0 - g.fondo < 1.5 * (r.y1 - r.y0)) { g.r.push(r); g.fondo = r.y1; } else gruppi.push({ r: [r], fondo: r.y1 }); }
    // in un gruppo le scritte molto più piccole della più grande (es. «denominazione di origine protetta») restano fuori; valgono le parole lette sicure (70 o più)
    const sicure = (g) => { if (!g) return []; const hm = Math.max(...g.r.map((r) => r.y1 - r.y0));
      return g.r.filter((r) => r.y1 - r.y0 >= 0.45 * hm).flatMap((r) => r.p).filter((p) => p.c >= 70).map((p) => p.t); };
    righe.cantinaEtichetta = sicure(gruppi[0]).length >= 2 ? sicure(gruppi[0]).join(" ") : "";
    const nomeE = sicure(gruppi[1]); while (nomeE.length && /^(DEL|DELLA|DELLE|DEI|DI|DA|E|IN|AL)$/.test(nomeE[nomeE.length - 1])) nomeE.pop();
    righe.etichetta = nomeE.length >= 2 ? nomeE.join(" ") : "";
    // tutte le parole lette sull'etichetta, per il confronto con il vino della lista
    righe.paroleEtichetta = prese.map((p) => p.t);
  }
}
// nome e cantina dell'etichetta: le parole lette si confrontano con il vino della lista; valgono le parole ritrovate
function sbDaEtichetta(parole, testo) {
  const piccole = /^(del|della|dei|delle|di|da|e|in|al|alla|d)$/i;
  const chiave = String(testo || "").toUpperCase().split(/[^A-ZÀ-Ü']+/).filter((p) => p.length >= 3 && !piccole.test(p));
  if (!chiave.length || !parole || !parole.length) return [];
  return chiave.filter((k) => parole.some((p) => sbSimile(p, k) >= 0.75 || (p.length > k.length && p.includes(k))));
}
// nome e cantina che le voci della scheda non danno: titolo riletto, etichetta della bottiglia, riga con la sigla, intestazione «TENUTA …»
function sbCompleta(campi, righe, atteso) {
  const sigla = /\b(D\.?O\.?C\.?G|D\.?O\.?C|D\.?O\.?P|I\.?G\.?T|I\.?G\.?P)\b/;
  // foto della bottiglia: nome e cantina del vino della lista, se le loro parole si ritrovano sull'etichetta
  if (righe.paroleEtichetta && atteso) {
    const nomeE = String(atteso.nome || "").split(/\s+/), trovate = sbDaEtichetta(righe.paroleEtichetta, atteso.nome), corte = /^(del|della|dei|delle|di|da|e|in|al|alla)$/i;
    // sull'etichetta può mancare l'ultima parola del nome (es. «Rosso»): vale il pezzo iniziale ritrovato, se ha almeno due parole vere
    let fine = 0; for (let i = 0; i < nomeE.length; i++) { const w = nomeE[i]; if (w.length < 3 || corte.test(w)) continue; if (trovate.includes(w.toUpperCase())) fine = i + 1; else break; }
    if (nomeE.slice(0, fine).filter((w) => w.length >= 3 && !corte.test(w)).length >= 2) campi.nome = nomeE.slice(0, fine).join(" ");
    const ck = String(atteso.cantina || "").toUpperCase().split(/[^A-ZÀ-Ü']+/).filter((p) => p.length >= 3), ct = sbDaEtichetta(righe.paroleEtichetta, atteso.cantina);
    if (ck.length && ct.length >= Math.max(2, Math.ceil(ck.length * 0.6))) campi.cantina = atteso.cantina;
  }
  if (!campi.nome && righe.titolo) campi.nome = sbNomeBello(righe.titolo);
  if (!campi.nome && righe.etichetta) campi.nome = sbNomeBello(righe.etichetta);
  // cantina dall'etichetta senza archivio: la prima scritta dall'alto letta con sicurezza, se non è il nome del vino
  if (!campi.cantina && righe.cantinaEtichetta) {
    const nomeP = new Set(String(campi.nome || "").toUpperCase().split(/\s+/).filter((p) => p.length >= 4));
    if (!righe.cantinaEtichetta.split(" ").some((p) => nomeP.has(p))) campi.cantina = sbNomeBello(righe.cantinaEtichetta);
  }
  // foto della bottiglia: l'etichetta dà spesso solo un pezzo del nome («Falerno»); se le altre parole di una denominazione
  // che comincia così si ritrovano sull'etichetta (anche storpiate, «KAASSICO»), il nome è la denominazione intera
  if (righe.paroleEtichetta) {
    const den = [atteso && atteso.nome, atteso && atteso.denominazione, ...SB_DENOMINAZIONI].filter(Boolean)
      .map((t) => String(t).replace(/\s+(D\.?O\.?C\.?G?\.?|D\.?O\.?P\.?|I\.?G\.?[TP]\.?)$/i, "").trim());
    const parole = righe.paroleEtichetta.concat(String(righe.etichetta || "").split(/\s+/));
    const c = (w) => parole.some((p) => sbSimile(p, w) >= 0.7 || (p.length >= 5 && w.includes(p.slice(-5))));
    const piccole = /^(del|della|dei|delle|di|da|e|in|al|alla|d)$/i;
    for (const d of den) {
      const chiave = d.toUpperCase().split(/[^A-ZÀ-Ü]+/).filter((w) => w.length >= 3 && !piccole.test(w) && !/^(ROSSO|BIANCO|ROSATO|RISERVA|SUPERIORE|CLASSICO)$/.test(w));
      // il vino della lista, con la cantina già ritrovata sull'etichetta: basta una parola del nome ritrovata, anche a pezzi («ALERN», «ASSIC»)
      const pezzo = (w) => parole.some((p) => p.length >= 4 && [...Array(Math.max(0, w.length - 3)).keys()].some((i) => p.includes(w.slice(i, i + 4))));
      const suo = atteso && atteso.cantina && campi.cantina === atteso.cantina && (d === den[0] || d === den[1]);
      // senza vino in lista: una parola della denominazione letta intera e le altre almeno a pezzi («FALERNO» + «ASSIC»)
      const tutte = chiave.some(c) && chiave.every((w) => c(w) || (w.length >= 6 && pezzo(w)));
      if (chiave.length < (suo ? 1 : 2) || !(suo ? chiave.some((w) => c(w) || (w.length >= 6 && pezzo(w))) : tutte)) continue;
      // le parole di colore o tipo in coda («Rosso») restano solo se sono scritte sull'etichetta
      const w = d.split(/\s+/); while (w.length > 2 && /^(rosso|bianco|rosato|riserva|superiore|classico)$/i.test(w[w.length - 1]) && !c(w[w.length - 1].toUpperCase())) w.pop();
      const dd = w.join(" "), n = String(campi.nome || "").toLowerCase();
      if (!n || (dd.toLowerCase().includes(n) && dd.length > n.length) || (atteso && n === String(atteso.nome || "").toLowerCase())) campi.nome = dd;
      break;
    }
  }
  if (!campi.nome) {
    // riga breve con il nome e la sigla (es. «Etna Rosso DOC», «BARBERA D'ALBA DOC PIANI»), senza «:»
    const r = righe.find((q) => q[4] && sigla.test(q[4]) && !q[4].includes(":") && q[4].split(/\s+/).length <= 6 && /[A-Za-zÀ-ü]{3,}/.test(q[4].split(sigla)[0]));
    // la sigla in coda non fa parte del nome («Etna Rosso DOC» → «Etna Rosso»; resta in mezzo: «Barbera d'Alba DOC Piani»)
    if (r) campi.nome = sbNomeBello(r[4].replace(/[|·]/g, " ").trim()).replace(/\s+(D\.?O\.?C\.?G?\.?|D\.?O\.?P\.?|I\.?G\.?[TP]\.?)$/i, "").trim();
  }
  // pagina web stampata: titolo «Nome di Cantina, descrizione | Cantina»
  const web = righe.find((q) => q[4] && sigla.test(q[4]) && / \| [A-ZÀ-Ü][\wÀ-ü' ]{2,40}$/.test(q[4]));
  if (web) {
    const [sx, cant] = web[4].split(" | "), n = sx.split(",")[0].replace(new RegExp("\\s+di\\s+" + cant.trim() + "$", "i"), "").trim();
    if (!campi.nome && n.split(/\s+/).length <= 8) campi.nome = n;
    if (!campi.cantina) campi.cantina = cant.trim();
  }
  // intestazione «TENUTA DELLE» + «TERRE NERE»: se la riga finisce con una preposizione continua nella riga sotto
  const i = righe.findIndex((q) => /^(TENUTA|TENUTE|CANTINA|CANTINE|AZIENDA( AGRICOLA| VITIVINICOLA)?)\s+[A-ZÀ-Ü' ]{2,40}$/.test((q[4] || "").trim()));
  if (i >= 0) {
    let t = righe[i][4].trim();
    // continuazione a destra sulla stessa riga o nella riga sotto
    const dopo = righe.slice(i + 1).find((q) => q[4] && q[1] >= righe[i][1] - 2);
    if (/\b(DEL|DELLA|DELLE|DEI|DEGLI|DI|DA)$/.test(t) && dopo && /^[A-ZÀ-Ü' ]{3,30}$/.test(dopo[4].trim())) t += " " + dopo[4].trim();
    const c = sbNomeBello(t);
    if (!campi.cantina || c.toLowerCase().startsWith(campi.cantina.toLowerCase())) campi.cantina = c;
  }
  // sigla da sola: la denominazione è il nome del vino con la sigla
  // (se il nome contiene già la sigla, la denominazione è il nome fino alla sigla: «Barbera d'Alba DOC Piani» → «Barbera d'Alba DOC»)
  if (campi.nome && /^(D\.?O\.?C\.?G?\.?|D\.?O\.?P\.?|I\.?G\.?[TP]\.?)$/i.test(campi.denominazione || "")) {
    const m = sigla.exec(campi.nome);
    campi.denominazione = m ? campi.nome.slice(0, m.index + m[0].length).trim() : campi.nome + " " + campi.denominazione;
  }
}
// nome scritto in maiuscolo →«Falerno del Massico Rosso», «Barbera d'Alba DOC Piani»
function sbNomeBello(t) {
  const piccole = new Set(["del", "della", "dei", "delle", "di", "da", "e", "in", "al", "alla"]);
  return t.toLowerCase().split(/\s+/).filter(Boolean).map((w, i) => {
    if (/^(d\.?o\.?c\.?g?\.?|d\.?o\.?p\.?|i\.?g\.?[tp]\.?)$/.test(w)) return w.toUpperCase();
    if (i && piccole.has(w)) return w;
    return w.split("'").map((p, j, a) => (a.length > 1 && j === 0 && p.length === 1 ? p : p.charAt(0).toUpperCase() + p.slice(1))).join("'");
  }).join(" ");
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
async function leggiSchedaNelBrowser(file, atteso) {
  const est = (file.name.match(/\.[a-z0-9]+$/i) || [""])[0].toLowerCase();
  if (![".pdf", ".jpg", ".jpeg", ".png", ".webp"].includes(est)) throw new Error("Scegli la scheda della cantina: PDF o immagine (JPG, PNG).");
  let righe;
  try { righe = est === ".pdf" ? await sbRighePdf(file) : await sbRigheFoto(file); }
  catch (e) { window.__sbErrore = String(e && (e.stack || e.message) || e); throw new Error("Non sono riuscito a leggere la scheda della cantina: controlla la connessione e riprova, oppure compila la scheda a mano."); }
  if (!righe.length) throw new Error("Nella scheda non ho trovato testo da leggere.");
  window.__sbRighe = righe; // per le prove
  const campi = sbEstrai(righe), corretti = campi.dubbi || []; delete campi.dubbi;
  sbCompleta(campi, righe, atteso);
  return { campi, file: file.name, dubbi: [...corretti, ...new Set(righe.dubbi || [])].slice(0, 20) };
}
