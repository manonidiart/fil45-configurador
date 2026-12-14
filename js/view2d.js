/* Editor 2D del trazado (plano en planta con cuadrícula, cotas editables y botones ⊕). */
(function () {
  const C = window.FIL45_CONFIG;
  const L = window.LAYOUT;
  const NS = "http://www.w3.org/2000/svg";
  let host, ctx = null, zoom = 1, pan = { x: 0, y: 0 };

  function init(el, context) {
    host = el;
    ctx = context;
    host.addEventListener("click", onClick);
    host.addEventListener("wheel", (e) => { e.preventDefault(); zoom = Math.max(0.4, Math.min(4, zoom * (e.deltaY < 0 ? 1.1 : 0.9))); render(); }, { passive: false });
    let drag = null;
    host.addEventListener("mousedown", (e) => { if (e.target.closest(".svg-btn,.seg-label")) return; drag = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }; });
    window.addEventListener("mousemove", (e) => { if (!drag) return; pan.x = drag.px + e.clientX - drag.x; pan.y = drag.py + e.clientY - drag.y; render(); });
    window.addEventListener("mouseup", () => (drag = null));
    window.addEventListener("resize", render);
  }
  function fit() { zoom = 1; pan = { x: 0, y: 0 }; render(); }

  function render() {
    if (!host || !ctx) return;
    const st = ctx();
    const W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return;
    if (!st.layout) { host.innerHTML = ""; return; }
    const g = L.geometry(st.layout, st.join);
    const pad = 150;
    const sc0 = Math.min((W - pad * 2) / Math.max(g.bbox.w, 600), (H - pad * 2) / Math.max(g.bbox.h, 600));
    const sc = sc0 * zoom;
    const cx = W / 2 + pan.x, cy = H / 2 + pan.y;
    const ox = cx - (g.bbox.minX + g.bbox.w / 2) * sc, oy = cy - (g.bbox.minY + g.bbox.h / 2) * sc;
    const X = (x) => ox + x * sc, Y = (y) => oy + y * sc;
    const thick = Math.max(8, C.profileWidth * sc);
    const bom = st.bom;
    const editable = st.step === "dims";
    const showPieces = !!bom && st.sel && st.sel.type;

    let s = `<svg xmlns="${NS}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
    // Cuadrícula (rejilla ligera + más marcada cada 5 celdas, como el original)
    const cell = Math.max(14, Math.min(40, 280 * sc / 2));
    s += `<defs><pattern id="g1" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse" x="${ox % cell}" y="${oy % cell}"><path d="M ${cell} 0 L 0 0 0 ${cell}" fill="none" stroke="#ededed" stroke-width="1"/></pattern>
      <marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#111"/></marker>
      <marker id="arg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#9a9a9a"/></marker>
      <pattern id="spc" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#0d6fae"/><line x1="0" y1="0" x2="0" y2="6" stroke="#7cc3ef" stroke-width="2.4"/></pattern></defs>`;
    const gx0 = Math.max(20, X(g.bbox.minX) - 110), gx1 = Math.min(W - 20, X(g.bbox.maxX) + 110);
    const gy0 = Math.max(20, Y(g.bbox.minY) - 110), gy1 = Math.min(H - 20, Y(g.bbox.maxY) + 110);
    s += `<rect x="${gx0}" y="${gy0}" width="${gx1 - gx0}" height="${gy1 - gy0}" fill="url(#g1)" stroke="#e4e4e4"/>`;

    // Cotas generales (gris)
    if (st.showMeasures) {
      const bx0 = X(g.bbox.minX), bx1 = X(g.bbox.maxX), by0 = Y(g.bbox.minY), by1 = Y(g.bbox.maxY);
      const ty = by0 - 66, rx = bx1 + 96;
      s += `<line x1="${bx0}" y1="${ty}" x2="${bx1}" y2="${ty}" stroke="#9a9a9a" marker-start="url(#arg)" marker-end="url(#arg)"/>`;
      s += `<text x="${(bx0 + bx1) / 2}" y="${ty - 6}" font-size="11" fill="#8a8a8a" text-anchor="middle">${Math.round(g.bbox.w)} mm</text>`;
      if (g.bbox.h > C.profileWidth + 1) {
        s += `<line x1="${rx}" y1="${by0}" x2="${rx}" y2="${by1}" stroke="#9a9a9a" marker-start="url(#arg)" marker-end="url(#arg)"/>`;
        s += `<text x="${rx + 14}" y="${(by0 + by1) / 2}" transform="rotate(90 ${rx + 14} ${(by0 + by1) / 2})" font-size="11" fill="#8a8a8a" text-anchor="middle">${Math.round(g.bbox.h)} mm</text>`;
      }
    }

    // Uniones (corner gris / curva)
    g.nodes.forEach((n) => {
      if (st.join === "corner") {
        // Corner CR: pieza en L con brazos de 313 mm (exterior)
        const ex = n.cx + L.DX[n.to] * n.r, ey = n.cy + L.DY[n.to] * n.r;
        s += `<path d="M ${X(n.x0)} ${Y(n.y0)} L ${X(n.cx)} ${Y(n.cy)} L ${X(ex)} ${Y(ey)}" fill="none" stroke="#8c8c8c" stroke-width="${thick}" stroke-linejoin="miter" stroke-linecap="butt"/>`;
      } else {
        const ex = n.cx + L.DX[n.to] * n.r, ey = n.cy + L.DY[n.to] * n.r;
        const sweep = ((n.to - n.from + 4) % 4) === 1 ? 1 : 0;
        s += `<path d="M ${X(n.x0)} ${Y(n.y0)} A ${n.r * sc} ${n.r * sc} 0 0 ${sweep} ${X(ex)} ${Y(ey)}" fill="none" stroke="#8c8c8c" stroke-width="${thick}"/>`;
      }
    });

    // Tramos
    g.segs.forEach((sg) => {
      const run = bom && bom.runs[sg.i];
      const bad = run && !run.ok && st.sel && st.sel.type;
      const horiz = sg.dir % 2 === 0;
      const x0 = Math.min(X(sg.x0), X(sg.x1)), x1 = Math.max(X(sg.x0), X(sg.x1));
      const y0 = Math.min(Y(sg.y0), Y(sg.y1)), y1 = Math.max(Y(sg.y0), Y(sg.y1));
      const rx = horiz ? x0 : x0 - thick / 2, ry = horiz ? y0 - thick / 2 : y0;
      const rw = horiz ? x1 - x0 : thick, rh = horiz ? thick : y1 - y0;
      const color = bad ? "#d9534f" : st.hover === sg.i ? "#6cc04a" : "#1b9ad8";
      s += `<rect data-seg="${sg.i}" x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="${color}"/>`;
      // Piezas de medida especial (rayado)
      if (showPieces && run && run.pieces && run.special && run.special.some(Boolean)) {
        let a0 = 0;
        const sgn = sg.dir === 0 || sg.dir === 1 ? 1 : -1;
        run.pieces.forEach((p, k) => {
          const a1 = a0 + p;
          if (run.special[k]) {
            if (horiz) { const xa = X(sg.x0 + sgn * a0), xb = X(sg.x0 + sgn * a1); s += `<rect x="${Math.min(xa, xb)}" y="${ry}" width="${Math.abs(xb - xa)}" height="${rh}" fill="url(#spc)"><title>S · ${p} mm</title></rect>`; }
            else { const ya = Y(sg.y0 + sgn * a0), yb = Y(sg.y0 + sgn * a1); s += `<rect x="${rx}" y="${Math.min(ya, yb)}" width="${rw}" height="${Math.abs(yb - ya)}" fill="url(#spc)"><title>S · ${p} mm</title></rect>`; }
          }
          a0 = a1;
        });
      }
      // Divisiones entre luminarias
      if (showPieces && run && run.pieces) {
        let acc = 0;
        const sgn = sg.dir === 0 || sg.dir === 1 ? 1 : -1;
        run.pieces.slice(0, -1).forEach((p) => {
          acc += p;
          if (horiz) { const xx = X(sg.x0 + sgn * acc); s += `<line x1="${xx}" y1="${ry}" x2="${xx}" y2="${ry + rh}" stroke="#fff" stroke-width="1.5"/>`; }
          else { const yy = Y(sg.y0 + sgn * acc); s += `<line x1="${rx}" y1="${yy}" x2="${rx + rw}" y2="${yy}" stroke="#fff" stroke-width="1.5"/>`; }
        });
      }
      // Cota del tramo (negra, con etiqueta editable)
      if (st.showMeasures) {
        const off = 30;
        const nx = horiz ? 0 : (sg.dir === 1 ? 1 : -1), ny = horiz ? (sg.dir === 0 ? -1 : 1) : 0;
        // lado exterior: para tramos verticales usamos derecha/izquierda alternando según dirección
        const lx0 = X(sg.x0) + nx * off, ly0 = Y(sg.y0) + ny * off, lx1 = X(sg.x1) + nx * off, ly1 = Y(sg.y1) + ny * off;
        s += `<line x1="${lx0}" y1="${ly0}" x2="${lx1}" y2="${ly1}" stroke="#111" stroke-width="1.2" marker-start="url(#ar)" marker-end="url(#ar)"/>`;
        const mx = (lx0 + lx1) / 2 + nx * 14, my = (ly0 + ly1) / 2 + ny * 14;
        const label = `${sg.len} mm`;
        const bw = 78, bh = 22;
        s += `<g class="seg-label" data-edit="${sg.i}" transform="translate(${mx - bw / 2},${my - bh / 2})">
          <rect width="${bw}" height="${bh}" fill="#fff" ${bad ? 'stroke="#d9534f"' : 'stroke="#f0f0f0"'} rx="2" filter="drop-shadow(0 1px 2px rgba(0,0,0,.12))"/>
          <text x="${editable ? 30 : bw / 2}" y="15" font-size="11" text-anchor="middle" fill="${bad ? "#d9534f" : "#111"}">${label}</text>
          ${editable ? `<g class="svg-btn" data-inc="${sg.i}"><rect x="58" y="1" width="16" height="10" fill="transparent"/><path d="M62 9 L66 4 L70 9" fill="none" stroke="#1b9ad8" stroke-width="1.6"/></g>
          <g class="svg-btn" data-dec="${sg.i}"><rect x="58" y="11" width="16" height="10" fill="transparent"/><path d="M62 13 L66 18 L70 13" fill="none" stroke="#1b9ad8" stroke-width="1.6"/></g>` : ""}
        </g>`;
      }
    });

    // Botones ⊕ en extremos (añadir tramo girando a un lado u otro) y papelera
    if (editable && !st.layout.closed) {
      const first = g.segs[0], last = g.segs[g.segs.length - 1];
      const btn = (x, y, attr, tip) => `<g class="svg-btn" ${attr}><title>${tip}</title><circle cx="${x}" cy="${y}" r="8" fill="#fff" stroke="#777"/><circle cx="${x}" cy="${y}" r="4.5" fill="none" stroke="#777"/><path d="M${x - 2.5} ${y}h5M${x} ${y - 2.5}v5" stroke="#777"/></g>`;
      const trash = (x, y, attr) => `<g class="svg-btn" ${attr}><title>${t("delRun")}</title><circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="#bbb"/><path d="M${x - 4} ${y - 3}h8M${x - 2} ${y - 3}v-1.5h4V${y - 3}M${x - 3} ${y - 3}l.6 7h4.8l.6-7" fill="none" stroke="#777"/></g>`;
      const place = (sg, end) => {
        const px = end ? X(sg.x1) : X(sg.x0), py = end ? Y(sg.y1) : Y(sg.y0);
        const d = end ? sg.dir : (sg.dir + 2) % 4;
        const bx = px + L.DX[d] * 20, by = py + L.DY[d] * 20;
        const ox2 = L.DY[d] !== 0 ? 11 : 0, oy2 = L.DX[d] !== 0 ? 11 : 0;
        let out = btn(bx - ox2, by - oy2, `data-add="${end ? 1 : 0}" data-turn="-1"`, t("addRun")) + btn(bx + ox2, by + oy2, `data-add="${end ? 1 : 0}" data-turn="1"`, t("addRun"));
        if (st.layout.segments.length > 1) out += trash(bx + L.DX[d] * 24, by + L.DY[d] * 24, `data-del="${end ? 1 : 0}"`);
        return out;
      };
      if (st.layout.format === "custom" || st.layout.format === "linear" || st.layout.format === "corner" || st.layout.format === "uformat") {
        s += place(first, false) + place(last, true);
      }
    }
    s += `</svg>`;
    host.innerHTML = s;
  }

  function onClick(e) {
    const st = ctx();
    const b = e.target.closest("[data-inc],[data-dec],[data-add],[data-del],[data-edit]");
    if (!b) return;
    if (b.dataset.inc !== undefined) { st.actions.setLen(+b.dataset.inc, st.layout.segments[+b.dataset.inc].len + C.lengthStep); return; }
    if (b.dataset.dec !== undefined) { st.actions.setLen(+b.dataset.dec, st.layout.segments[+b.dataset.dec].len - C.lengthStep); return; }
    if (b.dataset.add !== undefined) { st.actions.addSeg(b.dataset.add === "1", +b.dataset.turn); return; }
    if (b.dataset.del !== undefined) { st.actions.delSeg(b.dataset.del === "1"); return; }
    if (b.dataset.edit !== undefined && st.step === "dims") openEditor(b, +b.dataset.edit, st);
  }

  function openEditor(g, i, st) {
    const r = g.getBoundingClientRect(), hr = host.getBoundingClientRect();
    const inp = document.createElement("input");
    inp.type = "number"; inp.step = C.lengthStep; inp.min = C.minRun; inp.value = st.layout.segments[i].len;
    Object.assign(inp.style, { position: "absolute", left: r.left - hr.left + "px", top: r.top - hr.top + "px", width: "78px", height: "22px", fontSize: "11px", border: "1px solid #1b9ad8", zIndex: 5, padding: "0 4px" });
    host.appendChild(inp);
    inp.focus(); inp.select();
    const done = (ok) => { if (ok && inp.value) st.actions.setLen(i, +inp.value); inp.remove(); render(); };
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") done(true); if (e.key === "Escape") done(false); });
    inp.addEventListener("blur", () => done(true));
  }

  window.VIEW2D = { init, render, fit };
})();
