/* Configurador Fil 45 — controlador principal (pasos, panel, estado). */
(function () {
  const C = window.FIL45_CONFIG, CAT = window.CATALOG, LAY = window.LAYOUT, I = window.ICONS, P = window.PICS;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const STEPS = [
    { id: "install", g: "structure", icon: "install", k: "s_install" },
    { id: "format", g: "structure", icon: "format", k: "s_format" },
    { id: "finish", g: "structure", icon: "finish", k: "s_finish" },
    { id: "modules", g: "modules", icon: "modules", k: "s_modules" },
    { id: "cct", g: "modules", icon: "cct", k: "s_cct" },
    { id: "control", g: "modules", icon: "control", k: "s_control" },
    { id: "dims", g: "modules", icon: "dims", k: "s_dims" },
    { id: "options", g: "modules", icon: "options", k: "s_options" },
    { id: "summary", g: "summary", icon: "summary", k: "s_summary" },
    { id: "downloads", g: "summary", icon: "downloads", k: "s_downloads" },
    { id: "offer", g: "summary", icon: "offer", k: "s_offer" }
  ];
  const GROUPS = [["structure", "g_structure"], ["modules", "g_modules"], ["summary", "g_summary"]];

  const S = {
    step: "install", maxStep: 0, layout: null, join: "corner", sel: {},
    opts: { emergency: 0, sensor: 0, pushdim: 0, cable: "1500" },
    special: "min", view: "2d", userView: null, showMeasures: true, ral: "", help: false, bom: null, offerSent: false, contact: {}
  };

  // ---------- Persistencia y enlace para compartir ----------
  // Base64 "seguro para URL" (sin +, / ni =): no se rompe en correos ni al copiar y pegar
  function serialize(step) {
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify({ v: 1, sv: 2, special: S.special, step: step || S.step, maxStep: S.maxStep, layout: S.layout, join: S.join, sel: S.sel, opts: S.opts, ral: S.ral }))));
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function shareLink() { return (C.publicUrl || location.origin + location.pathname) + "#c=" + serialize("summary"); }
  function b64decode(str) {
    let s = decodeURIComponent(String(str)).trim().replace(/[^A-Za-z0-9_\-+\/=]/g, "").replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    return decodeURIComponent(escape(atob(s)));
  }
  function restore(str) {
    try {
      const o = JSON.parse(b64decode(str));
      if (o.v !== 1) return false;
      Object.assign(S, { step: o.step, maxStep: o.maxStep, layout: o.layout, join: o.join || "corner", sel: o.sel || {}, opts: Object.assign(S.opts, o.opts || {}, { emergency: 0, sensor: 0, pushdim: 0 }), ral: o.ral || "", special: o.sv === 2 && o.special ? o.special : "min" });
      return true;
    } catch (e) { return false; }
  }
  function persist() {
    const s = serialize();
    try { localStorage.setItem("fil45.state", s); } catch (e) {}
    try { history.replaceState(null, "", "#c=" + s); } catch (e) {}
  }

  // ---------- Texto legible de la selección ----------
  const TYPE_TXT = { direct: "t_direct", tech: "t_tech", wb: "t_wb", di: "t_di", ditw: "t_ditw" };
  const OPTIC_TXT = { OP: "Opal", PR: "Confort", TE: "Tech", TA: "Tech Asym", IO: "Dir Opal / Ind Opal", IP: "Dir Confort / Ind Opal" };
  const K_TXT = { "30": "3000K", "35": "3500K", "40": "4000K", TW: "Tunable White", WB3: "3000K Wellbeing", WB4: "4000K Wellbeing", WBT: "Tunable White Wellbeing" };
  const K_COL = { "30": "#ffe2a6", "35": "#ffedc7", "40": "#fff7ea", TW: "linear-gradient(90deg,#ffd28a,#e9f1ff)", WB3: "#ffe2a6", WB4: "#fff7ea", WBT: "linear-gradient(90deg,#ffd28a,#e9f1ff)" };
  const FIN_TXT = { B: "black", W: "white", G: "grey" };
  const FIN_COL = { B: "#1c1c1c", W: "#f7f7f5", G: "#6f7173" };
  const FMT_TXT = { linear: "linear", corner: "corner", uformat: "uformat", square: "square", custom: "custom" };
  const INST_TXT = { RE: "recessed", SF: "surface", SU: "suspended" };
  const JOIN_TXT = { corner: "joinCorner", curve365: "joinCurve365", curve545: "joinCurve545" };
  function selectionText() {
    const s = S.sel;
    window.APP_TEXT = {
      inst: s.inst ? t(INST_TXT[s.inst]) : "", format: S.layout ? t(FMT_TXT[S.layout.format]) + " · " + S.layout.segments.map((x) => x.len).join(" + ") + " mm" : "",
      join: S.layout && LAY.joins(S.layout) ? t(JOIN_TXT[S.join]) : "—", fin: s.fin ? t(FIN_TXT[s.fin]) + (S.ral ? " · RAL " + S.ral : "") : "",
      type: s.type ? t(TYPE_TXT[s.type]) : "", flux: s.flux ? (s.flux === "MO" ? "2320 lm/m" : "4288 lm/m") : "",
      optic: s.optic ? OPTIC_TXT[s.optic] : "", k: s.k ? K_TXT[s.k] : "", eq: s.eq ? (s.eq === "D" ? "DALI-2" : "ON/OFF") : ""
    };
  }

  // ---------- Lógica ----------
  function recompute() {
    if (S.layout) S.bom = CAT.buildBOM({ segments: S.layout.segments, closed: S.layout.closed, joins: LAY.joins(S.layout), join: S.join }, S.sel, S.opts);
    else S.bom = null;
    selectionText();
  }
  const idx = (id) => STEPS.findIndex((s) => s.id === id);
  function stepDone(id) {
    const s = S.sel;
    switch (id) {
      case "install": return !!s.inst;
      case "format": return !!S.layout;
      case "dims": return !!S.layout;
      case "finish": return !!s.fin;
      case "modules": return !!(s.type && s.flux && s.optic);
      case "cct": return s.irc !== undefined && !!s.k;
      case "control": return !!s.eq;
      default: return true;
    }
  }
  function applySpecial(mode) {
    S.special = ["std", "min"].includes(mode) ? mode : "off";
    CAT.setSpecialMode(S.special);
    C.minRun = S.special === "off" ? 840 : 560;
    if (S.layout) S.layout.segments.forEach((sg, i) => { if (sg.len < C.minRun) LAY.setLen(S.layout, i, C.minRun); });
    CAT.normalize(S.sel);
  }
  function setSel(field, value) {
    S.sel[field] = value;
    const order = CAT.FIELDS;
    order.slice(order.indexOf(field) + 1).forEach((f) => { if (S.sel[f] !== undefined && !CAT.available(S.sel, f, S.sel[f])) delete S.sel[f]; });
    CAT.normalize(S.sel);
    if (S.sel.inst === "RE" && S.join !== "corner") S.join = "corner";
    update();
  }
  function goto(id) {
    const i = idx(id);
    if (i < 0 || i > S.maxStep) return;
    S.step = id; S.userView = null;
    update();
  }
  function next() {
    const i = idx(S.step);
    if (!stepDone(S.step) || i >= STEPS.length - 1) return;
    S.step = STEPS[i + 1].id; S.maxStep = Math.max(S.maxStep, i + 1); S.userView = null;
    update();
  }
  function prev() { const i = idx(S.step); if (i > 0) { S.step = STEPS[i - 1].id; S.userView = null; update(); } }

  const actions = {
    setLen(i, mm) { LAY.setLen(S.layout, i, mm); update(); },
    addSeg(atEnd, turn) { LAY.addSegment(S.layout, atEnd, turn); update(); },
    delSeg(atEnd) { LAY.removeSegment(S.layout, atEnd); update(); }
  };

  // ---------- Render general ----------
  function update() {
    recompute();
    renderSteps();
    renderPanel();
    const wanted = S.userView || (["install", "format", "dims"].includes(S.step) ? "2d" : "3d");
    setView(wanted, false);
    window.VIEW2D.render();
    if (S.view === "3d") window.VIEW3D.build();
    renderMsg();
    persist();
    popupAlerts();
  }

  function renderSteps() {
    const cur = idx(S.step);
    $("#steps").innerHTML = GROUPS.map(([g, k]) => {
      const items = STEPS.map((s, i) => ({ s, i })).filter((x) => x.s.g === g);
      const activeG = STEPS[cur].g === g;
      const doneInG = items.filter((x) => x.i <= Math.max(cur, 0) && x.i <= S.maxStep).length;
      const prog = activeG ? Math.round((items.filter((x) => x.i <= cur).length / items.length) * 100) : 0;
      return `<div class="step-group ${activeG ? "active" : ""}" style="--progress:${prog}%"><div class="step-group-title">${t(k)}</div><div class="step-items">${items.map(({ s, i }) => {
        const cls = i === cur ? "current" : i <= S.maxStep ? "done" : "";
        return `<button class="step ${cls}" data-step="${s.id}" ${i > S.maxStep ? "disabled" : ""}><span class="ico">${I[s.icon]}</span><span class="lbl">${t(s.k).replace(" ", "<br>")}</span></button>`;
      }).join("")}</div></div>`;
      void doneInG;
    }).join("");
  }

  function crumb() { const s = STEPS[idx(S.step)]; return `${t(GROUPS.find((g) => g[0] === s.g)[1])} | ${t(s.k)}`; }

  function card(pic, label, attrs, selected, disabled, sub) {
    return `<button class="card ${selected ? "sel" : ""}" ${attrs} ${disabled ? "disabled" : ""}>${pic}<span>${esc(label)}${sub ? `<br><span class="sub">${esc(sub)}</span>` : ""}</span></button>`;
  }
  function chip(label, attrs, selected, disabled, small) {
    return `<button class="chip ${selected ? "sel" : ""}" ${attrs} ${disabled ? "disabled" : ""}><span class="dot"></span>${esc(label)}${small ? ` <small>${esc(small)}</small>` : ""}</button>`;
  }
  function kpis() {
    if (!S.bom) return "";
    const b = S.bom.totals;
    return `<div class="kpis"><div class="kpi"><b>${b.pieces}</b><span>${t("totalLum")}</span></div><div class="kpi"><b>${(b.len / 1000).toFixed(2)} m</b><span>${t("totalLen")}</span></div><div class="kpi"><b>${b.w ? (b.est ? "≈ " : "") + b.w + " W" : "—"}</b><span>${t("totalW")}</span></div><div class="kpi"><b>${b.lm ? (b.est ? "≈ " : "") + b.lm.toLocaleString() + " lm" : "—"}</b><span>${t("totalLm")}</span></div></div>${b.est ? `<div class="sec-note">${t("estNote")}</div>` : ""}`;
  }
  // Avisos activos de la configuración. Cada uno tiene una clave estable para saber si el cliente ya lo ha aceptado.
  function activeAlerts() {
    if (!S.bom || !S.sel.type) return [];
    const out = [];
    const bad = S.bom.runs.map((r, i) => (!r.ok ? i + 1 : 0)).filter(Boolean);
    if (bad.length) out.push({ key: "run:" + bad.join(",") + ":" + S.bom.allowed.join("/"), kind: "alert", fix: true, html: `${t("invalidRun")} (${bad.map((n) => "#" + n).join(", ")}) · ${esc(S.bom.allowed.join(" / "))} mm` });
    if (S.layout && LAY.joins(S.layout) && S.sel.k && !S.bom.joinInfo) out.push({ key: "nojoin:" + S.join + ":" + S.sel.type + S.sel.optic + S.sel.k + S.sel.flux, kind: "alert", html: t("noCorner") });
    else if (S.bom.joinInfo && !S.bom.joinInfo.exact && S.sel.k) out.push({ key: "approx:" + S.bom.joinInfo.code, kind: "info", html: `${t("joinApprox")} <b>${esc(S.bom.joinInfo.code)}</b><br>· ${S.bom.joinInfo.why.map((w) => t("why_" + w)).join("<br>· ")}` });
    return out;
  }
  function warnings() {
    return activeAlerts().map((a) => `<div class="${a.kind}">${a.html}${a.fix ? `<br><button class="btn-link" data-act="autofix" style="margin-top:6px">${t("autofix")}</button>` : ""}</div>`).join("");
  }

  // Ventana emergente: hay que cerrarla con el botón, así queda constancia de que el cliente ha visto el aviso.
  const ackAlerts = new Set();
  function popupAlerts() {
    const act = activeAlerts();
    const keys = new Set(act.map((a) => a.key));
    [...ackAlerts].forEach((k) => { if (!keys.has(k)) ackAlerts.delete(k); }); // si el aviso desaparece y vuelve, se muestra otra vez
    const modal = document.getElementById("alertModal");
    if (modal && !modal.classList.contains("hidden")) return; // ya hay una abierta
    const pending = act.filter((a) => !ackAlerts.has(a.key));
    if (!pending.length || !modal) return;
    modal.querySelector(".alert-body").innerHTML = pending.map((a) => `<div class="alert-item ${a.kind}">${a.html}</div>`).join("");
    modal.querySelector("[data-alert-fix]").classList.toggle("hidden", !pending.some((a) => a.fix));
    modal._keys = pending.map((a) => a.key);
    modal.classList.remove("hidden");
    modal.querySelector("[data-alert-ok]").focus();
  }
  function closeAlert(fix) {
    const modal = document.getElementById("alertModal");
    (modal._keys || []).forEach((k) => ackAlerts.add(k));
    modal.classList.add("hidden");
    if (fix) autofix();
  }

  // Barra de referencia al estilo de la tabla de configuración del catálogo
  function codeBar() {
    const s = S.sel;
    const run = S.bom && S.bom.runs.find((r) => r.pieces && r.pieces.length);
    const mm = run ? run.pieces[0] : null;
    const special = run ? run.special[0] : false;
    const lenCode = mm ? String(mm / 10).padStart(3, "0") : "";
    const multi = S.bom && new Set(S.bom.runs.flatMap((r) => r.pieces || [])).size > 1;
    const segs = [
      s.type ? (s.type === "tech" ? "F42" : "F41") : "F4·",
      s.inst ? (s.inst === "SU" ? "SF" : s.inst) : "",
      lenCode, s.flux || "", s.optic || "", s.irc === undefined ? "" : s.irc || "∅", s.k || "", s.eq || "", s.fin || ""
    ];
    const head = t("cbHead");
    return `<div class="codebar-wrap"><div class="codebar-title"><b>${t("configTable")}</b><span>${t("cbSub")}</span></div>
      <div class="codebar-heads">${special ? "<span></span>" : ""}${head.map((x) => `<span>${x}</span>`).join("")}</div>
      <div class="codebar ${special ? "has-s" : ""}">${special ? '<span class="cb s">S</span>' : ""}${segs.map((v, i) => `<span class="cb ${v ? "" : "empty"}" ${i === 2 && multi ? `title="${t("multiLen")}"` : ""}>${esc(v || "·")}${i === 2 && multi ? "<sup>+</sup>" : ""}</span>`).join("")}</div>
      ${special ? `<div class="codebar-sub">(${mm} mm) · ${t("specialPiece")}</div>` : ""}</div>`;
  }
  function badges() {
    const l = S.bom && S.bom.lines.find((x) => x.group === "lum");
    const sp = l ? CAT.spec(l.code) : null;
    const ugr = S.sel.optic === "PR" || S.sel.optic === "IP" ? "<16" : S.sel.type === "tech" ? "<16" : "<19";
    const items = [["CE", ""], [sp && sp.ip ? sp.ip.replace("IP", "IP<br>") : "IP<br>43", ""], [t("classI"), "s"], ["850º", ""], [sp && sp.ik ? sp.ik.replace("IK", "IK<br>") : "IK<br>07", ""], ["UGR<br>" + ugr, "s"], ["PC<br><small>DIFFUSER</small>", "s"]];
    return `<div class="badges">${items.map(([x, c]) => `<span class="badge ${c}">${x}</span>`).join("")}</div>`;
  }

  function renderPanel() {
    $("#crumb").textContent = crumb();
    const s = S.sel;
    let h = "";
    switch (S.step) {
      case "install":
        h = `<div class="cards">${[["RE", "recessed"], ["SF", "surface"], ["SU", "suspended"]].map(([v, k]) => card(P[k], t(k), `data-set="inst" data-v="${v}"`, s.inst === v)).join("")}</div>`;
        break;
      case "format": {
        h = `<div class="cards">${["linear", "corner", "uformat", "square", "custom"].map((f) => card(P[f], t(f), `data-act="format" data-v="${f}"`, S.layout && S.layout.format === f)).join("")}</div>`;
        if (S.layout && LAY.joins(S.layout)) {
          h += `<div class="sec-title">${t("join")}</div><div class="cards">${["corner", "curve365", "curve545"].map((j) => card(P[JOIN_TXT[j]], t(JOIN_TXT[j]), `data-act="join" data-v="${j}"`, S.join === j, j !== "corner" && s.inst === "RE")).join("")}</div>`;
          if (s.inst === "RE") h += `<div class="sec-note">${t("noCurveInst")}</div>`;
        }
        break;
      }
      case "dims": {
        h = `<div class="info">${t("dimsHelp")}${S.layout && S.layout.format === "custom" ? "<br>" + t("customHelp") : ""}${S.layout && LAY.joins(S.layout) ? "<br>" + t("joinDims") : ""}</div>`;
        if (S.bom && S.bom.allowed && S.bom.allowed.length) h += `<div class="sec-title">${t("allowedLens")}</div><div class="len-list">${S.bom.allowed.map((mm) => `<span class="${S.bom.allowed.special && S.bom.allowed.special.has(mm) ? "sp" : ""}">${S.bom.allowed.special && S.bom.allowed.special.has(mm) ? "S " : ""}${mm}</span>`).join("")}<small>mm</small></div>`;
        h += S.layout.segments.map((sg, i) => {
          const run = S.bom && S.bom.runs[i];
          const pcs = run && run.pieces ? run.pieces.map((mm, k) => (run.special[k] ? "S" + mm : mm)).join(" + ") + " mm" : "—";
          return `<div class="opt-row"><div>${t("run")} ${i + 1}<div class="desc">${esc(pcs)}</div></div><div class="qty"><button data-act="dec" data-i="${i}">−</button><span><input data-act="len" data-i="${i}" type="number" step="${C.lengthStep}" min="${C.minRun}" value="${sg.len}" style="width:62px;border:0;text-align:center;font-size:11px"></span><button data-act="inc" data-i="${i}">+</button></div></div>`;
        }).join("");
        h += `<div class="sec-title" style="margin-top:14px">${t("special")}</div><div class="chips">${[["min", "specialMin"], ["std", "specialStd"], ["off", "specialOff"]].map(([v, k]) => chip(t(k), `data-act="special" data-v="${v}"`, S.special === v)).join("")}</div><div class="sec-note">${t("specialHelp")}</div>`;
        h += kpis() + warnings();
        break;
      }
      case "finish":
        h = `<div class="sec-title">${t("g_structure")}</div><div class="cards">${["B", "W", "G"].map((f) => card(`<div class="swatch" style="background:${FIN_COL[f]}"></div>`, t(FIN_TXT[f]), `data-set="fin" data-v="${f}"`, s.fin === f)).join("")}</div>
          <div class="sec-title">${t("requestRal")}</div><div class="opt-row"><span>${t("ralBtn")}</span><input data-act="ral" placeholder="RAL ____" value="${esc(S.ral)}" style="border:1px solid #ddd;padding:4px;width:110px;font-size:11px"></div><div class="sec-note">${t("ralNote")}</div>`;
        break;
      case "modules": {
        const types = ["direct", "tech", "wb", "di", "ditw"];
        const hasJ = S.layout && LAY.joins(S.layout) > 0;
        h = `<div class="sec-title">${t("type")}</div><div class="cards">${types.map((ty) => card(P["t_" + ty], t(TYPE_TXT[ty]), `data-set="type" data-v="${ty}"`, s.type === ty, !CAT.available(s, "type", ty), hasJ && ty === "tech" ? t(S.join === "corner" ? "noCornerShort" : "noCurveShort") : "")).join("")}</div>`;
        if (s.type) {
          const fl = CAT.optionsFor(s, "flux");
          h += `<div class="sec-title">${t("flux")}</div><div class="chips">${["MO", "HO"].map((v) => chip(v === "MO" ? "2320 lm/m" : "4288 lm/m", `data-set="flux" data-v="${v}"`, s.flux === v, !fl.has(v), t(v === "MO" ? "fluxStd" : "fluxHigh") + (CAT.onlySpecial(s, "flux", v) ? " · " + t("specialOnly") : ""))).join("")}</div>`;
        }
        if (s.flux) {
          const op = CAT.optionsFor(s, "optic");
          h += `<div class="sec-title">${t("optic")}</div><div class="chips">${["OP", "PR", "TE", "TA", "IO", "IP"].filter((v) => op.has(v)).map((v) => chip(OPTIC_TXT[v], `data-set="optic" data-v="${v}"`, s.optic === v, false, CAT.onlySpecial(s, "optic", v) ? t("specialOnly") : "")).join("")}</div>`;
          if (s.optic) h += `<div class="sec-note">${t("od_" + s.optic)}</div>`;
        }
        h += kpis() + warnings();
        break;
      }
      case "cct": {
        const ir = CAT.optionsFor(s, "irc");
        if (!(ir.size === 1 && ir.has(""))) h += `<div class="sec-title">${t("cri")}</div><div class="chips">${["8", "9"].map((v) => chip(t("cri") + (v === "8" ? " 80" : " 90"), `data-set="irc" data-v="${v}"`, s.irc === v, !ir.has(v))).join("")}</div>`;
        if (s.irc !== undefined) {
          const ks = CAT.optionsFor(s, "k");
          const hasJ = S.layout && LAY.joins(S.layout) > 0;
          h += `<div class="sec-title">${t("cct")}</div><div class="cards cards-4">${["30", "35", "40", "TW", "WB3", "WB4", "WBT"].filter((v) => ks.has(v)).map((v) => card(`<div class="swatch" style="background:${K_COL[v]}"></div>`, K_TXT[v], `data-set="k" data-v="${v}"`, s.k === v, false, hasJ && !CAT.joinCode(Object.assign({}, s, { k: v, eq: s.eq || "N" }), S.join) && !CAT.joinCode(Object.assign({}, s, { k: v, eq: "D" }), S.join) ? t(S.join === "corner" ? "noCornerShort" : "noCurveShort") : "")).join("")}</div>`;
        }
        h += kpis() + warnings();
        break;
      }
      case "control": {
        const eq = CAT.optionsFor(s, "eq");
        h = `<div class="cards">${[["N", "onoff"], ["D", "dali"]].map(([v, k]) => card(P[k], t(k), `data-set="eq" data-v="${v}"`, s.eq === v, !eq.has(v))).join("")}</div>` + kpis() + warnings();
        break;
      }
      case "options": {
        h = `<div class="sec-title">${t("accAuto")}</div>`;
        if (s.inst === "SU") h += `<div class="sec-title" style="margin-top:14px">${t("cable")}</div><div class="chips">${chip(t("cable1"), 'data-act="cable" data-v="1500"', S.opts.cable !== "3000")}${chip(t("cable4"), 'data-act="cable" data-v="3000"', S.opts.cable === "3000")}</div>`;
        h += `<div class="info">${t("accInfo")}</div>` + kpis() + warnings();
        break;
      }
      case "summary": h = summaryHTML(); break;
      case "downloads": h = downloadsHTML(); break;
      case "offer": h = offerHTML(); break;
    }
    if (["finish", "modules", "cct", "control", "dims", "options", "summary"].includes(S.step)) h = codeBar() + h;
    if (S.step === "summary") h = h.replace('<div class="kpis">', badges() + '<div class="kpis">');
    $("#panelBody").innerHTML = h;
    const i = idx(S.step);
    $("#btnPrev").disabled = i === 0;
    $("#btnNext").disabled = !stepDone(S.step) || i === STEPS.length - 1;
    $("#btnNext").classList.toggle("solid", stepDone(S.step) && i < STEPS.length - 1);
    $("#btnNext").style.visibility = S.step === "offer" ? "hidden" : "visible";
    document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    document.querySelectorAll("[data-i18n-tip]").forEach((el) => el.setAttribute("data-tip", t(el.dataset.i18nTip)));
    document.querySelectorAll("[data-i18n-title]").forEach((el) => el.setAttribute("title", t(el.dataset.i18nTitle)));
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
    document.title = t("docTitle");
    document.querySelectorAll(".lang-sw [data-lang]").forEach((b) => b.classList.toggle("on", b.dataset.lang === window.I18N.lang));
  }

  function bomTable(group, title, dl) {
    const rows = S.bom.lines.filter((l) => l.group === group);
    const cols = dl ? DL_COLS : [];
    const head = `<tr><th>${t("ref")}</th><th>${t("descr")}</th><th class="n">${t("units")}</th>${cols.map((c) => `<th class="c">${c[1]}<br><input type="checkbox" data-col="${c[0]}" data-g="${group}"></th>`).join("")}</tr>`;
    const body = rows.length ? rows.map((l) => {
      const links = l.code !== "—" ? CAT.downloads(l.code) : {};
      return `<tr${l.special ? ' class="is-special"' : ""}><td>${esc(l.code)}</td><td>${esc(l.desc)}${l.exists || l.code === "—" ? "" : ' <span style="color:#d9534f">*</span>'}</td><td class="n">${l.qty}</td>${cols.map((c) => {
        const u = links[c[0]] && links[c[0]][0];
        return `<td class="c">${u ? `<input type="checkbox" data-url="${esc(u)}" data-col="${c[0]}" data-g="${group}"> <a class="dl" href="${esc(u)}" target="_blank" rel="noopener" title="${esc(u.split("/").pop())}">${I.dl}</a>` : ""}</td>`;
      }).join("")}</tr>`;
    }).join("") : `<tr><td colspan="${3 + cols.length}" style="color:#999">—</td></tr>`;
    return `<table class="bom"><caption>${title}</caption>${head}${body}</table>`;
  }
  const DL_COLS = [["TECH", "Tech"], ["INS", "Inst"], ["CAD", "DWG"], ["IES", "IES"], ["ELU", "LDT"], ["BIM", "BIM"]];

  function summaryHTML() {
    return `<div class="res-head"><span></span><div class="export-icons"><button data-act="xlsx" title="${t("xlsx")}">${I.excel}</button><button data-act="pdf" title="${t("pdf")}">${I.pdfI}</button><button data-act="dxf" title="${t("dxf")}">${I.dxfI}</button></div></div>` +
      warnings() + kpis() + bomTable("lum", t("luminaires")) + (S.bom.lines.some((l) => l.group === "join") ? bomTable("join", t("corners")) : "") + bomTable("acc", t("accessories")) +
      (S.bom.lines.some((l) => l.special) ? `<div class="special-legend">${t("specialLegend")}</div>` : "") +
      (S.bom.lines.some((l) => !l.exists && l.code !== "—") ? `<div class="sec-note">${t("notFound")}</div>` : "");
  }
  function downloadsHTML() {
    const P2 = C.familyPacks;
    return `<div class="info">${t("dlHelp")}</div>
      <div class="dl-actions"><button class="pill solid" data-act="opensel">${t("openSel")}</button>
      <button class="pill" data-act="dxf">${t("dxf")}</button><button class="pill" data-act="pdf">${t("pdf")}</button><button class="pill" data-act="xlsx">${t("xlsx")}</button></div>` +
      bomTable("lum", t("luminaires"), true) + (S.bom.lines.some((l) => l.group === "join") ? bomTable("join", t("corners"), true) : "") + bomTable("acc", t("accessories"), true) +
      (S.bom.lines.some((l) => l.special) ? `<div class="special-legend">${t("specialLegend")}</div>` : "") +
      `<div class="sec-title">${t("packAll")}</div><div class="dl-actions">${Object.entries(P2).map(([k, u]) => `<a class="pill" href="${C.filesBase + u}" target="_blank" rel="noopener">${({ TECH: t("packTech"), INS: t("packIns"), CAD: "DWG", IES: "IES", ELU: "LDT", BIM: "BIM" })[k]}</a>`).join("")}</div>`;
  }
  function offerHTML() {
    if (S.offerSent) {
      const k = S.offerStatus === "sent" ? "offerOk" : S.offerStatus === "failed" ? "offerFail" : "offerOkNoMail";
      return `<div class="form-ok ${S.offerStatus === "failed" ? "fail" : ""}">${t(k).replace("{email}", esc(C.offerEmail))}</div>`;
    }
    const c = S.contact;
    const f = (k, req = true, type = "text") => `<input name="${k}" type="${type}" placeholder="${t(k)}${req ? "*" : ""}" ${req ? "required" : ""} value="${esc(c[k] || "")}">`;
    return `<form class="form" id="offerForm" novalidate>
      <div class="full">${f("project")}</div>
      <div class="form-sep">${t("contact").toUpperCase()}</div>
      ${f("name")}<select name="country" required><option value="">${t("country")}*</option>${t("countries").map((x) => `<option ${c.country === x ? "selected" : ""}>${x}</option>`).join("")}</select>
      ${f("surname")}${f("province")}
      ${f("company")}${f("city")}
      <select name="profession" required><option value="">${t("profession")}*</option>${t("profs").map((x) => `<option ${c.profession === x ? "selected" : ""}>${x}</option>`).join("")}</select>${f("phone", true, "tel")}
      ${f("address", false)}${f("email", true, "email")}
      ${f("zip", false)}<span></span>
      <textarea class="full" name="message">${esc(c.message || t("message"))}</textarea>
      <label class="privacy"><input type="checkbox" name="privacy" required> ${t("privacy1")} <a href="${C.privacyUrl}" target="_blank" rel="noopener">${t("privacy2")}</a></label>
      <button class="pill solid submit" type="submit">${t("sendOffer")}</button>
    </form>`;
  }

  function renderMsg() {
    const m = $("#viewerMsg");
    const bad = S.bom && S.sel.type && S.bom.runs.some((r) => !r.ok);
    m.classList.toggle("hidden", !bad);
    if (bad) m.textContent = t("invalidRun");
  }

  // ---------- Vistas ----------
  function setView(v, user) {
    if (user) S.userView = v;
    S.view = v;
    document.body.classList.toggle("is3d", v === "3d");
    $("#view2d").classList.toggle("hidden", v !== "2d");
    $("#view3d").classList.toggle("hidden", v !== "3d");
    $("#toolRotate").classList.toggle("hidden", v !== "2d");
    document.querySelectorAll(".tool-2d3d b").forEach((b) => b.classList.toggle("on", b.dataset.k === v));
    if (v === "3d") window.VIEW3D.show();
  }

  // ---------- Eventos ----------
  function bind() {
    $("#steps").addEventListener("click", (e) => { const b = e.target.closest("[data-step]"); if (b && !b.disabled) goto(b.dataset.step); });
    $("#btnNext").addEventListener("click", next);
    $("#btnPrev").addEventListener("click", prev);
    $("#panelBody").addEventListener("click", onPanelClick);
    $("#panelBody").addEventListener("change", onPanelChange);
    $("#panelBody").addEventListener("submit", onSubmit);
    $("#tool2d3d").addEventListener("click", () => { setView(S.view === "2d" ? "3d" : "2d", true); if (S.view === "2d") window.VIEW2D.render(); else window.VIEW3D.build(); });
    $("#toolRotate").addEventListener("click", () => { if (S.layout) { LAY.rotate(S.layout); update(); } });
    $("#toolCenter").addEventListener("click", fitView);
    $("#btFit").addEventListener("click", fitView);
    $("#btMeasures").addEventListener("click", () => { S.showMeasures = !S.showMeasures; $("#btMeasures").classList.toggle("on", S.showMeasures); window.VIEW2D.render(); });
    $("#btLight").addEventListener("click", () => $("#btLight").classList.toggle("on", window.VIEW3D.toggleLight()));
    $("#btMax").addEventListener("click", () => { const el = $("#stage"); if (!document.fullscreenElement) el.requestFullscreen && el.requestFullscreen(); else document.exitFullscreen(); });
    document.addEventListener("fullscreenchange", () => setTimeout(() => { window.VIEW3D.resize(); window.VIEW2D.render(); }, 100));
    $("#btPhoto").addEventListener("click", () => window.EXPORTS.photo(S.view === "3d"));
    $("#btLang").addEventListener("click", () => { $("#langModal").classList.remove("hidden"); markLang(); });
    document.querySelector(".lang-sw").addEventListener("click", (e) => {
      const b = e.target.closest("[data-lang]"); if (b) { window.I18N.set(b.dataset.lang); document.documentElement.lang = b.dataset.lang; update(); }
    });
    $("#alertModal").addEventListener("click", (e) => {
      if (e.target.closest("[data-alert-ok]") || e.target.closest(".modal-x")) closeAlert(false);
      else if (e.target.closest("[data-alert-fix]")) closeAlert(true);
    });
    $("#langModal").addEventListener("click", (e) => {
      if (e.target.closest(".modal-x") || e.target === $("#langModal")) $("#langModal").classList.add("hidden");
      const b = e.target.closest("[data-lang]"); if (b) { window.I18N.set(b.dataset.lang); document.documentElement.lang = b.dataset.lang; $("#langModal").classList.add("hidden"); update(); }
    });
  }
  function markLang() { document.querySelectorAll("[data-lang]").forEach((b) => b.classList.toggle("on", b.dataset.lang === window.I18N.lang)); }
  function fitView() { if (S.view === "3d") window.VIEW3D.fit(); else window.VIEW2D.fit(); }

  function onPanelClick(e) {
    const b = e.target.closest("button, [data-act]");
    if (!b || b.disabled) return;
    if (b.dataset.set) {
      const f = b.dataset.set, v = b.dataset.v;
      if (f === "inst") { const keepFin = S.sel.fin; S.sel = { inst: v }; if (keepFin) S.sel.fin = keepFin; CAT.normalize(S.sel); if (v === "RE") S.join = "corner"; update(); return; }
      setSel(f, v); return;
    }
    const act = b.dataset.act;
    if (!act) return;
    if (act === "format") { S.layout = LAY.create(b.dataset.v); update(); }
    else if (act === "join") { S.join = b.dataset.v; update(); }
    else if (act === "inc" || act === "dec") { const i = +b.dataset.i; actions.setLen(i, S.layout.segments[i].len + (act === "inc" ? 1 : -1) * C.lengthStep); }
    else if (act === "qty") { const k = b.dataset.k; S.opts[k] = Math.max(0, S.opts[k] + +b.dataset.d); update(); }
    else if (act === "cable") { S.opts.cable = b.dataset.v; update(); }
    else if (act === "special") { applySpecial(b.dataset.v); update(); }
    else if (act === "autofix") { autofix(); }
    else if (act === "xlsx") window.EXPORTS.excel(S);
    else if (act === "pdf") window.EXPORTS.pdf(S, null);
    else if (act === "dxf") window.EXPORTS.dxf(S);
    else if (act === "opensel") {
      const urls = [...document.querySelectorAll("#panelBody input[data-url]:checked")].map((x) => x.dataset.url);
      [...new Set(urls)].forEach((u, k) => setTimeout(() => window.open(u, "_blank", "noopener"), k * 350));
    }
  }
  function onPanelChange(e) {
    const el = e.target;
    if (el.dataset.act === "len") { actions.setLen(+el.dataset.i, +el.value); return; }
    if (el.dataset.act === "ral") { S.ral = el.value.trim(); selectionText(); persist(); return; }
    if (el.type === "checkbox" && el.dataset.col && !el.dataset.url) {
      document.querySelectorAll(`#panelBody input[data-url][data-col="${el.dataset.col}"][data-g="${el.dataset.g}"]`).forEach((x) => (x.checked = el.checked));
    }
    if (el.form && el.form.id === "offerForm") { S.contact[el.name] = el.type === "checkbox" ? el.checked : el.value; }
  }
  function autofix() {
    const allowed = S.bom.allowed;
    S.layout.segments.forEach((sg, i) => {
      if (CAT.split(sg.len, allowed)) return;
      for (let d = 1; d < 40; d++) {
        for (const sgn of [1, -1]) {
          const mm = sg.len + sgn * d * C.lengthStep;
          if (mm >= C.minRun && CAT.split(mm, allowed)) { LAY.setLen(S.layout, i, mm); return; }
        }
      }
    });
    update();
  }
  // Envía la solicitud a LAMP (FormSubmit) con el PDF adjunto. Devuelve true si se ha enviado.
  async function sendOffer(data, pdfInfo) {
    const fd = new FormData();
    const lines = S.bom.lines.map((l) => `${l.qty} x ${l.code} - ${l.desc}`).join("\n");
    // Etiquetas fijas en castellano: el correo lo lee personal de LAMP, sea cual sea el idioma del cliente
    const fields = {
      _subject: `Solicitud de oferta FIL 45 - ${data.project}`, _template: "table", _captcha: "false",
      "Proyecto": data.project, "Nombre": `${data.name} ${data.surname}`, "Empresa": data.company, "Profesión": data.profession,
      "Teléfono": data.phone, email: data.email, "Dirección": [data.address, data.zip, data.city, data.province, data.country].filter(Boolean).join(", "),
      "Mensaje": data.message, "Idioma del cliente": window.I18N.lang.toUpperCase(),
      "Resumen": `Longitud total: ${S.bom.totals.len} mm · Luminarias: ${S.bom.totals.pieces} · Potencia: ${S.bom.totals.w} W · Flujo: ${S.bom.totals.lm} lm`,
      "Referencias": lines, "Enlace a la configuración": shareLink()
    };
    Object.entries(fields).forEach(([k, v]) => fd.append(k, v == null ? "" : v));
    const w3 = !!C.offerAccessKey;
    if (w3) { // Web3Forms: otros nombres para asunto, remitente y clave
      fd.delete("_subject"); fd.delete("_template"); fd.delete("_captcha");
      fd.append("subject", fields._subject); fd.append("from_name", `${data.name} ${data.surname}`); fd.append("access_key", C.offerAccessKey);
    }
    const url = w3 ? "https://api.web3forms.com/submit" : C.offerEndpoint + encodeURIComponent(C.offerEmail);
    const post = async (withPdf, ms) => {
      const f2 = new FormData(); for (const [k, v] of fd.entries()) f2.append(k, v);
      if (withPdf && pdfInfo && pdfInfo.blob) f2.append("attachment", pdfInfo.blob, pdfInfo.name);
      const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), ms); // nunca se queda colgado
      try {
        const r = await fetch(url, { method: "POST", headers: { Accept: "application/json" }, body: f2, signal: ctl.signal });
        const j = await r.json().catch(() => ({}));
        return r.ok && (j.success === true || j.success === "true");
      } finally { clearTimeout(timer); }
    };
    // Web3Forms (plan gratuito) no admite adjuntos: se envía directamente sin PDF
    if (!w3) { try { if (await post(true, 15000)) return true; } catch (e) { /* reintento sin adjunto */ } }
    try { return await post(false, 12000); } catch (e) { return false; }
  }
  async function onSubmit(e) {
    e.preventDefault();
    const f = e.target;
    [...f.elements].forEach((x) => x.classList && x.classList.add("touched"));
    if (!f.checkValidity()) { f.reportValidity(); return; }
    if (S.sending) return;
    const data = Object.fromEntries(new FormData(f).entries());
    S.contact = data;
    const btn = f.querySelector(".submit"); if (btn) { btn.disabled = true; btn.textContent = t("offerSending"); }
    S.sending = true;
    const info = await window.EXPORTS.pdf(S, data, { returnBlob: true });
    S.offerStatus = "local";
    if (C.offerEmail) {
      const ok = await sendOffer(data, info && info.blob ? info : null);
      S.offerStatus = ok ? "sent" : "failed";
      if (!ok) { // plan B: abrir el correo del cliente con el resumen
        const lines = S.bom.lines.map((l) => `${l.qty} x ${l.code} - ${l.desc}`).join("\n");
        const body = `${data.message}\n\n${t("project")}: ${data.project}\n${data.name} ${data.surname} · ${data.company} · ${data.profession}\n${data.phone} · ${data.email}\n${[data.address, data.zip, data.city, data.province, data.country].filter(Boolean).join(", ")}\n\n${lines}\n\n${shareLink()}`;
        location.href = `mailto:${C.offerEmail}?subject=${encodeURIComponent(t("mailSubject") + " - " + data.project)}&body=${encodeURIComponent(body)}`;
      }
    }
    S.sending = false;
    S.offerSent = true;
    renderPanel();
  }

  // ---------- Arranque ----------
  function start() {
    // iconos de herramientas
    $("#toolRotate").innerHTML = I.rotate; $("#toolCenter").innerHTML = I.center;
    $("#tool2d3d").insertAdjacentHTML("afterbegin", I.cube.replace("<svg", '<svg style="width:22px;height:22px;stroke:#9a9a9a;fill:none"'));
    $("#btLang").innerHTML = I.globe; $("#btFit").innerHTML = I.center; $("#btMeasures").innerHTML = I.ruler; $("#btLight").innerHTML = I.bulb; $("#btMax").innerHTML = I.max; $("#btPhoto").innerHTML = I.camera;
    $("#btMeasures").classList.add("on"); $("#btLight").classList.add("on");
    document.documentElement.lang = window.I18N.lang;
    const fromHash = location.hash.startsWith("#c=") && restore(location.hash.slice(3));
    if (!fromHash) { try { const s = localStorage.getItem("fil45.state"); if (s) restore(s); } catch (e) {} }
    applySpecial(S.special);
    const ctx = () => Object.assign(S, { actions });
    window.VIEW2D.init($("#view2d"), ctx);
    window.VIEW3D.init($("#view3d"), ctx);
    bind();
    update();
    window.FIL45_APP = { state: S, shareLink, reset() { try { localStorage.removeItem("fil45.state"); } catch (e) {} location.hash = ""; location.reload(); } };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
