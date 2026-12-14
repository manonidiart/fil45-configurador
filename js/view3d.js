/* Visor 3D (three.js): techo de referencia, perfiles Fil 45 con difusor iluminado, cables en suspensión. */
(function () {
  const C = window.FIL45_CONFIG;
  const L = window.LAYOUT;
  let host, ctx, renderer, scene, camera, controls, group, lightsOn = true, ready = false, lastKey = "";

  const FIN = { B: 0x1c1c1c, W: 0xf2f2f0, G: 0x6f7173 };
  const K_COLOR = { "30": 0xffd9a0, "35": 0xffe6bf, "40": 0xfff3e2, TW: 0xfff0d8, WB3: 0xffd9a0, WB4: 0xfff3e2, WBT: 0xfff0d8 };

  function init(el, context) {
    host = el; ctx = context;
    if (!window.THREE) { host.innerHTML = '<div style="padding:20px;font-size:12px;color:#fff">No se pudo cargar el motor 3D (sin conexión).</div>'; return; }
    renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputEncoding = THREE.sRGBEncoding;
    host.appendChild(renderer.domElement);
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8b8b8b);
    camera = new THREE.PerspectiveCamera(40, 1, 10, 200000);
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.minPolarAngle = Math.PI * 0.52; controls.maxPolarAngle = Math.PI * 0.98;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x666666, 0.75));
    const dl = new THREE.DirectionalLight(0xffffff, 0.55); dl.position.set(3000, 6000, 4000); scene.add(dl);
    group = new THREE.Group(); scene.add(group);
    ready = true;
    window.addEventListener("resize", resize);
    const loop = () => { requestAnimationFrame(loop); if (!host.offsetParent) return; controls.update(); renderer.render(scene, camera); };
    loop();
  }
  function resize() {
    if (!ready) return;
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  function mat(color, opts = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.1 }, opts)); }

  function build() {
    if (!ready) return;
    const st = ctx();
    const key = JSON.stringify([st.layout, st.join, st.sel, lightsOn, st.bom && st.bom.runs.map((r) => r.pieces)]);
    if (key === lastKey) return;
    const firstBuild = !lastKey;
    lastKey = key;
    while (group.children.length) { const o = group.children.pop(); o.traverse && o.traverse((c) => { c.geometry && c.geometry.dispose(); }); }
    if (!st.layout) return;
    const sel = st.sel || {};
    const g = L.geometry(st.layout, st.join);
    const W = C.profileWidth, H = C.profileHeight;
    const inst = sel.inst || "SF";
    const ceilingY = 0;
    const drop = inst === "SU" ? C.suspensionDrop : 0;
    const bodyTop = inst === "RE" ? ceilingY + H - 6 : ceilingY - drop; // RE: enrasado
    const yMid = bodyTop - H / 2;
    const finC = FIN[sel.fin || "W"];
    const body = mat(finC, { roughness: 0.6 });
    const lit = lightsOn && sel.k;
    const kc = K_COLOR[sel.k] || 0xfff3e2;
    const diff = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: lit ? kc : 0x000000, emissiveIntensity: lit ? 1.0 : 0, roughness: 0.4 });
    const techMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: lit ? kc : 0, emissiveIntensity: lit ? 0.35 : 0 });
    const isTech = sel.type === "tech";
    const isDI = sel.type === "di" || sel.type === "ditw";

    // Techo
    const bb = g.bbox, cxm = (bb.minX + bb.maxX) / 2, czm = (bb.minY + bb.maxY) / 2;
    const span = Math.max(bb.w, bb.h, 2000);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(span * 3, span * 3), new THREE.MeshStandardMaterial({ color: 0xe9e9e9, side: THREE.DoubleSide, roughness: 0.95 }));
    ceil.rotation.x = Math.PI / 2; ceil.position.set(cxm, ceilingY + (inst === "RE" ? H : 0) + 0.5, czm);
    group.add(ceil);
    // Suelo y "mancha" de luz
    const floorY = ceilingY - 2800;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(span * 3, span * 3), new THREE.MeshStandardMaterial({ color: 0xbdbdbd, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(cxm, floorY, czm); group.add(floor);

    const addBar = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0); if (len < 1) return;
      const ang = Math.atan2(z1 - z0, x1 - x0);
      const m = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(len, H, W), body); m.add(b);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(len - 2, 4, W - 6), isTech ? techMat : diff); lens.position.y = -H / 2 - 2; m.add(lens);
      if (isDI) { const up = new THREE.Mesh(new THREE.BoxGeometry(len - 2, 3, W - 8), diff); up.position.y = H / 2 + 1.2; m.add(up); }
      if (inst === "SF" || inst === "RE") {/* adosado o enrasado */}
      m.position.set((x0 + x1) / 2, yMid, (z0 + z1) / 2);
      m.rotation.y = -ang;
      group.add(m);
    };
    const cable = (x, z) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, drop, 6), mat(0x999999, { metalness: 0.8 }));
      c.position.set(x, ceilingY - drop / 2 + 0.5, z); group.add(c);
      const rose = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 8, 16), body); rose.position.set(x, ceilingY - 4, z); group.add(rose);
    };

    g.segs.forEach((sg) => {
      addBar(sg.x0, sg.y0, sg.x1, sg.y1);
      const run = st.bom && st.bom.runs[sg.i];
      // juntas visibles entre luminarias
      if (run && run.pieces && sel.type) {
        let acc = 0; const sgn = sg.dir === 0 || sg.dir === 1 ? 1 : -1;
        run.pieces.slice(0, -1).forEach((p) => {
          acc += p;
          const x = sg.dir % 2 === 0 ? sg.x0 + sgn * acc : sg.x0, z = sg.dir % 2 === 1 ? sg.y0 + sgn * acc : sg.y0;
          const j = new THREE.Mesh(new THREE.BoxGeometry(sg.dir % 2 === 0 ? 2 : W + 1, H + 1, sg.dir % 2 === 0 ? W + 1 : 2), mat(0x777777));
          j.position.set(x, yMid, z); group.add(j);
        });
      }
      if (inst === "SU") { cable(sg.x0, sg.y0); cable(sg.x1, sg.y1); }
    });
    g.nodes.forEach((n) => {
      if (st.join === "corner") {
        // Corner CR en L: dos brazos de 313 mm exteriores + cuadrado de esquina
        const ex = n.cx + L.DX[n.to] * n.r, ez = n.cy + L.DY[n.to] * n.r;
        addBar(n.x0, n.y0, n.cx, n.cy); addBar(n.cx, n.cy, ex, ez);
        const cm = new THREE.Mesh(new THREE.BoxGeometry(W, H, W), body); cm.position.set(n.cx, yMid, n.cy); group.add(cm);
        const cl = new THREE.Mesh(new THREE.BoxGeometry(W - 8, 3, W - 8), isTech ? techMat : diff); cl.position.set(n.cx, yMid - H / 2 - 1.2, n.cy); group.add(cl);
      } else {
        // Curva: aproximada con segmentos
        const steps = 16;
        const a0 = Math.atan2(n.y0 - (n.cy + L.DY[n.to] * n.r), n.x0 - (n.cx + L.DX[n.to] * n.r));
        const ccx = n.x0 + L.DX[n.to] * n.r, ccz = n.y0 + L.DY[n.to] * n.r; // centro del arco
        const sweep = ((n.to - n.from + 4) % 4) === 1 ? 1 : -1;
        const start = Math.atan2(n.y0 - ccz, n.x0 - ccx);
        let px = n.x0, pz = n.y0;
        for (let i = 1; i <= steps; i++) {
          const a = start + sweep * (Math.PI / 2) * (i / steps);
          const x = ccx + n.r * Math.cos(a), z = ccz + n.r * Math.sin(a);
          addBar(px, pz, x, z); px = x; pz = z;
        }
        void a0;
      }
    });
    // Luz ambiente aproximada (pool en el suelo)
    if (lit) {
      const pl = new THREE.PointLight(kc, 0.6, span * 4); pl.position.set(cxm, yMid - 200, czm); group.add(pl);
    }
    if (firstBuild) fit();
  }

  function fit() {
    if (!ready) return;
    const st = ctx(); if (!st.layout) return;
    const g = L.geometry(st.layout, st.join);
    const bb = g.bbox, cx = (bb.minX + bb.maxX) / 2, cz = (bb.minY + bb.maxY) / 2;
    const span = Math.max(bb.w, bb.h, 1200);
    const inst = (st.sel && st.sel.inst) || "SF";
    const ty = inst === "SU" ? -C.suspensionDrop - C.profileHeight / 2 : inst === "RE" ? 0 : -C.profileHeight / 2;
    controls.target.set(cx, ty, cz);
    camera.position.set(cx - span * 0.55, Math.max(ty - span * 0.6 - 900, -2500), cz + span * 1.6);
    camera.near = 10; camera.far = span * 40; camera.updateProjectionMatrix();
    controls.update();
  }
  function toggleLight() { lightsOn = !lightsOn; lastKey = ""; build(); return lightsOn; }
  function show() { resize(); build(); }
  function snapshot(type) { if (!ready) return null; renderer.render(scene, camera); return renderer.domElement.toDataURL(type || "image/png", 0.88); }

  window.VIEW3D = { init, build, fit, show, resize, toggleLight, snapshot, get ready() { return ready; } };
})();
