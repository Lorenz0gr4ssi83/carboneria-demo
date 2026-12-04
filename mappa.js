// Mappa interattiva dell'Italia: regioni › province › comuni (confini ISTAT)
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const cache = { regioni: null, province: null, comuni: {}, elenco: null };
  // nella «mia area» dell'agente tutte le sue zone hanno lo stesso colore, quello della legenda
const COLORE_MIA = "#b08d57";
const COLORI = ["#6b1e2e", "#b08d57", "#2f5d50", "#3d4f7a", "#8a4f7d", "#c0622f", "#5a6b2b", "#2d6f8f"];

  async function carica(nome) { const r = await fetch("geo/" + nome); return r.json(); }
  async function base() {
    if (!cache.regioni) [cache.regioni, cache.province] = await Promise.all([carica("regioni.json"), carica("province.json")]);
  }
  async function comuniDi(p) { return (cache.comuni[p] ||= await carica("comuni/" + p + ".json")); }
  async function elenco() { return (cache.elenco ||= await carica("elenco-comuni.json")); }
  const chiave = (tipo, codice) => tipo + ":" + codice;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // opzioni: { modo: "scegli" | "vedi", selezione: Map, assegnazioni: [], agenti: [], onCambia }
  window.Mappa = class {
    constructor(el, opz) {
      this.el = el; this.o = opz; this.sel = opz.selezione || new Map();
      this.livello = opz.livello || { tipo: "italia" }; this.vb = null; // si può aprire già su una regione (es. l'area dell'agente)
      el.classList.add("mappa");
      el.innerHTML = `
        <div class="mappa-testa">
          <nav class="briciole"></nav>
          ${opz.modo === "scegli" ? `<div class="cerca"><input type="search" placeholder="Cerca regione, provincia o comune…" aria-label="Cerca"><ul class="suggerimenti"></ul></div>` : ""}
        </div>
        <div class="mappa-corpo"><svg class="mappa-svg" role="img" aria-label="Mappa dell'Italia"></svg>
          <div class="mappa-etichetta"></div><div class="mappa-menu"></div><div class="mappa-carica">Carico la mappa…</div></div>
        <div class="legenda"></div>`;
      this.svg = el.querySelector("svg"); this.tip = el.querySelector(".mappa-etichetta"); this.menu = el.querySelector(".mappa-menu");
      this.svg.addEventListener("click", (e) => { if (e.target === this.svg) this.chiudiMenu(); });
      const inp = el.querySelector(".cerca input");
      if (inp) inp.addEventListener("input", () => this.cerca(inp.value));
      this.colori = {};
      (opz.agenti || []).forEach((a, i) => (this.colori[a.id] = COLORI[i % COLORI.length]));
      base().then(() => this.disegna());
    }

    aggiorna(opz) { Object.assign(this.o, opz); if (opz.selezione) this.sel = opz.selezione; this.disegna(); }

    // chi copre una zona (per colorare)
    statoDi(tipo, codice, reg, prov) {
      if (this.o.modo === "scegli") {
        if (this.sel.has(chiave(tipo, codice))) return "scelto";
        if ((reg && this.sel.has(chiave("regione", reg))) || (prov && this.sel.has(chiave("provincia", prov)))) return "incluso";
        const dentro = [...this.sel.values()].some((s) => (tipo === "regione" && s.regione === codice) || (tipo === "provincia" && s.provincia === codice));
        if (dentro) return "parziale";
      }
      const ass = this.assegnatiA(tipo, codice, reg, prov);
      return ass.length ? "assegnato" : "";
    }
    assegnatiA(tipo, codice, reg, prov) {
      return (this.o.assegnazioni || []).filter((a) => (a.tipo === tipo && a.codice === codice) ||
        (reg && a.tipo === "regione" && a.codice === reg) || (prov && a.tipo === "provincia" && a.codice === prov) ||
        (a.tipo !== tipo && a.dentro && a.dentro[tipo] === codice));
    }

    async disegna() {
      const L = this.livello; let feat = [], sfondo = [];
      if (L.tipo === "italia") feat = cache.regioni.map((r) => ({ tipo: "regione", codice: r.c, nome: r.n, d: r.d, b: r.b, reg: null }));
      if (L.tipo === "regione") {
        feat = cache.province.filter((p) => p.r === L.codice).map((p) => ({ tipo: "provincia", codice: p.c, nome: p.n, sigla: p.s, d: p.d, b: p.b, reg: p.r }));
        sfondo = cache.regioni.filter((r) => r.c !== L.codice);
      }
      if (L.tipo === "provincia") {
        this.el.querySelector(".mappa-carica").style.display = "flex";
        const lista = await comuniDi(L.codice);
        this.el.querySelector(".mappa-carica").style.display = "none";
        const pr = cache.province.find((p) => p.c === L.codice);
        feat = lista.map((c) => ({ tipo: "comune", codice: c.c, nome: c.n, d: c.d, b: c.b, reg: pr.r, prov: pr.c }));
        sfondo = cache.province.filter((p) => p.c !== L.codice && p.r === pr.r);
      }
      this.el.querySelector(".mappa-carica").style.display = "none";
      const bb = feat.reduce((a, f) => [Math.min(a[0], f.b[0]), Math.min(a[1], f.b[1]), Math.max(a[2], f.b[2]), Math.max(a[3], f.b[3])], [1e9, 1e9, -1e9, -1e9]);
      const pad = Math.max(bb[2] - bb[0], bb[3] - bb[1]) * 0.06;
      const vb = [bb[0] - pad, bb[1] - pad, bb[2] - bb[0] + 2 * pad, bb[3] - bb[1] + 2 * pad];
      const sw = vb[2] / 500;
      this.svg.innerHTML = "";
      const gS = document.createElementNS(NS, "g"); gS.setAttribute("class", "sfondo");
      sfondo.forEach((s) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", s.d); p.setAttribute("stroke-width", sw); gS.appendChild(p); });
      this.svg.appendChild(gS);
      const g = document.createElementNS(NS, "g");
      for (const f of feat) {
        const p = document.createElementNS(NS, "path");
        p.setAttribute("d", f.d); p.setAttribute("stroke-width", sw * (L.tipo === "provincia" ? 0.6 : 1.2));
        const st = this.statoDi(f.tipo, f.codice, f.reg, f.prov);
        p.setAttribute("class", "zona " + st);
        if (this.o.modo === "vedi") {
          const ass = this.assegnatiA(f.tipo, f.codice, f.reg, f.prov);
          // piena se la zona è assegnata tutta, chiara se è assegnata solo una sua parte
          const piena = ass.filter((a) => !(a.tipo !== f.tipo && a.dentro && a.dentro[f.tipo] === f.codice));
          const usa = piena.length ? piena : ass;
          if (usa.length) {
            const pr = usa.find((a) => a.principale) || usa[0], col = this.o.mia ? COLORE_MIA : this.colori[pr.agenteId] || COLORI[0];
            if (piena.length) p.style.fill = col;
            else { p.style.fill = "#fbf8f1"; p.style.stroke = col; p.style.strokeWidth = sw * 2.2; p.style.strokeDasharray = sw * 5 + " " + sw * 3; }
          }
        }
        p.addEventListener("mousemove", (e) => this.etichetta(e, f));
        p.addEventListener("mouseleave", () => (this.tip.style.opacity = 0));
        p.addEventListener("click", (e) => { e.stopPropagation(); this.clic(e, f); });
        g.appendChild(p);
      }
      this.svg.appendChild(g);
      this.anima(vb);
      this.briciole(); this.legenda();
    }

    anima(vb) {
      const da = this.vb || vb, t0 = performance.now();
      const passo = (t) => {
        const k = Math.min(1, (t - t0) / 380), e = 1 - Math.pow(1 - k, 3);
        const v = da.map((x, i) => x + (vb[i] - x) * e);
        this.svg.setAttribute("viewBox", v.join(" "));
        if (k < 1) requestAnimationFrame(passo); else this.vb = vb;
      };
      requestAnimationFrame(passo);
    }

    etichetta(e, f) {
      const r = this.el.querySelector(".mappa-corpo").getBoundingClientRect();
      let testo = "<b>" + esc(f.nome) + "</b>" + (f.sigla ? " (" + f.sigla + ")" : "");
      const ass = this.assegnatiA(f.tipo, f.codice, f.reg, f.prov);
      const nomi = ass.map((a) => { const ag = (this.o.agenti || []).find((x) => x.id === a.agenteId); return ag ? esc(ag.nome) + (a.principale ? " ★" : "") : ""; }).filter(Boolean);
      if (nomi.length) testo += "<br><small>" + nomi.join(", ") + "</small>";
      else if (this.o.modo === "vedi") testo += "<br><small>Nessun sub-amministratore</small>";
      this.tip.innerHTML = testo; this.tip.style.opacity = 1;
      this.tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 180) + "px"; this.tip.style.top = (e.clientY - r.top + 14) + "px";
    }

    clic(e, f) {
      const r = this.el.querySelector(".mappa-corpo").getBoundingClientRect();
      const puoEntrare = f.tipo !== "comune";
      const scelto = this.sel.has(chiave(f.tipo, f.codice));
      if (this.o.modo === "scegli" && !puoEntrare) { this.scegli(f); return; }
      const parola = { regione: "la regione", provincia: "la provincia" }[f.tipo];
      const sotto = { regione: "Vedi le province", provincia: "Vedi i comuni" }[f.tipo];
      this.menu.innerHTML = `<div class="menu-titolo">${esc(f.nome)}</div>` +
        (this.o.modo === "scegli" ? `<button class="m-sel">${scelto ? "Togli " : "Assegna tutta "}${parola}</button>` : "") +
        `<button class="m-entra">${sotto} ›</button>`;
      this.menu.style.left = Math.min(e.clientX - r.left, r.width - 210) + "px";
      this.menu.style.top = Math.min(e.clientY - r.top, r.height - 120) + "px";
      this.menu.classList.add("aperto");
      const bs = this.menu.querySelector(".m-sel");
      if (bs) bs.onclick = () => { this.chiudiMenu(); this.scegli(f); };
      this.menu.querySelector(".m-entra").onclick = () => { this.chiudiMenu(); this.vai(f.tipo, f.codice); };
    }
    chiudiMenu() { this.menu.classList.remove("aperto"); }

    vai(tipo, codice) { this.livello = tipo === "italia" ? { tipo } : { tipo, codice }; this.chiudiMenu(); this.disegna(); }

    scegli(f) {
      const k = chiave(f.tipo, f.codice);
      if (this.sel.has(k)) this.sel.delete(k);
      else {
        const pr = f.tipo === "comune" ? cache.province.find((p) => p.c === f.prov) : null;
        this.sel.set(k, { tipo: f.tipo, codice: f.codice, nome: f.nome + (pr ? " (" + pr.s + ")" : f.sigla ? " (provincia " + f.sigla + ")" : ""),
          regione: f.reg || (f.tipo === "regione" ? f.codice : null), provincia: f.prov || (f.tipo === "provincia" ? f.codice : null) });
      }
      this.disegna();
      this.o.onCambia && this.o.onCambia(this.sel);
    }

    briciole() {
      const L = this.livello, n = this.el.querySelector(".briciole");
      const parti = [`<a data-t="italia">Italia</a>`];
      let reg = L.tipo === "regione" ? L.codice : L.tipo === "provincia" ? cache.province.find((p) => p.c === L.codice).r : null;
      if (reg) parti.push(`<a data-t="regione" data-c="${reg}">${esc(cache.regioni.find((r) => r.c === reg).n)}</a>`);
      if (L.tipo === "provincia") parti.push(`<span>${esc(cache.province.find((p) => p.c === L.codice).n)}</span>`);
      n.innerHTML = parti.join(" <i>›</i> ");
      n.querySelectorAll("a").forEach((a) => (a.onclick = () => this.vai(a.dataset.t, a.dataset.c)));
    }

    legenda() {
      const l = this.el.querySelector(".legenda");
      const aiuto = { italia: "Tocca una regione per assegnarla tutta o per vedere le sue province.",
        regione: "Tocca una provincia per assegnarla tutta o per vedere i suoi comuni.",
        provincia: "Tocca i comuni per assegnarli o toglierli." }[this.livello.tipo];
      if (this.o.modo === "scegli") {
        l.innerHTML = `<span><i class="q scelto"></i>Scelto</span><span><i class="q incluso"></i>Compreso in una scelta</span>
          <span><i class="q parziale"></i>Scelto in parte</span><span><i class="q assegnato"></i>Già di altri sub-amministratori</span><p>${aiuto}</p>`;
      } else {
        if (this.o.mia) { l.innerHTML = `<span><i class="q" style="background:${COLORE_MIA}"></i>La tua area</span><p>In colore le zone che ti sono assegnate; nell'elenco sopra la ★ indica dove sei il sub-amministratore principale. Il bordo tratteggiato indica una zona assegnata solo in parte.</p>`; return; }
        l.innerHTML = (this.o.agenti || []).filter((a) => (this.o.assegnazioni || []).some((x) => x.agenteId === a.id))
          .map((a) => `<span><i class="q" style="background:${this.colori[a.id]}"></i>${esc(a.nome)}</span>`).join("") +
          `<p>Il colore è quello del sub-amministratore principale (★); il bordo tratteggiato indica una zona assegnata solo in parte. Tocca una zona per vedere le province o i comuni.</p>`;
      }
    }

    async cerca(t) {
      const ul = this.el.querySelector(".suggerimenti"); t = t.trim().toLowerCase();
      if (t.length < 2) { ul.innerHTML = ""; return; }
      const el = await elenco();
      const ris = [];
      cache.regioni.filter((r) => r.n.toLowerCase().includes(t)).forEach((r) => ris.push({ tipo: "regione", codice: r.c, nome: r.n, sotto: "Regione", reg: r.c }));
      cache.province.filter((p) => p.n.toLowerCase().includes(t) || p.s.toLowerCase() === t).forEach((p) => ris.push({ tipo: "provincia", codice: p.c, nome: p.n, sigla: p.s, sotto: "Provincia", reg: p.r }));
      el.filter((c) => c[1].toLowerCase().startsWith(t)).slice(0, 8).forEach((c) => {
        const p = cache.province.find((x) => x.c === c[2]);
        ris.push({ tipo: "comune", codice: c[0], nome: c[1], sotto: "Comune · " + (p ? p.n : ""), reg: c[3], prov: c[2] });
      });
      ul.innerHTML = ris.slice(0, 10).map((r, i) => `<li data-i="${i}"><b>${esc(r.nome)}</b><small>${esc(r.sotto)}</small>
        <em>${this.sel.has(chiave(r.tipo, r.codice)) ? "scelto" : "+ aggiungi"}</em></li>`).join("") || "<li class='vuoto'>Nessun risultato</li>";
      ul.querySelectorAll("li[data-i]").forEach((li) => (li.onclick = () => {
        const r = ris[li.dataset.i];
        if (r.tipo === "comune") this.livello = { tipo: "provincia", codice: r.prov };
        else if (r.tipo === "provincia") this.livello = { tipo: "regione", codice: r.reg };
        else this.livello = { tipo: "italia" };
        if (!this.sel.has(chiave(r.tipo, r.codice))) this.scegli(r); else this.disegna();
        ul.innerHTML = ""; this.el.querySelector(".cerca input").value = "";
      }));
    }
  };
})();
