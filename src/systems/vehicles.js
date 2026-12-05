import * as THREE from 'three';
import { VEHICLES } from '../data.js';
import { WORLD_LIMIT } from '../maps/mapConfig.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function createVehicleGeometries() {
  const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.34, 16);
  wheelGeo.rotateZ(Math.PI / 2);

  const rimGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.36, 12);
  rimGeo.rotateZ(Math.PI / 2);

  return {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
    cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    sphere: new THREE.SphereGeometry(0.5, 10, 8),
    cone: new THREE.ConeGeometry(0.45, 1, 8),
    wheel: wheelGeo,
    rim: rimGeo,
  };
}

export function createVehicleSystem(scene) {
  const G = createVehicleGeometries();

  const std = (color, opts = {}) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.45,
      metalness: 0.35,
      envMapIntensity: 0.7,
      ...opts,
    });

  // Shared Materials (Zero-Lag Mobile Optimization)
  const MAT = {
    tire: std('#18181b', { roughness: 0.92, metalness: 0.05 }),
    alloy: std('#cbd5e1', { roughness: 0.25, metalness: 0.85 }),
    chrome: std('#e2e8f0', { roughness: 0.18, metalness: 0.92 }),
    darkTrim: std('#111827', { roughness: 0.78, metalness: 0.15 }),
    seatLeather: std('#1f242c', { roughness: 0.72, metalness: 0.08 }),
    glass: std('#0f172a', { roughness: 0.12, metalness: 0.85 }),
    headlight: new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: '#fef08a',
      emissiveIntensity: 0.45,
      roughness: 0.15,
    }),
    taillight: new THREE.MeshStandardMaterial({
      color: '#991b1b',
      emissive: '#ef4444',
      emissiveIntensity: 0.4,
      roughness: 0.25,
    }),
    nitroOuter: new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
    nitroInner: new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
    beam: new THREE.MeshBasicMaterial({
      color: '#fef9c3',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    // Seated rider materials (synced with Raju's stage outfit)
    riderSkin: std('#c88d62', { roughness: 0.65, metalness: 0.02 }),
    riderHair: std('#171311', { roughness: 0.8, metalness: 0.04 }),
    riderShirt: std('#7a7267', { roughness: 0.85, metalness: 0.02 }),
    riderPants: std('#27303f', { roughness: 0.9, metalness: 0.02 }),
  };

  function part(parent, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, cast = false) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function makeWheel(parent, x, y, z, radius, width, wheelsArr) {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const tire = new THREE.Mesh(G.wheel, MAT.tire);
    tire.scale.set(width / 0.34, radius * 2, radius * 2);
    tire.castShadow = true;
    const rim = new THREE.Mesh(G.rim, MAT.alloy);
    rim.scale.set((width + 0.02) / 0.36, radius * 2, radius * 2);
    // Spoke bar so rotation is visibly crisp
    const spoke = new THREE.Mesh(G.box, MAT.darkTrim);
    spoke.scale.set(width + 0.03, radius * 1.15, radius * 0.2);
    wg.add(tire, rim, spoke);
    parent.add(wg);
    wheelsArr.push(wg);
    return wg;
  }

  // Lightweight Seated Rider for Open Vehicles (Cycle & Scooty)
  function makeSeatedRider(parent, seatY, seatZ, handleY, handleZ) {
    const g = new THREE.Group();
    g.position.set(0, seatY, seatZ);
    // Hips + Thighs + Lower Legs
    part(g, G.box, MAT.riderPants, 0, 0.08, 0, 0.3, 0.14, 0.26, false);
    [-0.12, 0.12].forEach((sx) => {
      const thigh = part(g, G.cyl8, MAT.riderPants, sx, -0.02, 0.18, 0.12, 0.38, 0.12, false);
      thigh.rotation.x = 1.2;
      const shin = part(g, G.cyl8, MAT.riderPants, sx, -0.26, 0.32, 0.1, 0.36, 0.1, false);
      shin.rotation.x = -0.18;
    });
    // Torso leaned slightly forward
    const torso = part(g, G.cyl8, MAT.riderShirt, 0, 0.38, 0.05, 0.34, 0.5, 0.24, true);
    torso.rotation.x = 0.22;
    // Head + Hair
    part(g, G.sphere, MAT.riderSkin, 0, 0.76, 0.12, 0.22, 0.26, 0.22, true);
    part(g, G.sphere, MAT.riderHair, 0, 0.82, 0.1, 0.23, 0.17, 0.23, false);
    // Arms reaching forward to handlebars
    const reachY = handleY - seatY - 0.54;
    const reachZ = handleZ - seatZ - 0.08;
    const armLen = Math.hypot(reachY, reachZ);
    const armAngle = Math.atan2(reachZ, -reachY);
    [-0.2, 0.2].forEach((sx) => {
      const arm = part(
        g,
        G.cyl8,
        MAT.riderShirt,
        sx,
        0.54 + reachY * 0.5,
        0.08 + reachZ * 0.5,
        0.095,
        Math.max(0.38, armLen),
        0.095,
        false
      );
      arm.rotation.x = -armAngle;
    });
    g.visible = false;
    parent.add(g);
    return g;
  }

  function makeNitroFlame(parent, x, y, z, scale = 1) {
    const fg = new THREE.Group();
    fg.position.set(x, y, z);
    const outer = new THREE.Mesh(G.cone, MAT.nitroOuter);
    outer.rotation.x = -Math.PI / 2;
    outer.scale.set(0.24 * scale, 0.95 * scale, 0.24 * scale);
    outer.position.z = -0.45 * scale;
    const inner = new THREE.Mesh(G.cone, MAT.nitroInner);
    inner.rotation.x = -Math.PI / 2;
    inner.scale.set(0.13 * scale, 0.58 * scale, 0.13 * scale);
    inner.position.z = -0.28 * scale;
    fg.add(outer, inner);
    fg.visible = false;
    parent.add(fg);
    return fg;
  }

  function makeHeadlightBeam(parent, x, y, z, length = 6.5, spread = 2.6) {
    const geo = new THREE.PlaneGeometry(spread, length);
    geo.rotateX(-Math.PI / 2);
    const beam = new THREE.Mesh(geo, MAT.beam);
    beam.position.set(x, 0.08, z + length * 0.5 + 0.35);
    parent.add(beam);
    return beam;
  }

  // ---------- Build All 4 Vehicle Models ----------
  function buildVehicleModel(spec) {
    const root = new THREE.Group();
    const tiltBody = new THREE.Group();
    root.add(tiltBody);

    const wheels = [];
    const flames = [];
    let rider = null;

    const paint = std(spec.color, { roughness: 0.32, metalness: 0.45 });
    const accent = std(spec.accent, { roughness: 0.4, metalness: 0.5 });

    if (spec.id === 'cycle') {
      // 1. DESI CYCLE (Thin Wheels, Diamond Steel Frame, Handlebars, Rear Carrier)
      makeWheel(tiltBody, 0, 0.38, 0.72, 0.38, 0.09, wheels);
      makeWheel(tiltBody, 0, 0.38, -0.72, 0.38, 0.09, wheels);
      // Fork & Diamond Frame Tubes
      part(tiltBody, G.cyl8, paint, 0, 0.68, 0.58, 0.06, 0.72, 0.06, true).rotation.x = -0.28;
      part(tiltBody, G.cyl8, paint, 0, 0.72, 0.06, 0.055, 0.92, 0.055, true).rotation.x = 1.48;
      part(tiltBody, G.cyl8, paint, 0, 0.54, 0.14, 0.055, 0.92, 0.055, false).rotation.x = 0.95;
      part(tiltBody, G.cyl8, paint, 0, 0.62, -0.28, 0.055, 0.62, 0.055, false).rotation.x = -0.2;
      part(tiltBody, G.cyl8, paint, 0, 0.5, -0.48, 0.045, 0.58, 0.045, false).rotation.x = 0.85;
      // Handlebar + Grips + Seat + Rear Carrier
      part(tiltBody, G.cyl8, MAT.chrome, 0, 1.02, 0.48, 0.045, 0.62, 0.045, false).rotation.z = Math.PI / 2;
      part(tiltBody, G.box, MAT.seatLeather, 0, 0.92, -0.34, 0.18, 0.08, 0.28, false);
      part(tiltBody, G.box, MAT.darkTrim, 0, 0.78, -0.76, 0.24, 0.04, 0.46, false);
      // Front Dynamo Headlight & Rear Reflector
      part(tiltBody, G.cyl, MAT.headlight, 0, 0.92, 0.64, 0.12, 0.08, 0.12, false).rotation.x = Math.PI / 2;
      part(tiltBody, G.box, MAT.taillight, 0, 0.76, -1.0, 0.1, 0.07, 0.05, false);
      makeHeadlightBeam(tiltBody, 0, 0.08, 0.72, 4.5, 1.5);
      flames.push(makeNitroFlame(tiltBody, 0, 0.45, -1.05, 0.55));
      rider = makeSeatedRider(tiltBody, 0.94, -0.34, 1.02, 0.46);
    } else if (spec.id === 'scooty') {
      // 2. CITY SCOOTY (Indian Scooter: Apron, Floorboard, Seat, Visor, Exhaust)
      makeWheel(tiltBody, 0, 0.26, 0.74, 0.26, 0.16, wheels);
      makeWheel(tiltBody, 0, 0.26, -0.72, 0.26, 0.16, wheels);
      // Floorboard & Rear Body Shell
      part(tiltBody, G.box, MAT.darkTrim, 0, 0.26, 0.04, 0.48, 0.1, 0.95, true);
      part(tiltBody, G.box, paint, 0, 0.56, -0.44, 0.54, 0.44, 0.95, true);
      // Front Apron + Stem + Handlebar Cowl + Windshield Visor
      const apron = part(tiltBody, G.box, paint, 0, 0.66, 0.64, 0.48, 0.62, 0.26, true);
      apron.rotation.x = -0.22;
      part(tiltBody, G.box, paint, 0, 1.04, 0.54, 0.52, 0.18, 0.24, true);
      part(tiltBody, G.box, MAT.glass, 0, 1.18, 0.58, 0.36, 0.2, 0.05, false).rotation.x = -0.35;
      // Cushioned Seat + Grab Rail + Exhaust Muffler
      part(tiltBody, G.box, MAT.seatLeather, 0, 0.84, -0.38, 0.42, 0.15, 0.78, true);
      part(tiltBody, G.box, MAT.chrome, 0, 0.86, -0.88, 0.42, 0.06, 0.14, false);
      part(tiltBody, G.cyl8, MAT.darkTrim, 0.32, 0.34, -0.68, 0.12, 0.56, 0.12, false).rotation.x = Math.PI / 2;
      // LED Headlight & Tail Light
      part(tiltBody, G.box, MAT.headlight, 0, 1.04, 0.67, 0.24, 0.12, 0.06, false);
      part(tiltBody, G.box, MAT.taillight, 0, 0.68, -0.93, 0.32, 0.12, 0.06, false);
      makeHeadlightBeam(tiltBody, 0, 0.08, 0.74, 6.2, 2.1);
      flames.push(makeNitroFlame(tiltBody, 0.32, 0.34, -0.98, 0.7));
      rider = makeSeatedRider(tiltBody, 0.88, -0.34, 1.04, 0.46);
    } else if (spec.id === 'suv') {
      // 3. THAR-STYLE 4x4 SUV (Chunky Off-Road Tires, Boxy Body, Grille, Spare Wheel)
      [
        [-0.92, 1.15],
        [0.92, 1.15],
        [-0.92, -1.12],
        [0.92, -1.12],
      ].forEach(([wx, wz]) => makeWheel(tiltBody, wx, 0.42, wz, 0.42, 0.32, wheels));

      // Chassis, Raised Hood & Boxy Cabin
      part(tiltBody, G.box, MAT.darkTrim, 0, 0.44, 0, 1.72, 0.22, 3.42, true);
      part(tiltBody, G.box, paint, 0, 0.82, 0.05, 1.76, 0.58, 3.35, true);
      part(tiltBody, G.box, accent, 0, 0.5, 1.76, 1.84, 0.24, 0.24, true); // Front bull bumper
      part(tiltBody, G.box, MAT.darkTrim, 0, 0.5, -1.72, 1.82, 0.22, 0.2, false);
      // Hardtop Cabin + Tinted Windows + Roof Rack
      part(tiltBody, G.box, paint, 0, 1.46, -0.32, 1.66, 0.74, 2.02, true);
      part(tiltBody, G.box, MAT.glass, 0, 1.44, 0.69, 1.48, 0.56, 0.06, false); // Windshield
      part(tiltBody, G.box, MAT.glass, 0, 1.44, -0.32, 1.7, 0.52, 1.68, false); // Side glass
      part(tiltBody, G.box, MAT.darkTrim, 0, 1.88, -0.32, 1.48, 0.08, 1.75, false); // Roof rack
      // Rear-Mounted Spare Wheel!
      const spare = new THREE.Mesh(G.wheel, MAT.tire);
      spare.rotation.y = Math.PI / 2;
      spare.scale.set(0.82, 0.78, 0.78);
      spare.position.set(0, 1.08, -1.78);
      tiltBody.add(spare);
      // Vertical Grille Slats & Round LED Headlights
      for (let s = -2; s <= 2; s++) {
        part(tiltBody, G.box, MAT.darkTrim, s * 0.16, 0.84, 1.74, 0.08, 0.38, 0.04, false);
      }
      [-0.64, 0.64].forEach((lx) => {
        part(tiltBody, G.cyl, MAT.headlight, lx, 0.86, 1.74, 0.26, 0.08, 0.26, false).rotation.x = Math.PI / 2;
        part(tiltBody, G.box, MAT.taillight, lx, 0.88, -1.68, 0.24, 0.28, 0.06, false);
      });
      makeHeadlightBeam(tiltBody, 0, 0.08, 1.75, 8.2, 3.1);
      flames.push(makeNitroFlame(tiltBody, -0.58, 0.36, -1.78, 0.95));
      flames.push(makeNitroFlame(tiltBody, 0.58, 0.36, -1.78, 0.95));
    } else {
      // 4. RUXY GT COUPE SUPERCAR (Low Wedge Body, Aerodynamic Canopy, Rear Wing, Twin Nitro)
      [
        [-0.94, 1.24],
        [0.94, 1.24],
        [-0.94, -1.2],
        [0.94, -1.2],
      ].forEach(([wx, wz]) => makeWheel(tiltBody, wx, 0.34, wz, 0.34, 0.34, wheels));

      // Low-Slung Supercar Chassis + Sculpted Nose + Racing Stripe
      part(tiltBody, G.box, MAT.darkTrim, 0, 0.26, 0, 1.9, 0.14, 3.85, true); // Splitter & skirts
      part(tiltBody, G.box, paint, 0, 0.54, 0, 1.88, 0.44, 3.72, true);
      const hood = part(tiltBody, G.box, paint, 0, 0.66, 1.2, 1.76, 0.2, 1.32, true);
      hood.rotation.x = 0.12;
      part(tiltBody, G.box, accent, 0, 0.78, 0.3, 0.28, 0.04, 3.3, false); // Racing stripe
      // Teardrop Glass Cockpit
      part(tiltBody, G.box, MAT.glass, 0, 0.96, -0.14, 1.44, 0.44, 1.76, true);
      part(tiltBody, G.box, paint, 0, 1.18, -0.22, 1.32, 0.08, 1.15, true);
      // Aggressive Rear GT Spoiler Wing
      part(tiltBody, G.box, MAT.darkTrim, -0.62, 0.96, -1.68, 0.08, 0.42, 0.22, false);
      part(tiltBody, G.box, MAT.darkTrim, 0.62, 0.96, -1.68, 0.08, 0.42, 0.22, false);
      part(tiltBody, G.box, accent, 0, 1.16, -1.72, 1.86, 0.08, 0.38, true);
      // Sharp LED DRL Headlights & Full-Width LED Tail Bar
      [-0.68, 0.68].forEach((lx) => {
        part(tiltBody, G.box, MAT.headlight, lx, 0.58, 1.87, 0.42, 0.11, 0.06, false);
      });
      part(tiltBody, G.box, MAT.taillight, 0, 0.64, -1.87, 1.72, 0.12, 0.06, false);
      makeHeadlightBeam(tiltBody, 0, 0.08, 1.88, 9.2, 3.4);
      flames.push(makeNitroFlame(tiltBody, -0.44, 0.34, -1.9, 1.15));
      flames.push(makeNitroFlame(tiltBody, 0.44, 0.34, -1.9, 1.15));
    }

    root.visible = false;
    scene.add(root);

    return {
      spec,
      root,
      tiltBody,
      wheels,
      flames,
      rider,
      isTwoWheeler: spec.id === 'cycle' || spec.id === 'scooty',
      radius: spec.id === 'cycle' || spec.id === 'scooty' ? 0.95 : 1.55,
    };
  }

  const models = {};
  VEHICLES.forEach((v) => {
    models[v.id] = buildVehicleModel(v);
  });

  // ---------- Runtime Vehicle State ----------
  let activeId = null;
  let driving = false;
  let speed = 0;
  let boosting = false;
  let hornFlash = 0;
  let steerVisual = 0;

  const pos = new THREE.Vector3(0, 0, 8.2);
  let rotY = 0;

  function setActiveVisual() {
    Object.keys(models).forEach((id) => {
      const m = models[id];
      const isAct = id === activeId;
      m.root.visible = isAct;
      if (isAct) {
        m.root.position.copy(pos);
        m.root.rotation.y = rotY;
        if (m.rider) m.rider.visible = driving;
      }
    });
  }

  function spawnOrSelect(vehicleId, x, z, facingRotY = 0) {
    if (!models[vehicleId]) return false;
    activeId = vehicleId;
    pos.set(
      clamp(x, -WORLD_LIMIT + 3, WORLD_LIMIT - 3),
      0,
      clamp(z, -WORLD_LIMIT + 3, WORLD_LIMIT - 3)
    );
    rotY = facingRotY;
    speed = 0;
    boosting = false;
    setActiveVisual();
    return true;
  }

  function enter() {
    if (!activeId || !models[activeId]) return false;
    driving = true;
    speed = 0;
    setActiveVisual();
    return true;
  }

  function exit() {
    if (!driving) return null;
    driving = false;
    speed = 0;
    boosting = false;
    const m = models[activeId];
    if (m) {
      if (m.rider) m.rider.visible = false;
      m.flames.forEach((f) => (f.visible = false));
      m.tiltBody.rotation.z = 0;
      m.tiltBody.rotation.x = 0;
    }
    // Step out cleanly to the left side of the vehicle
    const sideOffset = m && m.isTwoWheeler ? 1.35 : 2.15;
    const ex = clamp(pos.x + Math.cos(rotY) * sideOffset, -WORLD_LIMIT + 2, WORLD_LIMIT - 2);
    const ez = clamp(pos.z - Math.sin(rotY) * sideOffset, -WORLD_LIMIT + 2, WORLD_LIMIT - 2);
    return { x: ex, z: ez, rotY };
  }

  function setRiderLook(stageData) {
    if (!stageData) return;
    MAT.riderShirt.color.set(stageData.shirt || '#7a7267');
  }

  function triggerHornFlash() {
    hornFlash = 0.35;
  }

  function isNearVehicle(px, pz) {
    if (!activeId || driving) return false;
    return Math.hypot(px - pos.x, pz - pos.z) < 4.4;
  }

  function update(dt, T, ctx) {
    const {
      wx = 0,
      wz = 0,
      boost = false,
      nightFactor = 0,
      colliders = [],
      plots = [],
      levels = [],
    } = ctx;

    if (!activeId || !models[activeId]) {
      return {
        driving: false,
        activeId: null,
        x: pos.x,
        z: pos.z,
        rotY,
        speed: 0,
        boosting: false,
      };
    }

    const m = models[activeId];
    const spec = m.spec;

    // Night Headlight & Horn Flash Glow
    hornFlash = Math.max(0, hornFlash - dt);
    const hlBoost = hornFlash > 0 ? 2.6 : 0.45 + nightFactor * 2.0;
    MAT.headlight.emissiveIntensity = hlBoost;
    MAT.beam.opacity = driving ? clamp(nightFactor * 0.24 + (hornFlash > 0 ? 0.22 : 0), 0, 0.34) : 0;

    if (!driving) {
      MAT.taillight.emissiveIntensity = 0.22;
      m.flames.forEach((f) => (f.visible = false));
      m.tiltBody.rotation.z *= Math.max(0, 1 - dt * 8);
      m.tiltBody.rotation.x *= Math.max(0, 1 - dt * 8);
      return {
        driving: false,
        activeId,
        x: pos.x,
        z: pos.z,
        rotY,
        speed: 0,
        boosting: false,
      };
    }

    // Mobile-First Smooth Directional Driving Physics
    const inputMag = Math.min(1, Math.hypot(wx, wz));
    boosting = !!boost && inputMag > 0.2;
    const topSpeed = boosting ? spec.boostSpeed : spec.maxSpeed;
    const targetSpeed = inputMag * topSpeed;

    const accelRate = targetSpeed > speed ? (boosting ? 7.5 : 5.2) : 8.5;
    speed += (targetSpeed - speed) * Math.min(1, dt * accelRate);
    if (Math.abs(speed) < 0.05 && inputMag < 0.08) speed = 0;

    let turnDelta = 0;
    if (inputMag > 0.1) {
      const targetAngle = Math.atan2(wx, wz);
      let diff = targetAngle - rotY;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      const step = diff * Math.min(1, dt * (spec.turnRate * (1.25 + inputMag * 0.55)));
      rotY += step;
      turnDelta = clamp(diff, -1.2, 1.2);
    }

    // Move Forward along facing heading
    pos.x += Math.sin(rotY) * speed * dt;
    pos.z += Math.cos(rotY) * speed * dt;

    // World Boundary Clamp
    const lim = WORLD_LIMIT - 1.5;
    if (Math.abs(pos.x) > lim) {
      pos.x = clamp(pos.x, -lim, lim);
      speed *= 0.65;
    }
    if (Math.abs(pos.z) > lim) {
      pos.z = clamp(pos.z, -lim, lim);
      speed *= 0.65;
    }

    // Smooth Collisions with Landmarks & Unlocked Buildings
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const d = Math.hypot(dx, dz);
      const minD = c.r + m.radius * 0.7;
      if (d < minD) {
        const dd = d || 0.001;
        pos.x = c.x + (dx / dd) * minD;
        pos.z = c.z + (dz / dd) * minD;
        speed *= 0.6;
      }
    }

    for (let i = 0; i < plots.length; i++) {
      if (!levels[i]) continue;
      const o = plots[i];
      const dx = pos.x - o.p.x;
      const dz = pos.z - o.p.z;
      const d = Math.hypot(dx, dz);
      const minD = 3.85 + m.radius * 0.55;
      if (d < minD) {
        const dd = d || 0.001;
        pos.x = o.p.x + (dx / dd) * minD;
        pos.z = o.p.z + (dz / dd) * minD;
        speed *= 0.65;
      }
    }

    // Apply Transform, Wheel Spin, Realistic Body Roll/Lean & Nitro Flames
    m.root.position.copy(pos);
    m.root.rotation.y = rotY;

    const wheelSpin = (speed * dt) / 0.36;
    for (let i = 0; i < m.wheels.length; i++) {
      m.wheels[i].rotation.x += wheelSpin;
    }

    // Two-wheelers lean INTO turns; 4-wheelers have subtle body roll outward + acceleration pitch
    steerVisual += (turnDelta - steerVisual) * Math.min(1, dt * 10);
    const speedRatio = clamp(speed / spec.maxSpeed, 0, 1.2);
    const targetRoll = m.isTwoWheeler
      ? -steerVisual * 0.28 * speedRatio
      : steerVisual * 0.065 * speedRatio;
    const targetPitch = boosting ? -0.045 : targetSpeed < speed - 1.5 ? 0.045 : 0;

    m.tiltBody.rotation.z += (targetRoll - m.tiltBody.rotation.z) * Math.min(1, dt * 10);
    m.tiltBody.rotation.x += (targetPitch - m.tiltBody.rotation.x) * Math.min(1, dt * 8);

    // Brake lights brighten when slowing down
    const braking = inputMag < 0.15 && speed > 2;
    MAT.taillight.emissiveIntensity = braking ? 2.2 : 0.4 + nightFactor * 1.1;

    // Animated Nitro Flames
    m.flames.forEach((f, idx) => {
      f.visible = boosting;
      if (boosting) {
        const pulse = 0.8 + Math.sin(T * 42 + idx * 2) * 0.25;
        f.scale.set(1, 1, pulse);
      }
    });

    return {
      driving: true,
      activeId,
      x: pos.x,
      z: pos.z,
      rotY,
      speed,
      boosting,
    };
  }

  return {
    spawnOrSelect,
    enter,
    exit,
    setRiderLook,
    triggerHornFlash,
    isDriving: () => driving,
    getActiveId: () => activeId,
    isNearVehicle,
    getPosition: () => pos,
    getSpeedKmh: () => Math.round(speed * 3.2),
    update,
  };
}