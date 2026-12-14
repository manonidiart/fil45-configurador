/* Catálogo Fil 45: interpreta las referencias de LAMP, calcula opciones disponibles
   y genera la lista de materiales a partir del trazado. Datos en js/data.js. */
(function () {
  const D = window.FIL45_DATA;
  const C = window.FIL45_CONFIG;
  const RE_LIGHT = /^(F4[12])(SF|RE)(056|084|112|140|168|196|224|252|280|CR|CC3|CC5)(MO|HO)(OP|PR|TE|TA|IO|IP)(8|9)?(30|35|40|TW|WB3|WB4|WBT)(N|D)(B|W|G)$/;
  const LEN_MM = { "056": 560, "084": 840, "112": 1120, "140": 1400, "168": 1680, "196": 1960, "224": 2240, "252": 2520, "280": 2800 };
  const MM_LEN = Object.fromEntries(Object.entries(LEN_MM).map(([k, v]) => [v, k]));

  function parse(code) {
    const m = code.match(RE_LIGHT);
    if (!m) return null;
    const p = { code, prefix: m[1], inst: m[2], len: m[3], flux: m[4], optic: m[5], irc: m[6] || "", k: m[7], eq: m[8], fin: m[9] };
    p.type = typeOf(p);
    p.mm = LEN_MM[p.len] || null;
    return p;
  }
  function typeOf(p) {
    if (p.len === "CR") return "corner";
    if (p.len === "CC3" || p.len === "CC5") return "curve";
    if (p.prefix === "F42") return "tech";
    if (p.optic === "IP" && p.k === "WBT") return "ditw";
    if (p.optic === "IO" || p.optic === "IP") return "di";
    if (/^WB/.test(p.k)) return "wb";
    return "direct";
  }

  const ALL = D.codes.map(parse).filter(Boolean);
  const LIGHTS = ALL.filter((p) => p.mm);
  const JOINS = ALL.filter((p) => !p.mm);
  const CODESET = new Set(D.codes);
  const NOTWEB = new Set(D.notWeb || []); // referencias del catálogo sin ficheros publicados en lamp.es

  // ---- Medidas especiales (bajo pedido), según la tabla de LAMP (data.special) ----
  // Cada fila: [mm, instalación, equipo, flujo, óptica]. Se combinan con las temperaturas de la óptica.
  const SPECIAL_K = { OP: ["830", "840"], PR: ["830", "840", "930", "935", "940"] };
  const SPECIALS = [];
  (D.special || []).forEach(([mm, inst, eq, flux, optic]) => {
    const lc = String(mm / 10).padStart(3, "0");
    (SPECIAL_K[optic] || []).forEach((ik) => ["B", "W", "G"].forEach((fin) => {
      const code = `F41${inst}${lc}${flux}${optic}${ik}${eq}${fin}`;
      if (CODESET.has(code)) return;
      const p = parse(code);
      if (p) { p.special = true; SPECIALS.push(p); }
    }));
  });
  const SPECIALSET = new Set(SPECIALS.map((p) => p.code));
  let specialMode = "min"; // min (menos piezas, por defecto) | std (priorizar estándar) | off
  function setSpecialMode(m) { specialMode = ["std", "min"].includes(m) ? m : "off"; }
  const pool = () => (specialMode === "off" ? LIGHTS : LIGHTS.concat(SPECIALS));
  const isSpecial = (code) => SPECIALSET.has(baseCode(code));
  /** Quita la "S" inicial y la longitud entre paréntesis de una referencia especial. */
  function baseCode(code) { return String(code).replace(/^S(?=F4)/, "").replace(/\s*\(.*\)\s*$/, ""); }
  function specialRef(code, mm) { return `S${code} (${mm} mm)`; }

  // Orden de campos (como los pasos del configurador)
  const FIELDS = ["inst", "fin", "type", "flux", "optic", "irc", "k", "eq"];

  function matches(p, sel, fields) {
    for (const f of fields) {
      const v = sel[f];
      if (v === undefined || v === null || v === "") continue;
      if (f === "inst") { if (p.inst !== (v === "SU" ? "SF" : v)) return false; continue; }
      if (p[f] !== v) return false;
    }
    return true;
  }

  /** ¿Existe alguna luminaria lineal con los campos anteriores a `field` + field=value? */
  function available(sel, field, value) {
    const idx = FIELDS.indexOf(field);
    const prev = FIELDS.slice(0, idx);
    const s = Object.assign({}, sel, { [field]: value });
    return pool().some((p) => matches(p, s, prev.concat(field)));
  }
  /** La opción solo existe como medida especial (no hay ninguna estándar compatible). */
  function onlySpecial(sel, field, value) {
    if (specialMode === "off") return false;
    const prev = FIELDS.slice(0, FIELDS.indexOf(field));
    const s = Object.assign({}, sel, { [field]: value });
    return !LIGHTS.some((p) => matches(p, s, prev.concat(field))) && SPECIALS.some((p) => matches(p, s, prev.concat(field)));
  }
  function optionsFor(sel, field) {
    const idx = FIELDS.indexOf(field);
    const prev = FIELDS.slice(0, idx);
    const vals = new Set();
    pool().forEach((p) => { if (matches(p, sel, prev)) vals.add(p[field]); });
    return vals;
  }
  /** Tras cambiar un campo, borra los posteriores que ya no sean compatibles. */
  function normalize(sel) {
    for (let i = 0; i < FIELDS.length; i++) {
      const f = FIELDS[i];
      if (sel[f] === undefined || sel[f] === null) continue;
      if (f === "inst") continue;
      if (!available(sel, f, sel[f])) {
        for (let j = i; j < FIELDS.length; j++) delete sel[FIELDS[j]];
        // Para la IRC vacía (Wellbeing) se acepta "" como valor válido
        break;
      }
    }
    // Campos de un único valor posible: se autoseleccionan (p. ej. IRC en Wellbeing, flujo en Tech)
    for (const f of FIELDS) {
      if (sel[f] !== undefined && sel[f] !== null) continue;
      const prevOk = FIELDS.slice(0, FIELDS.indexOf(f)).every((g) => sel[g] !== undefined && sel[g] !== null);
      if (!prevOk) break;
      const o = optionsFor(sel, f);
      if (o.size === 1) sel[f] = [...o][0]; else break;
    }
    return sel;
  }
  function complete(sel) { return FIELDS.every((f) => sel[f] !== undefined && sel[f] !== null); }

  /** Longitudes (mm) disponibles para la selección actual. `.special` = longitudes que solo existen como especial. */
  function allowedLengths(sel) {
    const std = new Set(), all = new Set();
    LIGHTS.forEach((p) => { if (matches(p, sel, FIELDS)) { std.add(p.mm); all.add(p.mm); } });
    if (specialMode !== "off") SPECIALS.forEach((p) => { if (matches(p, sel, FIELDS)) all.add(p.mm); });
    const out = [...all].sort((a, b) => a - b);
    out.special = new Set(out.filter((mm) => !std.has(mm)));
    return out;
  }

  /** Reparte un tramo en el mínimo número de luminarias estándar (lo más uniformes posible). */
  function split(lenMM, allowed) {
    const step = C.lengthStep;
    if (!allowed.length || lenMM % step) return null;
    const N = lenMM / step;
    const sp = allowed.special || new Set();
    const units = allowed.map((a) => a / step);
    const nSp = (a) => a.filter((u) => sp.has(u * step)).length;
    // Criterio: "std" = mínimo de especiales y luego de piezas; "min"/"off" = mínimo de piezas y luego de especiales
    const better = (a, b) => {
      const ka = specialMode === "std" ? [nSp(a), a.length] : [a.length, nSp(a)];
      const kb = specialMode === "std" ? [nSp(b), b.length] : [b.length, nSp(b)];
      if (ka[0] !== kb[0]) return ka[0] < kb[0];
      if (ka[1] !== kb[1]) return ka[1] < kb[1];
      return spread(a) < spread(b);
    };
    const best = new Array(N + 1).fill(null);
    best[0] = [];
    for (let n = 1; n <= N; n++) {
      for (const u of units) {
        if (u > n || !best[n - u]) continue;
        const cand = best[n - u].concat(u);
        if (!best[n] || better(cand, best[n])) best[n] = cand;
      }
    }
    if (!best[N]) return null;
    return best[N].map((u) => u * step).sort((a, b) => b - a);
  }
  function spread(a) { return Math.max(...a) - Math.min(...a); }

  function lightCode(sel, len) {
    const p = sel.type === "tech" ? "F42" : "F41";
    const inst = sel.inst === "SU" ? "SF" : sel.inst;
    const v = (x) => (x === undefined ? "·" : x);
    return `${p}${v(inst)}${len}${v(sel.flux)}${v(sel.optic)}${sel.irc || ""}${v(sel.k)}${v(sel.eq)}${v(sel.fin)}`;
  }

  /** Referencia mostrada de una luminaria de la selección (con "S" y longitud si es medida especial). */
  function pieceRef(sel, mm) {
    const c = lightCode(sel, MM_LEN[mm]);
    return SPECIALSET.has(c) ? specialRef(c, mm) : c;
  }

  /** Código de la pieza de unión (corner o curva) compatible con la selección, si existe. */
  /**
   * Pieza de unión según la tabla CORNER - CURVE del catálogo:
   *  CR: SF/RE · MO · OP/PR · IRC 80 · 3000/4000K · N/D · B/W/G
   *  CC3/CC5: solo SF · MO · OP/PR · IRC 80 (B/W/G) o IRC 90 (B/W) · 3000/4000K · N/D
   * Devuelve {code, exact, why[]}: why indica en qué difiere de las luminarias.
   */
  function joinCode(sel, join) {
    if (!sel.type || sel.type === "tech") return null;
    const inst = sel.inst === "SU" ? "SF" : sel.inst;
    const len = join === "corner" ? "CR" : join === "curve365" ? "CC3" : "CC5";
    if (len !== "CR" && inst !== "SF") return null;
    const optic = { IO: "OP", IP: "PR" }[sel.optic] || sel.optic;
    if (optic !== "OP" && optic !== "PR") return null;
    const k = { WB3: "30", WB4: "40" }[sel.k] || sel.k;
    if (k !== "30" && k !== "40") return null;
    const why = [];
    if (sel.flux === "HO") why.push("flux");
    if (optic !== sel.optic) why.push("di");
    if (k !== sel.k) why.push("wb");
    const want = sel.irc || "8";
    for (const irc of [want, want === "8" ? "9" : "8"]) {
      const c = `F41${inst}${len}MO${optic}${irc}${k}${sel.eq || "N"}${sel.fin || "W"}`;
      if (CODESET.has(c)) return { code: c, exact: !why.length && irc === want, why: irc === want ? why : why.concat("irc") };
    }
    return null;
  }

  function spec(code) {
    code = baseCode(code);
    const base = code.replace(/[BWG]$/, "W");
    const s = D.specs[code] || D.specs[base];
    if (s) return s;
    return SPECIALSET.has(code) ? estimateSpecial(code) : null;
  }
  const _estCache = {};
  /** Flujo y potencia de una medida especial: proporcional a la longitud a partir de las estándar equivalentes. */
  function estimateSpecial(code) {
    if (_estCache[code]) return _estCache[code];
    const p = parse(code);
    const perMM = (q) => {
      const c = Object.entries(D.specs).map(([k, v]) => [parse(k), v]).filter(([x, v]) => x && x.mm && !x.special && v.lm && q(x));
      if (!c.length) return null;
      return { lm: c.reduce((a, [x, v]) => a + v.lm / x.mm, 0) / c.length, w: c.reduce((a, [x, v]) => a + (v.w || 0) / x.mm, 0) / c.length, ref: c[0][1] };
    };
    const same = (x, o) => x.prefix === "F41" && x.flux === o.flux && x.optic === o.optic && x.irc === o.irc && x.k === o.k;
    let r = perMM((x) => same(x, p));
    if (!r) {
      // p. ej. HO Confort: HO Opal x (Confort/Opal en MO)
      const ho = perMM((x) => same(x, { flux: p.flux, optic: "OP", irc: "8", k: p.k.replace(/^5$/, "0") }) || same(x, { flux: p.flux, optic: "OP", irc: "8", k: "30" }));
      const a = perMM((x) => same(x, { flux: "MO", optic: p.optic, irc: p.irc, k: p.k }));
      const b = perMM((x) => same(x, { flux: "MO", optic: "OP", irc: "8", k: p.k === "35" ? "30" : p.k }));
      if (ho && a && b) r = { lm: ho.lm * (a.lm / b.lm), w: ho.w * (a.w / b.w), ref: a.ref };
    }
    const out = r ? { lm: Math.round(r.lm * p.mm), w: Math.round(r.w * p.mm * 10) / 10, ang: r.ref.ang, ip: r.ref.ip, ik: r.ref.ik, est: true } : null;
    _estCache[code] = out;
    return out;
  }
  const FIN_TXT = { B: "BK.", W: "WH.", G: "GR." };
  // Descripción de los accesorios en el idioma activo
  const FINC = { B: "BK", W: "WH", G: "GR" };
  const ACC_I18N = [
    [/^F42JO$/, { es: "FIL45 FIJACIONES UNIÓN SU/RE (2 UNID.)", en: "FIL45 JOINING FIXINGS SU/RE (2 PCS)", fr: "FIL45 FIXATIONS DE JONCTION SU/RE (2 PCS)" }],
    [/^F4FX15G$/, { es: "FIL45 UNIÓN SOPORTE CORTO TECHO (2 UNID.)", en: "FIL45 SHORT CEILING BRACKET JOINT (2 PCS)", fr: "FIL45 JONCTION SUPPORT COURT PLAFOND (2 PCS)" }],
    [/^F42SUEC([BWG])$/, { es: "FIL45 TAPA FINAL SUPERFICIE/SUSPENSIÓN $F", en: "FIL45 SURFACE/SUSPENDED END COVER $F", fr: "FIL45 EMBOUT SAILLIE/SUSPENSION $F" }],
    [/^F4REEC([BWG])$/, { es: "FIL45 TAPA FINAL EMPOTRADO $F", en: "FIL45 RECESSED END COVER $F", fr: "FIL45 EMBOUT ENCASTRÉ $F" }],
    [/^F4SFCCEC([BWG])$/, { es: "FIL45 CURVE TAPA FINAL $F", en: "FIL45 CURVE END COVER $F", fr: "FIL45 CURVE EMBOUT $F" }],
    [/^F42SUWIDE(\d+)G$/, { es: "FIL45 CABLE DE ACERO REGULABLE $1 mm", en: "FIL45 ADJUSTABLE STEEL CABLE $1 mm", fr: "FIL45 CÂBLE ACIER RÉGLABLE $1 mm" }],
    [/^F42SUCCWIDE(\d+)G$/, { es: "FIL45 CURVE CABLE DE ACERO $1 mm", en: "FIL45 CURVE STEEL CABLE $1 mm", fr: "FIL45 CURVE CÂBLE ACIER $1 mm" }],
    [/^F42SUCAEMF(\d+)([ND])([BWG])$/, { es: "FIL45 CONEXIÓN ELECTROMECÁNICA $1 mm $E $F", en: "FIL45 ELECTROMECHANICAL CONNECTION $1 mm $E $F", fr: "FIL45 CONNEXION ÉLECTROMÉCANIQUE $1 mm $E $F" }]
  ];
  function accText(code) {
    const lang = (window.I18N && window.I18N.lang) || "es";
    for (const [re, txt] of ACC_I18N) {
      const m = code.match(re);
      if (!m) continue;
      const fin = m.slice(1).find((x) => FINC[x] && x.length === 1);
      const eq = m.slice(1).find((x) => x === "N" || x === "D");
      return (txt[lang] || txt.es).replace("$1", m[1]).replace("$E", eq === "D" ? "DALI" : "ON/OFF").replace("$F", fin ? FINC[fin] + "." : "");
    }
    return null;
  }
  function describe(code) {
    if (isSpecial(code)) {
      const p = parse(baseCode(code));
      const opt = { OP: "OPAL", PR: "OP COMF" }[p.optic] || p.optic;
      return `FIL45 ${p.inst === "SF" ? "SUR" : "REC"} ${p.mm} ${p.flux === "HO" ? "HO " : ""}${opt} ${p.irc}${p.k} ${p.eq === "D" ? "DALI " : ""}${FIN_TXT[p.fin]} · ${window.t ? window.t("specialDesc") : "MEDIDA ESPECIAL"}`;
    }
    code = baseCode(code);
    if (D.names && D.names[code]) return D.names[code];
    const acc = accText(code);
    if (acc) return acc;
    if (D.accessories && typeof D.accessories[code] === "string") return D.accessories[code];
    const sp = spec(code);
    if (sp && sp.name) {
      const fin = code.slice(-1);
      return sp.name.replace(/\b(WH|BK|GR)\.?$/, FIN_TXT[fin] || "$1");
    }
    const p = parse(code);
    if (!p) return code;
    const inst = p.inst === "SF" ? "SUR" : "REC";
    const what = p.len === "CR" ? "CORNER" : p.len === "CC3" ? "CR CV R365" : p.len === "CC5" ? "CR CV R545" : LEN_MM[p.len];
    return `FIL45 ${inst} ${what} ${p.optic} ${p.irc}${p.k} ${p.eq === "D" ? "DALI " : ""}${FIN_TXT[p.fin]}`;
  }

  /** Lista de materiales completa a partir del trazado y la selección. */
  function buildBOM(layout, sel, opts) {
    const allowed = allowedLengths(sel);
    const runs = layout.segments.map((s) => {
      const pieces = split(s.len, allowed);
      return { len: s.len, pieces, ok: !!pieces, special: pieces ? pieces.map((mm) => (complete(sel) ? SPECIALSET.has(lightCode(sel, MM_LEN[mm])) : allowed.special.has(mm))) : [] };
    });
    const lines = {};
    const add = (group, code, qty, desc) => {
      if (!qty) return;
      const key = group + "|" + code;
      if (!lines[key]) lines[key] = { group, code, qty: 0, desc: desc || describe(code), special: isSpecial(code), exists: CODESET.has(code) || isSpecial(code) || !!(D.accessories && D.accessories[code]) };
      lines[key].qty += qty;
    };
    let nPieces = 0;
    runs.forEach((r) => (r.pieces || []).forEach((mm) => { add("lum", pieceRef(sel, mm), 1); nPieces++; }));

    const nJoins = layout.joins; // número de uniones (corner/curva) entre tramos
    let joinInfo = null;
    if (nJoins > 0) {
      joinInfo = joinCode(sel, layout.join);
      if (joinInfo) add("join", joinInfo.code, nJoins);
      else add("join", "—", nJoins, t("noRef") + " · " + (layout.join === "corner" ? "Fil 45 Corner" : "Fil 45 Curve"));
    }
    // Uniones entre luminarias consecutivas y a cada lado de corner/curva (estimación: 1 ref. de 2 unid. por unión)
    // Catálogo: F42JO = fijaciones de unión (suspensión/empotrado); F4FX15G = unión soporte corto techo (superficie)
    const inRun = runs.reduce((a, r) => a + Math.max(0, (r.pieces || []).length - 1), 0);
    add("acc", sel.inst === "SF" ? "F4FX15G" : "F42JO", inRun + nJoins * 2);
    // Tapas finales (recorrido abierto = 2): F42SUEC* superficie/suspensión, F4REEC* empotrado
    const ends = layout.closed ? 0 : 2;
    if (ends) add("acc", (sel.inst === "RE" ? "F4REEC" : "F42SUEC") + (sel.fin || "W"), ends);
    // Suspensión: un punto en cada extremo y en cada unión (estimación); uno de ellos con conexión electromecánica
    if (sel.inst === "SU") {
      const h = opts.cable === "3000" ? "3000" : "1500";
      const points = nPieces + (layout.closed ? 0 : 1) + nJoins;
      const feed = `F42SUCAEMF${h}${sel.eq === "D" ? "D" : "N"}${sel.fin === "B" ? "B" : "W"}`;
      add("acc", feed, 1);
      add("acc", `F42SUWIDE${h}G`, Math.max(0, points - 1));
    }
    const fin = sel.fin || "W";
    if (opts.emergency) add("acc", "F41EMG3HDW" + fin, opts.emergency);
    if (opts.sensor) add("acc", "F41LIGHTSND" + fin, opts.sensor);
    if (opts.pushdim) add("acc", "F41PUSHDIMMCN" + fin, opts.pushdim);

    // Totales técnicos
    let lm = 0, w = 0, len = 0, est = false;
    Object.values(lines).forEach((l) => {
      if (l.group === "acc") return;
      const sp = spec(l.code);
      if (sp) { lm += (sp.lm || 0) * l.qty; w += (sp.w || 0) * l.qty; if (sp.est) est = true; }
    });
    runs.forEach((r) => (len += r.len));
    const order = { lum: 0, join: 1, acc: 2 };
    return {
      runs, joinInfo, allowed,
      lines: Object.values(lines).sort((a, b) => order[a.group] - order[b.group] || a.code.localeCompare(b.code)),
      totals: { pieces: nPieces, lm: Math.round(lm), w: Math.round(w * 10) / 10, len, est }
    };
  }

  /** URL de descargas de LAMP para una referencia (patrones verificados en lamp.es). */
  const OPT_BIM = { OP: "OPAL", PR: "OPAL COMFORT", IO: "D-I OPAL", IP: "D-I OPAL COMFORT" };
  const INS_F41 = "/product-files/INS/1004580 INS. MONTAJE FIL45 (J).pdf";
  const INS_TE = "/product-files/INS/1005540-D INS. MONTAJE FIL45 TECH G2 (D).pdf";
  const INS_TA = "/product-files/INS/1005550-D INS. MONTAJE FIL45 TECH G2 ASYM. (D).pdf";
  // Plano DWG por regla (instalación + longitud + óptica), solo si el fichero existe en lamp.es.
  // Sustituye al mapa de la web, que enlazaba planos de otra referencia.
  const CAD_FILES = new Set(Object.values(D.cad || {}).flat());
  function cadFor(p) {
    const has = (f) => (CAD_FILES.has("CAD/" + f + ".dwg") ? ["CAD/" + f + ".dwg"] : null);
    if (p.len === "CR") return has(`F41${p.inst}CR${p.optic}`) || has(`F41${p.inst}CRPR`) || has(`F41${p.inst}CROP`);
    if (!p.mm) return null; // curvas: sin plano publicado
    if (p.optic === "IO" || p.optic === "IP") return has(`F41${p.len}${p.optic}`) || has(`F41${p.len}IO`);
    if (p.prefix === "F42") return p.inst === "RE" ? has(`F41RE${p.len}TE`) : null;
    return has(`F41${p.inst}${p.len}OP`);
  }
  function dlKey(p) { return p.prefix + p.inst + p.len + p.flux + p.optic + (p.k === "TW" ? "TW" : ""); }
  function downloads(code) {
    const base = C.filesBase;
    const enc = (p) => base + encodeURI(p);
    const out = {};
    const known = D.downloads && D.downloads[code];
    if (known) { Object.entries(known).forEach(([k, arr]) => (out[k] = arr.map(enc))); return out; }
    const lang = (window.I18N.lang || "es").toUpperCase();
    if (isSpecial(code)) return { INS: [enc(INS_F41)] }; // medida especial: documentación bajo pedido
    const p = parse(code);
    if (!p) {
      if (/^F41(EMG|LIGHTSND|PUSHDIM)/.test(code)) out.TECH = [enc(`/product-files/TECH/${code}-${lang}.pdf`)];
      if (/^F41PUSHDIM/.test(code)) out.INS = [enc("/product-files/INS/1005990-A INS. MONTAJE FIL45 PUSH DIM END CAP (A).pdf")];
      return out;
    }
    out.INS = [enc(p.prefix === "F42" ? (p.optic === "TA" ? INS_TA : INS_TE) : INS_F41)];
    if (NOTWEB.has(code)) { // referencia nueva del catálogo: solo instrucciones y plano genérico
      const cad0 = cadFor(p);
      if (cad0) out.CAD = cad0.map((x) => enc("/product-files/" + x));
      return out;
    }
    out.TECH = [enc(`/product-files/TECH/${code}-${lang}.pdf`)];
    const isWB = /^WB/.test(p.k);
    if (p.k === "TW") {
      if (p.optic === "OP") out.IES = ["2700K", "4000K", "6500K"].map((k) => enc(`/product-files/IES/FIL 45/${code}_${k}.IES`));
      else if (p.optic === "PR" && p.inst === "SF" && p.len === "112") out.IES = [enc(`/product-files/IES/FIL 45/${code}_4000K.IES`)];
      if (out.IES) out.ELU = out.IES.map((u) => u.replace("/IES/", "/ELU/").replace(/\.IES$/, ".LDT"));
    } else if (!isWB) {
      out.IES = [enc(`/product-files/IES/FIL 45/${code}.IES`)];
      out.ELU = [enc(`/product-files/ELU/FIL 45/${code}.LDT`)];
    }
    const cad = cadFor(p);
    if (cad) out.CAD = cad.map((x) => enc("/product-files/" + x));
    let bim = null;
    if (p.prefix === "F41" && OPT_BIM[p.optic] && !isWB) {
      const di = p.optic === "IO" || p.optic === "IP";
      if (p.len === "CR") bim = `LAMP_FIL 45 CORNER ${OPT_BIM[p.optic]} ${p.inst === "RE" ? "RECESSED" : "SURFACE"}`;
      else if (p.k === "TW" && p.optic === "OP") bim = `LAMP_FIL 45 TW OPAL ${p.inst === "RE" ? "RECESSED" : "SURFACE"}`;
      else if (p.mm && p.k !== "TW") bim = di ? (p.len !== "224" ? `LAMP_FIL 45 ${p.mm}MM ${OPT_BIM[p.optic]}` : null) : `LAMP_FIL 45 ${p.mm}MM ${OPT_BIM[p.optic]} ${p.inst === "RE" ? "RECESSED" : "SUSPENDED"}`;
    }
    if (bim) out.BIM = [enc(`/product-files/BIM/${bim}.rfa`)];
    return out;
  }

  window.CATALOG = { setSpecialMode, get specialMode() { return specialMode; }, onlySpecial, isSpecial, baseCode, pieceRef, SPECIALS, parse, LIGHTS, JOINS, FIELDS, available, optionsFor, normalize, complete, allowedLengths, split, lightCode, joinCode, spec, describe, buildBOM, downloads, LEN_MM, CODESET };
})();
