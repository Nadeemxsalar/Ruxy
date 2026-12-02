import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  WORLD_LIMIT,
  HOME_POS,
  LANDMARKS,
  getPlotPos,
  getEntrancePoint,
} from './maps/mapConfig.js';
import { buildWorld } from './maps/worldBuilder.js';
import {
  MAXL,
  STAGES,
  BIZ,
  UPGRADES,
  MISSIONS,
  getBizCost,
  getBizIncome,
  getUpgradeCost,
  R,
} from './data.js';
import { sfx } from './sound.js';

const SAVE_KEY = 'ruxy-3d-save-v1';
const LEGACY_SAVE_KEY = 'thele-se-taj-3d-v2';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function haptic(pattern = 12) {
  try {
    if (navigator && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch (e) {}
}

function defaultState() {
  return {
    money: 0,
    total: 0,
    lvl: BIZ.map(() => 0),
    pile: BIZ.map(() => 0),
    mgr: BIZ.map(() => 0),
    upg: { speed: 0, magnet: 0, profit: 0, stamina: 0 },
    claimed: {},
    stats: { coins: 0, briefcases: 0 },
    stage: 0,
    quality: 'med',
    timeMode: 'auto',
    t: Date.now(),
  };
}

export function createGame(host, cb) {
  // ---------- Save Load & Offline Progress ----------
  let S = defaultState();
  try {
    const rawStr = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
    const raw = rawStr ? JSON.parse(rawStr) : null;
    if (raw && typeof raw.money === 'number') {
      S = {
        ...S,
        ...raw,
        upg: { ...S.upg, ...(raw.upg || {}) },
        claimed: { ...(raw.claimed || {}) },
        stats: { ...S.stats, ...(raw.stats || {}) },
      };
    }
  } catch (e) {}

  S.lvl = BIZ.map((_, i) => S.lvl[i] || 0);
  S.pile = BIZ.map((_, i) => S.pile[i] || 0);
  S.mgr = BIZ.map((_, i) => (S.mgr[i] ? 1 : 0));

  const inc = (i) => getBizIncome(i, S.lvl[i], S.upg.profit);
  const totalIps = () => BIZ.reduce((acc, _, i) => acc + inc(i), 0);
  const gain = (n) => {
    if (n <= 0) return;
    S.money += n;
    S.total += n;
  };

  // Offline kamai (2 ghante tak)
  {
    const dt = clamp((Date.now() - (S.t || Date.now())) / 1000, 0, 7200);
    let autoEarned = 0;
    BIZ.forEach((_, i) => {
      if (!S.lvl[i]) return;
      const earned = inc(i) * dt;
      if (S.mgr[i]) {
        autoEarned += earned;
      } else {
        S.pile[i] = Math.min(inc(i) * 240, S.pile[i] + earned);
      }
    });
    if (autoEarned >= 1) {
      const whole = Math.floor(autoEarned);
      gain(whole);
      setTimeout(() => {
        cb.toast(`Managers ne offline ${R(whole)} jama kar diye.`);
      }, 900);
    }
  }

  // ---------- Runtime State ----------
  let dead = false;
  let wiping = false;
  let raf = 0;
  let T = 0;
  let uiAcc = 0;
  let near = -1;

  // Controls & Physics
  let jx = 0;
  let jz = 0;
  let uiSprint = false;
  const keys = {};
  let vx = 0;
  let vy = 0;
  let vz = 0;
  let grounded = true;
  let stamina = 100;
  let sprinting = false;
  let walkPhase = 0;
  let prevSin = 0;

  // Click-to-walk & GPS Waypoint
  let hasGoal = false;
  let goalT = 0;
  const goal = new THREE.Vector3();
  let waypoint = null;

  // Camera
  let yaw = 0;
  let pitch = 0.66;
  let dist = 14.5;
  let distT = 14.5;
  let camView = 'follow';
  let fovT = 50;

  // Time of Day (0..24)
  let timeOfDay = 9.5;
  let nightFactor = 0;

  const coarse = window.matchMedia('(hover:none) and (pointer:coarse)').matches;
  if (!S.quality) S.quality = coarse ? 'low' : 'med';

  const W = () => host.clientWidth || window.innerWidth;
  const H = () => host.clientHeight || window.innerHeight;

  // ---------- Renderer & Scene ----------
  const renderer = new THREE.WebGLRenderer({
    antialias: S.quality !== 'low',
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const dom = renderer.domElement;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(50, W() / H(), 0.15, 440);

  const hor = new THREE.Color('#9ec5e6');
  const top = new THREE.Color('#3b73ba');
  const grd = new THREE.Color('#5a8c50');
  const lastHor = new THREE.Color();
  const lastTop = new THREE.Color();

  scene.fog = new THREE.FogExp2(hor.getHex(), 0.0064);
  {
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
  }

  const hemi = new THREE.HemisphereLight(0xdceaff, 0x5c5b48, 0.52);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1dc, 1.35);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 135 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  scene.add(sun, sun.target);

  function applyQuality(q) {
    S.quality = q;
    const maxPr = q === 'high' ? 2 : q === 'med' ? 1.5 : 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPr));
    renderer.setSize(W(), H());
    const sm = q === 'high' ? 2048 : q === 'med' ? 1024 : 512;
    if (sun.shadow.mapSize.x !== sm) {
      sun.shadow.mapSize.set(sm, sm);
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
    }
    renderer.shadowMap.enabled = q !== 'low';
  }
  applyQuality(S.quality);

  // ---------- Sky Dome & Night Stars ----------
  const domeG = new THREE.SphereGeometry(290, 24, 14);
  domeG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(domeG.attributes.position.count * 3), 3));
  const dome = new THREE.Mesh(
    domeG,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false })
  );
  dome.renderOrder = -2;
  dome.frustumCulled = false;
  scene.add(dome);

  let starSeed = 41;
  const starRnd = () => (starSeed = (starSeed * 16807) % 2147483647) / 2147483647;
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) {
    const theta = starRnd() * Math.PI * 2;
    const phi = Math.acos(0.18 + starRnd() * 0.82);
    const r = 245;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, transparent: true, opacity: 0, fog: false });
  const stars = new THREE.Points(starGeo, starMat);
  stars.renderOrder = -1;
  scene.add(stars);

  const _skyC = new THREE.Color();
  function paintSky(force = false) {
    const diff =
      Math.abs(hor.r - lastHor.r) +
      Math.abs(hor.g - lastHor.g) +
      Math.abs(hor.b - lastHor.b) +
      Math.abs(top.r - lastTop.r) +
      Math.abs(top.g - lastTop.g) +
      Math.abs(top.b - lastTop.b);
    if (!force && diff < 0.008) return;
    lastHor.copy(hor);
    lastTop.copy(top);
    const pos = domeG.attributes.position;
    const col = domeG.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      _skyC.copy(hor).lerp(top, Math.pow(clamp(pos.getY(i) / 290, 0, 1), 0.52));
      col.setXYZ(i, _skyC.r, _skyC.g, _skyC.b);
    }
    col.needsUpdate = true;
  }

  const onResize = () => {
    renderer.setSize(W(), H());
    cam.aspect = W() / H();
    cam.updateProjectionMatrix();
  };

  // ---------- Build Modular 3D Map from worldBuilder.js ----------
  const {
    plots,
    colliders,
    setHomeTier,
    updatePlotVisual,
    updateWorld,
  } = buildWorld(scene, {
    BIZ,
    initialLevels: S.lvl,
    initialManagers: S.mgr,
  });

  // ---------- Local Helpers for Character, Coins & FX ----------
  const M = (c, o = {}) =>
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.84, metalness: 0.04, envMapIntensity: 0.4, ...o });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const mesh = (g, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    return o;
  };
  const shadow = (o, c = true, r = true) => {
    o.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = c;
        m.receiveShadow = r;
      }
    });
    return o;
  };
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  // ---------- Raju Character ----------
  const raju = new THREE.Group();
  const body = new THREE.Group();
  const shirtM = M('#7a7267');
  const pantsM = M('#3f3d3c');
  const skinM = M('#c68a5a', { roughness: 0.68 });
  const accentM = M('#ffffff');
  const hairM = M('#1a1210');
  const shoeM = M('#1c1b1a');
  const darkM = M('#111111');

  const limb = (r, len, m, x, y, pivot) => {
    const g = new THREE.CapsuleGeometry(r, len, 4, 10);
    g.translate(0, -pivot, 0);
    return mesh(g, m, x, y, 0);
  };
  const legL = limb(0.135, 0.56, pantsM, -0.17, 1.05, 0.42);
  const legR = limb(0.135, 0.56, pantsM, 0.17, 1.05, 0.42);
  const shoes = [-1, 1].map((s) => {
    const sh = mesh(box, shoeM, 0, -0.84, 0.07);
    sh.scale.set(0.26, 0.13, 0.42);
    (s < 0 ? legL : legR).add(sh);
    return sh;
  });
  const armL = limb(0.1, 0.52, shirtM, -0.46, 1.94, 0.3);
  const armR = limb(0.1, 0.52, shirtM, 0.46, 1.94, 0.3);
  const torso = mesh(new THREE.CapsuleGeometry(0.31, 0.56, 4, 12), shirtM, 0, 1.55, 0);
  const tie = mesh(box, accentM, 0, 1.62, 0.3);
  tie.scale.set(0.09, 0.44, 0.05);
  const head = mesh(new THREE.SphereGeometry(0.285, 20, 14), skinM, 0, 2.27, 0);
  const hair = mesh(new THREE.SphereGeometry(0.305, 16, 10), hairM, 0, 0.06, -0.03);
  hair.scale.y = 0.85;
  const eyes = [-1, 1].map((s) => mesh(new THREE.SphereGeometry(0.034, 8, 6), darkM, s * 0.1, 0.03, 0.255));
  const stache = mesh(box, darkM, 0, -0.07, 0.27);
  stache.scale.set(0.2, 0.028, 0.04);
  const cap = mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.2, 16), accentM, 0, 0.22, 0);
  head.add(hair, cap, stache, ...eyes);
  body.add(torso, tie, head, armL, armR);
  raju.add(body, legL, legR);
  raju.scale.setScalar(0.84);
  scene.add(shadow(raju, true, false));

  const P = raju.position;
  P.set(0, 0, 5.8);

  const blob = mesh(
    new THREE.CircleGeometry(0.68, 18),
    new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.24, depthWrite: false }),
    0,
    0.07,
    0
  );
  blob.rotation.x = -Math.PI / 2;
  scene.add(blob);

  const marker = mesh(
    new THREE.RingGeometry(0.35, 0.55, 24),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    0,
    0.08,
    0
  );
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  scene.add(marker);

  // 3D GPS Beacon + Ground Direction Arrow
  const gpsGroup = new THREE.Group();
  const gpsBeam = mesh(
    new THREE.CylinderGeometry(0.18, 0.55, 24, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
    0,
    12,
    0
  );
  const gpsRing = mesh(
    new THREE.RingGeometry(1.0, 1.35, 32),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    0,
    0.1,
    0
  );
  gpsRing.rotation.x = -Math.PI / 2;
  gpsGroup.add(gpsBeam, gpsRing);
  gpsGroup.visible = false;
  scene.add(gpsGroup);

  const compassArrow = new THREE.Group();
  const arrowCone = mesh(
    new THREE.ConeGeometry(0.24, 0.6, 4),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
    0,
    0.22,
    1.55
  );
  arrowCone.rotation.x = Math.PI / 2;
  compassArrow.add(arrowCone);
  compassArrow.visible = false;
  scene.add(compassArrow);

  const tpRing = mesh(
    new THREE.RingGeometry(0.6, 1.05, 32),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    0,
    0.14,
    0
  );
  tpRing.rotation.x = -Math.PI / 2;
  scene.add(tpRing);
  let tpAnim = 0;

  function applyStageLook() {
    const st = STAGES[S.stage] || STAGES[0];
    shirtM.color.set(st.shirt);
    pantsM.color.set(S.stage >= 3 ? new THREE.Color(st.shirt).multiplyScalar(0.55) : '#3f3d3c');
    accentM.color.set(st.accent);
    tie.visible = S.stage >= 4;
    cap.visible = S.stage >= 5;
    hair.visible = !cap.visible;
    shoes.forEach((sh) => (sh.visible = S.stage >= 1));
    setHomeTier(st.homeTier);
  }
  applyStageLook();

  // ---------- Coins, Particles & Golden Briefcase ----------
  const coins = [];
  const coinG = new THREE.CylinderGeometry(0.46, 0.46, 0.13, 24);
  coinG.rotateX(Math.PI / 2);
  const faceG = new THREE.CircleGeometry(0.4, 24);
  const faceTex = canvasTex(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
    g.addColorStop(0, '#ffe896');
    g.addColorStop(1, '#d99a0b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#925c00';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(64, 64, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7c4c00';
    ctx.font = 'bold 70px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₹', 64, 70);
  });
  const coinM = M('#f4be33', { metalness: 0.72, roughness: 0.25, emissive: '#6e4300', emissiveIntensity: 0.28 });
  const faceM = M('#ffffff', { map: faceTex, metalness: 0.58, roughness: 0.28, emissive: '#ffae00', emissiveMap: faceTex, emissiveIntensity: 0.2 });

  const parts = [];
  const partG = new THREE.OctahedronGeometry(0.09);
  const partM = new THREE.MeshBasicMaterial({ color: '#fde047' });
  const tpPartM = new THREE.MeshBasicMaterial({ color: '#38bdf8' });

  function burst(x, y, z, mat = partM, count = 10) {
    for (let i = 0; i < count; i++) {
      const m = mesh(partG, mat, x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 2.5;
      parts.push({ m, vx: Math.cos(a) * spd, vy: 2.8 + Math.random() * 3.2, vz: Math.sin(a) * spd, l: 0.6 });
      scene.add(m);
    }
  }

  const isSpawnClear = (x, z) => {
    if (plots.some((o) => Math.hypot(x - o.p.x, z - o.p.z) < 6.2)) return false;
    if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 2.0)) return false;
    return true;
  };

  const coinValue = () => Math.ceil((6 + totalIps() * 2.6) * (1 + S.upg.profit * 0.25));
  function spawnCoin() {
    if (dead) return;
    for (let k = 0; k < 28; k++) {
      const x = (Math.random() - 0.5) * 102;
      const z = (Math.random() - 0.5) * 102;
      if (!isSpawnClear(x, z)) continue;
      const g = new THREE.Group();
      const f1 = mesh(faceG, faceM, 0, 0, 0.068);
      const f2 = mesh(faceG, faceM, 0, 0, -0.068);
      f2.rotation.y = Math.PI;
      g.add(mesh(coinG, coinM), f1, f2);
      g.position.set(x, 1.0, z);
      g.traverse((o) => {
        if (o.isMesh) o.castShadow = true;
      });
      scene.add(g);
      coins.push(g);
      return;
    }
  }
  for (let n = 0; n < 24; n++) spawnCoin();

  // Golden Briefcase
  let activeBriefcase = null;
  let briefcaseCooldown = 26;
  const bcGroup = new THREE.Group();
  const bcBody = mesh(box, M('#f5b82e', { metalness: 0.78, roughness: 0.22, emissive: '#925c00', emissiveIntensity: 0.35 }), 0, 0.9, 0);
  bcBody.scale.set(0.95, 0.62, 0.34);
  const bcHandle = mesh(new THREE.TorusGeometry(0.18, 0.04, 8, 16, Math.PI), M('#1f2937', { metalness: 0.8 }), 0, 1.22, 0);
  const bcBeam = mesh(
    new THREE.CylinderGeometry(0.22, 0.7, 20, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }),
    0,
    10,
    0
  );
  bcGroup.add(bcBody, bcHandle, bcBeam);
  bcGroup.visible = false;
  scene.add(bcGroup);

  function spawnBriefcase() {
    for (let k = 0; k < 28; k++) {
      const a = Math.random() * Math.PI * 2;
      const r = 14 + Math.random() * 34;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (!isSpawnClear(x, z)) continue;
      const reward = Math.max(250, Math.ceil(totalIps() * 28 + 200));
      activeBriefcase = { x, z, ttl: 55, reward };
      bcGroup.position.set(x, 0, z);
      bcGroup.visible = true;
      haptic([15, 40, 20]);
      cb.toast(`Golden Briefcase drop hua (${R(reward)})! Radar tap karke Direct Arrive karo.`);
      return;
    }
  }

  // ---------- Missions Progress ----------
  function getMissionProgress(m) {
    switch (m.type) {
      case 'coins':
        return S.stats.coins || 0;
      case 'biz_lvl':
        return S.lvl[m.biz] || 0;
      case 'owned':
        return S.lvl.filter((l) => l > 0).length;
      case 'managers':
        return S.mgr.filter((x) => x > 0).length;
      case 'briefcases':
        return S.stats.briefcases || 0;
      case 'max_lvl':
        return Math.max(0, ...S.lvl);
      case 'total':
        return S.total;
      default:
        return 0;
    }
  }

  // ---------- Floating Text & UI Sync ----------
  const tmp = new THREE.Vector3();
  function floatText(text, worldVec) {
    const q = worldVec.clone().project(cam);
    if (q.z > 1) return;
    cb.float(text, (q.x * 0.5 + 0.5) * W(), (-q.y * 0.5 + 0.5) * H());
  }

  function refreshUI() {
    let si = 0;
    STAGES.forEach((st, idx) => {
      if (S.total >= st.req) si = idx;
    });
    if (si !== S.stage) {
      const up = si > S.stage;
      S.stage = si;
      applyStageLook();
      if (up) {
        sfx.stageUp();
        haptic([20, 40, 30]);
        cb.toast(`Promotion! Raju ab ${STAGES[si].title} ban gaya.`);
      }
    }

    let unclaimedMissions = 0;
    const missionList = MISSIONS.map((m) => {
      const progress = getMissionProgress(m);
      const done = progress >= m.target;
      const claimed = !!S.claimed[m.id];
      if (done && !claimed) unclaimedMissions++;
      return { ...m, progress, done, claimed };
    });

    cb.ui({
      money: S.money,
      total: S.total,
      ips: totalIps(),
      stage: S.stage,
      stamina: Math.round(stamina),
      sprinting,
      uiSprint,
      grounded,
      player: { x: P.x, z: P.z, rot: raju.rotation.y, yaw },
      timeOfDay,
      timeMode: S.timeMode,
      quality: S.quality,
      camView,
      muted: sfx.isMuted(),
      near:
        near >= 0
          ? {
              i: near,
              L: S.lvl[near],
              cost: getBizCost(near, S.lvl[near]),
              inc: getBizIncome(near, Math.max(1, S.lvl[near]), S.upg.profit),
              nextInc: getBizIncome(near, S.lvl[near] + 1, S.upg.profit),
              pile: S.pile[near],
              hasManager: !!S.mgr[near],
              managerCost: BIZ[near].managerCost,
            }
          : null,
      plots: BIZ.map((b, i) => {
        const pos = getPlotPos(i);
        return {
          i,
          id: b.id,
          name: b.name,
          tag: b.tag,
          color: b.color,
          x: pos.x,
          z: pos.z,
          L: S.lvl[i],
          cost: getBizCost(i, S.lvl[i]),
          inc: inc(i),
          pile: S.pile[i],
          hasManager: !!S.mgr[i],
          managerCost: b.managerCost,
        };
      }),
      upg: { ...S.upg },
      missions: missionList,
      unclaimedMissions,
      briefcase: activeBriefcase
        ? {
            x: activeBriefcase.x,
            z: activeBriefcase.z,
            ttl: Math.ceil(activeBriefcase.ttl),
            reward: activeBriefcase.reward,
          }
        : null,
      waypoint: waypoint
        ? {
            x: waypoint.x,
            z: waypoint.z,
            label: waypoint.label,
            dist: Math.round(Math.hypot(waypoint.x - P.x, waypoint.z - P.z)),
          }
        : null,
    });
  }

  // ---------- Game Actions ----------
  function act(bizIndex = near) {
    if (bizIndex < 0 || bizIndex >= BIZ.length) return;
    const L = S.lvl[bizIndex];
    const cost = getBizCost(bizIndex, L);
    if (L >= MAXL || S.money < cost) {
      sfx.error();
      haptic(28);
      return;
    }
    S.money -= cost;
    S.lvl[bizIndex]++;
    updatePlotVisual(bizIndex, S.lvl[bizIndex], !!S.mgr[bizIndex]);
    sfx.upgrade();
    haptic([14, 30, 18]);

    const o = plots[bizIndex];
    const dx = P.x - o.p.x;
    const dz = P.z - o.p.z;
    const d = Math.hypot(dx, dz);
    if (d < 4.5) {
      const ang = d > 0.01 ? Math.atan2(dz, dx) : Math.atan2(-o.p.z, -o.p.x);
      P.x = o.p.x + Math.cos(ang) * 4.8;
      P.z = o.p.z + Math.sin(ang) * 4.8;
    }
    burst(o.p.x, 2.2, o.p.z, partM, 14);
    cb.toast(
      L === 0
        ? `${BIZ[bizIndex].name} khul gaya!`
        : `${BIZ[bizIndex].name} Level ${L + 1} par upgrade hua.`
    );
    save();
    refreshUI();
  }

  function hireManager(bizIndex) {
    if (bizIndex < 0 || bizIndex >= BIZ.length) return;
    if (!S.lvl[bizIndex] || S.mgr[bizIndex]) return;
    const cost = BIZ[bizIndex].managerCost;
    if (S.money < cost) {
      sfx.error();
      haptic(25);
      return;
    }
    S.money -= cost;
    S.mgr[bizIndex] = 1;
    updatePlotVisual(bizIndex, S.lvl[bizIndex], true);
    sfx.upgrade();
    haptic([12, 25, 16]);
    cb.toast(`${BIZ[bizIndex].name} ka Manager hire ho gaya.`);
    save();
    refreshUI();
  }

  function buyUpgrade(upgId) {
    const u = UPGRADES.find((x) => x.id === upgId);
    if (!u) return;
    const cur = S.upg[upgId] || 0;
    if (cur >= u.max) return;
    const cost = getUpgradeCost(u, cur);
    if (S.money < cost) {
      sfx.error();
      haptic(25);
      return;
    }
    S.money -= cost;
    S.upg[upgId] = cur + 1;
    sfx.upgrade();
    haptic(18);
    cb.toast(`${u.name} Level ${cur + 1} unlock hua.`);
    save();
    refreshUI();
  }

  function claimMission(missionId) {
    const m = MISSIONS.find((x) => x.id === missionId);
    if (!m || S.claimed[missionId]) return;
    if (getMissionProgress(m) < m.target) return;
    S.claimed[missionId] = 1;
    gain(m.reward);
    sfx.mission();
    haptic([15, 30, 20]);
    floatText('+' + R(m.reward), tmp.set(P.x, 3.2, P.z));
    cb.toast(`Mission complete: +${R(m.reward)}`);
    save();
    refreshUI();
  }

  function resolveTargetPoint(target) {
    if (!target) return null;
    if (target.type === 'biz') {
      const p = getPlotPos(target.index);
      if (!p) return null;
      const ent = getEntrancePoint(p.x, p.z, 5.4);
      return { x: ent.x, z: ent.z, lookX: p.x, lookZ: p.z, label: BIZ[target.index].name };
    }
    if (target.type === 'home') {
      const ent = getEntrancePoint(HOME_POS.x, HOME_POS.z, 4.5);
      return { x: ent.x, z: ent.z, lookX: HOME_POS.x, lookZ: HOME_POS.z, label: 'Raju ka Ghar' };
    }
    if (target.type === 'landmark') {
      const lm = LANDMARKS.find((l) => l.id === target.id);
      if (!lm) return null;
      return { x: lm.arriveX, z: lm.arriveZ, lookX: lm.x, lookZ: lm.z, label: lm.name };
    }
    if (target.type === 'briefcase' && activeBriefcase) {
      return {
        x: activeBriefcase.x,
        z: activeBriefcase.z,
        lookX: activeBriefcase.x,
        lookZ: activeBriefcase.z,
        label: 'Golden Briefcase',
      };
    }
    if (target.type === 'coord') {
      const tx = clamp(target.x, -WORLD_LIMIT + 3, WORLD_LIMIT - 3);
      const tz = clamp(target.z, -WORLD_LIMIT + 3, WORLD_LIMIT - 3);
      return { x: tx, z: tz, lookX: tx, lookZ: tz, label: target.label || 'Custom Point' };
    }
    return null;
  }

  function resolveCollisions(vec) {
    colliders.forEach((c) => {
      const dx = vec.x - c.x;
      const dz = vec.z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < c.r) {
        const dd = d || 0.001;
        vec.x = c.x + (dx / dd) * c.r;
        vec.z = c.z + (dz / dd) * c.r;
      }
    });
    plots.forEach((o, i) => {
      if (!S.lvl[i]) return;
      const dx = vec.x - o.p.x;
      const dz = vec.z - o.p.z;
      const d = Math.hypot(dx, dz);
      if (d < 4.2) {
        const dd = d || 0.001;
        vec.x = o.p.x + (dx / dd) * 4.5;
        vec.z = o.p.z + (dz / dd) * 4.5;
      }
    });
  }

  function teleportTo(target) {
    const dest = resolveTargetPoint(target);
    if (!dest) return;
    const spot = { x: dest.x, z: dest.z };
    resolveCollisions(spot);
    P.set(spot.x, 0, spot.z);
    vx = 0;
    vy = 0;
    vz = 0;
    grounded = true;
    hasGoal = false;
    if (waypoint && Math.hypot(waypoint.x - spot.x, waypoint.z - spot.z) < 7) {
      waypoint = null;
    }
    if (dest.lookX !== spot.x || dest.lookZ !== spot.z) {
      raju.rotation.y = Math.atan2(dest.lookX - spot.x, dest.lookZ - spot.z);
      yaw = raju.rotation.y + Math.PI;
    }
    tpRing.position.set(spot.x, 0.14, spot.z);
    tpAnim = 1;
    burst(spot.x, 1.2, spot.z, tpPartM, 16);
    sfx.teleport();
    haptic([12, 24, 18]);
    cb.toast(`Arrived: ${dest.label}`);
    refreshUI();
  }

  function setWaypoint(target) {
    const dest = resolveTargetPoint(target);
    if (!dest) {
      waypoint = null;
      refreshUI();
      return;
    }
    waypoint = { x: dest.x, z: dest.z, label: dest.label };
    sfx.click();
    haptic(10);
    cb.toast(`GPS set: ${dest.label}`);
    refreshUI();
  }

  function triggerJump() {
    if (!grounded) return;
    vy = 9.4;
    grounded = false;
    sfx.jump();
    haptic(14);
  }

  function cycleTimeMode() {
    const order = ['auto', 'day', 'sunset', 'night'];
    const next = order[(order.indexOf(S.timeMode) + 1) % order.length];
    S.timeMode = next;
    sfx.click();
    haptic(8);
    const names = { auto: 'Auto Time', day: 'Din (Day)', sunset: 'Shaam (Sunset)', night: 'Raat (Night)' };
    cb.toast(`Mode: ${names[next]}`);
    refreshUI();
  }

  function toggleCamView() {
    const order = ['follow', 'close', 'aerial'];
    camView = order[(order.indexOf(camView) + 1) % order.length];
    if (camView === 'follow') {
      distT = 14.5;
      pitch = 0.66;
    } else if (camView === 'close') {
      distT = 9.2;
      pitch = 0.42;
    } else {
      distT = 27;
      pitch = 1.06;
    }
    sfx.click();
    haptic(8);
    refreshUI();
  }

  function save() {
    if (wiping) return;
    S.t = Date.now();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(S));
    } catch (e) {}
  }

  // ---------- Input Controls (Multi-Touch Orbit + Pinch-to-Zoom + Desktop Click-to-Walk) ----------
  const ray = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  const hit = new THREE.Vector3();

  function clickMove(cx, cy) {
    ndc.set((cx / W()) * 2 - 1, -(cy / H()) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    if (!ray.ray.intersectPlane(groundPlane, hit)) return;
    hit.x = clamp(hit.x, -WORLD_LIMIT + 2, WORLD_LIMIT - 2);
    hit.z = clamp(hit.z, -WORLD_LIMIT + 2, WORLD_LIMIT - 2);
    resolveCollisions(hit);
    goal.copy(hit);
    hasGoal = true;
    goalT = 0;
    marker.position.set(hit.x, 0.08, hit.z);
  }

  const activePointers = new Map();
  let pinchDist = 0;

  const getPinchDistance = () => {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  };

  const onDown = (e) => {
    activePointers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      sx: e.clientX,
      sy: e.clientY,
      moved: false,
      type: e.pointerType,
    });
    try {
      dom.setPointerCapture(e.pointerId);
    } catch (err) {}
    if (activePointers.size === 2) {
      pinchDist = getPinchDistance();
      activePointers.forEach((p) => (p.moved = true));
    }
  };

  const onMove = (e) => {
    const p = activePointers.get(e.pointerId);
    if (!p) return;

    if (activePointers.size === 2) {
      p.x = e.clientX;
      p.y = e.clientY;
      const newDist = getPinchDistance();
      if (pinchDist > 0 && newDist > 0) {
        distT = clamp(distT - (newDist - pinchDist) * 0.045, 8.5, 32);
      }
      pinchDist = newDist;
      return;
    }

    if (!p.moved && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 5) return;
    p.moved = true;
    const sens = p.type === 'touch' ? 0.0072 : 0.0058;
    yaw -= (e.clientX - p.x) * sens;
    pitch = clamp(pitch + (e.clientY - p.y) * (sens * 0.72), 0.32, 1.24);
    p.x = e.clientX;
    p.y = e.clientY;
  };

  const onUp = (e) => {
    const p = activePointers.get(e.pointerId);
    if (p) {
      if (!p.moved && p.type === 'mouse' && activePointers.size === 1) {
        clickMove(e.clientX, e.clientY);
      }
      activePointers.delete(e.pointerId);
    }
    if (activePointers.size < 2) pinchDist = 0;
  };

  const onWheel = (e) => {
    distT = clamp(distT + e.deltaY * 0.012, 8.5, 34);
    e.preventDefault();
  };

  dom.addEventListener('pointerdown', onDown);
  dom.addEventListener('pointermove', onMove);
  dom.addEventListener('pointerup', onUp);
  dom.addEventListener('pointercancel', onUp);
  dom.addEventListener('wheel', onWheel, { passive: false });

  const keyDown = (a, b) => (keys[a] || keys[b] ? 1 : 0);
  const onKeyDown = (e) => {
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    keys[e.code] = 1;
    if (e.code === 'Space') {
      triggerJump();
      e.preventDefault();
    } else if (e.code === 'KeyE' || e.code === 'Enter') {
      act();
      e.preventDefault();
    }
  };
  const onKeyUp = (e) => {
    keys[e.code] = 0;
  };
  const onHide = () => {
    if (document.hidden) save();
  };

  window.addEventListener('resize', onResize);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', onHide);
  const saveIv = setInterval(save, 5000);
  const ro = new ResizeObserver(onResize);
  ro.observe(host);

  // ---------- Day/Night Lighting ----------
  const dayHor = new THREE.Color('#9ec9e8');
  const dayTop = new THREE.Color('#2f6db8');
  const sunsetHor = new THREE.Color('#e88f5a');
  const sunsetTop = new THREE.Color('#3c3568');
  const nightHor = new THREE.Color('#0f1a2d');
  const nightTop = new THREE.Color('#040814');
  const stageGrd = new THREE.Color();
  const nightGrd = new THREE.Color('#1d2b24');

  function updateDayNight(dt) {
    if (S.timeMode === 'auto') {
      timeOfDay = (timeOfDay + dt * 0.14) % 24;
    } else if (S.timeMode === 'day') {
      timeOfDay = 11.5;
    } else if (S.timeMode === 'sunset') {
      timeOfDay = 17.8;
    } else {
      timeOfDay = 22.5;
    }

    const sunAngle = ((timeOfDay - 6) / 24) * Math.PI * 2;
    const elev = Math.sin(sunAngle);
    const dayness = clamp((elev + 0.18) / 0.55, 0, 1);
    const sunsetAmt = Math.pow(clamp(1 - Math.abs(elev - 0.08) / 0.34, 0, 1), 1.4);
    nightFactor = 1 - dayness;

    const st = STAGES[S.stage] || STAGES[0];
    const targetHor = dayHor.clone().lerp(new THREE.Color(st.sky), 0.35);
    targetHor.lerp(sunsetHor, sunsetAmt * 0.85).lerp(nightHor, nightFactor);

    const targetTop = dayTop.clone().lerp(sunsetTop, sunsetAmt * 0.78).lerp(nightTop, nightFactor);

    const f = Math.min(1, dt * 3.5);
    hor.lerp(targetHor, f);
    top.lerp(targetTop, f);
    stageGrd.set(st.ground).lerp(nightGrd, nightFactor * 0.55);
    grd.lerp(stageGrd, f);

    scene.fog.color.copy(hor);
    paintSky(false);
    starMat.opacity = clamp((nightFactor - 0.35) * 1.4, 0, 0.92);

    sun.intensity = 0.28 + dayness * 1.25;
    sun.color.set('#fff1dc').lerp(new THREE.Color('#ff9d57'), sunsetAmt * 0.7).lerp(new THREE.Color('#6b88bd'), nightFactor);
    hemi.intensity = 0.26 + dayness * 0.34;
    sun.position.set(P.x + Math.cos(sunAngle) * 34, Math.max(12, Math.abs(elev) * 44), P.z + 18);
    sun.target.position.set(P.x, 0, P.z);
  }

  // ---------- Main Game Loop ----------
  paintSky(true);
  cam.position.set(P.x, 12, P.z + 12);
  const clock = new THREE.Clock();

  function loop() {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    T += dt;

    // 1. Movement Input
    const joyMag = Math.hypot(jx, jz);
    let ix = jx + keyDown('KeyD', 'ArrowRight') - keyDown('KeyA', 'ArrowLeft');
    let iz = jz + keyDown('KeyS', 'ArrowDown') - keyDown('KeyW', 'ArrowUp');
    let wx = 0;
    let wz = 0;
    const inputLen = Math.hypot(ix, iz);

    if (inputLen > 0.08) {
      hasGoal = false;
      if (inputLen > 1) {
        ix /= inputLen;
        iz /= inputLen;
      }
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      wx = ix * c + iz * s;
      wz = -ix * s + iz * c;
    } else if (hasGoal) {
      const dx = goal.x - P.x;
      const dz = goal.z - P.z;
      const d = Math.hypot(dx, dz);
      goalT += dt;
      if (d < 0.4 || goalT > 12) {
        hasGoal = false;
      } else {
        const m = Math.min(1, d / 1.3);
        wx = (dx / d) * m;
        wz = (dz / d) * m;
      }
    }

    marker.visible = hasGoal;
    marker.scale.setScalar(1 + Math.sin(T * 8) * 0.14);

    // 2. Sprint & Stamina Physics
    const joyAutoSprint = joyMag > 0.93;
    const wantSprint = (keys['ShiftLeft'] || keys['ShiftRight'] || uiSprint || joyAutoSprint) && Math.hypot(wx, wz) > 0.15;
    const drainRate = 22 / (1 + S.upg.stamina * 0.25);
    const regenRate = 20 * (1 + S.upg.stamina * 0.25);
    if (wantSprint && stamina > 3) {
      sprinting = true;
      stamina = Math.max(0, stamina - drainRate * dt);
    } else {
      sprinting = false;
      stamina = Math.min(100, stamina + regenRate * dt);
    }

    const baseSpeed = (6.8 + S.stage * 0.35) * (1 + S.upg.speed * 0.15);
    const targetSpeed = sprinting ? baseSpeed * 1.56 : baseSpeed;
    const accel = 1 - Math.exp(-(grounded ? 11.5 : 4.5) * dt);
    vx += (wx * targetSpeed - vx) * accel;
    vz += (wz * targetSpeed - vz) * accel;
    P.x += vx * dt;
    P.z += vz * dt;

    if (!grounded || vy !== 0) {
      vy -= 24 * dt;
      P.y += vy * dt;
      if (P.y <= 0) {
        P.y = 0;
        vy = 0;
        grounded = true;
        sfx.land();
      }
    }

    P.x = clamp(P.x, -WORLD_LIMIT, WORLD_LIMIT);
    P.z = clamp(P.z, -WORLD_LIMIT, WORLD_LIMIT);

    // Static Map Colliders (Chowk monument, Park fountain, Home)
    colliders.forEach((c) => {
      const dx = P.x - c.x;
      const dz = P.z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < c.r) {
        const dd = d || 0.001;
        P.x = c.x + (dx / dd) * c.r;
        P.z = c.z + (dz / dd) * c.r;
      }
    });

    const spd = Math.hypot(vx, vz);
    if (spd > 0.45) {
      let diff = Math.atan2(vx, vz) - raju.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      raju.rotation.y += diff * Math.min(1, dt * 13);
    }

    // 3. Plot Collision, Cash Pile & Managers
    const magnetRange = 6.2 + S.upg.magnet * 2.6;
    near = -1;
    let nearestDist = 6.8;
    plots.forEach((o, i) => {
      const dx = P.x - o.p.x;
      const dz = P.z - o.p.z;
      const d = Math.hypot(dx, dz);

      if (S.lvl[i] > 0) {
        if (d < 3.85) {
          const dd = d || 0.001;
          P.x = o.p.x + (dx / dd) * 3.85;
          P.z = o.p.z + (dz / dd) * 3.85;
        }
        const earnedNow = inc(i) * dt;
        if (S.mgr[i]) {
          gain(earnedNow);
          o.pile.visible = false;
        } else {
          const cap = inc(i) * 240;
          S.pile[i] = Math.min(cap, S.pile[i] + earnedNow);
          if (d < magnetRange && S.pile[i] >= 1) {
            const val = Math.floor(S.pile[i]);
            S.pile[i] -= val;
            gain(val);
            o.acc += val;
          }
          if (o.acc > 0 && T - o.lt > 0.65) {
            floatText('+' + R(o.acc), tmp.set(o.p.x, 3.8, o.p.z));
            sfx.cash();
            haptic(8);
            o.acc = 0;
            o.lt = T;
          }
          const hh = Math.min(2.3, 0.16 + (2.0 * S.pile[i]) / Math.max(1, cap));
          o.pile.visible = S.pile[i] >= 1;
          o.pile.scale.y = hh;
          o.pile.position.y = hh / 2 + 0.12;
        }
      }
      if (d < nearestDist) {
        nearestDist = d;
        near = i;
      }
    });

    // 4. Raju Animation + Footsteps
    const amp = grounded ? Math.min(1, spd / 4.2) : 0.25;
    walkPhase += dt * spd * (sprinting ? 1.55 : 1.4);
    const sinW = Math.sin(walkPhase);
    if (grounded && spd > 1.8 && ((prevSin < 0 && sinW >= 0) || (prevSin > 0 && sinW <= 0))) {
      sfx.step(sprinting);
    }
    prevSin = sinW;

    const swing = sinW * amp * (sprinting ? 1.05 : 0.82);
    legL.rotation.x = grounded ? swing : 0.35;
    legR.rotation.x = grounded ? -swing : -0.28;
    armL.rotation.x = grounded ? -swing * 1.1 : -0.5;
    armR.rotation.x = grounded ? swing * 1.1 : -0.5;
    body.rotation.x = amp * (sprinting ? 0.2 : 0.1);
    body.rotation.z = sinW * amp * 0.045;
    body.position.y = grounded ? Math.abs(sinW) * 0.075 * amp + Math.sin(T * 2.2) * 0.008 : 0.04;
    blob.position.set(P.x, 0.07, P.z);
    blob.scale.setScalar(clamp(1 - P.y * 0.14, 0.45, 1));

    // 5. Coins Pickup + Magnet
    const coinPullRadius = 1.9 + S.upg.magnet * 2.1;
    for (let n = coins.length - 1; n >= 0; n--) {
      const c = coins[n];
      c.rotation.y += dt * 3.1;
      c.position.y = 1.0 + Math.sin(T * 3 + n) * 0.14;
      const dx = P.x - c.position.x;
      const dz = P.z - c.position.z;
      const d = Math.hypot(dx, dz);
      if (d < coinPullRadius && d > 1.35) {
        c.position.x += (dx / d) * dt * (7 + S.upg.magnet * 2.5);
        c.position.z += (dz / d) * dt * (7 + S.upg.magnet * 2.5);
      }
      if (d < 1.55) {
        scene.remove(c);
        coins.splice(n, 1);
        burst(c.position.x, 1.0, c.position.z, partM, 9);
        const val = coinValue();
        gain(val);
        S.stats.coins = (S.stats.coins || 0) + 1;
        sfx.coin();
        haptic(9);
        floatText('+' + R(val), tmp.set(P.x, 3.1, P.z));
        setTimeout(spawnCoin, 2400);
      }
    }

    // 6. Golden Briefcase Event
    if (activeBriefcase) {
      activeBriefcase.ttl -= dt;
      bcBody.rotation.y += dt * 1.8;
      bcHandle.rotation.y = bcBody.rotation.y;
      bcBody.position.y = 0.95 + Math.sin(T * 3.2) * 0.18;
      bcHandle.position.y = bcBody.position.y + 0.32;
      if (Math.hypot(P.x - activeBriefcase.x, P.z - activeBriefcase.z) < 2.2) {
        const reward = activeBriefcase.reward;
        gain(reward);
        S.stats.briefcases = (S.stats.briefcases || 0) + 1;
        sfx.briefcase();
        haptic([18, 35, 25]);
        burst(activeBriefcase.x, 1.2, activeBriefcase.z, partM, 20);
        floatText('+' + R(reward), tmp.set(P.x, 3.5, P.z));
        cb.toast(`Golden Briefcase mil gaya! +${R(reward)}`);
        activeBriefcase = null;
        bcGroup.visible = false;
        briefcaseCooldown = 48;
        refreshUI();
      } else if (activeBriefcase.ttl <= 0) {
        activeBriefcase = null;
        bcGroup.visible = false;
        briefcaseCooldown = 42;
      }
    } else {
      briefcaseCooldown -= dt;
      if (briefcaseCooldown <= 0) spawnBriefcase();
    }

    // 7. GPS Waypoint Beacon & Compass Arrow
    if (waypoint) {
      const dx = waypoint.x - P.x;
      const dz = waypoint.z - P.z;
      const d = Math.hypot(dx, dz);
      if (d < 4.2) {
        cb.toast(`Pahunch gaye: ${waypoint.label}`);
        haptic(15);
        waypoint = null;
        gpsGroup.visible = false;
        compassArrow.visible = false;
      } else {
        gpsGroup.visible = true;
        gpsGroup.position.set(waypoint.x, 0, waypoint.z);
        gpsRing.scale.setScalar(1 + Math.sin(T * 6) * 0.18);
        compassArrow.visible = true;
        compassArrow.position.set(P.x, 0.15, P.z);
        compassArrow.rotation.y = Math.atan2(dx, dz);
      }
    } else {
      gpsGroup.visible = false;
      compassArrow.visible = false;
    }

    if (tpAnim > 0) {
      tpAnim = Math.max(0, tpAnim - dt * 1.9);
      tpRing.material.opacity = tpAnim * 0.85;
      tpRing.scale.setScalar(1 + (1 - tpAnim) * 4.5);
    }

    // 8. Burst Particles
    for (let n = parts.length - 1; n >= 0; n--) {
      const q = parts[n];
      q.l -= dt;
      q.vy -= 14 * dt;
      q.m.position.x += q.vx * dt;
      q.m.position.y += q.vy * dt;
      q.m.position.z += q.vz * dt;
      q.m.scale.setScalar(Math.max(0.01, q.l / 0.6));
      if (q.l <= 0) {
        scene.remove(q.m);
        parts.splice(n, 1);
      }
    }

    // 9. Day/Night Lighting & Modular 3D Map World Animation
    updateDayNight(dt);
    updateWorld(dt, T, nightFactor, hor, grd);

    // 10. Smooth Camera Follow
    dist += (distT - dist) * Math.min(1, dt * 6);
    fovT = sprinting ? 55 : 50;
    if (Math.abs(cam.fov - fovT) > 0.05) {
      cam.fov += (fovT - cam.fov) * Math.min(1, dt * 6);
      cam.updateProjectionMatrix();
    }
    const cp = Math.cos(pitch) * dist;
    tmp.set(P.x + Math.sin(yaw) * cp, P.y + Math.sin(pitch) * dist + 1.2, P.z + Math.cos(yaw) * cp);
    cam.position.lerp(tmp, 1 - Math.exp(-7 * dt));
    cam.lookAt(P.x, P.y + 1.35, P.z);
    dome.position.copy(cam.position);
    stars.position.copy(cam.position);

    uiAcc += dt;
    if (uiAcc > 0.09) {
      uiAcc = 0;
      refreshUI();
    }

    renderer.render(scene, cam);
  }

  refreshUI();
  loop();
  cb.toast(
    coarse
      ? 'RUXY City mein swagat hai! Left stick se chalo, Radar tap karke Direct Arrive karo.'
      : 'RUXY City: WASD walk, Shift sprint, Space jump, E action, M city map.'
  );

  return {
    act,
    hireManager,
    buyUpgrade,
    claimMission,
    teleportTo,
    setWaypoint,
    clearWaypoint() {
      waypoint = null;
      refreshUI();
    },
    setJoy(x, z) {
      jx = x;
      jz = z;
    },
    setSprint(on) {
      uiSprint = !!on;
    },
    toggleSprint() {
      uiSprint = !uiSprint;
      haptic(10);
      refreshUI();
    },
    jump: triggerJump,
    cycleTimeMode,
    setQuality(q) {
      applyQuality(q);
      sfx.click();
      haptic(8);
      save();
      refreshUI();
    },
    toggleCamView,
    toggleMute() {
      sfx.toggleMute();
      haptic(8);
      refreshUI();
    },
    reset() {
      wiping = true;
      try {
        localStorage.removeItem(SAVE_KEY);
        localStorage.removeItem(LEGACY_SAVE_KEY);
      } catch (e) {}
      window.location.reload();
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      clearInterval(saveIv);
      save();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onHide);
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerup', onUp);
      dom.removeEventListener('pointercancel', onUp);
      dom.removeEventListener('wheel', onWheel);
      ro.disconnect();
      renderer.dispose();
      if (dom.parentNode === host) host.removeChild(dom);
    },
  };
}