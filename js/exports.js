/* Exportaciones: Excel de referencias, PDF del proyecto y plano DXF del trazado. */
(function () {
  const C = window.FIL45_CONFIG;
  const L = window.LAYOUT;
  const CAT = window.CATALOG;

  function fileStamp() { const d = new Date(); return d.toISOString().slice(0, 10); }
  function saveBlob(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const GROUP = () => ({ lum: t("luminaires"), join: t("corners"), acc: t("accessories") });

  function selectionRows(st) {
    const s = st.sel || {};
    const TXT = window.APP_TEXT || {};
    return [
      [t("s_install"), TXT.inst || ""], [t("s_format"), TXT.format || ""], [t("join"), TXT.join || ""],
      [t("s_finish"), TXT.fin || ""], [t("type"), TXT.type || ""], [t("flux"), TXT.flux || ""],
      [t("optic"), TXT.optic || ""], [t("cri"), s.irc ? (s.irc === "8" ? "80" : "90") : (s.k && /^WB/.test(s.k) ? "Wellbeing" : "")],
      [t("cct"), TXT.k || ""], [t("control"), TXT.eq || ""]
    ];
  }

  // ---------- Excel ----------
  function excel(st) {
    const b = st.bom;
    const rows = [["FIL 45 · " + t("s_summary")], [], ...selectionRows(st), [],
      [t("totalLen"), b.totals.len + " mm"], [t("totalLum"), b.totals.pieces], [t("totalW"), b.totals.w + " W"], [t("totalLm"), b.totals.lm + " lm"], [],
      [t("xlsGroup"), t("ref"), t("descr"), t("units"), t("xlsTech")]];
    const G = GROUP();
    b.lines.forEach((l) => rows.push([G[l.group], l.code, l.desc, l.qty, l.code !== "—" ? (CAT.downloads(l.code).TECH || [""])[0] : ""]));
    if (b.lines.some((l) => l.special)) rows.push([], [t("specialLegend")]);
    if (window.XLSX) {
      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws["!cols"] = [{ wch: 22 }, { wch: 32 }, { wch: 52 }, { wch: 6 }, { wch: 70 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Fil 45");
      XLSX.writeFile(wb, `FIL45_referencias_${fileStamp()}.xlsx`);
    } else {
      const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(";")).join("\n");
      saveBlob(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }), `FIL45_referencias_${fileStamp()}.csv`);
    }
  }

  // ---------- Imagen del plano 2D (SVG -> PNG) ----------
  function planPNG() {
    return new Promise((resolve) => {
      const svg = document.querySelector("#view2d svg");
      if (!svg) return resolve(null);
      const w = svg.viewBox.baseVal.width, h = svg.viewBox.baseVal.height;
      const clone = svg.cloneNode(true); // sin botones del editor
      clone.querySelectorAll(".svg-btn").forEach((e) => e.remove());
      const xml = new XMLSerializer().serializeToString(clone);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2;
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.scale(2, 2); g.drawImage(img, 0, 0);
        resolve({ data: c.toDataURL("image/jpeg", 0.9), w, h });
      };
      img.onerror = () => resolve(null);
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
    });
  }

  // ---------- PDF del proyecto ----------
  async function pdf(st, contact, opts) {
    if (!window.jspdf) { alert(t("pdfFail")); return null; }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const b = st.bom;
    const M = 14;
    // Cabecera al estilo del catálogo: "Fil 45" azul en serif cursiva + /CONFIGURACIÓN técnica
    doc.setFont("times", "italic"); doc.setFontSize(30); doc.setTextColor(27, 154, 216); doc.text("Fil 45", M, 19);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(40); doc.text(t("pdfHead1"), M + 34, 13);
    doc.setFont("times", "italic"); doc.setFontSize(11); doc.text(t("pdfHead2"), M + 34, 18);
    doc.setFont("helvetica", "bold"); doc.setFontSize(7); doc.setTextColor(27, 154, 216); doc.text(t("headTech"), 196, 9, { align: "right" });
    doc.setTextColor(30); doc.setFontSize(12); doc.text(contact && contact.project ? contact.project : t("s_summary"), 196, 18, { align: "right" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(110);
    doc.text("LAMP · INDOOR SOLUTIONS · " + new Date().toLocaleDateString(), 196, 23, { align: "right" });
    doc.setFillColor(236, 236, 236); doc.rect(M, 25.5, 182, 0.8, "F"); doc.setTextColor(0);

    let y = 31;
    const plan = await planPNG();
    if (plan) {
      const maxW = 182, maxH = 80;
      const r = Math.min(maxW / plan.w, maxH / plan.h);
      doc.addImage(plan.data, "JPEG", M + (maxW - plan.w * r) / 2, y, plan.w * r, plan.h * r);
      y += plan.h * r + 4;
    }
    const snap = window.VIEW3D && window.VIEW3D.ready ? window.VIEW3D.snapshot("image/jpeg") : null;
    doc.autoTable({
      startY: y, theme: "plain", styles: { fontSize: 8, cellPadding: 0.8 }, columnStyles: { 0: { fontStyle: "bold", cellWidth: 45 } },
      body: selectionRows(st).concat([[t("totalLen"), b.totals.len + " mm"], [t("totalLum"), String(b.totals.pieces)], [t("totalW"), b.totals.w + " W"], [t("totalLm"), b.totals.lm + " lm"]]),
      margin: { left: M, right: snap ? 100 : M }
    });
    if (snap) doc.addImage(snap, "JPEG", 112, y, 84, 52);
    y = Math.max(doc.lastAutoTable.finalY, snap ? y + 54 : 0) + 4;
    const G = GROUP();
    doc.autoTable({
      startY: y, head: [["", t("ref"), t("descr"), t("units")]],
      body: b.lines.map((l) => [G[l.group], l.code, l.desc, String(l.qty)]),
      styles: { fontSize: 7.5, cellPadding: 1.2 }, headStyles: { fillColor: [59, 59, 59] }, columnStyles: { 3: { halign: "right", cellWidth: 12 }, 0: { cellWidth: 30 } },
      margin: { left: M, right: M }
    });
    y = doc.lastAutoTable.finalY + 6;
    if (contact) {
      doc.autoTable({
        startY: y, head: [[t("contact"), ""]], theme: "grid", styles: { fontSize: 8 }, headStyles: { fillColor: [60, 60, 60] },
        body: [[t("name"), `${contact.name || ""} ${contact.surname || ""}`], [t("company"), contact.company || ""], [t("profession"), contact.profession || ""],
          [t("address"), [contact.address, contact.zip, contact.city, contact.province, contact.country].filter(Boolean).join(", ")],
          [t("phone"), contact.phone || ""], [t("email"), contact.email || ""], ["", contact.message || ""]],
        margin: { left: M, right: M }
      });
      y = doc.lastAutoTable.finalY + 6;
    }
    doc.setFontSize(7); doc.setTextColor(110);
    const note = t("pdfNote") + C.familyUrl + (b.lines.some((l) => l.special) ? " · " + t("specialLegend") : "");
    doc.text(doc.splitTextToSize(note, 182), M, Math.min(y, 285));
    const name = `FIL45_${(contact && contact.project ? contact.project : t("projectFile")).replace(/[^\w-]+/g, "_")}_${fileStamp()}.pdf`;
    if (window.__FIL45_TEST__) return doc.output();
    if (opts && opts.returnBlob) { doc.save(name); return { name, blob: doc.output("blob") }; }
    doc.save(name);
    return name;
  }

  // ---------- DXF (R12, mm) ----------
  function dxf(st) {
    const g = L.geometry(st.layout, st.join);
    const W = C.profileWidth / 2;
    const out = [];
    const p = (...a) => out.push(...a);
    p("0", "SECTION", "2", "HEADER", "9", "$INSUNITS", "70", "4", "0", "ENDSEC");
    p("0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", "4");
    [["FIL45_PERFIL", 5], ["FIL45_LUMINARIAS", 1], ["FIL45_UNIONES", 8], ["FIL45_COTAS", 7], ["FIL45_TEXTO", 7]].forEach(([n, c]) => p("0", "LAYER", "2", n, "70", "0", "62", String(c), "6", "CONTINUOUS"));
    p("0", "ENDTAB", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES");
    const line = (layer, x0, y0, x1, y1) => p("0", "LINE", "8", layer, "10", x0.toFixed(1), "20", (-y0).toFixed(1), "30", "0", "11", x1.toFixed(1), "21", (-y1).toFixed(1), "31", "0");
    const text = (layer, x, y, h, s) => p("0", "TEXT", "8", layer, "10", x.toFixed(1), "20", (-y).toFixed(1), "30", "0", "40", String(h), "1", s);
    const rect = (layer, x0, y0, x1, y1) => { line(layer, x0, y0, x1, y0); line(layer, x1, y0, x1, y1); line(layer, x1, y1, x0, y1); line(layer, x0, y1, x0, y0); };
    g.segs.forEach((sg) => {
      const horiz = sg.dir % 2 === 0;
      const xa = Math.min(sg.x0, sg.x1), xb = Math.max(sg.x0, sg.x1), ya = Math.min(sg.y0, sg.y1), yb = Math.max(sg.y0, sg.y1);
      if (horiz) rect("FIL45_PERFIL", xa, ya - W, xb, yb + W); else rect("FIL45_PERFIL", xa - W, ya, xb + W, yb);
      const run = st.bom && st.bom.runs[sg.i];
      if (run && run.pieces) {
        let acc = 0; const sgn = sg.dir === 0 || sg.dir === 1 ? 1 : -1;
        run.pieces.forEach((mm, k) => {
          const a = acc; acc += mm;
          const mx = horiz ? sg.x0 + sgn * (a + mm / 2) : sg.x0, my = horiz ? sg.y0 : sg.y0 + sgn * (a + mm / 2);
          if (k < run.pieces.length - 1) {
            if (horiz) line("FIL45_LUMINARIAS", sg.x0 + sgn * acc, sg.y0 - W, sg.x0 + sgn * acc, sg.y0 + W);
            else line("FIL45_LUMINARIAS", sg.x0 - W, sg.y0 + sgn * acc, sg.x0 + W, sg.y0 + sgn * acc);
          }
          const code = CAT.pieceRef(st.sel, mm);
          text("FIL45_TEXTO", mx + (horiz ? -mm / 2 + 20 : W + 30), my + (horiz ? -W - 40 : 0), 35, code);
        });
      }
      // cota
      const off = 220;
      const nx = horiz ? 0 : (sg.dir === 1 ? 1 : -1), ny = horiz ? (sg.dir === 0 ? -1 : 1) : 0;
      line("FIL45_COTAS", sg.x0 + nx * off, sg.y0 + ny * off, sg.x1 + nx * off, sg.y1 + ny * off);
      text("FIL45_COTAS", (sg.x0 + sg.x1) / 2 + nx * (off + 60), (sg.y0 + sg.y1) / 2 + ny * (off + 60), 60, sg.len + " mm");
    });
    g.nodes.forEach((n) => {
      if (st.join === "corner") {
        // Corner CR en L: contorno exterior e interior de los dos brazos
        const ex = n.cx + L.DX[n.to] * n.r, ey = n.cy + L.DY[n.to] * n.r;
        const arm = (ax, ay, bx, by) => rect("FIL45_UNIONES", Math.min(ax, bx) - (ay === by ? 0 : W), Math.min(ay, by) - (ay === by ? W : 0), Math.max(ax, bx) + (ay === by ? 0 : W), Math.max(ay, by) + (ay === by ? W : 0));
        arm(n.x0, n.y0, n.cx, n.cy); arm(n.cx, n.cy, ex, ey);
      }
      else {
        const ccx = n.x0 + L.DX[n.to] * n.r, ccy = n.y0 + L.DY[n.to] * n.r;
        const sweep = ((n.to - n.from + 4) % 4) === 1 ? 1 : -1;
        const start = Math.atan2(n.y0 - ccy, n.x0 - ccx);
        [n.r - W, n.r + W].forEach((rr) => {
          let px = ccx + rr * Math.cos(start), py = ccy + rr * Math.sin(start);
          for (let i = 1; i <= 24; i++) { const a = start + sweep * (Math.PI / 2) * (i / 24); const x = ccx + rr * Math.cos(a), y = ccy + rr * Math.sin(a); line("FIL45_UNIONES", px, py, x, y); px = x; py = y; }
        });
      }
    });
    text("FIL45_TEXTO", g.bbox.minX, g.bbox.maxY + 400, 80, "FIL 45 - " + new Date().toLocaleDateString() + " - " + t("dxfUnits"));
    p("0", "ENDSEC", "0", "EOF");
    saveBlob(new Blob([out.join("\r\n")], { type: "application/dxf" }), `FIL45_trazado_${fileStamp()}.dxf`);
  }

  function photo(is3d) {
    if (is3d) {
      const d = window.VIEW3D.snapshot(); if (!d) return;
      fetch(d).then((r) => r.blob()).then((bl) => saveBlob(bl, `FIL45_3D_${fileStamp()}.png`));
    } else {
      planPNG().then((p) => { if (p) fetch(p.data).then((r) => r.blob()).then((bl) => saveBlob(bl, `FIL45_plano_${fileStamp()}.png`)); });
    }
  }

  window.EXPORTS = { excel, pdf, dxf, photo };
})();
