import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function makeFabricTexture(baseHex, weaveStrength = 14) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const col = new THREE.Color(baseHex);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle fabric cross-weave grain
  for (let y = 0; y < 256; y += 2) {
    const shift = ((y % 4 === 0 ? 1 : -1) * weaveStrength) | 0;
    ctx.fillStyle = `rgba(${shift > 0 ? 255 : 0},${shift > 0 ? 255 : 0},${shift > 0 ? 255 : 0},0.045)`;
    ctx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 2) {
    const shift = ((x % 4 === 0 ? 1 : -1) * weaveStrength) | 0;
    ctx.fillStyle = `rgba(${shift > 0 ? 255 : 0},${shift > 0 ? 255 : 0},${shift > 0 ? 255 : 0},0.035)`;
    ctx.fillRect(x, 0, 1, 256);
  }
  for (let i = 0; i < 2400; i++) {
    const d = (Math.random() - 0.5) * weaveStrength * 2;
    ctx.fillStyle = d > 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkinTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#c98e63');
  grad.addColorStop(0.5, '#be8156');
  grad.addColorStop(1, '#b17349');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle realistic skin tone variation & micro-pores
  for (let i = 0; i < 3200; i++) {
    const light = Math.random() > 0.5;
    ctx.fillStyle = light ? 'rgba(255,220,190,0.035)' : 'rgba(90,45,20,0.035)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function setShadow(obj, cast = true, receive = false) {
  obj.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
  });
  return obj;
}

export function createHumanCharacter(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // Procedural Realistic Human Rig
  const rig = new THREE.Group();
  root.add(rig);

  // ---------- PBR Realistic Materials ----------
  const skinTex = makeSkinTexture();
  const clothTex = makeFabricTexture('#ffffff', 16);
  const denimTex = makeFabricTexture('#e5e7eb', 22);

  const skinMat = new THREE.MeshStandardMaterial({
    color: '#d49a6f',
    map: skinTex,
    roughness: 0.62,
    metalness: 0.02,
    envMapIntensity: 0.35,
  });

  const shirtMat = new THREE.MeshStandardMaterial({
    color: '#6b655c',
    map: clothTex,
    roughness: 0.86,
    metalness: 0.02,
    envMapIntensity: 0.3,
  });

  const innerShirtMat = new THREE.MeshStandardMaterial({
    color: '#f1f5f9',
    map: clothTex,
    roughness: 0.82,
    metalness: 0.02,
  });

  const jacketMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    map: clothTex,
    roughness: 0.78,
    metalness: 0.05,
  });

  const pantsMat = new THREE.MeshStandardMaterial({
    color: '#343a45',
    map: denimTex,
    roughness: 0.88,
    metalness: 0.02,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: '#171311',
    roughness: 0.74,
    metalness: 0.06,
  });

  const beardMat = new THREE.MeshStandardMaterial({
    color: '#1c1714',
    roughness: 0.85,
    transparent: true,
    opacity: 0.88,
  });

  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#1b1d21',
    roughness: 0.45,
    metalness: 0.12,
  });

  const soleMat = new THREE.MeshStandardMaterial({
    color: '#d6d3cd',
    roughness: 0.85,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: '#2a1d15',
    roughness: 0.42,
    metalness: 0.1,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: '#d4af37',
    roughness: 0.24,
    metalness: 0.88,
  });

  const tieMat = new THREE.MeshStandardMaterial({
    color: '#9f1239',
    roughness: 0.55,
    metalness: 0.08,
  });

  const glassLensMat = new THREE.MeshStandardMaterial({
    color: '#090d14',
    roughness: 0.12,
    metalness: 0.85,
  });

  // ---------- 1. Pelvis / Hips (y = 0.94m) ----------
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.94, 0);
  rig.add(pelvis);

  const hipMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.15, 0.18, 16),
    pantsMat
  );
  hipMesh.scale.set(1.06, 1, 0.76);
  hipMesh.position.y = 0.01;
  pelvis.add(hipMesh);

  // Leather Belt + Metal Buckle
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.045, 18),
    leatherMat
  );
  belt.scale.set(1.07, 1, 0.78);
  belt.position.y = 0.085;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.048, 0.025), metalMat);
  buckle.position.set(0, 0.085, 0.126);
  pelvis.add(belt, buckle);

  // ---------- 2. Articulated Legs (Hip -> Thigh -> Knee -> Shin -> Ankle -> Foot) ----------
  function buildLeg(side) {
    // side: -1 = Right, +1 = Left
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.04, 0);
    pelvis.add(hip);

    // Sculpted Thigh (tapers from upper thigh to knee)
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.076, 0.058, 0.42, 14),
      pantsMat
    );
    thigh.scale.set(0.95, 1, 1.04);
    thigh.position.y = -0.21;
    hip.add(thigh);

    // Knee Joint
    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.057, 12, 10), pantsMat);
    knee.add(kneeCap);

    // Calf / Shin
    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.042, 0.41, 14),
      pantsMat
    );
    shin.position.y = -0.205;
    knee.add(shin);

    // Ankle & Realistic Shoe
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.41, 0);
    knee.add(ankle);

    const ankleSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.035, 0.06, 10), skinMat);
    ankleSkin.position.y = -0.015;
    ankle.add(ankleSkin);

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.045, 0.045);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.068, 0.225), shoeMat);
    upper.position.set(0, 0.008, 0);
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 8), shoeMat);
    toeCap.scale.set(1, 0.68, 1.18);
    toeCap.position.set(0, -0.004, 0.105);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.022, 0.25), soleMat);
    sole.position.set(0, -0.028, 0.015);
    shoeGroup.add(upper, toeCap, sole);
    ankle.add(shoeGroup);

    // Barefoot / simple chappal for stage 0
    const sandalGroup = new THREE.Group();
    sandalGroup.position.set(0, -0.055, 0.045);
    const footMesh = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.042, 0.21), skinMat);
    footMesh.position.y = 0.01;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.016, 0.05), leatherMat);
    strap.position.set(0, 0.028, 0.035);
    const flatSole = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.014, 0.225), leatherMat);
    flatSole.position.y = -0.014;
    sandalGroup.add(footMesh, strap, flatSole);
    sandalGroup.visible = false;
    ankle.add(sandalGroup);

    return { hip, knee, ankle, shoeGroup, sandalGroup };
  }

  const legR = buildLeg(-1);
  const legL = buildLeg(1);

  // ---------- 3. Sculpted Torso, Shoulders & Wardrobe ----------
  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  pelvis.add(spine);

  // Sculpted anatomical torso via LatheGeometry (waist -> ribcage -> broad chest -> shoulders)
  const torsoPts = [
    new THREE.Vector2(0.148, 0.0),
    new THREE.Vector2(0.142, 0.11),
    new THREE.Vector2(0.165, 0.24),
    new THREE.Vector2(0.198, 0.38),
    new THREE.Vector2(0.185, 0.455),
    new THREE.Vector2(0.078, 0.485),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 20);
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
  torsoMesh.scale.set(1.12, 1, 0.72);
  spine.add(torsoMesh);

  // Shirt Collar & Front Placket
  const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.045, 0.022), shirtMat);
  collarL.position.set(0.045, 0.48, 0.068);
  collarL.rotation.set(0.2, 0.35, -0.35);
  const collarR = collarL.clone();
  collarR.position.x = -0.045;
  collarR.rotation.set(0.2, -0.35, 0.35);
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.41, 0.015), shirtMat);
  placket.position.set(0, 0.24, 0.132);
  spine.add(collarL, collarR, placket);

  // Formal Suit Jacket / Blazer Layer (Stages 4-7)
  const blazerGroup = new THREE.Group();
  const blazerShell = new THREE.Mesh(torsoGeo, jacketMat);
  blazerShell.scale.set(1.18, 1.01, 0.77);
  // Inner crisp white V-shirt visible on chest
  const shirtV = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.015, 0.23, 8), innerShirtMat);
  shirtV.scale.set(1.2, 1, 0.35);
  shirtV.position.set(0, 0.365, 0.132);
  // Left & Right Jacket Lapels
  const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.24, 0.024), jacketMat);
  lapelL.position.set(0.056, 0.355, 0.138);
  lapelL.rotation.z = -0.22;
  const lapelR = lapelL.clone();
  lapelR.position.x = -0.056;
  lapelR.rotation.z = 0.22;
  // Silk Tie
  const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.024), tieMat);
  tieKnot.position.set(0, 0.445, 0.142);
  const tieBlade = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.24, 0.016), tieMat);
  tieBlade.position.set(0, 0.315, 0.145);
  // Gold Pocket Square (Stages 6-7)
  const pocketSq = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.024, 0.014), metalMat);
  pocketSq.position.set(0.095, 0.34, 0.132);
  pocketSq.rotation.z = 0.12;
  blazerGroup.add(blazerShell, shirtV, lapelL, lapelR, tieKnot, tieBlade, pocketSq);
  blazerGroup.visible = false;
  spine.add(blazerGroup);

  // ---------- 4. Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand) ----------
  const sleeveMats = [];
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.225, 0.425, 0);
    spine.add(shoulder);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), shirtMat);
    deltoid.scale.set(1.05, 1.0, 0.96);
    shoulder.add(deltoid);
    sleeveMats.push(deltoid);

    const upperArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.046, 0.29, 12),
      shirtMat
    );
    upperArm.position.y = -0.145;
    shoulder.add(upperArm);
    sleeveMats.push(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.29, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), skinMat);
    elbow.add(elbowJoint);

    // Forearm (switches between skin for rolled sleeves & suit sleeve for blazer)
    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.032, 0.26, 12),
      skinMat
    );
    forearm.position.y = -0.13;
    elbow.add(forearm);

    const cuffSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.038, 0.25, 12),
      jacketMat
    );
    cuffSleeve.position.y = -0.12;
    cuffSleeve.visible = false;
    elbow.add(cuffSleeve);

    // Wristwatch on Left Arm (side === 1)
    let watch = null;
    if (side === 1) {
      watch = new THREE.Group();
      watch.position.set(0, -0.23, 0);
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.022, 12), leatherMat);
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 12), metalMat);
      dial.rotation.z = Math.PI / 2;
      dial.position.set(0.032, 0, 0.008);
      watch.add(strap, dial);
      watch.visible = false;
      elbow.add(watch);
    }

    // Hand (palm + sculpted fingers + thumb)
    const hand = new THREE.Group();
    hand.position.set(0, -0.265, 0);
    elbow.add(hand);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.088, 0.074), skinMat);
    palm.position.y = -0.042;
    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.068, 0.068), skinMat);
    fingers.position.set(-side * 0.004, -0.105, 0.006);
    fingers.rotation.z = -side * 0.12;
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.034, 4, 6), skinMat);
    thumb.position.set(-side * 0.008, -0.048, 0.044);
    thumb.rotation.x = 0.55;
    hand.add(palm, fingers, thumb);

    return { shoulder, elbow, forearm, cuffSleeve, watch };
  }

  const armR = buildArm(-1);
  const armL = buildArm(1);

  // ---------- 5. Neck & Anatomically Sculpted Realistic Head ----------
  const neck = new THREE.Group();
  neck.position.set(0, 0.485, 0.005);
  spine.add(neck);

  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.066, 0.115, 14),
    skinMat
  );
  neckMesh.position.y = 0.045;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.175, 0.01);
  neck.add(head);

  // Cranium (realistic oval skull, NOT cartoon sphere)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.112, 24, 20), skinMat);
  cranium.scale.set(0.86, 1.06, 0.96);
  cranium.position.y = 0.025;
  head.add(cranium);

  // Sculpted Jawline & Chin
  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.054, 0.095, 16), skinMat);
  jaw.scale.set(0.92, 1, 0.92);
  jaw.position.set(0, -0.048, 0.014);
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 10), skinMat);
  chin.scale.set(0.92, 0.72, 0.88);
  chin.position.set(0, -0.088, 0.032);
  head.add(jaw, chin);

  // Brow Ridge & Nose Bridge + Tip
  const browRidge = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.022, 0.032), skinMat);
  browRidge.position.set(0, 0.034, 0.094);
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.052, 0.032), skinMat);
  noseBridge.position.set(0, 0.004, 0.106);
  noseBridge.rotation.x = -0.18;
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), skinMat);
  noseTip.scale.set(1.05, 0.78, 1.05);
  noseTip.position.set(0, -0.018, 0.116);
  head.add(browRidge, noseBridge, noseTip);

  // Realistic Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), skinMat);
    ear.scale.set(0.42, 1.15, 0.72);
    ear.position.set(side * 0.096, 0.005, -0.008);
    ear.rotation.y = side * 0.25;
    head.add(ear);
  });

  // Realistic Eyes (White Sclera + Dark Brown Iris + Pupil + Eyebrows + Eyelids)
  const scleraMat = new THREE.MeshStandardMaterial({ color: '#f4f4f2', roughness: 0.2 });
  const irisMat = new THREE.MeshStandardMaterial({ color: '#2b1b12', roughness: 0.15 });
  const eyelidMat = new THREE.MeshStandardMaterial({ color: '#b57b52', roughness: 0.65 });

  [-1, 1].forEach((side) => {
    const eyeG = new THREE.Group();
    eyeG.position.set(side * 0.034, 0.018, 0.092);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), scleraMat);
    eyeball.scale.set(1.12, 0.78, 0.75);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0072, 12), irisMat);
    iris.position.set(0, 0, 0.0112);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.007, 0.018), eyelidMat);
    lid.position.set(0, 0.009, 0.003);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.0075, 0.012), hairMat);
    brow.position.set(side * 0.002, 0.021, 0.01);
    brow.rotation.z = -side * 0.08;

    eyeG.add(eyeball, iris, lid, brow);
    head.add(eyeG);
  });

  // Natural Lips
  const lipMat = new THREE.MeshStandardMaterial({ color: '#9c6252', roughness: 0.55 });
  const upperLip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.009, 0.016), lipMat);
  upperLip.position.set(0, -0.048, 0.095);
  const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.011, 0.018), lipMat);
  lowerLip.position.set(0, -0.058, 0.093);
  head.add(upperLip, lowerLip);

  // Groomed Short Beard & Mustache (realistic Indian male look)
  const beardJaw = new THREE.Mesh(new THREE.CylinderGeometry(0.083, 0.056, 0.068, 16, 1, false, -1.25, 2.5), beardMat);
  beardJaw.scale.set(0.94, 1, 0.94);
  beardJaw.position.set(0, -0.056, 0.016);
  const chinBeard = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), beardMat);
  chinBeard.scale.set(0.95, 0.68, 0.9);
  chinBeard.position.set(0, -0.088, 0.033);
  const stacheL = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.0085, 0.014), beardMat);
  stacheL.position.set(0.013, -0.036, 0.098);
  stacheL.rotation.z = -0.14;
  const stacheR = stacheL.clone();
  stacheR.position.x = -0.013;
  stacheR.rotation.z = 0.14;
  head.add(beardJaw, chinBeard, stacheL, stacheR);

  // Realistic Layered Short Hair (Crown + Side Fade + Front Volume)
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
  hairBack.scale.set(0.89, 1.07, 0.99);
  hairBack.position.set(0, 0.03, -0.008);
  hairBack.rotation.x = -0.22;

  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.098, 16, 12), hairMat);
  hairTop.scale.set(0.94, 0.52, 1.12);
  hairTop.position.set(0, 0.115, 0.014);

  const hairQuiff = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.042, 0.072), hairMat);
  hairQuiff.position.set(0.012, 0.122, 0.068);
  hairQuiff.rotation.set(-0.22, 0.14, -0.08);
  head.add(hairBack, hairTop, hairQuiff);

  // Executive Aviator Sunglasses (Stages 5-7)
  const glassesGroup = new THREE.Group();
  glassesGroup.position.set(0, 0.019, 0.106);
  const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.026, 0.008), glassLensMat);
  lensL.position.x = 0.031;
  const lensR = lensL.clone();
  lensR.position.x = -0.031;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.005, 0.008), metalMat);
  bridge.position.y = 0.006;
  const templeL = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.005, 0.105), metalMat);
  templeL.position.set(0.052, 0.005, -0.052);
  const templeR = templeL.clone();
  templeR.position.x = -0.052;
  glassesGroup.add(lensL, lensR, bridge, templeL, templeR);
  glassesGroup.visible = false;
  head.add(glassesGroup);

  setShadow(rig, true, false);

  // ---------- Optional Photorealistic GLB Model Auto-Loader ----------
  // Agar public/models/raju.glb rakha ho toh automatic load & animate ho jayega
  let glbMixer = null;
  let glbActions = {};
  let activeGlbAction = null;

  (async function tryLoadCustomHumanGLB() {
    try {
      const res = await fetch('/models/raju.glb', { method: 'HEAD' });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || ct.includes('text/html')) return;

      const loader = new GLTFLoader();
      loader.load('/models/raju.glb', (gltf) => {
        const model = gltf.scene;
        const box3 = new THREE.Box3().setFromObject(model);
        const h = box3.max.y - box3.min.y || 1.78;
        const scale = 1.78 / h;
        model.scale.setScalar(scale);
        model.position.y = -box3.min.y * scale;
        setShadow(model, true, false);
        root.add(model);
        rig.visible = false;

        if (gltf.animations && gltf.animations.length) {
          glbMixer = new THREE.AnimationMixer(model);
          gltf.animations.forEach((clip) => {
            const k = clip.name.toLowerCase();
            if (k.includes('idle')) glbActions.idle = glbMixer.clipAction(clip);
            else if (k.includes('run') || k.includes('sprint')) glbActions.run = glbMixer.clipAction(clip);
            else if (k.includes('walk')) glbActions.walk = glbMixer.clipAction(clip);
            else if (k.includes('jump')) glbActions.jump = glbMixer.clipAction(clip);
          });
          activeGlbAction = glbActions.idle || glbMixer.clipAction(gltf.animations[0]);
          activeGlbAction?.play();
        }
      });
    } catch (e) {}
  })();

  // ---------- Wardrobe / Career Evolution ----------
  function applyStage(stageIdx, stageData) {
    const shirtHex = stageData?.shirt || '#6b655c';
    shirtMat.color.set(shirtHex);

    const hasBlazer = stageIdx >= 4;
    blazerGroup.visible = hasBlazer;
    armL.cuffSleeve.visible = hasBlazer;
    armR.cuffSleeve.visible = hasBlazer;

    // Suit jacket dark classy tones for higher stages
    if (stageIdx === 4) {
      jacketMat.color.set('#1e293b');
      pantsMat.color.set('#1e293b');
      tieMat.color.set('#b91c1c');
    } else if (stageIdx === 5) {
      jacketMat.color.set('#2e2047');
      pantsMat.color.set('#221836');
      tieMat.color.set('#d4af37');
    } else if (stageIdx === 6) {
      jacketMat.color.set('#0f2d26');
      pantsMat.color.set('#0c241e');
      tieMat.color.set('#eab308');
    } else if (stageIdx >= 7) {
      jacketMat.color.set('#18181b');
      pantsMat.color.set('#141417');
      tieMat.color.set('#d4af37');
    } else {
      pantsMat.color.set(stageIdx >= 2 ? '#293548' : '#4a453f');
    }

    sleeveMats.forEach((m) => {
      m.material = hasBlazer ? jacketMat : shirtMat;
    });

    // Shoes vs simple chappal
    const hasShoes = stageIdx >= 1;
    [legL, legR].forEach((lg) => {
      lg.shoeGroup.visible = hasShoes;
      lg.sandalGroup.visible = !hasShoes;
    });
    shoeMat.color.set(stageIdx >= 4 ? '#141210' : '#242933');
    soleMat.color.set(stageIdx >= 4 ? '#1f1a17' : '#d6d3cd');

    // Accessories unlock with status
    if (armL.watch) armL.watch.visible = stageIdx >= 2;
    pocketSq.visible = stageIdx >= 6;
    glassesGroup.visible = stageIdx >= 5;
  }

  // ---------- Natural Human Biomechanics Animation ----------
  let gaitPhase = 0;
  let prevSin = 0;
  let landSquash = 0;
  let wasGrounded = true;

  function update(dt, T, { speed = 0, sprinting = false, grounded = true, vy = 0 }) {
    let stepTriggered = false;

    // Optional GLB animation state switching
    if (glbMixer) {
      glbMixer.update(dt);
      const nextAct = !grounded
        ? glbActions.jump || glbActions.run
        : speed > 0.6
        ? sprinting
          ? glbActions.run || glbActions.walk
          : glbActions.walk || glbActions.run
        : glbActions.idle;
      if (nextAct && nextAct !== activeGlbAction) {
        activeGlbAction?.fadeOut(0.18);
        nextAct.reset().fadeIn(0.18).play();
        activeGlbAction = nextAct;
      }
      return { stepTriggered: false };
    }

    // Detect landing for realistic knee shock-absorption
    if (grounded && !wasGrounded) {
      landSquash = 1;
    }
    wasGrounded = grounded;
    landSquash = Math.max(0, landSquash - dt * 5.5);

    const moveBlend = grounded ? Math.min(1, speed / 4.2) : 0;
    const strideFreq = sprinting ? 1.52 : 1.48;
    gaitPhase += dt * speed * strideFreq;

    const s = Math.sin(gaitPhase);
    const c = Math.cos(gaitPhase);

    if (grounded && speed > 1.6 && ((prevSin < 0 && s >= 0) || (prevSin > 0 && s <= 0))) {
      stepTriggered = true;
    }
    prevSin = s;

    const smooth = Math.min(1, dt * 14);
    const lerpRot = (obj, axis, target) => {
      obj.rotation[axis] += (target - obj.rotation[axis]) * smooth;
    };

    if (!grounded) {
      // Mid-air natural athletic jump pose
      const rising = vy > 0;
      pelvis.position.y += (0.96 - pelvis.position.y) * smooth;
      lerpRot(spine, 'x', rising ? 0.14 : 0.06);
      lerpRot(spine, 'y', 0);
      lerpRot(spine, 'z', 0);

      lerpRot(legL.hip, 'x', rising ? -0.58 : -0.25);
      lerpRot(legL.knee, 'x', rising ? 0.95 : 0.45);
      lerpRot(legR.hip, 'x', rising ? 0.25 : -0.15);
      lerpRot(legR.knee, 'x', rising ? 0.45 : 0.35);

      lerpRot(armL.shoulder, 'x', rising ? -0.75 : -0.45);
      lerpRot(armL.elbow, 'x', -0.85);
      lerpRot(armR.shoulder, 'x', rising ? 0.35 : -0.25);
      lerpRot(armR.elbow, 'x', -0.65);
      return { stepTriggered: false };
    }

    // Realistic Walk / Sprint / Idle Kinematics
    const hipSwing = s * moveBlend * (sprinting ? 0.78 : 0.5);
    const armSwing = s * moveBlend * (sprinting ? 0.95 : 0.55);

    // Knee bends ONLY backward (+rotation.x) during swing phase & heel-off
    const kneeLTarget =
      moveBlend * (Math.max(0, -c) * (sprinting ? 1.15 : 0.72) + Math.max(0, s) * 0.22) +
      landSquash * 0.45;
    const kneeRTarget =
      moveBlend * (Math.max(0, c) * (sprinting ? 1.15 : 0.72) + Math.max(0, -s) * 0.22) +
      landSquash * 0.45;

    // Legs
    lerpRot(legL.hip, 'x', -hipSwing - landSquash * 0.22);
    lerpRot(legR.hip, 'x', hipSwing - landSquash * 0.22);
    lerpRot(legL.knee, 'x', Math.max(0.04, kneeLTarget));
    lerpRot(legR.knee, 'x', Math.max(0.04, kneeRTarget));
    lerpRot(legL.ankle, 'x', -hipSwing * 0.28);
    lerpRot(legR.ankle, 'x', hipSwing * 0.28);

    // Arms (natural slight bend at idle, dynamic 90° pump when running)
    const baseElbow = sprinting ? -1.25 : -0.22 - moveBlend * 0.38;
    lerpRot(armL.shoulder, 'x', armSwing);
    lerpRot(armR.shoulder, 'x', -armSwing);
    lerpRot(armL.shoulder, 'z', 0.06 + moveBlend * 0.04);
    lerpRot(armR.shoulder, 'z', -(0.06 + moveBlend * 0.04));
    lerpRot(armL.elbow, 'x', baseElbow - Math.max(0, -s) * moveBlend * 0.28);
    lerpRot(armR.elbow, 'x', baseElbow - Math.max(0, s) * moveBlend * 0.28);

    // Pelvis bounce, hip sway & spine counter-rotation
    const bounce = Math.abs(c) * 0.042 * moveBlend * (sprinting ? 1.35 : 1);
    const breath = Math.sin(T * 2.1) * 0.006 * (1 - moveBlend);
    const targetPelvisY = 0.94 + bounce - landSquash * 0.1 + breath;
    pelvis.position.y += (targetPelvisY - pelvis.position.y) * smooth;
    lerpRot(pelvis, 'y', s * 0.11 * moveBlend);
    lerpRot(pelvis, 'z', s * 0.032 * moveBlend);

    // Torso leans forward naturally while running & counter-twists against hips
    lerpRot(spine, 'x', moveBlend * (sprinting ? 0.22 : 0.07) + landSquash * 0.12);
    lerpRot(spine, 'y', -s * 0.16 * moveBlend);
    lerpRot(spine, 'z', -s * 0.03 * moveBlend);

    // Subtle human head stabilization & gentle idle look-around
    const idleLook = (1 - moveBlend) * Math.sin(T * 0.65) * 0.16;
    lerpRot(head, 'y', idleLook + s * 0.05 * moveBlend);
    lerpRot(head, 'x', -moveBlend * (sprinting ? 0.14 : 0.04) + Math.sin(T * 1.1) * 0.025 * (1 - moveBlend));

    return { stepTriggered };
  }

  return {
    group: root,
    applyStage,
    update,
  };
}