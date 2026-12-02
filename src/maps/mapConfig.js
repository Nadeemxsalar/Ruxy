export const MAP_META = {
  id: 'ruxy-city',
  name: 'RUXY City',
  subtitle: 'Central District & Skyline Ring',
  worldLimit: 58,
  mapSpan: 60,
};

export const WORLD_LIMIT = MAP_META.worldLimit;
export const MAP_SPAN = MAP_META.mapSpan;

// Dedicated residential plot (Inner Ring ke paas, jahan jhuggi se luxury villa banega)
export const HOME_POS = { x: -17.0, z: -10.6 };

// Road rings & dimensions (3D worldBuilder aur 2D CityMapSvg dono yahi use karenge)
export const ROADS = {
  islandRadius: 7.4,
  innerMin: 7.4,
  innerMax: 11.8,
  outerMin: 35.8,
  outerMax: 40.6,
  avenueWidth: 3.4,
};

// City districts (2D full map par clean zone labels dikhane ke liye)
export const DISTRICTS = [
  { id: 'bazaar', name: 'OLD BAZAAR', x: 16, z: 18 },
  { id: 'colony', name: 'HOME COLONY', x: -19, z: -16 },
  { id: 'skyline', name: 'SKYLINE AVENUE', x: 31, z: -30 },
  { id: 'industrial', name: 'INDUSTRIAL ZONE', x: -31, z: 28 },
];

// Explore aur Direct Arrive karne ke liye 3 City Landmarks
export const LANDMARKS = [
  {
    id: 'chowk',
    name: 'RUXY Chowk',
    tag: 'CHOWK',
    desc: 'City ka central monument aur roundabout.',
    x: 0,
    z: 0,
    arriveX: 0,
    arriveZ: 6.0,
    radius: 3.2,
    color: '#e0b443',
  },
  {
    id: 'park',
    name: 'Central Green Park',
    tag: 'PARK',
    desc: 'Fountain, benches aur shant walking track.',
    x: 26.5,
    z: -2.5,
    arriveX: 20.5,
    arriveZ: -2.5,
    radius: 5.5,
    color: '#22c55e',
  },
  {
    id: 'helipad',
    name: 'Skyline Helipad',
    tag: 'HELIPAD',
    desc: 'City ka VIP rooftop-style landing zone.',
    x: 0,
    z: 48.5,
    arriveX: 0,
    arriveZ: 42.8,
    radius: 5.0,
    color: '#38bdf8',
  },
];

// Saare 10 businesses ke planned district-wise coordinates (zero overlap guaranteed)
export const PLOT_LAYOUT = [
  // Inner Bazaar & Market Ring (Businesses 0 - 5)
  { x: 17.1, z: 8.3, district: 'Old Bazaar' },       // 0: Chai ka Thela
  { x: 6.5, z: 19.4, district: 'Old Bazaar' },       // 1: Samosa Stall
  { x: -10.2, z: 19.5, district: 'Market Ring' },    // 2: Kirana Store
  { x: -22.5, z: 6.7, district: 'Market Ring' },     // 3: Auto Stand
  { x: -3.9, z: -23.7, district: 'Central Avenue' }, // 4: Cab Fleet
  { x: 16.5, z: -18.1, district: 'Central Avenue' }, // 5: Royal Rasoi

  // Outer Skyline & Industrial Ring (Businesses 6 - 9)
  { x: -33.9, z: 33.9, district: 'Industrial Zone' }, // 6: Steel Factory
  { x: 38.2, z: 29.1, district: 'Commercial Ring' },  // 7: Grand Mall
  { x: 27.2, z: -40.8, district: 'Skyline Avenue' },  // 8: Tech Park
  { x: -33.8, z: -35.4, district: 'Aviation Zone' },  // 9: Bharat Air
];

// Live City Traffic Lanes
export const TRAFFIC_LANES = [
  { r: 8.5, speed: 0.42, dir: 1, color: '#eab308', kind: 'auto', offset: 0.2 },
  { r: 10.6, speed: 0.36, dir: -1, color: '#2563eb', kind: 'sedan', offset: 2.1 },
  { r: 37.0, speed: 0.22, dir: 1, color: '#dc2626', kind: 'sedan', offset: 0.7 },
  { r: 37.0, speed: 0.22, dir: 1, color: '#f8fafc', kind: 'sedan', offset: 3.8 },
  { r: 39.4, speed: 0.2, dir: -1, color: '#10b981', kind: 'auto', offset: 1.5 },
  { r: 39.4, speed: 0.2, dir: -1, color: '#f97316', kind: 'sedan', offset: 4.7 },
];

export function getPlotPos(i) {
  return PLOT_LAYOUT[i] || { x: 0, z: 0, district: 'RUXY City' };
}

// 3D World <-> 2D SVG Map (200x200 viewBox) coordinate converters
export function toMap(v) {
  return 100 + (v / MAP_SPAN) * 92;
}

export function fromMap(v) {
  return ((v - 100) / 92) * MAP_SPAN;
}

export function dist2D(ax, az, bx, bz) {
  return Math.hypot(ax - bx, az - bz);
}

// Direct Arrive ke liye plot ke front road entrance ka exact point
export function getEntrancePoint(x, z, offset = 5.4) {
  const len = Math.hypot(x, z) || 1;
  return {
    x: +(x - (x / len) * offset).toFixed(2),
    z: +(z - (z / len) * offset).toFixed(2),
  };
}