/* Iconos SVG (trazo) y pictogramas de las tarjetas, al estilo del configurador original. */
(function () {
  const s = (d, vb = "0 0 24 24") => `<svg viewBox="${vb}" aria-hidden="true">${d}</svg>`;
  const B = "#1b9ad8";
  window.ICONS = {
    // Pasos
    install: s('<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/><circle cx="12" cy="12" r="6.2"/>'),
    format: s('<rect x="4.5" y="4.5" width="15" height="15"/><rect x="2.5" y="2.5" width="4" height="4"/><rect x="17.5" y="2.5" width="4" height="4"/><rect x="2.5" y="17.5" width="4" height="4"/><rect x="17.5" y="17.5" width="4" height="4"/>'),
    dims: s('<path d="M3 7v10M21 7v10M3 12h18M6 9l-3 3 3 3M18 9l3 3-3 3"/>'),
    finish: s('<path d="M15.5 4.5l4 4L9 19H5v-4z"/><path d="M13.5 6.5l4 4"/>'),
    modules: s('<path d="M9 17h6M10 20h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/><path d="M12 7v3M10.5 8.5h3"/>'),
    cct: s('<path d="M10 4a2 2 0 0 1 4 0v9.3a4 4 0 1 1-4 0z"/><circle cx="12" cy="16.5" r="1.5"/><path d="M12 8v7"/>'),
    control: s('<path d="M18.4 7.5A8 8 0 1 1 12 4"/><path d="M12 4v4"/>'),
    options: s('<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/><rect x="3" y="7" width="18" height="10" rx="2"/>'),
    summary: s('<path d="M5 3h14v18H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
    downloads: s('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/>'),
    offer: s('<rect x="5" y="3" width="14" height="18"/><path d="M8 7h8M8 10.5h3M13 10.5h3M8 14h3M13 14h3M8 17.5h8"/>'),
    // Herramientas
    cube: s('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>'),
    rotate: s('<path d="M5 12a7 7 0 1 0 2-5"/><path d="M4 3v4.5h4.5"/><text x="9" y="15" font-size="6" stroke="none" fill="#9a9a9a">90°</text>'),
    center: s('<path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5"/><rect x="7" y="9" width="10" height="6"/>'),
    globe: s('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18M4.5 7.5h15M4.5 16.5h15"/>'),
    ruler: s('<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>'),
    bulb: s('<path d="M9 17h6M10 20h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'),
    max: s('<path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5"/><rect x="8" y="9" width="8" height="6"/>'),
    camera: s('<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13.5" r="3.5"/>'),
    dl: s('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/>'),
    trash: s('<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>'),
    excel: `<svg viewBox="0 0 22 26"><path d="M2 1h13l5 5v19H2z" fill="#fff" stroke="#222" stroke-width="1.1"/><rect x="4" y="9" width="10" height="9" fill="#1d6f42"/><path d="M6 11l6 5M12 11l-6 5" stroke="#fff" stroke-width="1.4"/></svg>`,
    pdfI: `<svg viewBox="0 0 22 26"><path d="M2 1h13l5 5v19H2z" fill="#fff" stroke="#222" stroke-width="1.1"/><text x="4" y="18" font-size="6.5" font-weight="700" fill="#c0392b" font-family="Arial">PDF</text></svg>`,
    dxfI: `<svg viewBox="0 0 22 26"><path d="M2 1h13l5 5v19H2z" fill="#fff" stroke="#222" stroke-width="1.1"/><text x="3.6" y="18" font-size="6.5" font-weight="700" fill="#2f7fbf" font-family="Arial">DXF</text></svg>`
  };

  // Pictogramas de las tarjetas (azul sobre blanco, como el original)
  const p = (d) => `<svg class="pic" viewBox="0 0 80 56" aria-hidden="true">${d}</svg>`;
  window.PICS = {
    recessed: p(`<rect x="8" y="22" width="22" height="3" fill="#111"/><rect x="50" y="22" width="22" height="3" fill="#111"/><rect x="31" y="12" width="18" height="16" fill="${B}"/><rect x="29" y="27" width="22" height="2" fill="${B}" opacity=".6"/>`),
    surface: p(`<rect x="8" y="12" width="64" height="3" fill="#111"/><rect x="31" y="15" width="18" height="18" fill="${B}"/>`),
    suspended: p(`<rect x="8" y="6" width="64" height="3" fill="#111"/><rect x="39.3" y="9" width="1.4" height="20" fill="${B}"/><rect x="31" y="29" width="18" height="18" fill="${B}"/>`),
    linear: p(`<rect x="16" y="24" width="48" height="7" fill="${B}"/>`),
    corner: p(`<rect x="14" y="10" width="44" height="7" fill="${B}"/><rect x="51" y="10" width="7" height="38" fill="${B}"/>`),
    uformat: p(`<rect x="14" y="8" width="48" height="7" fill="${B}"/><rect x="55" y="8" width="7" height="40" fill="${B}"/><rect x="14" y="41" width="48" height="7" fill="${B}"/>`),
    square: p(`<rect x="18" y="6" width="44" height="44" fill="none" stroke="${B}" stroke-width="7"/>`),
    custom: p(`<rect x="16" y="8" width="26" height="7" fill="${B}"/><rect x="35" y="8" width="7" height="38" fill="${B}"/><rect x="35" y="39" width="30" height="7" fill="${B}"/>`),
    joinCorner: p(`<rect x="14" y="14" width="32" height="7" fill="${B}"/><rect x="46" y="14" width="7" height="7" fill="#8c8c8c"/><rect x="46" y="21" width="7" height="28" fill="${B}"/>`),
    joinCurve365: p(`<path d="M14 18h20a14 14 0 0 1 14 14v18" fill="none" stroke="${B}" stroke-width="7"/>`),
    joinCurve545: p(`<path d="M10 14h14a24 24 0 0 1 24 24v14" fill="none" stroke="${B}" stroke-width="7"/>`),
    t_direct: p(`<rect x="8" y="16" width="64" height="9" fill="#222"/><rect x="8" y="25" width="64" height="3" fill="#f3f1e6"/><path d="M16 28l-8 22M64 28l8 22" stroke="${B}" stroke-dasharray="2 2"/>`),
    t_tech: p(`<rect x="8" y="16" width="64" height="9" fill="#222"/>${[14,22,30,38,46,54,62].map(x=>`<rect x="${x}" y="25" width="5" height="3" fill="#555"/>`).join("")}<path d="M20 28l-4 20M60 28l4 20" stroke="${B}" stroke-dasharray="2 2"/>`),
    t_wb: p(`<rect x="8" y="16" width="64" height="9" fill="#222"/><rect x="8" y="25" width="64" height="3" fill="#fff6d8"/><circle cx="40" cy="42" r="6" fill="none" stroke="${B}"/><path d="M40 33v3M40 48v3M31 42h3M46 42h3" stroke="${B}"/>`),
    t_di: p(`<rect x="39.3" y="2" width="1.4" height="14" fill="#222"/><rect x="8" y="18" width="64" height="9" fill="#222"/><rect x="8" y="16" width="64" height="2" fill="#f3f1e6"/><rect x="8" y="27" width="64" height="2" fill="#f3f1e6"/><path d="M14 16l-6-12M66 16l6-12M14 29l-6 20M66 29l6 20" stroke="${B}" stroke-dasharray="2 2"/>`),
    t_ditw: p(`<rect x="39.3" y="2" width="1.4" height="14" fill="#222"/><rect x="8" y="18" width="64" height="9" fill="#222"/><rect x="8" y="16" width="64" height="2" fill="#bfe0ff"/><rect x="8" y="27" width="64" height="2" fill="#ffe2a8"/><text x="28" y="46" font-size="10" fill="${B}" font-family="Arial">TW</text>`),
    onoff: p(`<rect x="22" y="12" width="36" height="32" rx="3" fill="none" stroke="${B}" stroke-width="2"/><rect x="31" y="18" width="18" height="20" rx="2" fill="${B}" opacity=".25"/><text x="25" y="52" font-size="7" fill="#333" font-family="Arial">ON/OFF</text>`),
    dali: p(`<rect x="22" y="12" width="36" height="32" rx="3" fill="none" stroke="${B}" stroke-width="2"/><path d="M28 34h24" stroke="${B}" stroke-width="2"/><circle cx="34" cy="34" r="3" fill="${B}"/><text x="30" y="27" font-size="7" fill="#333" font-family="Arial">DALI</text>`),
    emergency: p(`<rect x="18" y="20" width="44" height="16" fill="#fff" stroke="#2a9d58" stroke-width="2"/><path d="M30 28h20M44 23l6 5-6 5" stroke="#2a9d58" stroke-width="2" fill="none"/>`),
    sensor: p(`<circle cx="40" cy="28" r="9" fill="none" stroke="${B}" stroke-width="2"/><path d="M26 14a20 20 0 0 1 28 0M22 10a26 26 0 0 1 36 0" stroke="${B}" fill="none"/>`),
    pushdim: p(`<rect x="28" y="12" width="24" height="32" rx="3" fill="none" stroke="${B}" stroke-width="2"/><circle cx="40" cy="28" r="6" fill="${B}" opacity=".35"/>`)
  };
})();
