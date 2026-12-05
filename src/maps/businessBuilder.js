import * as THREE from 'three';

function makeCanvasTex(w, h, draw, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createBusinessFactory() {
  // ---------- Shared Geometries (Mobile & Laptop 60 FPS Optimization) ----------
  const G = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
    cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    wheel: new THREE.CylinderGeometry(0.36, 0.36, 0.12, 14),
    sphere: new THREE.SphereGeometry(0.5, 10, 8),
    cone: new THREE.ConeGeometry(0.5, 1, 6),
    samosa: new THREE.ConeGeometry(0.11, 0.16, 3),
    steam: new THREE.SphereGeometry(0.16, 7, 5),
    planeWing: new THREE.BoxGeometry(1, 0.12, 1),
  };
  G.wheel.rotateZ(Math.PI / 2);

  // ---------- Shared PBR Materials ----------
  const std = (color, opts = {}) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.82,
      metalness: 0.05,
      envMapIntensity: 0.42,
      ...opts,
    });

  const nightGlowMats = [];
  const makeGlowMat = (color, emissive, baseIntensity = 0.25, nightBoost = 1.4) => {
    const m = std(color, {
      roughness: 0.25,
      metalness: 0.2,
      emissive,
      emissiveIntensity: baseIntensity,
    });
    nightGlowMats.push({ mat: m, base: baseIntensity, boost: nightBoost });
    return m;
  };

  // Realistic Plaster & Subtle Brick Grain Texture
  const plasterTex = makeCanvasTex(
    128,
    128,
    (ctx) => {
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 1800; i++) {
        const v = 195 + ((Math.random() * 48) | 0);
        ctx.fillStyle = `rgb(${v},${v},${v - 4})`;
        ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.04)';
      for (let y = 0; y < 128; y += 16) {
        ctx.fillRect(0, y, 128, 1);
      }
    },
    2,
    2
  );

  // AC Outdoor Unit Grille Texture
  const acTex = makeCanvasTex(128, 96, (ctx) => {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 128, 96);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 124, 92);
    // Fan circular grille
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(46, 48, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    for (let r = 10; r <= 30; r += 7) {
      ctx.beginPath();
      ctx.arc(46, 48, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Side vents
    ctx.fillStyle = '#64748b';
    for (let y = 18; y < 78; y += 9) {
      ctx.fillRect(90, y, 26, 4);
    }
  });

  const MAT = {
    wood: std('#7c4d2b', { roughness: 0.9 }),
    woodLight: std('#a87344', { roughness: 0.88 }),
    woodDark: std('#4a2d18', { roughness: 0.92 }),
    iron: std('#272d36', { metalness: 0.65, roughness: 0.45 }),
    steel: std('#cbd5e1', { metalness: 0.85, roughness: 0.22 }),
    brass: std('#d4a024', { metalness: 0.78, roughness: 0.28 }),
    tire: std('#18181b', { roughness: 0.92 }),
    tankBlack: std('#181b20', { roughness: 0.55, metalness: 0.12 }),
    acUnit: std('#ffffff', { map: acTex, roughness: 0.5, metalness: 0.2 }),
    glass: std('#93c5fd', { transparent: true, opacity: 0.42, roughness: 0.1, metalness: 0.35 }),
    winGlass: makeGlowMat('#6b90b0', '#ffcf7a', 0.1, 0.95),
    blueCyl: std('#1d4ed8', { metalness: 0.35, roughness: 0.4 }),
    redCyl: std('#dc2626', { metalness: 0.35, roughness: 0.4 }),
    kulhad: std('#b8643b', { roughness: 0.92 }),
    chaiLiquid: std('#9c5a27', { roughness: 0.25 }),
    samosaGold: std('#d98a2b', { roughness: 0.78 }),
    chutneyGreen: std('#16a34a', { roughness: 0.45 }),
    chutneyRed: std('#b91c1c', { roughness: 0.45 }),
    sack: std('#c7b18b', { roughness: 0.96 }),
    whiteCloth: std('#f4f1ea', { roughness: 0.86 }),
    autoYellow: std('#eab308', { metalness: 0.25, roughness: 0.38 }),
    autoGreen: std('#15803d', { metalness: 0.2, roughness: 0.45 }),
    skin: std('#c58a5e', { roughness: 0.65 }),
    hair: std('#181412', { roughness: 0.8 }),
    bulbGlow: makeGlowMat('#fef08a', '#facc15', 0.55, 2.2),
    fireGlow: makeGlowMat('#f97316', '#ea580c', 0.85, 1.2),
    flameBlue: makeGlowMat('#38bdf8', '#0ea5e9', 0.9, 0.6),
    runwayRed: makeGlowMat('#ef4444', '#ef4444', 0.5, 1.8),
    runwayCyan: makeGlowMat('#38bdf8', '#38bdf8', 0.5, 1.8),
    steam: new THREE.MeshBasicMaterial({
      color: '#f1f5f9',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
    smoke: new THREE.MeshBasicMaterial({
      color: '#94a3b8',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  };

  // Procedural Stripe Awning Texture (Desi Stall & Shop Look)
  const stripeTex = makeCanvasTex(128, 128, (ctx) => {
    for (let x = 0; x < 128; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? '#dc2626' : '#f8fafc';
      ctx.fillRect(x, 0, 32, 128);
    }
  });
  const awningStripeMat = std('#ffffff', { map: stripeTex, roughness: 0.78 });

  // Mini Desi Chai Menu Board Texture
  const chaiBoardTex = makeCanvasTex(256, 128, (ctx) => {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = '#78350f';
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KULHAD CHAI', 128, 52);
    ctx.fillStyle = '#b45309';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('CUTTING • BUN MASKA', 128, 92);
  });
  const chaiBoardMat = std('#ffffff', { map: chaiBoardTex, roughness: 0.5 });

  // Kirana Shelf Stock Texture
  const shelfTex = makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 256, 256);
    const colors = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#eab308', '#ec4899', '#f8fafc'];
    for (let row = 0; row < 4; row++) {
      const y = 10 + row * 62;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4, y + 44, 248, 8);
      for (let x = 10; x < 242; x += 26) {
        ctx.fillStyle = colors[(row * 7 + x) % colors.length];
        ctx.fillRect(x, y + 6, 20, 38);
      }
    }
  });
  const shelfMat = std('#ffffff', { map: shelfTex, roughness: 0.7 });

  // Mall Glowing LED Billboard Texture
  const mallScreenTex = makeCanvasTex(256, 128, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 256, 128);
    g.addColorStop(0, '#4f46e5');
    g.addColorStop(0.5, '#7c3aed');
    g.addColorStop(1, '#ec4899');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GRAND MALL', 128, 56);
    ctx.fillStyle = '#fde047';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('SHOP • DINE • CINEMA', 128, 94);
  });
  const mallScreenMat = new THREE.MeshStandardMaterial({
    map: mallScreenTex,
    emissive: '#ffffff',
    emissiveMap: mallScreenTex,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  nightGlowMats.push({ mat: mallScreenMat, base: 0.35, boost: 0.9 });

  // Detailed Facade Window Grid Texture (with wall plaster + dark window frames)
  const facadeTex = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#e5ebf2';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 650; i++) {
      const v = 205 + ((Math.random() * 35) | 0);
      ctx.fillStyle = `rgb(${v},${v},${v + 3})`;
      ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
    }
    ctx.fillStyle = '#243547';
    for (const px of [12, 70]) {
      ctx.fillRect(px, 20, 46, 78);
      ctx.fillStyle = '#6f96b8';
      ctx.fillRect(px + 4, 24, 38, 34);
      ctx.fillStyle = '#4f7394';
      ctx.fillRect(px + 4, 62, 38, 32);
      ctx.fillStyle = '#243547';
    }
    // Concrete floor ledge line
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.fillRect(0, 118, 128, 10);
  });

  // Helper to place scaled mesh cleanly
  function addPart(parent, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, castShadow = false) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // Indian Rooftop Black Sintex Water Tank (attaches cleanly to roof group!)
  function addRooftopTank(parent, x, y, z) {
    const tg = new THREE.Group();
    tg.position.set(x, y, z);
    addPart(tg, G.box, MAT.iron, 0, 0.06, 0, 0.82, 0.12, 0.82, false);
    addPart(tg, G.cyl, MAT.tankBlack, 0, 0.56, 0, 0.78, 0.9, 0.78, true);
    addPart(tg, G.cyl, MAT.iron, 0, 1.04, 0, 0.36, 0.08, 0.36, false); // lid
    parent.add(tg);
    return tg;
  }

  // Wall-Mounted AC Outdoor Unit (realistic Indian shop/office detail)
  function addAcUnit(parent, x, y, z, rotY = 0) {
    const ac = addPart(parent, G.box, MAT.acUnit, x, y, z, 0.76, 0.52, 0.32, false);
    ac.rotation.y = rotY;
    return ac;
  }

  // Lightweight Animated Vendor / Staff NPC
  function makeWorker(parent, x, z, shirtHex, animList) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const shirtM = std(shirtHex, { roughness: 0.85 });
    const pantM = std('#293548', { roughness: 0.9 });
    addPart(g, G.cyl8, pantM, -0.1, 0.42, 0, 0.14, 0.84, 0.14, false);
    addPart(g, G.cyl8, pantM, 0.1, 0.42, 0, 0.14, 0.84, 0.14, false);
    const upper = new THREE.Group();
    upper.position.y = 0.86;
    g.add(upper);
    addPart(upper, G.cyl8, shirtM, 0, 0.28, 0, 0.38, 0.56, 0.26, true);
    const head = addPart(upper, G.sphere, MAT.skin, 0, 0.68, 0, 0.24, 0.27, 0.24, false);
    addPart(upper, G.sphere, MAT.hair, 0, 0.74, -0.02, 0.25, 0.18, 0.25, false);
    const armR = addPart(upper, G.cyl8, shirtM, 0.24, 0.26, 0.12, 0.11, 0.42, 0.11, false);
    armR.rotation.x = -0.85;
    addPart(upper, G.cyl8, shirtM, -0.24, 0.24, 0.08, 0.11, 0.42, 0.11, false).rotation.x = -0.5;
    parent.add(g);

    const phase = Math.random() * 6.28;
    animList.push((dt, T) => {
      upper.rotation.y = Math.sin(T * 1.4 + phase) * 0.22;
      armR.rotation.x = -0.85 + Math.sin(T * 3.8 + phase) * 0.25;
      head.rotation.y = Math.sin(T * 0.9 + phase) * 0.18;
    });
    return g;
  }

  // Reusable Rising Steam / Smoke Emitter
  function addSteamEmitter(parent, x, y, z, count, isSmoke, animList) {
    const puffs = [];
    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(G.steam, isSmoke ? MAT.smoke : MAT.steam);
      p.position.set(x, y, z);
      parent.add(p);
      puffs.push({ mesh: p, phase: i / count + Math.random() * 0.2 });
    }
    animList.push((dt, T) => {
      const speed = isSmoke ? 0.38 : 0.65;
      const maxH = isSmoke ? 2.6 : 1.15;
      for (const p of puffs) {
        const cyc = (T * speed + p.phase) % 1;
        p.mesh.position.set(
          x + Math.sin(T * 2 + p.phase * 6) * (isSmoke ? 0.35 : 0.12) + cyc * (isSmoke ? 0.55 : 0.08),
          y + cyc * maxH,
          z + Math.cos(T * 1.7 + p.phase * 5) * 0.08
        );
        const sc = (isSmoke ? 1.1 : 0.48) + cyc * (isSmoke ? 2.1 : 0.75);
        p.mesh.scale.setScalar(sc * (1 - cyc * 0.5));
      }
    });
  }

  // Reusable Parked Auto-Rickshaw Prop
  function addAutoRickshaw(parent, x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    addPart(g, G.wheel, MAT.tire, 0, 0.24, 0.85, 0.65, 0.65, 0.65, false);
    addPart(g, G.wheel, MAT.tire, -0.52, 0.24, -0.68, 0.65, 0.65, 0.65, false);
    addPart(g, G.wheel, MAT.tire, 0.52, 0.24, -0.68, 0.65, 0.65, 0.65, false);
    addPart(g, G.box, MAT.autoGreen, 0, 0.52, -0.05, 1.18, 0.52, 1.95, true);
    addPart(g, G.box, MAT.autoYellow, 0, 1.05, -0.18, 1.14, 0.58, 1.48, true);
    addPart(g, G.box, MAT.glass, 0, 1.02, 0.62, 0.96, 0.44, 0.08, false);
    addPart(g, G.cyl, MAT.bulbGlow, 0, 0.58, 0.96, 0.22, 0.08, 0.22, false).rotation.x = Math.PI / 2;
    parent.add(g);
    return g;
  }

  // Reusable Parked AC Sedan Taxi Prop
  function addTaxiSedan(parent, x, z, rotY, bodyHex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const bodyM = std(bodyHex, { metalness: 0.38, roughness: 0.32 });
    [
      [-0.64, 0.82],
      [0.64, 0.82],
      [-0.64, -0.82],
      [0.64, -0.82],
    ].forEach(([wx, wz]) => addPart(g, G.wheel, MAT.tire, wx, 0.26, wz, 0.72, 0.72, 0.72, false));
    addPart(g, G.box, bodyM, 0, 0.5, 0, 1.42, 0.48, 2.72, true);
    addPart(g, G.box, MAT.winGlass, 0, 0.92, -0.1, 1.22, 0.42, 1.42, true);
    addPart(g, G.box, MAT.autoYellow, 0, 1.2, -0.05, 0.44, 0.16, 0.22, false);
    addPart(g, G.box, MAT.bulbGlow, -0.46, 0.52, 1.37, 0.24, 0.14, 0.05, false);
    addPart(g, G.box, MAT.bulbGlow, 0.46, 0.52, 1.37, 0.24, 0.14, 0.05, false);
    parent.add(g);
    return g;
  }

  // ---------- Master Builder for All 10 Realistic Businesses ----------
  function buildBusiness(b) {
    const root = new THREE.Group();
    const anims = [];
    const baseMat = std(b.color, { map: plasterTex, roughness: 0.78 });
    const darkMat = std(new THREE.Color(b.color).multiplyScalar(0.52), { roughness: 0.8 });
    const accentMat = std(b.accent, { roughness: 0.68 });
    const fac = facadeTex.clone();
    fac.needsUpdate = true;
    const facadeMat = std(b.color, { map: fac, roughness: 0.72 });

    let dynamicBody = null;
    let roofGroup = null;
    let baseH = 3.2;
    const upgradeExtras = [];

    // =========================================================================
    // 1. CHAI KA THELA (Authentic Street Tea Cart + Steam + Kulhads + Menu)
    // =========================================================================
    if (b.id === 'chai') {
      addPart(root, G.box, MAT.wood, 0, 0.78, 0.1, 2.7, 0.72, 1.45, true);
      addPart(root, G.box, MAT.woodLight, 0, 1.18, 0.1, 2.9, 0.09, 1.62, true);
      addPart(root, G.box, MAT.woodDark, 0, 0.38, 0.1, 2.4, 0.08, 1.25, false);
      // Front Kulhad Chai Mini Banner on Cart Front
      addPart(root, G.box, chaiBoardMat, 0, 0.78, 0.85, 1.68, 0.54, 0.04, false);

      [
        [-1.12, -0.62],
        [1.12, -0.62],
        [-1.12, 0.82],
        [1.12, 0.82],
      ].forEach(([wx, wz]) => {
        addPart(root, G.wheel, MAT.tire, wx, 0.36, wz, 1, 1, 1, false);
        addPart(root, G.wheel, MAT.woodDark, wx, 0.36, wz, 0.6, 0.6, 1.1, false);
      });
      addPart(root, G.cyl8, MAT.iron, -1.65, 1.05, -0.35, 0.06, 0.65, 0.06, false).rotation.z = Math.PI / 2;
      addPart(root, G.cyl8, MAT.iron, -1.65, 1.05, 0.55, 0.06, 0.65, 0.06, false).rotation.z = Math.PI / 2;

      [
        [-1.32, -0.62],
        [1.32, -0.62],
        [-1.32, 0.82],
        [1.32, 0.82],
      ].forEach(([px, pz]) => addPart(root, G.cyl8, MAT.iron, px, 1.9, pz, 0.06, 2.3, 0.06, false));
      const canopy = addPart(root, G.box, awningStripeMat, 0, 3.05, 0.12, 3.35, 0.12, 2.2, true);
      canopy.rotation.x = 0.08;
      addPart(root, G.cyl8, MAT.iron, 0, 2.84, 0.45, 0.025, 0.34, 0.025, false);
      addPart(root, G.sphere, MAT.bulbGlow, 0, 2.64, 0.45, 0.18, 0.22, 0.18, false);

      // Commercial Blue Gas Cylinder + Stove + Boiling Chai Patila + Kettle
      addPart(root, G.cyl, MAT.blueCyl, -0.82, 0.62, -0.15, 0.44, 0.72, 0.44, false);
      addPart(root, G.box, MAT.iron, -0.78, 1.28, 0.15, 0.62, 0.12, 0.58, false);
      addPart(root, G.cyl, MAT.flameBlue, -0.78, 1.36, 0.15, 0.24, 0.05, 0.24, false);
      addPart(root, G.cyl, MAT.steel, -0.78, 1.54, 0.15, 0.44, 0.34, 0.44, true);
      addPart(root, G.cyl, MAT.chaiLiquid, -0.78, 1.7, 0.15, 0.4, 0.03, 0.4, false);
      addPart(root, G.cyl, MAT.steel, -0.12, 1.44, 0.32, 0.3, 0.38, 0.3, false);
      addPart(root, G.cyl8, MAT.steel, 0.04, 1.48, 0.32, 0.06, 0.26, 0.06, false).rotation.z = -0.65;
      addSteamEmitter(root, -0.78, 1.76, 0.15, 5, false, anims);

      // Kulhad Stack & Glass Jars (Biscuit, Rusk, Namkeen)
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          addPart(root, G.cyl8, MAT.kulhad, 0.32 + c * 0.16, 1.3 + r * 0.14, 0.48, 0.1, 0.14, 0.1, false);
        }
      }
      [0.45, 0.85, 1.2].forEach((jx, idx) => {
        addPart(root, G.cyl, MAT.glass, jx, 1.42, -0.25, 0.26, 0.38, 0.26, false);
        addPart(
          root,
          G.cyl,
          idx === 1 ? MAT.samosaGold : MAT.woodLight,
          jx,
          1.34,
          -0.25,
          0.2,
          0.2,
          0.2,
          false
        );
        addPart(root, G.cyl, MAT.redCyl, jx, 1.63, -0.25, 0.24, 0.06, 0.24, false);
      });

      // Customer Wooden Bench + Extra Chai Table on Upgrade
      addPart(root, G.box, MAT.wood, -0.9, 0.44, 1.9, 1.6, 0.09, 0.44, true);
      addPart(root, G.box, MAT.woodDark, -1.55, 0.22, 1.9, 0.1, 0.44, 0.38, false);
      addPart(root, G.box, MAT.woodDark, -0.25, 0.22, 1.9, 0.1, 0.44, 0.38, false);

      const extraTable = new THREE.Group();
      addPart(extraTable, G.cyl, MAT.woodLight, 1.45, 0.72, 1.85, 0.85, 0.08, 0.85, true);
      addPart(extraTable, G.cyl8, MAT.iron, 1.45, 0.36, 1.85, 0.1, 0.72, 0.1, false);
      addPart(extraTable, G.cyl8, MAT.kulhad, 1.35, 0.82, 1.82, 0.09, 0.13, 0.09, false);
      addPart(extraTable, G.cyl8, MAT.kulhad, 1.56, 0.82, 1.9, 0.09, 0.13, 0.09, false);
      root.add(extraTable);
      upgradeExtras.push({ obj: extraTable, minLvl: 3 });

      makeWorker(root, 0.05, -0.92, '#e2e8f0', anims);

      // =========================================================================
      // 2. SAMOSA STALL (Kadhai + Glowing Bhatti + Glass Case with Samosas)
      // =========================================================================
    } else if (b.id === 'samosa') {
      addPart(root, G.box, baseMat, 0, 0.62, 0.1, 3.2, 1.24, 1.75, true);
      addPart(root, G.box, MAT.steel, 0, 1.28, 0.1, 3.35, 0.09, 1.88, true);
      [
        [-1.52, -0.7],
        [1.52, -0.7],
        [-1.52, 0.9],
        [1.52, 0.9],
      ].forEach(([px, pz]) => addPart(root, G.cyl8, MAT.iron, px, 1.55, pz, 0.07, 3.1, 0.07, false));
      const roof = addPart(root, G.box, awningStripeMat, 0, 3.1, 0.12, 3.7, 0.14, 2.4, true);
      roof.rotation.x = 0.09;
      addPart(root, G.sphere, MAT.bulbGlow, 0, 2.75, 0.5, 0.18, 0.22, 0.18, false);

      // Large Iron Kadhai + Glowing Bhatti Fire + Steam
      addPart(root, G.cyl, MAT.iron, -0.95, 1.4, 0.18, 0.85, 0.24, 0.85, false);
      addPart(root, G.cyl, MAT.fireGlow, -0.95, 1.32, 0.18, 0.52, 0.14, 0.52, false);
      const kadhai = addPart(root, G.sphere, MAT.iron, -0.95, 1.62, 0.18, 0.98, 0.45, 0.98, true);
      kadhai.scale.y = 0.42;
      addPart(root, G.cyl, MAT.samosaGold, -0.95, 1.72, 0.18, 0.78, 0.05, 0.78, false);
      addSteamEmitter(root, -0.95, 1.82, 0.18, 5, false, anims);

      // Glass Display Case packed with Golden Triangular Samosas
      addPart(root, G.box, MAT.glass, 0.65, 1.72, 0.22, 1.48, 0.78, 0.92, false);
      addPart(root, G.box, MAT.steel, 0.65, 1.34, 0.22, 1.42, 0.04, 0.86, false);
      for (let i = 0; i < 12; i++) {
        const sx = 0.12 + (i % 4) * 0.34;
        const sz = -0.05 + Math.floor(i / 4) * 0.28;
        const sam = addPart(root, G.samosa, MAT.samosaGold, sx, 1.46, sz, 1.2, 1.1, 1.2, false);
        sam.rotation.y = i * 0.7;
      }
      addPart(root, G.cyl, MAT.steel, -0.15, 1.4, 0.68, 0.26, 0.14, 0.26, false);
      addPart(root, G.cyl, MAT.chutneyGreen, -0.15, 1.46, 0.68, 0.22, 0.04, 0.22, false);
      addPart(root, G.cyl, MAT.steel, 0.18, 1.4, 0.68, 0.26, 0.14, 0.26, false);
      addPart(root, G.cyl, MAT.chutneyRed, 0.18, 1.46, 0.68, 0.22, 0.04, 0.22, false);

      const standDesk = new THREE.Group();
      addPart(standDesk, G.box, MAT.wood, 1.6, 1.05, 1.8, 1.2, 0.08, 0.55, true);
      addPart(standDesk, G.cyl8, MAT.iron, 1.15, 0.52, 1.8, 0.08, 1.04, 0.08, false);
      addPart(standDesk, G.cyl8, MAT.iron, 2.05, 0.52, 1.8, 0.08, 1.04, 0.08, false);
      root.add(standDesk);
      upgradeExtras.push({ obj: standDesk, minLvl: 3 });

      makeWorker(root, -0.1, -0.95, '#fef08a', anims);

      // =========================================================================
      // 3. KIRANA STORE (Open Front Dukaan, Stocked Racks, Rice Sacks, Tank & AC)
      // =========================================================================
    } else if (b.id === 'kirana') {
      const body = addPart(root, G.box, facadeMat, 0, 1.65, -0.1, 4.4, 3.3, 3.9, true);
      roofGroup = new THREE.Group();
      roofGroup.position.set(0, 3.46, -0.1);
      addPart(roofGroup, G.box, darkMat, 0, 0, 0, 4.75, 0.34, 4.25, true);
      addRooftopTank(roofGroup, -1.35, 0.17, -1.1);
      root.add(roofGroup);

      // Side Wall AC Outdoor Unit
      addAcUnit(root, 2.34, 2.25, 0.3, Math.PI / 2);

      // Rolled-up Shutter Box + Awning
      addPart(root, G.cyl, MAT.steel, 0, 2.68, 1.9, 0.32, 3.6, 0.32, false).rotation.z = Math.PI / 2;
      const awn = addPart(root, G.box, accentMat, 0, 2.4, 2.38, 4.1, 0.12, 1.1, true);
      awn.rotation.x = 0.24;

      // Stocked Interior Wall + Front Counter + Weighing Scale + Sacks
      addPart(root, G.box, shelfMat, 0, 1.5, 1.86, 3.3, 2.1, 0.08, false);
      addPart(root, G.box, MAT.wood, 0, 0.58, 2.18, 2.8, 1.16, 0.68, true);
      addPart(root, G.box, MAT.steel, 0.65, 1.24, 2.22, 0.44, 0.14, 0.36, false);

      [-1.78, -1.35, 1.72].forEach((sx, idx) => {
        const sack = addPart(root, G.cyl, MAT.sack, sx, 0.46, 2.15 + (idx % 2) * 0.2, 0.52, 0.9, 0.44, true);
        sack.rotation.z = idx === 0 ? 0.1 : -0.08;
      });
      for (let i = 0; i < 4; i++) {
        addPart(
          root,
          G.box,
          i % 2 === 0 ? MAT.redCyl : MAT.autoYellow,
          -1.55,
          2.05 - i * 0.24,
          2.1,
          0.18,
          0.18,
          0.06,
          false
        );
      }

      makeWorker(root, -0.25, 1.52, '#bae6fd', anims);
      dynamicBody = body;
      baseH = 3.6;

      // =========================================================================
      // 4. AUTO STAND (3-Wheeler Autos + Shed + Dispatch Cabin + AC Unit)
      // =========================================================================
    } else if (b.id === 'auto') {
      addPart(root, G.box, baseMat, -1.65, 1.35, -0.4, 1.7, 2.7, 2.4, true);
      addPart(root, G.box, MAT.winGlass, -1.65, 1.55, 0.82, 1.1, 0.9, 0.08, false);
      addAcUnit(root, -2.58, 1.9, -0.4, -Math.PI / 2);
      addPart(root, G.box, darkMat, 0.45, 2.95, 0.1, 5.2, 0.2, 3.9, true);
      [
        [2.85, -1.65],
        [2.85, 1.85],
        [-0.4, 1.85],
      ].forEach(([px, pz]) => addPart(root, G.cyl8, MAT.iron, px, 1.45, pz, 0.14, 2.9, 0.14, true));

      addAutoRickshaw(root, 0.4, 0.45, 0.18);
      const secondAuto = addAutoRickshaw(root, 2.0, 0.25, -0.14);
      upgradeExtras.push({ obj: secondAuto, minLvl: 2 });

      addPart(root, G.box, MAT.wood, -1.5, 0.44, 1.65, 1.45, 0.1, 0.45, true);
      makeWorker(root, -1.65, 1.08, '#fde047', anims);

      // =========================================================================
      // 5. CAB FLEET (AC Sedans + Animated Barrier Gate + Dispatch Office)
      // =========================================================================
    } else if (b.id === 'taxi') {
      addPart(root, G.box, baseMat, -1.75, 1.5, -0.5, 2.0, 3.0, 2.8, true);
      addPart(root, G.box, MAT.winGlass, -1.75, 1.6, 0.92, 1.4, 1.2, 0.08, false);
      addAcUnit(root, -2.84, 2.1, -0.5, -Math.PI / 2);
      addPart(root, G.box, darkMat, 0.45, 3.15, 0, 5.4, 0.22, 4.1, true);
      addPart(root, G.cyl8, MAT.iron, 2.95, 1.55, 1.8, 0.15, 3.1, 0.15, true);
      addPart(root, G.cyl8, MAT.iron, 2.95, 1.55, -1.8, 0.15, 3.1, 0.15, true);

      addPart(root, G.box, MAT.autoYellow, -0.45, 0.55, 2.25, 0.28, 1.1, 0.28, false);
      const gateArm = addPart(root, G.box, MAT.redCyl, 0.65, 0.95, 2.25, 2.2, 0.09, 0.09, false);
      anims.push((dt, T) => {
        gateArm.rotation.z = Math.max(0, Math.sin(T * 0.7)) * 0.95;
      });

      addTaxiSedan(root, 0.55, 0.3, 0.08, '#f8fafc');
      const secondCab = addTaxiSedan(root, 2.25, 0.1, -0.06, '#eab308');
      upgradeExtras.push({ obj: secondCab, minLvl: 2 });

      // =========================================================================
      // 6. ROYAL RASOI (Fine Dining + Lanterns + Tandoor + Rooftop Tank & AC)
      // =========================================================================
    } else if (b.id === 'restaurant') {
      const body = addPart(root, G.box, facadeMat, 0, 1.75, -0.25, 4.7, 3.5, 4.0, true);
      roofGroup = new THREE.Group();
      roofGroup.position.set(0, 3.66, -0.25);
      addPart(roofGroup, G.box, darkMat, 0, 0, 0, 5.05, 0.36, 4.35, true);
      addRooftopTank(roofGroup, -1.5, 0.18, -1.2);
      addPart(roofGroup, G.box, MAT.acUnit, 1.4, 0.44, -1.1, 1.0, 0.52, 0.65, false);
      root.add(roofGroup);

      addPart(root, G.box, MAT.winGlass, 0, 1.35, 1.78, 3.3, 2.1, 0.09, false);
      addPart(root, G.box, accentMat, 0, 2.55, 2.28, 4.2, 0.16, 1.15, true).rotation.x = 0.2;
      [-1.7, 1.7].forEach((lx) => {
        addPart(root, G.sphere, MAT.bulbGlow, lx, 2.25, 1.92, 0.26, 0.34, 0.26, false);
      });
      addPart(root, G.cyl, MAT.kulhad, 2.25, 0.68, 0.9, 0.78, 1.36, 0.78, true);
      addPart(root, G.cyl, MAT.fireGlow, 2.25, 1.38, 0.9, 0.48, 0.08, 0.48, false);
      addSteamEmitter(root, 2.25, 1.48, 0.9, 4, false, anims);

      [-1.95, 1.85].forEach((tx, idx) => {
        const tg = new THREE.Group();
        tg.position.set(tx, 0, 2.55);
        addPart(tg, G.cyl, MAT.whiteCloth, 0, 0.82, 0, 1.15, 0.12, 1.15, true);
        addPart(tg, G.cyl8, MAT.iron, 0, 0.4, 0, 0.1, 0.8, 0.1, false);
        addPart(tg, G.cyl8, MAT.iron, 0, 1.45, 0, 0.06, 1.4, 0.06, false);
        addPart(tg, G.cone, baseMat, 0, 2.2, 0, 1.9, 0.55, 1.9, true);
        addPart(tg, G.sphere, MAT.bulbGlow, 0, 0.95, 0, 0.14, 0.18, 0.14, false);
        root.add(tg);
        if (idx === 1) upgradeExtras.push({ obj: tg, minLvl: 2 });
      });

      dynamicBody = body;
      baseH = 3.8;

      // =========================================================================
      // 7. STEEL FACTORY (Gantry Crane + Steel Pipes + Furnace + Smokestacks)
      // =========================================================================
    } else if (b.id === 'factory') {
      const hall = addPart(root, G.box, baseMat, 0, 2.0, -0.2, 5.4, 4.0, 4.4, true);
      roofGroup = new THREE.Group();
      roofGroup.position.set(0, 4.15, -0.2);
      addPart(roofGroup, G.box, darkMat, 0, 0, 0, 5.6, 0.3, 4.6, true);
      [-1.55, -0.35].forEach((cx) => {
        addPart(roofGroup, G.cyl, MAT.iron, cx, 1.25, -1.0, 0.65, 2.6, 0.65, true);
        addSteamEmitter(roofGroup, cx, 2.6, -1.0, 4, true, anims);
      });
      root.add(roofGroup);

      addPart(root, G.box, accentMat, 0, 3.3, 2.04, 5.4, 0.35, 0.08, false);
      addPart(root, G.box, MAT.iron, -0.8, 1.2, 2.04, 2.1, 2.4, 0.12, false);
      addPart(root, G.box, MAT.fireGlow, -0.8, 0.95, 2.09, 1.5, 1.6, 0.05, false);

      for (let k = 0; k < 3; k++) {
        addPart(root, G.cyl8, MAT.steel, 1.85, 0.24 + k * 0.22, 2.45, 0.22, 2.1, 0.22, true).rotation.z =
          Math.PI / 2;
      }
      addPart(root, G.box, MAT.autoYellow, 1.85, 2.9, 2.45, 2.4, 0.24, 0.24, true);
      addPart(root, G.box, MAT.autoYellow, 0.75, 1.45, 2.45, 0.2, 2.9, 0.2, false);
      addPart(root, G.box, MAT.autoYellow, 2.95, 1.45, 2.45, 0.2, 2.9, 0.2, false);

      dynamicBody = hall;
      baseH = 4.3;

      // =========================================================================
      // 8. GRAND MALL (Glass Atrium + Glowing LED Billboard + Rooftop HVAC)
      // =========================================================================
    } else if (b.id === 'mall') {
      const body = addPart(root, G.box, facadeMat, 0, 2.4, -0.2, 5.5, 4.8, 4.6, true);
      roofGroup = new THREE.Group();
      roofGroup.position.set(0, 4.98, -0.2);
      addPart(roofGroup, G.box, darkMat, 0, 0, 0, 5.8, 0.36, 4.9, true);
      addPart(roofGroup, G.box, MAT.acUnit, -1.4, 0.52, -0.8, 1.4, 0.72, 1.1, false);
      addPart(roofGroup, G.box, MAT.acUnit, 1.4, 0.52, -0.8, 1.4, 0.72, 1.1, false);
      root.add(roofGroup);

      addPart(root, G.box, MAT.winGlass, 0, 2.2, 2.15, 3.1, 3.9, 0.14, false);
      addPart(root, G.box, mallScreenMat, 0, 3.85, 2.26, 3.6, 1.35, 0.12, false);
      addPart(root, G.box, MAT.glass, 0, 1.65, 2.65, 2.8, 0.12, 1.15, false);
      [-2.15, 2.15].forEach((px) => {
        addPart(root, G.box, MAT.whiteCloth, px, 0.35, 2.55, 0.85, 0.7, 0.85, false);
        addPart(root, G.sphere, MAT.autoGreen, px, 0.95, 2.55, 0.85, 0.85, 0.85, false);
      });

      dynamicBody = body;
      baseH = 5.2;

      // =========================================================================
      // 9. TECH PARK (Glass Skyscraper + Rotating Satellite Dish + Crown Spire)
      // =========================================================================
    } else if (b.id === 'it') {
      const body = addPart(root, G.box, MAT.winGlass, 0, 3.3, 0, 4.4, 6.6, 4.2, true);
      roofGroup = new THREE.Group();
      roofGroup.position.set(0, 6.75, 0);
      addPart(roofGroup, G.box, darkMat, 0, 0, 0, 4.7, 0.34, 4.5, true);

      const dishGroup = new THREE.Group();
      dishGroup.position.set(1.2, 0.6, -0.6);
      addPart(dishGroup, G.cyl8, MAT.steel, 0, -0.25, 0, 0.14, 0.6, 0.14, false);
      const dish = addPart(dishGroup, G.cone, MAT.whiteCloth, 0, 0.25, 0.2, 1.1, 0.4, 1.1, false);
      dish.rotation.x = 1.1;
      roofGroup.add(dishGroup);
      anims.push((dt) => {
        dishGroup.rotation.y += dt * 0.9;
      });

      addPart(roofGroup, G.cyl8, MAT.steel, -0.8, 1.35, 0, 0.12, 2.4, 0.12, false);
      addPart(roofGroup, G.sphere, MAT.runwayCyan, -0.8, 2.6, 0, 0.28, 0.28, 0.28, false);
      root.add(roofGroup);

      dynamicBody = body;
      baseH = 7.0;

      // =========================================================================
      // 10. BHARAT AIR (Curved Hangar + ATC Radar + Parked 3D Passenger Jet)
      // =========================================================================
    } else {
      const hangar = new THREE.Mesh(
        new THREE.CylinderGeometry(2.35, 2.35, 4.6, 16, 1, false, 0, Math.PI),
        baseMat
      );
      hangar.rotation.z = Math.PI / 2;
      hangar.rotation.y = Math.PI / 2;
      hangar.position.set(-0.55, 1.35, -0.5);
      hangar.castShadow = true;
      hangar.receiveShadow = true;
      root.add(hangar);
      addPart(root, G.box, darkMat, -0.55, 0.72, -0.5, 4.6, 1.44, 4.4, true);

      addPart(root, G.cyl, MAT.whiteCloth, 2.35, 2.7, -1.3, 1.0, 5.4, 1.0, true);
      addPart(root, G.cyl, MAT.winGlass, 2.35, 5.8, -1.3, 1.9, 0.95, 1.9, true);
      const radar = addPart(root, G.box, accentMat, 2.35, 6.55, -1.3, 1.4, 0.22, 0.16, false);
      anims.push((dt) => {
        radar.rotation.y += dt * 1.9;
      });

      const plane = new THREE.Group();
      plane.position.set(-0.4, 0.72, 2.2);
      plane.rotation.y = 0.22;
      const fuse = addPart(plane, G.cyl, MAT.whiteCloth, 0, 0.2, 0, 0.72, 3.6, 0.72, true);
      fuse.rotation.x = Math.PI / 2;
      const nose = addPart(plane, G.sphere, MAT.whiteCloth, 0, 0.2, 1.8, 0.7, 0.68, 1.15, false);
      nose.scale.set(0.72, 0.68, 1.15);
      addPart(plane, G.box, MAT.winGlass, 0, 0.34, 1.72, 0.44, 0.18, 0.38, false);
      addPart(plane, G.planeWing, MAT.steel, 0, 0.12, 0.1, 4.2, 0.1, 0.95, true);
      addPart(plane, G.cyl8, MAT.iron, -1.1, -0.02, 0.25, 0.34, 0.72, 0.34, false).rotation.x = Math.PI / 2;
      addPart(plane, G.cyl8, MAT.iron, 1.1, -0.02, 0.25, 0.34, 0.72, 0.34, false).rotation.x = Math.PI / 2;
      const tail = addPart(plane, G.box, accentMat, 0, 0.85, -1.45, 0.12, 1.15, 0.75, true);
      tail.rotation.x = -0.25;
      addPart(plane, G.planeWing, MAT.steel, 0, 0.28, -1.52, 1.5, 0.08, 0.42, false);
      root.add(plane);

      [-2.4, 2.4].forEach((rx) => {
        addPart(root, G.sphere, MAT.runwayCyan, rx, 0.18, 2.8, 0.22, 0.22, 0.22, false);
      });
      addPart(root, G.sphere, MAT.runwayRed, 2.35, 6.85, -1.3, 0.24, 0.24, 0.24, false);
    }

    function setLevel(level) {
      root.visible = level > 0;
      if (level <= 0) return;

      if (dynamicBody) {
        const growth = 1 + (level - 1) * 0.11;
        const h = (baseH - 0.3) * growth;
        dynamicBody.scale.y = h;
        dynamicBody.position.y = h / 2;
        if (roofGroup) roofGroup.position.y = h + 0.18;
        if (fac) fac.repeat.set(1, Math.max(1, Math.round(growth * 1.4)));
      }
      upgradeExtras.forEach((ex) => {
        ex.obj.visible = level >= ex.minLvl;
      });
    }

    return {
      root,
      setLevel,
      update(dt, T) {
        if (!root.visible) return;
        for (let i = 0; i < anims.length; i++) anims[i](dt, T);
      },
    };
  }

  function updateSharedNightGlow(nightFactor) {
    for (let i = 0; i < nightGlowMats.length; i++) {
      const n = nightGlowMats[i];
      n.mat.emissiveIntensity = n.base + nightFactor * n.boost;
    }
  }

  return {
    buildBusiness,
    updateSharedNightGlow,
  };
}