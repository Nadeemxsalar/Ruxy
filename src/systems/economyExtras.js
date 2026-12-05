import {
  STOCKS,
  DAILY_REWARDS,
  SPIN_PRIZES,
  PRESTIGE_MIN_TOTAL,
  calcPrestigeGain,
} from '../data.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DAY_MS = 24 * 60 * 60 * 1000;

export function createEconomyExtras(saveState) {
  // ---------- 1. Stock Market (RUXY Sensex) ----------
  const stockState = {};
  STOCKS.forEach((st) => {
    stockState[st.id] = {
      price: st.basePrice,
      prevPrice: st.basePrice,
      history: [
        st.basePrice * 0.94,
        st.basePrice * 0.97,
        st.basePrice * 1.02,
        st.basePrice * 0.99,
        st.basePrice,
      ],
    };
  });

  let stockTickTimer = 0;

  function tickStocks(dt) {
    stockTickTimer += dt;
    if (stockTickTimer < 5) return false;
    stockTickTimer = 0;

    STOCKS.forEach((st) => {
      const cur = stockState[st.id];
      cur.prevPrice = cur.price;
      const pull = (st.basePrice - cur.price) / st.basePrice;
      const shock = (Math.random() - 0.485) * 2 * st.volatility + pull * 0.06;
      const nextPrice = Math.max(
        st.minPrice,
        Math.min(st.maxPrice, +(cur.price * (1 + shock)).toFixed(2))
      );
      cur.price = nextPrice;
      cur.history = [...cur.history.slice(-11), nextPrice];
    });
    return true;
  }

  function getStockPrice(stockId) {
    return stockState[stockId]?.price || 100;
  }

  // ---------- 2. Combo Cash Streak System ----------
  let comboCount = 0;
  let comboTimer = 0;
  const COMBO_WINDOW = 4.2;

  function registerComboHit() {
    comboCount = Math.min(25, comboCount + 1);
    comboTimer = COMBO_WINDOW;
    return {
      count: comboCount,
      mult: getComboMultiplier(),
      timer: comboTimer,
    };
  }

  function getComboMultiplier() {
    if (comboCount >= 15) return 3.0;
    if (comboCount >= 10) return 2.2;
    if (comboCount >= 6) return 1.75;
    if (comboCount >= 3) return 1.4;
    return 1.0;
  }

  function updateCombo(dt) {
    if (comboCount <= 0) return false;
    comboTimer -= dt;
    if (comboTimer <= 0) {
      comboCount = 0;
      comboTimer = 0;
      return true;
    }
    return false;
  }

  // ---------- 3. Daily Login Streak ----------
  function getDailyInfo(dailyState) {
    const now = Date.now();
    const lastClaim = dailyState?.lastClaim || 0;
    let streak = dailyState?.streak || 0;

    if (!lastClaim) {
      return {
        canClaim: true,
        nextDayIndex: 0,
        streak: 0,
        reward: DAILY_REWARDS[0],
      };
    }

    const elapsed = now - lastClaim;
    if (elapsed >= DAY_MS * 2) {
      streak = 0;
    }

    const canClaim = elapsed >= DAY_MS;
    const idx = canClaim
      ? streak % DAILY_REWARDS.length
      : Math.max(0, (streak - 1) % DAILY_REWARDS.length);

    return {
      canClaim,
      nextDayIndex: idx,
      streak,
      reward: DAILY_REWARDS[idx],
    };
  }

  function claimDailyReward(S, currentIps) {
    const info = getDailyInfo(S.daily);
    if (!info.canClaim) return null;

    const rwd = info.reward;
    const cashGain = Math.max(rwd.cash, Math.ceil(rwd.cash + currentIps * rwd.ipsMult));
    S.money += cashGain;
    S.total += cashGain;

    if (rwd.boostSec) {
      S.boostEnd = Date.now() + rwd.boostSec * 1000;
      S.boostMult = Math.max(S.boostMult || 1, 2);
    }

    S.daily = {
      streak: (info.streak % DAILY_REWARDS.length) + 1,
      lastClaim: Date.now(),
    };
    saveState();
    return { cashGain, boostSec: rwd.boostSec || 0, day: rwd.day };
  }

  // ---------- 4. Lucky Spin Wheel ----------
  function canFreeSpin(S) {
    const lastSpin = S.lastSpin || 0;
    return Date.now() - lastSpin >= 12 * 60 * 1000;
  }

  function getSpinCost(S, currentIps) {
    if (canFreeSpin(S)) return 0;
    return Math.max(250, Math.ceil(currentIps * 12 + 250));
  }

  function rollSpinPrize(S, currentIps, onSkillBoost) {
    const free = canFreeSpin(S);
    const cost = free ? 0 : getSpinCost(S, currentIps);
    if (S.money < cost) return null;

    if (cost > 0) S.money -= cost;
    if (free) S.lastSpin = Date.now();

    const prizeIndex = (Math.random() * SPIN_PRIZES.length) | 0;
    const prize = SPIN_PRIZES[prizeIndex];
    let summary = prize.label;

    if (prize.type === 'cash') {
      const amt = Math.max(prize.base, Math.ceil(prize.base + currentIps * prize.ipsMult));
      S.money += amt;
      S.total += amt;
      summary = `+₹${amt.toLocaleString('en-IN')}`;
    } else if (prize.type === 'boost') {
      S.boostMult = Math.max(S.boostMult || 1, prize.mult);
      S.boostEnd = Date.now() + prize.sec * 1000;
      summary = `${prize.mult}x Income (${prize.sec}s)`;
    } else if (prize.type === 'skill' && onSkillBoost) {
      const upgradedName = onSkillBoost();
      summary = upgradedName ? `${upgradedName} +1` : '+₹2,500 Bonus';
      if (!upgradedName) {
        S.money += 2500;
        S.total += 2500;
      }
    }

    saveState();
    return { prizeIndex, prize, summary, cost };
  }

  // ---------- 5. Prestige / Empire Expansion ----------
  function getPrestigeInfo(S) {
    const curShares = S.prestigeShares || 0;
    const gainShares = calcPrestigeGain(S.total || 0, curShares);
    const mult = 1 + curShares * 0.5;
    return {
      currentShares: curShares,
      gainShares,
      canPrestige: gainShares > 0,
      minRequired: PRESTIGE_MIN_TOTAL,
      currentMult: mult,
      nextMult: 1 + (curShares + gainShares) * 0.5,
    };
  }

  function executePrestige(S) {
    const info = getPrestigeInfo(S);
    if (!info.canPrestige) return null;

    const newTotalShares = (S.prestigeShares || 0) + info.gainShares;
    const keptDaily = S.daily || { streak: 0, lastClaim: 0 };
    const keptQuality = S.quality || 'med';
    const keptTimeMode = S.timeMode || 'auto';

    S.money = 500;
    S.total = 0;
    S.lvl = S.lvl.map(() => 0);
    S.pile = S.pile.map(() => 0);
    S.mgr = S.mgr.map(() => 0);
    S.upg = { speed: 0, magnet: 0, profit: 0, stamina: 0 };
    S.ownedVehicles = { cycle: 1 };
    S.activeVehicle = 'cycle';
    S.portfolio = {};
    S.claimed = {};
    S.stats = { coins: 0, briefcases: 0, deliveries: 0 };
    S.stage = 0;
    S.prestigeShares = newTotalShares;
    S.boostMult = 1;
    S.boostEnd = 0;
    S.daily = keptDaily;
    S.quality = keptQuality;
    S.timeMode = keptTimeMode;

    comboCount = 0;
    comboTimer = 0;
    saveState();
    return { gainedShares: info.gainShares, totalShares: newTotalShares };
  }

  function getActiveBoostMult(S) {
    if (!S.boostEnd || Date.now() > S.boostEnd) {
      S.boostMult = 1;
      S.boostEnd = 0;
      return { mult: 1, secLeft: 0 };
    }
    return {
      mult: S.boostMult || 1,
      secLeft: Math.ceil((S.boostEnd - Date.now()) / 1000),
    };
  }

  function getSnapshot(S, currentIps) {
    const stocks = STOCKS.map((st) => {
      const cur = stockState[st.id];
      const deltaPct = cur.prevPrice
        ? +(((cur.price - cur.prevPrice) / cur.prevPrice) * 100).toFixed(1)
        : 0;
      const owned = S.portfolio?.[st.id] || 0;
      return {
        ...st,
        price: cur.price,
        deltaPct,
        owned,
      };
    });

    const boost = getActiveBoostMult(S);

    return {
      stocks,
      combo: {
        count: comboCount,
        mult: getComboMultiplier(),
        pct: clamp((comboTimer / COMBO_WINDOW) * 100, 0, 100),
      },
      boost,
      daily: getDailyInfo(S.daily),
      spin: {
        free: canFreeSpin(S),
        cost: getSpinCost(S, currentIps),
      },
      prestige: getPrestigeInfo(S),
    };
  }

  return {
    tickStocks,
    getStockPrice,
    registerComboHit,
    getComboMultiplier,
    updateCombo,
    claimDailyReward,
    rollSpinPrize,
    executePrestige,
    getActiveBoostMult,
    getSnapshot,
  };
}