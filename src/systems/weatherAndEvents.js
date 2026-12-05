import * as THREE from 'three';
import { CITY_EVENTS, DELIVERY_JOBS, R } from '../data.js';
import { HOME_POS, LANDMARKS } from '../maps/mapConfig.js';
import { sfx } from '../sound.js';

export function createWeatherAndEvents(scene, { onToast, onDeliveryComplete, onEventStart }) {
  // ---------- 1. Lightweight Rain Particle System (Follows Player, Zero Lag) ----------
  const MAX_DROPS = 600;
  let activeDrops = 380; // 'low': 200, 'med': 380, 'high': 600

  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(MAX_DROPS * 3);
  const rainSpeeds = new Float32Array(MAX_DROPS);

  for (let i = 0; i < MAX_DROPS; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 46;
    rainPos[i * 3 + 1] = Math.random() * 24;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 46;
    rainSpeeds[i] = 18 + Math.random() * 10;
  }

  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  rainGeo.setDrawRange(0, activeDrops);

  const rainMat = new THREE.PointsMaterial({
    color: '#bae6fd',
    size: 0.22,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.frustumCulled = false;
  rainPoints.visible = false;
  scene.add(rainPoints);

  let isRaining = false;
  let manualRain = false;
  let rainIntensity = 0; // 0..1 smooth fade for wet roads & fog

  // ---------- 2. Diwali / Festival Fireworks Pool ----------
  const fwParts = [];
  const fwGeo = new THREE.OctahedronGeometry(0.18);
  const fwColors = ['#facc15', '#f43f5e', '#38bdf8', '#34d399', '#c084fc', '#fb923c'];
  const fwMats = fwColors.map((c) => new THREE.MeshBasicMaterial({ color: c }));
  let fwCooldown = 0;

  function spawnFirework(px, pz) {
    const a = Math.random() * Math.PI * 2;
    const r = 12 + Math.random() * 24;
    const bx = px + Math.cos(a) * r;
    const by = 14 + Math.random() * 10;
    const bz = pz + Math.sin(a) * r;
    const mat = fwMats[(Math.random() * fwMats.length) | 0];

    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(fwGeo, mat);
      m.position.set(bx, by, bz);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const spd = 4.5 + Math.random() * 5.5;
      fwParts.push({
        m,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.cos(phi) * spd + 2.0,
        vz: Math.sin(phi) * Math.sin(theta) * spd,
        life: 1.15,
      });
      scene.add(m);
    }
    sfx.firework();
  }

  // ---------- 3. City Events State ----------
  let activeEvent = null; // { ...eventObj, ttl }
  let eventCooldown = 36; // First event triggers ~36s after start

  function startRandomEvent() {
    const ev = CITY_EVENTS[(Math.random() * CITY_EVENTS.length) | 0];
    activeEvent = { ...ev, ttl: ev.duration };
    if (ev.weather === 'rain') {
      isRaining = true;
      sfx.setRain(true);
    }
    if (onEventStart) onEventStart(activeEvent);
    if (onToast) onToast(`CITY EVENT: ${ev.title} — ${ev.desc}`);
  }

  // ---------- 4. Live Rush Delivery System (3D Drop Zone + Timer) ----------
  const dropGroup = new THREE.Group();
  const dropRing = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 1.9, 32),
    new THREE.MeshBasicMaterial({
      color: '#22c55e',
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  dropRing.rotation.x = -Math.PI / 2;
  dropRing.position.y = 0.12;

  const dropBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.9, 18, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#22c55e',
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  dropBeam.position.y = 9;
  dropGroup.add(dropRing, dropBeam);
  dropGroup.visible = false;
  scene.add(dropGroup);

  let activeDelivery = null; // { id, title, item, x, z, ttl, maxTime, reward }
  let deliveryOfferCooldown = 28;

  function resolveDeliveryDest(target) {
    if (target.type === 'home') {
      return { x: HOME_POS.x + 3.6, z: HOME_POS.z + 2.4 };
    }
    if (target.type === 'landmark') {
      const lm = LANDMARKS.find((l) => l.id === target.id);
      if (lm) return { x: lm.arriveX, z: lm.arriveZ };
    }
    return { x: 0, z: 6 };
  }

  function startDelivery(jobId = null, currentIps = 0) {
    const job =
      (jobId ? DELIVERY_JOBS.find((j) => j.id === jobId) : null) ||
      DELIVERY_JOBS[(Math.random() * DELIVERY_JOBS.length) | 0];
    if (!job) return null;

    const dest = resolveDeliveryDest(job.target);
    const reward = Math.max(job.baseReward, Math.ceil(job.baseReward + currentIps * job.ipsMult));

    activeDelivery = {
      id: job.id,
      title: job.title,
      item: job.item,
      x: dest.x,
      z: dest.z,
      ttl: job.timeLimit,
      maxTime: job.timeLimit,
      reward,
    };

    dropGroup.position.set(dest.x, 0, dest.z);
    dropGroup.visible = true;
    sfx.deliveryAlert();
    if (onToast) {
      onToast(`RUSH ORDER: ${job.title} (${job.timeLimit}s) — Reward ${R(reward)}!`);
    }
    return activeDelivery;
  }

  function cancelDelivery() {
    activeDelivery = null;
    dropGroup.visible = false;
    deliveryOfferCooldown = 35;
  }

  // ---------- Public Helpers ----------
  function setQuality(q) {
    activeDrops = q === 'high' ? 600 : q === 'med' ? 380 : 200;
    rainGeo.setDrawRange(0, activeDrops);
  }

  function toggleManualRain() {
    manualRain = !manualRain;
    isRaining = manualRain || (activeEvent && activeEvent.weather === 'rain');
    sfx.setRain(isRaining);
    if (onToast) {
      onToast(isRaining ? 'Baarish shuru! Chai & Samosa ki bikri badh gayi.' : 'Mausam saaf ho gaya.');
    }
    return isRaining;
  }

  function getBizEventMult(biz) {
    let mult = 1;
    if (isRaining && biz && biz.rainBoost) {
      mult *= 1.6;
    }
    if (activeEvent) {
      if (activeEvent.rainOnlyFood) {
        if (biz && biz.rainBoost) mult *= activeEvent.mult;
      } else {
        mult *= activeEvent.mult;
      }
    }
    return mult;
  }

  function getState(px = 0, pz = 0) {
    return {
      isRaining,
      rainIntensity,
      activeEvent: activeEvent
        ? {
            id: activeEvent.id,
            title: activeEvent.title,
            desc: activeEvent.desc,
            mult: activeEvent.mult,
            accent: activeEvent.accent,
            ttl: Math.ceil(activeEvent.ttl),
          }
        : null,
      activeDelivery: activeDelivery
        ? {
            id: activeDelivery.id,
            title: activeDelivery.title,
            item: activeDelivery.item,
            x: activeDelivery.x,
            z: activeDelivery.z,
            ttl: Math.ceil(activeDelivery.ttl),
            maxTime: activeDelivery.maxTime,
            reward: activeDelivery.reward,
            dist: Math.round(Math.hypot(activeDelivery.x - px, activeDelivery.z - pz)),
          }
        : null,
    };
  }

  // ---------- Per-Frame Update ----------
  function update(dt, T, { playerPos, currentIps = 0, hasAnyBusiness = false }) {
    // 1. Rain Transition & Particle Animation
    const targetRain = isRaining ? 1 : 0;
    rainIntensity += (targetRain - rainIntensity) * Math.min(1, dt * 1.8);
    rainPoints.visible = rainIntensity > 0.02;
    rainMat.opacity = rainIntensity * 0.58;

    if (rainPoints.visible && playerPos) {
      rainPoints.position.set(playerPos.x, 0, playerPos.z);
      const arr = rainGeo.attributes.position.array;
      for (let i = 0; i < activeDrops; i++) {
        const idx = i * 3 + 1;
        arr[idx] -= rainSpeeds[i] * dt;
        if (arr[idx] < 0) {
          arr[idx] = 22 + Math.random() * 4;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // 2. City Event Timer & Fireworks
    if (activeEvent) {
      activeEvent.ttl -= dt;
      if (activeEvent.fireworks && playerPos) {
        fwCooldown -= dt;
        if (fwCooldown <= 0) {
          spawnFirework(playerPos.x, playerPos.z);
          fwCooldown = 1.6 + Math.random() * 1.4;
        }
      }
      if (activeEvent.ttl <= 0) {
        const wasRainEvent = activeEvent.weather === 'rain';
        activeEvent = null;
        if (wasRainEvent && !manualRain) {
          isRaining = false;
          sfx.setRain(false);
        }
        eventCooldown = 55 + Math.random() * 25;
      }
    } else if (hasAnyBusiness) {
      eventCooldown -= dt;
      if (eventCooldown <= 0) {
        startRandomEvent();
      }
    }

    // Update Active Firework Particles
    for (let i = fwParts.length - 1; i >= 0; i--) {
      const p = fwParts[i];
      p.life -= dt;
      p.vy -= 7.5 * dt;
      p.m.position.x += p.vx * dt;
      p.m.position.y += p.vy * dt;
      p.m.position.z += p.vz * dt;
      p.m.scale.setScalar(Math.max(0.01, p.life));
      if (p.life <= 0) {
        scene.remove(p.m);
        fwParts.splice(i, 1);
      }
    }

    // 3. Rush Delivery Mission Countdown & Drop Zone Check
    if (activeDelivery && playerPos) {
      activeDelivery.ttl -= dt;
      dropRing.scale.setScalar(1 + Math.sin(T * 7) * 0.16);

      const d = Math.hypot(playerPos.x - activeDelivery.x, playerPos.z - activeDelivery.z);
      if (d < 4.2) {
        const doneJob = activeDelivery;
        activeDelivery = null;
        dropGroup.visible = false;
        deliveryOfferCooldown = 48;
        sfx.deliveryDone();
        if (onDeliveryComplete) onDeliveryComplete(doneJob);
      } else if (activeDelivery.ttl <= 0) {
        if (onToast) onToast(`Delivery time khatam ho gaya! Agli baar tez jana.`);
        activeDelivery = null;
        dropGroup.visible = false;
        deliveryOfferCooldown = 42;
      }
    } else if (hasAnyBusiness) {
      deliveryOfferCooldown -= dt;
      if (deliveryOfferCooldown <= 0) {
        startDelivery(null, currentIps);
      }
    }
  }

  return {
    setQuality,
    toggleManualRain,
    startDelivery,
    cancelDelivery,
    getBizEventMult,
    getRainIntensity: () => rainIntensity,
    isRaining: () => isRaining,
    getState,
    update,
  };
}