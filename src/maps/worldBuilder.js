import * as THREE from 'three';
import {
  HOME_POS,
  ROADS,
  LANDMARKS,
  TRAFFIC_LANES,
  getPlotPos,
} from './mapConfig.js';
import { createBusinessFactory } from './businessBuilder.js';

// Inner Ring se Outer Ring ko jodne wale 4 clean boulevard angles (degrees)
export const BOULEVARD_ANGLES = [48, 135, 235, 332];

export function buildWorld(scene, { BIZ, initialLevels, initialManagers }) {
  // Deterministic PRNG taaki trees/skyline/hills har baar same jagah par rahein
  let seed = 23;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- Helpers & Procedural Textures ----------
  const M = (c, o = {}) =>
    new THREE.MeshStandardMaterial({
      color: c,
      roughness: 0.84,
      metalness: 0.04,
      envMapIntensity: 0.4,
      ...o,
    });

  const box = new THREE.BoxGeometry(1, 1, 1);

  const mesh = (g, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    return o;
  };

  const shadow = (o, cast = true, receive = true) => {
    o.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = cast;
        m.receiveShadow = receive;
      }
    });
    return o;
  };

  function canvasTex(w, h, draw, repeat = 0) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) t.repeat.set(repeat, repeat);
    return t;
  }

  function createSignTexture(title, accent, owned) {
    return canvasTex(512, 128, (ctx, w, h) => {
      ctx.fillStyle = owned ? '#0f172a' : '#1e2530';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = owned ? accent : '#64748b';
      ctx.fillRect(0, 0, w, 14);
      ctx.fillRect(0, h - 10, w, 10);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 20, w - 16, h - 36);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 42px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, w / 2, h / 2 + 2);
    });
  }

  const windowGlowMats = [];
  function makeWindowMat(baseColor = '#6f8ea8') {
    const m = M(baseColor, {
      roughness: 0.2,
      metalness: 0.48,
      emissive: '#ffcf7a',
      emissiveIntensity: 0.08,
    });
    windowGlowMats.push(m);
    return m;
  }

  const businessFactory = createBusinessFactory();
  const roadMats = []; // Wet-road rain reflection targets
  const lampPts = [];
  const radars = [];
  const fountainDrops = [];
  const colliders = [];

  // ---------- 1. Terrain, Sidewalks & Asphalt Road Texture ----------
  const grassTex = canvasTex(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#b9c0b2';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 6500; i++) {
        const v = 148 + ((Math.random() * 96) | 0);
        ctx.fillStyle = `rgb(${v},${v + 5},${v - 4})`;
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2 + Math.random() * 4);
      }
    },
    84
  );

  const groundM = M('#5a8c50', { map: grassTex, roughness: 0.98 });
  const ground = mesh(new THREE.PlaneGeometry(360, 360), groundM);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const roadTex = canvasTex(128, 256, (ctx) => {
    ctx.fillStyle = '#363b42';
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 2400; i++) {
      const v = 46 + ((Math.random() * 30) | 0);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(Math.random() * 128, Math.random() * 256, 2, 2);
    }
    ctx.fillStyle = '#d8dee8';
    ctx.fillRect(6, 0, 3, 256);
    ctx.fillRect(119, 0, 3, 256);
    ctx.fillStyle = '#f2c94c';
    for (let y = 10; y < 256; y += 44) ctx.fillRect(62, y, 4, 24);
  });

  const sidewalkTex = canvasTex(
    128,
    128,
    (ctx) => {
      ctx.fillStyle = '#9aa1ab';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(30,41,59,0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 128; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 128);
        ctx.moveTo(0, i);
        ctx.lineTo(128, i);
        ctx.stroke();
      }
    },
    18
  );
  const sidewalkMat = M('#b8bec7', { map: sidewalkTex, roughness: 0.94 });

  const zebraTex = canvasTex(128, 64, (ctx) => {
    ctx.clearRect(0, 0, 128, 64);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    for (let x = 8; x < 120; x += 22) {
      ctx.fillRect(x, 6, 12, 52);
    }
  });
  const zebraMat = new THREE.MeshBasicMaterial({
    map: zebraTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  const zebraGeo = new THREE.PlaneGeometry(3.2, 1.5);
  zebraGeo.rotateX(-Math.PI / 2);

  function addRoadStrip(x1, z1, x2, z2, width = ROADS.avenueWidth, addLamps = true) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.6) return;
    const rt = roadTex.clone();
    rt.needsUpdate = true;
    rt.repeat.set(1, len / 9);
    const pg = new THREE.PlaneGeometry(width, len);
    pg.rotateX(-Math.PI / 2);
    const stripMat = M('#ffffff', {
      map: rt,
      roughness: 0.94,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    roadMats.push({ mat: stripMat, dryHex: 0xffffff, wetHex: 0x9aa6b8 });

    const q = mesh(pg, stripMat, (x1 + x2) / 2, 0.032, (z1 + z2) / 2);
    q.rotation.y = Math.atan2(dx, dz);
    q.receiveShadow = true;
    scene.add(q);

    if (addLamps && len > 5.5) {
      const ux = dx / len;
      const uz = dz / len;
      const stops = len > 18 ? [0.22, 0.52, 0.8] : [0.35, 0.72];
      stops.forEach((f, idx) => {
        const side = idx % 2 === 0 ? 1 : -1;
        const px = x1 + dx * f - uz * (width * 0.5 + 0.85) * side;
        const pz = z1 + dz * f + ux * (width * 0.5 + 0.85) * side;
        lampPts.push([px, pz]);
      });
    }
  }

  // ---------- 2. Central RUXY Chowk, Footpaths, Ring Roads & Traffic Signals ----------
  const sigRedMat = new THREE.MeshStandardMaterial({ color: '#450a0a', emissive: '#ef4444', emissiveIntensity: 0.2, roughness: 0.25 });
  const sigAmbMat = new THREE.MeshStandardMaterial({ color: '#451a03', emissive: '#f59e0b', emissiveIntensity: 0.1, roughness: 0.25 });
  const sigGrnMat = new THREE.MeshStandardMaterial({ color: '#052e16', emissive: '#22c55e', emissiveIntensity: 0.2, roughness: 0.25 });

  {
    const { islandRadius, innerMin, innerMax, outerMin, outerMax } = ROADS;
    const island = mesh(
      new THREE.CylinderGeometry(islandRadius - 0.25, islandRadius, 0.22, 52),
      M('#b8b3a8', { roughness: 0.9 }),
      0,
      0.11,
      0
    );
    const curb = mesh(
      new THREE.TorusGeometry(islandRadius - 0.1, 0.16, 8, 52),
      M('#ddd8ce'),
      0,
      0.16,
      0
    );
    curb.rotation.x = Math.PI / 2;

    // RUXY Chowk Monument
    const monBase = mesh(new THREE.CylinderGeometry(1.5, 1.95, 0.5, 8), M('#c8c2b6'), 0, 0.45, 0);
    const monPillar = mesh(
      new THREE.CylinderGeometry(0.45, 0.65, 2.6, 12),
      M('#e2ded5', { metalness: 0.12 }),
      0,
      1.95,
      0
    );
    const monRing = mesh(
      new THREE.TorusGeometry(1.05, 0.09, 10, 28),
      M('#eab308', { metalness: 0.78, roughness: 0.24, emissive: '#6e4a00', emissiveIntensity: 0.2 }),
      0,
      3.55,
      0
    );
    const monCore = mesh(
      new THREE.OctahedronGeometry(0.42),
      M('#38bdf8', { metalness: 0.5, roughness: 0.2, emissive: '#0284c7', emissiveIntensity: 0.45 }),
      0,
      3.55,
      0
    );
    radars.push(monRing, monCore);
    colliders.push({ x: 0, z: 0, r: 2.25 });

    // Footpath / Sidewalk Rings bordering both Ring Roads
    const innerFootpath = mesh(new THREE.RingGeometry(innerMax, innerMax + 1.15, 68), sidewalkMat, 0, 0.042, 0);
    innerFootpath.rotation.x = -Math.PI / 2;
    const outerFootpathIn = mesh(new THREE.RingGeometry(outerMin - 1.1, outerMin, 92), sidewalkMat, 0, 0.04, 0);
    outerFootpathIn.rotation.x = -Math.PI / 2;
    const outerFootpathOut = mesh(new THREE.RingGeometry(outerMax, outerMax + 1.15, 92), sidewalkMat, 0, 0.04, 0);
    outerFootpathOut.rotation.x = -Math.PI / 2;

    const ringRoadMat = M('#363b42', { roughness: 0.94 });
    roadMats.push({ mat: ringRoadMat, dryHex: 0x363b42, wetHex: 0x1e242c });

    const innerMid = (innerMin + innerMax) / 2;
    const innerRoad = mesh(new THREE.RingGeometry(innerMin, innerMax, 68), ringRoadMat, 0, 0.03, 0);
    innerRoad.rotation.x = -Math.PI / 2;
    const innerDash = mesh(
      new THREE.RingGeometry(innerMid - 0.07, innerMid + 0.07, 68),
      M('#f2c94c', { roughness: 0.9 }),
      0,
      0.04,
      0
    );
    innerDash.rotation.x = -Math.PI / 2;

    const outerMid = (outerMin + outerMax) / 2;
    const outerRoad = mesh(new THREE.RingGeometry(outerMin, outerMax, 92), ringRoadMat, 0, 0.028, 0);
    outerRoad.rotation.x = -Math.PI / 2;
    const outerDash = mesh(
      new THREE.RingGeometry(outerMid - 0.08, outerMid + 0.08, 92),
      M('#f2c94c', { roughness: 0.9 }),
      0,
      0.038,
      0
    );
    outerDash.rotation.x = -Math.PI / 2;

    [
      island,
      innerFootpath,
      outerFootpathIn,
      outerFootpathOut,
      innerRoad,
      innerDash,
      outerRoad,
      outerDash,
    ].forEach((o) => (o.receiveShadow = true));

    scene.add(
      island,
      curb,
      shadow(monBase),
      shadow(monPillar),
      shadow(monRing),
      shadow(monCore),
      innerFootpath,
      outerFootpathIn,
      outerFootpathOut,
      innerRoad,
      innerDash,
      outerRoad,
      outerDash
    );

    // 4 Radial Connector Boulevards + Painted Zebra Crossings + Traffic Signals
    const sigPoleMat = M('#1f2937', { metalness: 0.7, roughness: 0.35 });
    const sigPoleGeo = new THREE.CylinderGeometry(0.07, 0.09, 3.8, 8);
    const sigBoxGeo = new THREE.BoxGeometry(0.32, 0.92, 0.28);
    const sigLensGeo = new THREE.SphereGeometry(0.095, 8, 6);

    BOULEVARD_ANGLES.forEach((deg) => {
      const a = (deg * Math.PI) / 180;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      addRoadStrip(
        ca * (innerMax - 0.3),
        sa * (innerMax - 0.3),
        ca * (outerMin + 0.3),
        sa * (outerMin + 0.3),
        3.4,
        true
      );

      // Zebra Crossings near inner & outer ring junctions
      [innerMax + 1.55, outerMin - 1.55].forEach((zr) => {
        const zMesh = mesh(zebraGeo, zebraMat, ca * zr, 0.052, sa * zr);
        zMesh.rotation.y = Math.atan2(ca, sa);
        scene.add(zMesh);
      });

      // Traffic Signal Post at Inner Boulevard Junction
      const sigG = new THREE.Group();
      const sx = ca * (innerMax + 0.9) - sa * 2.25;
      const sz = sa * (innerMax + 0.9) + ca * 2.25;
      sigG.position.set(sx, 0, sz);
      sigG.rotation.y = Math.atan2(-sx, -sz);
      sigG.add(
        mesh(sigPoleGeo, sigPoleMat, 0, 1.9, 0),
        mesh(sigBoxGeo, sigPoleMat, 0, 3.65, 0),
        mesh(sigLensGeo, sigRedMat, 0, 3.92, 0.14),
        mesh(sigLensGeo, sigAmbMat, 0, 3.65, 0.14),
        mesh(sigLensGeo, sigGrnMat, 0, 3.38, 0.14)
      );
      scene.add(sigG);
    });

    // Instanced Chowk Perimeter Bollards & Roadside Dustbins
    const bollardGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.68, 8);
    const bollardMat = M('#334155', { metalness: 0.6, roughness: 0.4 });
    const bollardCount = 12;
    const bollards = new THREE.InstancedMesh(bollardGeo, bollardMat, bollardCount);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const sc = new THREE.Vector3(1, 1, 1);
    const v = new THREE.Vector3();
    for (let i = 0; i < bollardCount; i++) {
      const a = (i / bollardCount) * Math.PI * 2;
      bollards.setMatrixAt(i, m4.compose(v.set(Math.cos(a) * 6.55, 0.52, Math.sin(a) * 6.55), q, sc));
    }
    scene.add(bollards);

    const binGeo = new THREE.CylinderGeometry(0.24, 0.2, 0.66, 10);
    const binMat = M('#15803d', { roughness: 0.65 });
    const binAngles = [12, 82, 165, 205, 290];
    const bins = new THREE.InstancedMesh(binGeo, binMat, binAngles.length);
    binAngles.forEach((deg, idx) => {
      const a = (deg * Math.PI) / 180;
      const r = innerMax + 0.72;
      bins.setMatrixAt(idx, m4.compose(v.set(Math.cos(a) * r, 0.36, Math.sin(a) * r), q, sc));
    });
    scene.add(bins);
  }

  // ---------- 3. City Landmarks (Central Green Park & Skyline Helipad) ----------
  const helipadBeaconMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  // Landmark: Central Green Park
  {
    const pk = LANDMARKS.find((l) => l.id === 'park');
    if (pk) {
      const g = new THREE.Group();
      g.position.set(pk.x, 0, pk.z);
      scene.add(g);

      const border = mesh(new THREE.CylinderGeometry(5.6, 5.8, 0.12, 36), M('#cbd5e1', { roughness: 0.92 }), 0, 0.06, 0);
      const lawn = mesh(new THREE.CylinderGeometry(4.8, 4.9, 0.15, 36), M('#3d8b47', { roughness: 0.96 }), 0, 0.08, 0);
      border.receiveShadow = true;
      lawn.receiveShadow = true;

      const basin = mesh(new THREE.CylinderGeometry(1.85, 2.05, 0.55, 24), M('#cbd5e1'), 0, 0.34, 0);
      const water = mesh(
        new THREE.CylinderGeometry(1.62, 1.62, 0.08, 24),
        M('#38bdf8', { roughness: 0.15, metalness: 0.25, emissive: '#0369a1', emissiveIntensity: 0.18 }),
        0,
        0.58,
        0
      );
      const spout = mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.25, 12), M('#e2e8f0'), 0, 0.82, 0);
      g.add(border, lawn, shadow(basin), water, shadow(spout));

      const dropGeo = new THREE.SphereGeometry(0.11, 8, 6);
      const dropMat = new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.85 });
      for (let k = 0; k < 10; k++) {
        const drop = mesh(dropGeo, dropMat, 0, 1.5, 0);
        g.add(drop);
        fountainDrops.push({ mesh: drop, angle: (k / 10) * Math.PI * 2, phase: k * 0.62 });
      }

      const woodM = M('#7c4a26');
      const ironM = M('#1e293b', { metalness: 0.6 });
      for (let b = 0; b < 4; b++) {
        const a = (b / 4) * Math.PI * 2 + 0.4;
        const bg = new THREE.Group();
        bg.position.set(Math.cos(a) * 3.7, 0.15, Math.sin(a) * 3.7);
        bg.rotation.y = -a + Math.PI / 2;
        const seat = mesh(box, woodM, 0, 0.42, 0);
        seat.scale.set(1.45, 0.1, 0.48);
        const back = mesh(box, woodM, 0, 0.72, -0.2);
        back.scale.set(1.45, 0.36, 0.08);
        const leg1 = mesh(box, ironM, -0.58, 0.21, 0);
        leg1.scale.set(0.08, 0.42, 0.42);
        const leg2 = mesh(box, ironM, 0.58, 0.21, 0);
        leg2.scale.set(0.08, 0.42, 0.42);
        bg.add(seat, back, leg1, leg2);
        g.add(shadow(bg));
      }

      const pl = Math.hypot(pk.x, pk.z);
      const ux = pk.x / pl;
      const uz = pk.z / pl;
      addRoadStrip(ux * (ROADS.innerMax - 0.3), uz * (ROADS.innerMax - 0.3), ux * (pl - 5.4), uz * (pl - 5.4), 2.8, false);
      colliders.push({ x: pk.x, z: pk.z, r: 2.25 });
    }
  }

  // Landmark: Skyline Helipad
  {
    const hp = LANDMARKS.find((l) => l.id === 'helipad');
    if (hp) {
      const g = new THREE.Group();
      g.position.set(hp.x, 0, hp.z);
      scene.add(g);

      const hTex = canvasTex(256, 256, (ctx) => {
        ctx.fillStyle = '#293240';
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(128, 128, 108, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(78, 66, 22, 124);
        ctx.fillRect(156, 66, 22, 124);
        ctx.fillRect(96, 118, 64, 20);
      });

      const base = mesh(new THREE.CylinderGeometry(5.1, 5.45, 0.34, 32), M('#475569'), 0, 0.17, 0);
      const deck = mesh(new THREE.CircleGeometry(4.85, 32), M('#ffffff', { map: hTex, roughness: 0.85 }), 0, 0.35, 0);
      deck.rotation.x = -Math.PI / 2;
      base.receiveShadow = true;
      deck.receiveShadow = true;
      g.add(base, deck);

      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const b = mesh(new THREE.SphereGeometry(0.18, 10, 8), helipadBeaconMat, Math.cos(a) * 4.85, 0.42, Math.sin(a) * 4.85);
        g.add(b);
      }

      addRoadStrip(0, ROADS.outerMax - 0.3, 0, hp.z - 5.1, 3.2, false);
    }
  }

  // ---------- 4. Evolving Home (Jhuggi -> Pucca House -> Bungalow -> Luxury Villa) ----------
  const homeGroup = new THREE.Group();
  homeGroup.position.set(HOME_POS.x, 0, HOME_POS.z);
  homeGroup.rotation.y = Math.atan2(-HOME_POS.x, -HOME_POS.z);
  scene.add(homeGroup);
  colliders.push({ x: HOME_POS.x, z: HOME_POS.z, r: 3.1 });

  {
    const hl = Math.hypot(HOME_POS.x, HOME_POS.z);
    const ux = HOME_POS.x / hl;
    const uz = HOME_POS.z / hl;
    addRoadStrip(ux * (ROADS.innerMax - 0.3), uz * (ROADS.innerMax - 0.3), ux * (hl - 3.0), uz * (hl - 3.0), 2.6, false);
  }

  const homePad = mesh(new THREE.CylinderGeometry(3.8, 4.0, 0.12, 24), M('#8a9099', { roughness: 0.94 }), 0, 0.06, 0);
  homePad.receiveShadow = true;
  homeGroup.add(homePad);

  const homeWinMat = makeWindowMat('#7da2c2');
  const homeTiers = [0, 1, 2, 3].map((tier) => {
    const g = new THREE.Group();
    if (tier === 0) {
      const wall = mesh(box, M('#7d5e42'), 0, 0.85, 0);
      wall.scale.set(2.8, 1.7, 2.2);
      const tarp = mesh(box, M('#265f9e', { roughness: 0.65 }), 0, 1.82, 0);
      tarp.scale.set(3.2, 0.12, 2.6);
      tarp.rotation.z = 0.1;
      const door = mesh(box, M('#3d2c1e'), 0, 0.65, 1.12);
      door.scale.set(0.75, 1.3, 0.08);
      g.add(wall, tarp, door);
    } else if (tier === 1) {
      const base = mesh(box, M('#d8cbb8'), 0, 1.25, 0);
      base.scale.set(3.4, 2.5, 2.8);
      const roof = mesh(box, M('#9c4a38'), 0, 2.65, 0);
      roof.scale.set(3.8, 0.35, 3.2);
      const win = mesh(box, homeWinMat, -0.95, 1.4, 1.42);
      win.scale.set(0.85, 0.75, 0.08);
      const door = mesh(box, M('#4d3320'), 0.65, 0.9, 1.42);
      door.scale.set(0.85, 1.8, 0.08);
      g.add(base, roof, win, door);
    } else if (tier === 2) {
      const f1 = mesh(box, M('#ece6db'), 0, 1.25, 0);
      f1.scale.set(4.1, 2.5, 3.3);
      const f2 = mesh(box, M('#ded6c8'), -0.3, 3.4, -0.15);
      f2.scale.set(3.2, 1.9, 2.8);
      const slab = mesh(box, M('#475569'), 0, 2.55, 0.2);
      slab.scale.set(4.4, 0.2, 3.8);
      const w1 = mesh(box, homeWinMat, -1.0, 1.4, 1.67);
      w1.scale.set(1.2, 1.0, 0.08);
      const w2 = mesh(box, homeWinMat, -0.3, 3.45, 1.28);
      w2.scale.set(1.8, 0.95, 0.08);
      const door = mesh(box, M('#3a291e'), 1.05, 0.95, 1.67);
      door.scale.set(0.95, 1.9, 0.08);
      g.add(f1, f2, slab, w1, w2, door);
    } else {
      const f1 = mesh(box, M('#f4f1ea'), 0, 1.35, 0);
      f1.scale.set(4.6, 2.7, 3.8);
      const f2 = mesh(box, M('#e8e2d5'), 0, 3.8, -0.1);
      f2.scale.set(4.1, 2.2, 3.4);
      const trim = mesh(box, M('#d4a73d', { metalness: 0.7, roughness: 0.3 }), 0, 2.72, 0.1);
      trim.scale.set(4.9, 0.18, 4.1);
      const crown = mesh(box, M('#d4a73d', { metalness: 0.7, roughness: 0.3 }), 0, 4.98, -0.1);
      crown.scale.set(4.3, 0.18, 3.6);
      const glass1 = mesh(box, homeWinMat, 0, 1.45, 1.92);
      glass1.scale.set(3.2, 1.8, 0.08);
      const glass2 = mesh(box, homeWinMat, 0, 3.8, 1.62);
      glass2.scale.set(3.0, 1.35, 0.08);
      [-2.0, 2.0].forEach((px) => {
        const col = mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.6, 10), M('#f4f1ea'), px, 1.3, 2.05);
        g.add(col);
      });
      g.add(f1, f2, trim, crown, glass1, glass2);
    }
    homeGroup.add(shadow(g));
    return g;
  });

  function setHomeTier(tierIndex) {
    homeTiers.forEach((hg, idx) => {
      hg.visible = idx === tierIndex;
    });
  }

  // ---------- 5. Full Indian Metro Skyline (Instanced High-Rises — Only 3 Draw Calls!) ----------
  let skylineTowerMat = null;
  {
    const skyDiffTex = canvasTex(128, 256, (ctx) => {
      ctx.fillStyle = '#cfd6df';
      ctx.fillRect(0, 0, 128, 256);
      for (let row = 0; row < 8; row++) {
        const y = 8 + row * 31;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.15)';
        ctx.fillRect(0, y + 24, 128, 3);
        for (let col = 0; col < 4; col++) {
          const x = 8 + col * 30;
          ctx.fillStyle = (row + col) % 3 === 0 ? '#2b4259' : '#3d5670';
          ctx.fillRect(x, y, 20, 19);
        }
      }
    });

    const skyEmisTex = canvasTex(128, 256, (ctx) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 128, 256);
      let s2 = 91;
      const r2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
      for (let row = 0; row < 8; row++) {
        const y = 8 + row * 31;
        for (let col = 0; col < 4; col++) {
          if (r2() > 0.42) {
            const x = 8 + col * 30;
            ctx.fillStyle = r2() > 0.28 ? '#ffe29a' : '#93c5fd';
            ctx.fillRect(x + 2, y + 2, 16, 15);
          }
        }
      }
    });

    skylineTowerMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: skyDiffTex,
      emissive: '#ffffff',
      emissiveMap: skyEmisTex,
      emissiveIntensity: 0.08,
      roughness: 0.72,
      metalness: 0.14,
    });

    const roofCapMat = M('#334155', { roughness: 0.85 });
    const tankMat = M('#181b20', { roughness: 0.55 });

    const towerCount = 44;
    const towers = new THREE.InstancedMesh(box, skylineTowerMat, towerCount);
    const caps = new THREE.InstancedMesh(box, roofCapMat, towerCount);
    const tanks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.65, 0.65, 1.25, 8), tankMat, towerCount);

    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const col = new THREE.Color();
    const palette = ['#cbd5e1', '#e2d9c8', '#b8c4d4', '#d6ccc2', '#94a3b8', '#c7d2de'];

    for (let i = 0; i < towerCount; i++) {
      const a = (i / towerCount) * Math.PI * 2 + (rnd() - 0.5) * 0.09;
      const r = 68 + rnd() * 34;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const w = 6 + rnd() * 6.5;
      const d = 6 + rnd() * 6.5;
      const h = 11 + rnd() * 24;

      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a);
      towers.setMatrixAt(i, m4.compose(v.set(x, h / 2, z), q, sc.set(w, h, d)));
      caps.setMatrixAt(i, m4.compose(v.set(x, h + 0.35, z), q, sc.set(w + 0.4, 0.7, d + 0.4)));
      tanks.setMatrixAt(i, m4.compose(v.set(x, h + 1.25, z), q, sc.set(1, 1, 1)));
      col.set(palette[i % palette.length]);
      towers.setColorAt(i, col);
    }

    towers.receiveShadow = true;
    scene.add(towers, caps, tanks);
  }

  // ---------- 6. Distant Hills & Drifting Clouds ----------
  const hillM = M('#4f6b4b', { roughness: 1 });
  const hillG = new THREE.SphereGeometry(1, 14, 9);
  for (let n = 0; n < 20; n++) {
    const a = (n / 20) * Math.PI * 2 + rnd() * 0.2;
    const r = 122 + rnd() * 28;
    const m = mesh(hillG, hillM, Math.cos(a) * r, -1, Math.sin(a) * r);
    m.scale.set(18 + rnd() * 16, 7 + rnd() * 11, 18 + rnd() * 16);
    scene.add(m);
  }

  const cloudM = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const cloudG = new THREE.SphereGeometry(1, 10, 6);
  const clouds = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      const s = mesh(cloudG, cloudM, j * 5.2 - 5.2, rnd() * 2, rnd() * 3);
      s.scale.set(7 + rnd() * 4.5, 2.8 + rnd() * 1.4, 5 + rnd() * 2.5);
      g.add(s);
    }
    g.position.set((rnd() - 0.5) * 260, 52 + rnd() * 16, (rnd() - 0.5) * 260);
    scene.add(g);
    clouds.push(g);
  }

  // ---------- 7. All 10 Realistic Businesses (Powered by businessBuilder.js) ----------
  const goldM = M('#f4bd32', {
    emissive: '#754d00',
    metalness: 0.62,
    roughness: 0.3,
    envMapIntensity: 1.25,
  });
  const ringG = new THREE.RingGeometry(4.25, 4.75, 44);
  const pileG = new THREE.BoxGeometry(1.1, 1, 0.68);
  const padMat = M('#868d96', { map: sidewalkTex, roughness: 0.94 });

  const plots = BIZ.map((b, i) => {
    const g = new THREE.Group();
    const pos = getPlotPos(i);
    const p = new THREE.Vector3(pos.x, 0, pos.z);
    g.position.copy(p);
    g.rotation.y = Math.atan2(-p.x, -p.z);
    scene.add(g);

    const pl = Math.hypot(p.x, p.z);
    const ux = p.x / pl;
    const uz = p.z / pl;
    const roadStart = pl > 36 ? ROADS.outerMax - 0.3 : ROADS.innerMax - 0.3;
    const roadEnd = pl - 4.7;
    if (roadEnd - roadStart > 0.6) {
      addRoadStrip(ux * roadStart, uz * roadStart, ux * roadEnd, uz * roadEnd, 3.2, true);
    }

    const pad = mesh(new THREE.CylinderGeometry(4.75, 4.95, 0.12, 28), padMat, 0, 0.06, 0);
    pad.receiveShadow = true;
    g.add(pad);

    const ring = mesh(
      ringG,
      new THREE.MeshBasicMaterial({ color: '#f5b82e', transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
      0,
      0.13,
      0
    );
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);

    const signTexOwned = createSignTexture(b.tag, b.color, true);
    const signTexLocked = createSignTexture(b.tag, '#64748b', false);
    const signMat = new THREE.MeshStandardMaterial({
      map: signTexLocked,
      roughness: 0.4,
      emissive: '#ffffff',
      emissiveMap: signTexLocked,
      emissiveIntensity: 0.16,
    });
    const signBoard = mesh(new THREE.BoxGeometry(2.8, 0.72, 0.14), signMat, 0, 2.05, 0);
    const signP1 = mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.0, 8), M('#334155', { metalness: 0.6 }), -1.1, 1.0, 0);
    const signP2 = mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.0, 8), M('#334155', { metalness: 0.6 }), 1.1, 1.0, 0);
    const signGroup = new THREE.Group();
    signGroup.add(signBoard, signP1, signP2);
    g.add(shadow(signGroup));

    const biz = businessFactory.buildBusiness(b);
    g.add(biz.root);

    const pile = mesh(pileG, goldM, 3.15, 0, 2.55);
    pile.castShadow = true;
    g.add(pile);

    return {
      p,
      g,
      ring,
      signGroup,
      signBoard,
      signMat,
      signTexOwned,
      signTexLocked,
      biz,
      pile,
      acc: 0,
      lt: 0,
    };
  });

  function updatePlotVisual(i, level, hasManager) {
    const o = plots[i];
    if (!o) return;
    o.biz.setLevel(level);
    if (level > 0) {
      o.signMat.map = o.signTexOwned;
      o.signMat.emissiveMap = o.signTexOwned;
      o.signMat.needsUpdate = true;
      o.signGroup.position.set(-2.9, 0, 2.65);
      o.signGroup.rotation.y = 0.28;
      o.signGroup.scale.setScalar(0.82);
      o.ring.material.color.set(hasManager ? '#38bdf8' : '#34d399');
    } else {
      o.signMat.map = o.signTexLocked;
      o.signMat.emissiveMap = o.signTexLocked;
      o.signMat.needsUpdate = true;
      o.signGroup.position.set(0, 0, 0.4);
      o.signGroup.rotation.y = 0;
      o.signGroup.scale.setScalar(1.0);
      o.ring.material.color.set('#f5b82e');
    }
  }

  BIZ.forEach((_, i) => updatePlotVisual(i, initialLevels[i] || 0, !!initialManagers[i]));

  // ---------- 8. Street Lamps (Auto glow at night) ----------
  const lampHeadMat = new THREE.MeshStandardMaterial({
    color: '#fff6d6',
    emissive: '#ffdf85',
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });
  {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.25;
      lampPts.push([Math.cos(a) * (ROADS.innerMax + 0.8), Math.sin(a) * (ROADS.innerMax + 0.8)]);
    }
    const n = lampPts.length;
    const pole = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.06, 0.1, 3.8, 7),
      M('#262b33', { metalness: 0.65, roughness: 0.45 }),
      n
    );
    const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 10, 8), lampHeadMat, n);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const sc = new THREE.Vector3(1, 1, 1);
    const v = new THREE.Vector3();
    pole.castShadow = true;
    lampPts.forEach(([x, z], i) => {
      pole.setMatrixAt(i, m4.compose(v.set(x, 1.9, z), q, sc));
      head.setMatrixAt(i, m4.compose(v.set(x, 3.9, z), q, sc));
    });
    scene.add(pole, head);
  }

  // ---------- 9. Scenery Blocking Check, Trees & Rocks ----------
  const isBlocked = (x, z) => {
    const r = Math.hypot(x, z);
    if (r < ROADS.innerMax + 2.2) return true;
    if (r > ROADS.outerMin - 2.4 && r < ROADS.outerMax + 2.4) return true;
    if (Math.hypot(x - HOME_POS.x, z - HOME_POS.z) < 6.4) return true;
    if (LANDMARKS.some((l) => Math.hypot(x - l.x, z - l.z) < l.radius + 2.8)) return true;

    if (r > ROADS.innerMax && r < ROADS.outerMin) {
      for (const deg of BOULEVARD_ANGLES) {
        const a = (deg * Math.PI) / 180;
        const perp = Math.abs(x * Math.sin(a) - z * Math.cos(a));
        const along = x * Math.cos(a) + z * Math.sin(a);
        if (along > 0 && perp < 3.8) return true;
      }
    }

    return plots.some((o) => {
      const pl = Math.hypot(o.p.x, o.p.z);
      const t = (x * o.p.x + z * o.p.z) / pl;
      const d = Math.abs(x * o.p.z - z * o.p.x) / pl;
      const startR = pl > 36 ? ROADS.outerMax : ROADS.innerMax;
      return Math.hypot(x - o.p.x, z - o.p.z) < 8.6 || (t > startR && t < pl && d < 3.8);
    });
  };

  {
    const pts = [];
    for (let n = 0; n < 160 && pts.length < 72; n++) {
      const x = (rnd() - 0.5) * 124;
      const z = (rnd() - 0.5) * 124;
      if (isBlocked(x, z)) continue;
      pts.push([x, z, 0.85 + rnd() * 0.85]);
    }
    const mk = (g, m, count) => {
      const im = new THREE.InstancedMesh(g, m, count);
      im.castShadow = true;
      im.receiveShadow = true;
      scene.add(im);
      return im;
    };
    const trunk = mk(new THREE.CylinderGeometry(0.2, 0.34, 1.9, 7), M('#5c4128'), pts.length);
    const c1 = mk(new THREE.DodecahedronGeometry(1.55, 0), M('#ffffff', { flatShading: true }), pts.length);
    const c2 = mk(new THREE.DodecahedronGeometry(1.15, 0), M('#ffffff', { flatShading: true }), pts.length);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const col = new THREE.Color();

    pts.forEach(([x, z, s], i) => {
      trunk.setMatrixAt(i, m4.compose(v.set(x, 0.95 * s, z), q, sc.set(s, s, s)));
      c1.setMatrixAt(i, m4.compose(v.set(x, 2.75 * s, z), q, sc.set(s, s * 0.95, s)));
      c2.setMatrixAt(i, m4.compose(v.set(x + 0.3 * s, 3.8 * s, z - 0.2 * s), q, sc.set(s, s * 0.9, s)));
      col.setHSL(0.28 + rnd() * 0.06, 0.45, 0.22 + rnd() * 0.1);
      c1.setColorAt(i, col);
      c2.setColorAt(i, col.clone().offsetHSL(0, 0, 0.04));
    });

    const rocks = mk(new THREE.IcosahedronGeometry(0.62, 0), M('#828487', { flatShading: true }), 36);
    for (let i = 0; i < 36; i++) {
      const x = (rnd() - 0.5) * 118;
      const z = (rnd() - 0.5) * 118;
      const s = isBlocked(x, z) ? 0.001 : 0.4 + rnd() * 0.9;
      rocks.setMatrixAt(i, m4.compose(v.set(x, 0.16, z), q, sc.set(s, s * 0.58, s)));
    }
  }

  // ---------- 10. Live City Traffic ----------
  const vehicles = [];
  const headLightMat = new THREE.MeshBasicMaterial({ color: '#fff4c2' });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  {
    const wheelG = new THREE.CylinderGeometry(0.26, 0.26, 0.2, 10);
    wheelG.rotateZ(Math.PI / 2);
    const wheelM = M('#18181b', { roughness: 0.9 });

    TRAFFIC_LANES.forEach((cfg) => {
      const g = new THREE.Group();
      const bodyM = M(cfg.color, { metalness: 0.35, roughness: 0.38 });
      const glassM = M('#1e293b', { metalness: 0.7, roughness: 0.15 });
      if (cfg.kind === 'auto') {
        const lower = mesh(box, bodyM, 0, 0.52, 0);
        lower.scale.set(1.15, 0.62, 1.9);
        const topC = mesh(box, M('#166534'), 0, 1.05, -0.1);
        topC.scale.set(1.12, 0.52, 1.45);
        g.add(lower, topC);
      } else {
        const lower = mesh(box, bodyM, 0, 0.46, 0);
        lower.scale.set(1.45, 0.52, 2.75);
        const cab = mesh(box, glassM, 0, 0.9, -0.1);
        cab.scale.set(1.26, 0.44, 1.45);
        g.add(lower, cab);
      }
      [-0.4, 0.4].forEach((lx) => {
        const hl = mesh(box, headLightMat, lx, 0.52, cfg.kind === 'auto' ? 0.96 : 1.38);
        hl.scale.set(0.22, 0.14, 0.06);
        const tl = mesh(box, tailLightMat, lx, 0.52, cfg.kind === 'auto' ? -0.96 : -1.38);
        tl.scale.set(0.22, 0.14, 0.06);
        g.add(hl, tl);
      });
      [
        [-0.65, 0.75],
        [0.65, 0.75],
        [-0.65, -0.75],
        [0.65, -0.75],
      ].forEach(([wx, wz]) => {
        g.add(mesh(wheelG, wheelM, wx, 0.26, wz));
      });
      scene.add(shadow(g));
      vehicles.push({ ...cfg, g, angle: cfg.offset || 0 });
    });
  }

  // ---------- 11. Per-Frame World Animation, Wet Roads & Night Glow ----------
  const _dryC = new THREE.Color();
  const _wetC = new THREE.Color();

  function updateWorld(dt, T, nightFactor, horColor, grdColor, rainIntensity = 0) {
    groundM.color.copy(grdColor);
    hillM.color.copy(grdColor).multiplyScalar(0.75);
    cloudM.color.set('#ffffff').lerp(horColor, 0.38);
    if (rainIntensity > 0.01) {
      cloudM.color.lerp(_wetC.set('#475569'), rainIntensity * 0.6);
    }
    cloudM.opacity = Math.max(0.25, Math.min(0.88, 0.78 - nightFactor * 0.4 + rainIntensity * 0.15));

    // Wet-Road Rain Reflection Sheen (Zero Extra Lights!)
    const rRough = 0.94 - rainIntensity * 0.68;
    const rMetal = 0.04 + rainIntensity * 0.28;
    const rEnv = 0.4 + rainIntensity * 1.1;
    for (let i = 0; i < roadMats.length; i++) {
      const rm = roadMats[i];
      rm.mat.roughness = rRough;
      rm.mat.metalness = rMetal;
      rm.mat.envMapIntensity = rEnv;
      _dryC.setHex(rm.dryHex);
      _wetC.setHex(rm.wetHex);
      rm.mat.color.copy(_dryC).lerp(_wetC, rainIntensity);
    }

    // Street lights, skyline windows, home windows & all business night glows
    const glow = 0.12 + nightFactor * 1.35;
    lampHeadMat.emissiveIntensity = 0.2 + nightFactor * 2.1 + rainIntensity * 0.4;
    helipadBeaconMat.emissiveIntensity = 0.5 + Math.sin(T * 4.5) * 0.35 + nightFactor * 1.1;
    if (skylineTowerMat) {
      skylineTowerMat.emissiveIntensity = 0.05 + nightFactor * 1.15;
    }
    windowGlowMats.forEach((m) => {
      m.emissiveIntensity = glow * 0.55;
    });
    businessFactory.updateSharedNightGlow(nightFactor);

    // Traffic Signal Cycle (Green 6s -> Amber 1.8s -> Red 6s)
    const sigT = T % 13.8;
    sigGrnMat.emissiveIntensity = sigT < 6.0 ? 2.2 : 0.08;
    sigAmbMat.emissiveIntensity = sigT >= 6.0 && sigT < 7.8 ? 2.2 : 0.08;
    sigRedMat.emissiveIntensity = sigT >= 7.8 ? 2.2 : 0.08;

    // Active Businesses Live Props (Chai steam, Samosa bhaap, Chaiwala, Boom gate, Radars)
    for (let i = 0; i < plots.length; i++) {
      plots[i].biz.update(dt, T);
    }

    // Live Traffic
    vehicles.forEach((v) => {
      v.angle += dt * v.speed * v.dir;
      const x = Math.cos(v.angle) * v.r;
      const z = Math.sin(v.angle) * v.r;
      v.g.position.set(x, 0, z);
      v.g.rotation.y = -v.angle + (v.dir > 0 ? 0 : Math.PI);
    });

    // Chowk Monument Spin
    radars.forEach((r) => {
      r.rotation.y += dt * 1.6;
    });

    // Park Fountain Animated Droplets
    fountainDrops.forEach((d) => {
      const cycle = (T * 1.45 + d.phase) % 1;
      const radius = cycle * 1.25;
      const height = 1.45 + Math.sin(cycle * Math.PI) * 1.05 - cycle * 0.75;
      d.mesh.position.set(Math.cos(d.angle) * radius, height, Math.sin(d.angle) * radius);
      d.mesh.scale.setScalar(0.65 + Math.sin(cycle * Math.PI) * 0.5);
    });

    // Clouds Drift
    clouds.forEach((c) => {
      c.position.x += dt * (1.1 + rainIntensity * 1.4);
      if (c.position.x > 150) c.position.x = -150;
    });
  }

  return {
    plots,
    colliders,
    isBlocked,
    setHomeTier,
    updatePlotVisual,
    updateWorld,
  };
}