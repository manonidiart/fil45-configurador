/* Trazado: tramos rectos unidos por corners (90º) o curvas. Direcciones: 0=E, 1=S, 2=O, 3=N. */
(function () {
  const C = window.FIL45_CONFIG;
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

  const PRESETS = {
    linear: { segs: [[0, 2240]], closed: false },
    corner: { segs: [[0, 1680], [1, 1120]], closed: false },
    uformat: { segs: [[0, 1680], [1, 1120], [2, 1680]], closed: false },
    square: { segs: [[0, 1680], [1, 1680], [2, 1680], [3, 1680]], closed: true },
    custom: { segs: [[0, 1120], [1, 1120], [0, 1120]], closed: false }
  };

  function create(format) {
    const p = PRESETS[format] || PRESETS.linear;
    return { format, closed: p.closed, rotation: 0, segments: p.segs.map(([dir, len]) => ({ dir, len })) };
  }

  function joinRadius(join) {
    if (join === "curve365") return 365;
    if (join === "curve545") return 545;
    return C.cornerLeg - C.profileWidth / 2; // corner CR: brazos de 313 mm exteriores (290,5 mm al eje)
  }

  /** Puntos de la línea central (mm). Cada unión ocupa un cuadrado/arco de radio r. */
  function geometry(L, join) {
    const r = joinRadius(join);
    const segs = L.segments.map((s) => ({ dir: (s.dir + L.rotation) % 4, len: s.len }));
    let x = 0, y = 0;
    const out = [];
    const nodes = [];
    segs.forEach((s, i) => {
      const x0 = x, y0 = y;
      x += DX[s.dir] * s.len; y += DY[s.dir] * s.len;
      out.push({ i, dir: s.dir, len: s.len, x0, y0, x1: x, y1: y });
      const next = segs[i + 1] || (L.closed ? segs[0] : null);
      if (next) {
        // avanzar sobre la unión: r en la dirección actual + r en la siguiente
        const cx = x + DX[s.dir] * r, cy = y + DY[s.dir] * r; // esquina teórica
        nodes.push({ i, from: s.dir, to: next.dir, x0: x, y0: y, cx, cy, r });
        x = cx + DX[next.dir] * r; y = cy + DY[next.dir] * r;
      }
    });
    // Caja envolvente
    const xs = [], ys = [];
    out.forEach((s) => { xs.push(s.x0, s.x1); ys.push(s.y0, s.y1); });
    nodes.forEach((n) => { xs.push(n.cx); ys.push(n.cy); });
    const half = C.profileWidth / 2;
    const bbox = { minX: Math.min(...xs) - half, maxX: Math.max(...xs) + half, minY: Math.min(...ys) - half, maxY: Math.max(...ys) + half };
    bbox.w = bbox.maxX - bbox.minX; bbox.h = bbox.maxY - bbox.minY;
    return { segs: out, nodes, bbox, r };
  }

  function joins(L) { return L.closed ? L.segments.length : Math.max(0, L.segments.length - 1); }

  function setLen(L, i, mm) {
    const step = C.lengthStep;
    mm = Math.round(mm / step) * step;
    mm = Math.max(C.minRun, Math.min(C.maxRun, mm));
    L.segments[i].len = mm;
    if (L.closed && L.segments.length === 4) { // cuadrado: lados opuestos iguales
      L.segments[(i + 2) % 4].len = mm;
    }
    return mm;
  }

  function addSegment(L, atEnd, turn) {
    // turn: +1 horario, -1 antihorario
    if (L.closed) return;
    if (atEnd) {
      const last = L.segments[L.segments.length - 1];
      L.segments.push({ dir: (last.dir + turn + 4) % 4, len: 1120 });
    } else {
      const first = L.segments[0];
      L.segments.unshift({ dir: (first.dir - turn + 4) % 4, len: 1120 });
    }
    L.format = "custom";
  }
  function removeSegment(L, atEnd) {
    if (L.closed || L.segments.length <= 1) return;
    if (atEnd) L.segments.pop(); else L.segments.shift();
    L.format = "custom";
  }
  function rotate(L) { L.rotation = (L.rotation + 1) % 4; }

  window.LAYOUT = { create, geometry, joins, setLen, addSegment, removeSegment, rotate, joinRadius, DX, DY };
})();
