export {
  MAP_META,
  WORLD_LIMIT,
  MAP_SPAN,
  HOME_POS,
  LANDMARKS,
  getPlotPos,
} from './maps/mapConfig.js';

export const GAME_TITLE = 'RUXY';
export const MAXL = 10;

// Career stages (home tier + wardrobe evolution)
export const STAGES = [
  {
    id: 'beghar',
    req: 0,
    title: 'Beghar',
    story: 'Footpath se shuruat. Jeb khali, par irade pakke hain.',
    sky: '#8b95a5',
    ground: '#6d6b5e',
    shirt: '#7a7267',
    accent: '#d8d2c5',
    homeTier: 0,
  },
  {
    id: 'mazdoor',
    req: 1e3,
    title: 'Mazdoor',
    story: 'Din bhar ki mehnat aur ab khud par bharosa.',
    sky: '#9ab0b8',
    ground: '#6a7a56',
    shirt: '#c4963e',
    accent: '#f0e6d2',
    homeTier: 0,
  },
  {
    id: 'thelewala',
    req: 2.5e4,
    title: 'Thelewala',
    story: 'Apna chhota sa kaam ab jamne laga hai.',
    sky: '#8ec5c9',
    ground: '#598c54',
    shirt: '#2d936c',
    accent: '#e6f7f0',
    homeTier: 1,
  },
  {
    id: 'dukaandar',
    req: 3e5,
    title: 'Dukaandar',
    story: 'Pakki dukaan aur shehar mein pehchan ban gayi.',
    sky: '#7ebae8',
    ground: '#4f944e',
    shirt: '#2f6fc4',
    accent: '#f4f1e8',
    homeTier: 1,
  },
  {
    id: 'vyapari',
    req: 5e6,
    title: 'Vyapari',
    story: 'Bade deals aur tezi se badhta hua karobar.',
    sky: '#8ea8f5',
    ground: '#478f5c',
    shirt: '#4949b8',
    accent: '#e4e0ff',
    homeTier: 2,
  },
  {
    id: 'seth',
    req: 1e8,
    title: 'Seth',
    story: 'Gaadi, bangla aur shehar mein poora dabdaba.',
    sky: '#b896e8',
    ground: '#418f6b',
    shirt: '#6a309c',
    accent: '#ffd36a',
    homeTier: 2,
  },
  {
    id: 'arabpati',
    req: 1e9,
    title: 'Arabpati',
    story: 'Ab log milne ke liye appointment lete hain.',
    sky: '#72cfa8',
    ground: '#3b8c52',
    shirt: '#17754d',
    accent: '#ffcb3a',
    homeTier: 3,
  },
  {
    id: 'tycoon',
    req: 1e11,
    title: 'Tycoon',
    story: 'Raju ab RUXY City ka sabse bada business tycoon hai.',
    sky: '#f0b265',
    ground: '#599642',
    shirt: '#a81843',
    accent: '#ffcb3a',
    homeTier: 3,
  },
];

// 10 Realistic Businesses
export const BIZ = [
  {
    id: 'chai',
    name: 'Chai ka Thela',
    tag: 'CHAI POINT',
    baseCost: 20,
    baseInc: 0.8,
    color: '#b87339',
    accent: '#f5d0a9',
    arch: 'stall',
    managerCost: 450,
    rainBoost: true,
    desc: 'Garam cutting chai aur bun maska.',
  },
  {
    id: 'samosa',
    name: 'Samosa Stall',
    tag: 'SNACKS',
    baseCost: 160,
    baseInc: 4,
    color: '#cc8425',
    accent: '#ffe1a8',
    arch: 'stall',
    managerCost: 2400,
    rainBoost: true,
    desc: 'Taza samose, kachori aur chutney.',
  },
  {
    id: 'kirana',
    name: 'Kirana Store',
    tag: 'KIRANA MART',
    baseCost: 1200,
    baseInc: 22,
    color: '#387ab8',
    accent: '#dceeff',
    arch: 'shop',
    managerCost: 15000,
    rainBoost: false,
    desc: 'Mohalle ka bharosemand ration store.',
  },
  {
    id: 'auto',
    name: 'Auto Stand',
    tag: 'AUTO DEPOT',
    baseCost: 1e4,
    baseInc: 130,
    color: '#2b9965',
    accent: '#ffd43b',
    arch: 'depot',
    managerCost: 1.2e5,
    rainBoost: false,
    desc: 'Shehar bhar mein tez auto seva.',
  },
  {
    id: 'taxi',
    name: 'Cab Fleet',
    tag: 'CITY CABS',
    baseCost: 9e4,
    baseInc: 750,
    color: '#cfa923',
    accent: '#1f262e',
    arch: 'depot',
    managerCost: 9.5e5,
    rainBoost: false,
    desc: 'AC cabs aur outstation booking.',
  },
  {
    id: 'restaurant',
    name: 'Royal Rasoi',
    tag: 'ROYAL RASOI',
    baseCost: 8e5,
    baseInc: 4400,
    color: '#b8433b',
    accent: '#ffe5d4',
    arch: 'restaurant',
    managerCost: 8e6,
    rainBoost: true,
    desc: 'Fine dining family restaurant.',
  },
  {
    id: 'factory',
    name: 'Steel Factory',
    tag: 'STEEL WORKS',
    baseCost: 7.5e6,
    baseInc: 26000,
    color: '#636d7a',
    accent: '#f08c2e',
    arch: 'factory',
    managerCost: 7e7,
    rainBoost: false,
    desc: 'Bade paimane par industrial production.',
  },
  {
    id: 'mall',
    name: 'Grand Mall',
    tag: 'GRAND MALL',
    baseCost: 7e7,
    baseInc: 150000,
    color: '#7353b5',
    accent: '#e5dbff',
    arch: 'mall',
    managerCost: 6e8,
    rainBoost: false,
    desc: 'Shopping, multiplex aur food court.',
  },
  {
    id: 'it',
    name: 'Tech Park',
    tag: 'TECH PARK',
    baseCost: 7e8,
    baseInc: 9.2e5,
    color: '#1b7e82',
    accent: '#a8f0f0',
    arch: 'tower',
    managerCost: 5e9,
    rainBoost: false,
    desc: 'Global software aur AI headquarters.',
  },
  {
    id: 'airline',
    name: 'Bharat Air',
    tag: 'BHARAT AIR',
    baseCost: 7e9,
    baseInc: 5.8e6,
    color: '#cfdbe8',
    accent: '#1d4ed8',
    arch: 'airport',
    managerCost: 5e10,
    rainBoost: false,
    desc: 'Domestic aur international flights.',
  },
];

// Player Personal Upgrades
export const UPGRADES = [
  {
    id: 'speed',
    name: 'Running Shoes',
    desc: 'Chalne aur daudne ki speed +15% har level par.',
    baseCost: 250,
    mult: 2.6,
    max: 5,
  },
  {
    id: 'magnet',
    name: 'Cash Magnet',
    desc: 'Door se hi sikke aur kamai apne aap collect hogi.',
    baseCost: 600,
    mult: 2.8,
    max: 5,
  },
  {
    id: 'profit',
    name: 'Smart Accounting',
    desc: 'Saare businesses ki kamai +25% badhti hai.',
    baseCost: 1500,
    mult: 3.2,
    max: 6,
  },
  {
    id: 'stamina',
    name: 'Stamina Training',
    desc: 'Sprint zyada der chalega aur jaldi recover hoga.',
    baseCost: 400,
    mult: 2.4,
    max: 4,
  },
];

// 1. Driveable Vehicles (Garage Progression)
export const VEHICLES = [
  {
    id: 'cycle',
    name: 'Desi Cycle',
    tag: 'CYCLE',
    cost: 400,
    maxSpeed: 14.5,
    boostSpeed: 18.5,
    turnRate: 2.8,
    color: '#ef4444',
    accent: '#cbd5e1',
    desc: 'Galiyon mein tez delivery ke liye sabse badiya.',
  },
  {
    id: 'scooty',
    name: 'City Scooty',
    tag: 'SCOOTY',
    cost: 6500,
    maxSpeed: 19.5,
    boostSpeed: 24.5,
    turnRate: 2.5,
    color: '#38bdf8',
    accent: '#0f172a',
    desc: 'Smooth pickup aur traffic ke beech tez ride.',
  },
  {
    id: 'suv',
    name: 'Thar-Style SUV',
    tag: 'SUV',
    cost: 2.5e5,
    maxSpeed: 24.5,
    boostSpeed: 31.0,
    turnRate: 2.15,
    color: '#1e293b',
    accent: '#f59e0b',
    desc: 'Bada road presence aur heavy torque.',
  },
  {
    id: 'sports',
    name: 'RUXY GT Coupe',
    tag: 'SUPERCAR',
    cost: 5e6,
    maxSpeed: 32.0,
    boostSpeed: 40.0,
    turnRate: 2.35,
    color: '#e11d48',
    accent: '#fde047',
    desc: 'Turbo nitro ke sath poore shehar ki sabse tez car.',
  },
];

// 2. RUXY Sensex (Mini Stock Market)
export const STOCKS = [
  {
    id: 'chaicorp',
    ticker: 'CHAI',
    name: 'ChaiCorp India',
    basePrice: 120,
    minPrice: 45,
    maxPrice: 360,
    volatility: 0.08,
    color: '#f59e0b',
  },
  {
    id: 'steelmax',
    ticker: 'STEL',
    name: 'SteelMax Infra',
    basePrice: 680,
    minPrice: 280,
    maxPrice: 1950,
    volatility: 0.11,
    color: '#64748b',
  },
  {
    id: 'skytech',
    ticker: 'SKYT',
    name: 'SkyTech AI',
    basePrice: 2400,
    minPrice: 900,
    maxPrice: 7200,
    volatility: 0.15,
    color: '#38bdf8',
  },
  {
    id: 'bharatair',
    ticker: 'BAIR',
    name: 'Bharat Air Lines',
    basePrice: 8500,
    minPrice: 3200,
    maxPrice: 24000,
    volatility: 0.13,
    color: '#a855f7',
  },
];

// 3. Festival & City Rush Events
export const CITY_EVENTS = [
  {
    id: 'chai_rush',
    title: 'Shaam ki Chai Rush',
    desc: 'Saare food stalls aur businesses par 2x kamai!',
    mult: 2,
    duration: 45,
    accent: '#f59e0b',
    weather: 'clear',
  },
  {
    id: 'monsoon_boom',
    title: 'Monsoon Chai & Samosa Boom',
    desc: 'Baarish shuru! Chai, Samosa aur Rasoi par 2.5x kamai.',
    mult: 2.5,
    rainOnlyFood: true,
    duration: 50,
    accent: '#38bdf8',
    weather: 'rain',
  },
  {
    id: 'diwali_mela',
    title: 'RUXY Diwali Mela',
    desc: 'Shehar mein festival dhamaka — 3x profit sab par!',
    mult: 3,
    duration: 40,
    accent: '#facc15',
    weather: 'clear',
    fireworks: true,
  },
  {
    id: 'investor_visit',
    title: 'VIP Investor Visit',
    desc: 'Bade investors shehar mein hain — 2.2x income boost!',
    mult: 2.2,
    duration: 45,
    accent: '#34d399',
    weather: 'clear',
  },
];

// 4. Quick Delivery / Rush Job Templates
export const DELIVERY_JOBS = [
  {
    id: 'park_chai',
    title: 'Central Park Chai Order',
    item: '10 Kulhad Chai',
    target: { type: 'landmark', id: 'park' },
    timeLimit: 32,
    baseReward: 350,
    ipsMult: 18,
  },
  {
    id: 'chowk_snacks',
    title: 'RUXY Chowk Samosa Parcel',
    item: 'Garama-Garam Samose',
    target: { type: 'landmark', id: 'chowk' },
    timeLimit: 28,
    baseReward: 420,
    ipsMult: 20,
  },
  {
    id: 'helipad_vip',
    title: 'Skyline Helipad VIP Express',
    item: 'VIP Executive Meal',
    target: { type: 'landmark', id: 'helipad' },
    timeLimit: 38,
    baseReward: 750,
    ipsMult: 28,
  },
  {
    id: 'home_ration',
    title: 'Home Colony Express Drop',
    item: 'Kirana & Sweets Box',
    target: { type: 'home' },
    timeLimit: 30,
    baseReward: 380,
    ipsMult: 19,
  },
];

// 5. Daily Login Streak Rewards (Day 1 to Day 7)
export const DAILY_REWARDS = [
  { day: 1, label: 'Starter Bonus', cash: 500, ipsMult: 15 },
  { day: 2, label: 'Cash Boost', cash: 1500, ipsMult: 25 },
  { day: 3, label: '2x Boost (2m)', cash: 2500, ipsMult: 30, boostSec: 120 },
  { day: 4, label: 'Trader Pack', cash: 6000, ipsMult: 40 },
  { day: 5, label: 'VIP Bonus', cash: 15000, ipsMult: 55 },
  { day: 6, label: 'Mega Boost (3m)', cash: 35000, ipsMult: 70, boostSec: 180 },
  { day: 7, label: 'Tycoon Jackpot', cash: 100000, ipsMult: 110, boostSec: 240 },
];

// 6. Lucky Spin Wheel Prizes
export const SPIN_PRIZES = [
  { id: 'cash_s', label: 'Small Cash', type: 'cash', base: 400, ipsMult: 18, color: '#334155' },
  { id: 'boost_2x', label: '2x Income (2m)', type: 'boost', mult: 2, sec: 120, color: '#0284c7' },
  { id: 'cash_m', label: 'Big Cash', type: 'cash', base: 1500, ipsMult: 45, color: '#15803d' },
  { id: 'skill_up', label: 'Free Skill +1', type: 'skill', color: '#7c3aed' },
  { id: 'boost_3x', label: '3x Turbo (90s)', type: 'boost', mult: 3, sec: 90, color: '#d97706' },
  { id: 'jackpot', label: 'MEGA JACKPOT', type: 'cash', base: 5000, ipsMult: 120, color: '#be123c' },
];

// 7. Prestige / Empire Expansion Config
export const PRESTIGE_MIN_TOTAL = 1e8; // ₹10 Cr par pehla Empire Expansion unlock
export function calcPrestigeGain(totalEarned, currentShares = 0) {
  if (totalEarned < PRESTIGE_MIN_TOTAL) return 0;
  const raw = Math.floor(Math.pow(totalEarned / PRESTIGE_MIN_TOTAL, 0.42) * 2);
  return Math.max(0, raw - currentShares);
}

// Milestone Missions
export const MISSIONS = [
  { id: 'm1', title: 'Pehli Kamai', desc: '10 sikke jama karo.', type: 'coins', target: 10, reward: 150 },
  { id: 'm2', title: 'Nayi Shuruat', desc: 'Chai ka Thela kholo.', type: 'biz_lvl', biz: 0, target: 1, reward: 250 },
  { id: 'm3', title: 'Pehli Sawari', desc: 'Garage se apni pehli gaadi kharido.', type: 'vehicles', target: 1, reward: 1200 },
  { id: 'm4', title: 'Express Delivery', desc: '3 rush deliveries time par puri karo.', type: 'deliveries', target: 3, reward: 3500 },
  { id: 'm5', title: 'Karobar ka Vistar', desc: '3 alag businesses kholo.', type: 'owned', target: 3, reward: 2500 },
  { id: 'm6', title: 'Auto Pilot', desc: 'Apna pehla Manager hire karo.', type: 'managers', target: 1, reward: 4000 },
  { id: 'm7', title: 'VIP Briefcase', desc: 'Map par aane wala Golden Briefcase uthao.', type: 'briefcases', target: 1, reward: 8000 },
  { id: 'm8', title: 'Strong Setup', desc: 'Kisi ek business ko Level 5 tak upgrade karo.', type: 'max_lvl', target: 5, reward: 25000 },
  { id: 'm9', title: 'Crorepati Club', desc: 'Kul ₹1 Cr ki kamai puri karo.', type: 'total', target: 1e7, reward: 1.5e6 },
  { id: 'm10', title: 'Shehar ka Malik', desc: 'Saare 10 businesses unlock karo.', type: 'owned', target: 10, reward: 2e9 },
];

export function getBizCost(i, lvl) {
  return Math.ceil(BIZ[i].baseCost * Math.pow(1.52, lvl));
}

export function getBizIncome(i, lvl, profitLvl = 0, globalMult = 1) {
  return BIZ[i].baseInc * lvl * (1 + profitLvl * 0.25) * globalMult;
}

export function getUpgradeCost(u, lvl) {
  return Math.ceil(u.baseCost * Math.pow(u.mult, lvl));
}

export function fmt(n, d = 0) {
  if (n < 1e5) return n.toLocaleString('en-IN', { maximumFractionDigits: d });
  const u =
    n < 1e7 ? [1e5, ' Lakh'] :
    n < 1e9 ? [1e7, ' Cr'] :
    n < 1e11 ? [1e9, ' Arab'] :
    n < 1e13 ? [1e11, ' Kharab'] :
    [1e13, ' Neel'];
  return +(n / u[0]).toFixed(2) + u[1];
}

export const R = (n, d = 0) => '₹' + fmt(n, d);