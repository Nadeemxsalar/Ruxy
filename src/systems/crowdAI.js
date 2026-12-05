import * as THREE from 'three';
import { ROADS, getEntrancePoint } from '../maps/mapConfig.js';

const SHIRT_COLORS = [
  '#e2e8f0',
  '#38bdf8',
  '#f59e0b',
  '#22c55e',
  '#f43f5e',
  '#a855f7',
  '#fb923c',
  '#14b8a6',
];

const PANT_COLORS = ['#1e293b', '#334155', '#3f3f46', '#1f2937', '#44403c'];
const SKIN_TONES = ['#c98f64', '#b87d52', '#d49e74', '#9e6842'];

export function createCrowdSystem(scene, { plots, BIZ }) {
  // ---------- Shared Geometries & Cached Materials (Zero Draw-Call Bloat) ----------
  const G = {
    leg: new THREE.CylinderGeometry(0.06, 0.05, 0.72, 6),
    torso: new THREE.CylinderGeometry(0.17, 0.14, 0.56, 8),
    head: new THREE.SphereGeometry(0.125, 8, 7),
    hair: new THREE.SphereGeometry(0.132, 8, 6),
    arm: new THREE.CylinderGeometry(0.045, 0.04, 0.48, 6),
    bag: new THREE.BoxGeometry(0.18, 0.22, 0.08),
  };

  const shirtMats = SHIRT_COLORS.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0.02 })
  );
  const pantMats = PANT_COLORS.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0.02 })
  );
  const skinMats = SKIN_TONES.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68, metalness: 0.02 })
  );
  const hairMat = new THREE.MeshStandardMaterial({ color: '#181412', roughness: 0.82 });
  const bagMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.75 });

  // Footpath walk rings
  const innerWalkR = ROADS.innerMax + 0.62;
  const outerWalkR = ROADS.outerMin - 0.62;

  const MAX_NPCS = 16;
  let activeLimit = 12; // 'low': 8, 'med': 12, 'high': 16
  const npcs = [];

  function buildNpc(index) {
    const root = new THREE.Group();
    const shirtM = shirtMats[index % shirtMats.length];
    const pantM = pantMats[index % pantMats.length];
    const skinM = skinMats[index % skinMats.length];

    // Legs (pivoted near hip)
    const legL = new THREE.Mesh(G.leg, pantM);
    legL.position.set(0.08, 0.36, 0);
    const legR = new THREE.Mesh(G.leg, pantM);
    legR.position.set(-0.08, 0.36, 0);

    // Upper body
    const upper = new THREE.Group();
    upper.position.y = 0.74;

    const torso = new THREE.Mesh(G.torso, shirtM);
    torso.position.y = 0.28;
    torso.scale.set(1.05, 1, 0.75);
    torso.castShadow = true;

    const head = new THREE.Mesh(G.head, skinM);
    head.position.y = 0.69;

    const hair = new THREE.Mesh(G.hair, hairMat);
    hair.position.set(0, 0.74, -0.015);
    hair.scale.set(1, 0.72, 1);

    const armL = new THREE.Mesh(G.arm, shirtM);
    armL.position.set(0.22, 0.3, 0);
    const armR = new THREE.Mesh(G.arm, shirtM);
    armR.position.set(-0.22, 0.3, 0);

    // Shopping bag (visible after buying from a business!)
    const bag = new THREE.Mesh(G.bag, bagMat);
    bag.position.set(0.26, 0.02, 0.06);
    bag.visible = false;

    upper.add(torso, head, hair, armL, armR, bag);
    root.add(legL, legR, upper);

    // Slight natural height variation (1.65m - 1.82m)
    const sc = 0.94 + (index % 5) * 0.03;
    root.scale.setScalar(sc);

    // Spawn cleanly along inner or outer footpath
    const useOuter = index >= 10;
    const ringR = useOuter ? outerWalkR : innerWalkR;
    const angle = (index / MAX_NPCS) * Math.PI * 2 + 0.3;
    root.position.set(Math.cos(angle) * ringR, 0, Math.sin(angle) * ringR);
    scene.add(root);

    return {
      root,
      upper,
      legL,
      legR,
      armL,
      armR,
      bag,
      ringR,
      ringAngle: angle,
      dir: index % 2 === 0 ? 1 : -1,
      baseSpeed: 1.9 + (index % 4) * 0.28,
      state: 'roam', // 'roam' | 'toShop' | 'shopping' | 'returnRing'
      targetPlot: -1,
      tx: 0,
      tz: 0,
      waitTimer: 0,
      roamCooldown: 2 + (index % 6) * 1.4,
      phase: index * 1.17,
      bagTimer: 0,
    };
  }

  for (let i = 0; i < MAX_NPCS; i++) {
    npcs.push(buildNpc(i));
  }

  function setQuality(q) {
    activeLimit = q === 'high' ? 16 : q === 'med' ? 12 : 8;
    for (let i = 0; i < npcs.length; i++) {
      npcs[i].root.visible = i < activeLimit;
    }
  }
  setQuality('med');

  // Pick a random unlocked business (prefers Chai/Samosa/Rasoi during rain!)
  function pickUnlockedShop(levels, isRaining) {
    const candidates = [];
    for (let i = 0; i < levels.length; i++) {
      if (!levels[i]) continue;
      // Higher level shops attract more crowd weight
      const weight = 1 + Math.min(3, Math.floor(levels[i] / 3)) + (isRaining && BIZ[i]?.rainBoost ? 3 : 0);
      for (let w = 0; w < weight; w++) candidates.push(i);
    }
    if (!candidates.length) return -1;
    return candidates[(Math.random() * candidates.length) | 0];
  }

  function assignShopVisit(npc, plotIdx) {
    const o = plots[plotIdx];
    if (!o) return;
    const ent = getEntrancePoint(o.p.x, o.p.z, 4.95);
    // Lateral offset so multiple customers stand side-by-side naturally
    const len = Math.hypot(o.p.x, o.p.z) || 1;
    const perpX = -o.p.z / len;
    const perpZ = o.p.x / len;
    const spread = (Math.random() - 0.5) * 3.0;

    npc.state = 'toShop';
    npc.targetPlot = plotIdx;
    npc.tx = ent.x + perpX * spread;
    npc.tz = ent.z + perpZ * spread;
  }

  function moveTowards(npc, tx, tz, spd, dt, playerPos) {
    const dx = tx - npc.root.position.x;
    const dz = tz - npc.root.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.25) return true;

    let vx = (dx / d) * spd;
    let vz = (dz / d) * spd;

    // Gentle side-step around player / vehicle so NPCs don't clip through Raju
    if (playerPos) {
      const px = npc.root.position.x - playerPos.x;
      const pz = npc.root.position.z - playerPos.z;
      const pd = Math.hypot(px, pz);
      if (pd < 2.2 && pd > 0.01) {
        const push = ((2.2 - pd) / 2.2) * 2.4;
        vx += (px / pd) * push;
        vz += (pz / pd) * push;
      }
    }

    npc.root.position.x += vx * dt;
    npc.root.position.z += vz * dt;

    const targetYaw = Math.atan2(vx, vz);
    let diff = targetYaw - npc.root.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    npc.root.rotation.y += diff * Math.min(1, dt * 8);
    return false;
  }

  function update(dt, T, { levels, isRaining = false, playerPos = null, onCustomerBuy = null }) {
    const rainSpeedMult = isRaining ? 1.25 : 1.0;

    for (let i = 0; i < activeLimit; i++) {
      const n = npcs[i];
      const spd = n.baseSpeed * rainSpeedMult;
      let moving = true;

      if (n.bagTimer > 0) {
        n.bagTimer -= dt;
        n.bag.visible = n.bagTimer > 0;
      }

      if (n.state === 'roam') {
        // Walk cleanly along city footpath ring
        n.ringAngle += (spd / n.ringR) * dt * n.dir;
        const nx = Math.cos(n.ringAngle) * n.ringR;
        const nz = Math.sin(n.ringAngle) * n.ringR;
        moveTowards(n, nx, nz, spd * 1.15, dt, playerPos);

        n.roamCooldown -= dt;
        if (n.roamCooldown <= 0) {
          const shopIdx = pickUnlockedShop(levels, isRaining);
          if (shopIdx >= 0) {
            assignShopVisit(n, shopIdx);
          } else {
            n.roamCooldown = 4 + Math.random() * 4;
          }
        }
      } else if (n.state === 'toShop') {
        if (!levels[n.targetPlot]) {
          n.state = 'returnRing';
        } else {
          const arrived = moveTowards(n, n.tx, n.tz, spd * 1.12, dt, playerPos);
          if (arrived) {
            n.state = 'shopping';
            n.waitTimer = 2.6 + Math.random() * 2.4;
          }
        }
      } else if (n.state === 'shopping') {
        moving = false;
        const o = plots[n.targetPlot];
        if (o) {
          // Face the stall / counter while ordering
          const faceAng = Math.atan2(o.p.x - n.root.position.x, o.p.z - n.root.position.z);
          let diff = faceAng - n.root.rotation.y;
          diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          n.root.rotation.y += diff * Math.min(1, dt * 8);
        }

        n.waitTimer -= dt;
        if (n.waitTimer <= 0) {
          if (o && levels[n.targetPlot] > 0 && onCustomerBuy) {
            onCustomerBuy(n.targetPlot, n.root.position);
          }
          n.bagTimer = 14;
          n.bag.visible = true;
          n.state = 'returnRing';
          // Return to nearest footpath ring cleanly
          const distFromCenter = Math.hypot(n.root.position.x, n.root.position.z);
          n.ringR = distFromCenter > 26 ? outerWalkR : innerWalkR;
          n.ringAngle = Math.atan2(n.root.position.z, n.root.position.x);
          n.tx = Math.cos(n.ringAngle) * n.ringR;
          n.tz = Math.sin(n.ringAngle) * n.ringR;
        }
      } else {
        // returnRing
        const back = moveTowards(n, n.tx, n.tz, spd * 1.1, dt, playerPos);
        if (back) {
          n.state = 'roam';
          n.roamCooldown = 5 + Math.random() * 7;
        }
      }

      // Lightweight Procedural Limb Swing / Ordering Gesture
      if (moving) {
        n.phase += dt * spd * 3.1;
        const s = Math.sin(n.phase);
        n.legL.rotation.x = s * 0.55;
        n.legR.rotation.x = -s * 0.55;
        n.armL.rotation.x = -s * 0.45;
        n.armR.rotation.x = s * 0.45;
        n.upper.position.y = 0.74 + Math.abs(s) * 0.03;
      } else {
        n.legL.rotation.x *= 0.85;
        n.legR.rotation.x *= 0.85;
        n.armL.rotation.x = -0.35 + Math.sin(T * 3.2 + n.phase) * 0.14;
        n.armR.rotation.x = -0.2;
        n.upper.position.y = 0.74 + Math.sin(T * 2.2 + n.phase) * 0.01;
      }
    }
  }

  return {
    setQuality,
    update,
  };
}