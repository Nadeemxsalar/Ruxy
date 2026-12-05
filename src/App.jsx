import { useEffect, useRef, useState } from 'react';
import { createGame } from './engine.js';
import {
  GAME_TITLE,
  MAXL,
  STAGES,
  BIZ,
  UPGRADES,
  getUpgradeCost,
  R,
} from './data.js';
import { sfx } from './sound.js';
import { Icon, BizIcon, StageIcon, UpgradeIcon } from './icons.jsx';
import CityMapSvg from './components/CityMapSvg.jsx';
import MapModal from './components/MapModal.jsx';
import PhoneOverlay from './components/PhoneOverlay.jsx';

function formatClock(t) {
  const h = Math.floor(t) % 24;
  const m = Math.floor((t - Math.floor(t)) * 60);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 || 12;
  return `${hh}:${String(m).padStart(2, '0')} ${ampm}`;
}

function FullscreenSvg({ active }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {active ? (
        <>
          <path d="M8 3v3a2 2 0 0 1-2 2H3" />
          <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
          <path d="M3 16h3a2 2 0 0 1 2 2v3" />
          <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
        </>
      ) : (
        <>
          <path d="M8 3H5a2 2 0 0 0-2 2v3" />
          <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
          <path d="M3 16v3a2 2 0 0 0 2 2h3" />
          <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
        </>
      )}
    </svg>
  );
}

function PhoneSvg() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <line x1="11" y1="18" x2="13" y2="18" />
    </svg>
  );
}

function RainSvg() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 16.2A4.5 4.5 0 0 0 17.5 8h-1.8A7 7 0 1 0 4 14.9" />
      <path d="M8 19v2" />
      <path d="M12 17v4" />
      <path d="M16 19v2" />
    </svg>
  );
}

function CarSvg() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 17h14v-5l-2-5H7l-2 5v5Z" />
      <circle cx="7.5" cy="17.5" r="1.5" />
      <circle cx="16.5" cy="17.5" r="1.5" />
      <path d="M5 12h14" />
    </svg>
  );
}

function HornSvg() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6l-5 4H4a1 1 0 0 0-1 1Z" />
      <path d="M16 9a5 5 0 0 1 0 6" />
      <path d="M19 6a9 9 0 0 1 0 12" />
    </svg>
  );
}

export default function App() {
  const host = useRef(null);
  const joy = useRef(null);
  const game = useRef(null);
  const tid = useRef(0);
  const fid = useRef(0);
  const jid = useRef(null);

  const [s, setS] = useState(null);
  const [started, setStarted] = useState(false);
  const [toast, setToast] = useState({ m: '', on: false });
  const [fls, setFls] = useState([]);
  const [knob, setKnob] = useState([0, 0]);
  const [joyActive, setJoyActive] = useState(false);
  const [panel, setPanel] = useState(null); // null | 'phone' | 'map' | 'empire' | 'upgrades' | 'missions' | 'settings'
  const [selectedLoc, setSelectedLoc] = useState({ type: 'biz', index: 0 });
  const [confirmReset, setConfirmReset] = useState(false);
  const [isFs, setIsFs] = useState(false);

  useEffect(() => {
    const g = createGame(host.current, {
      ui: setS,
      toast: (m) => {
        setToast({ m, on: true });
        clearTimeout(tid.current);
        tid.current = setTimeout(() => setToast((t) => ({ ...t, on: false })), 3400);
      },
      float: (text, x, y) => {
        const id = ++fid.current;
        setFls((a) => [...a, { id, text, x, y }]);
        setTimeout(() => setFls((a) => a.filter((f) => f.id !== id)), 900);
      },
    });
    game.current = g;
    return () => g.dispose();
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFs(!!document.fullscreenElement);
    const onKey = (e) => {
      if (!started) return;
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.code === 'KeyM') {
        setPanel((p) => (p === 'map' ? null : 'map'));
      } else if (e.code === 'KeyP') {
        setPanel((p) => (p === 'phone' ? null : 'phone'));
      } else if (e.code === 'Escape') {
        setPanel(null);
        setConfirmReset(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKey);
    };
  }, [started]);

  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch (e) {}
  };

  const handleStart = () => {
    sfx.click();
    setStarted(true);
  };

  const jmove = (e) => {
    const r = joy.current.getBoundingClientRect();
    let dx = (e.clientX - r.left - r.width / 2) / (r.width / 2);
    let dy = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const l = Math.hypot(dx, dy);
    if (l > 1) {
      dx /= l;
      dy /= l;
    }
    setKnob([dx, dy]);
    game.current.setJoy(dx, dy);
  };

  const jend = (e) => {
    if (e.pointerId === jid.current) {
      jid.current = null;
      setJoyActive(false);
      setKnob([0, 0]);
      game.current.setJoy(0, 0);
    }
  };

  const handleArrive = (target) => {
    game.current?.teleportTo(target);
    setPanel(null);
  };

  const handleGps = (target) => {
    game.current?.setWaypoint(target);
    setPanel(null);
  };

  const st = s && STAGES[s.stage];
  const nx = s && STAGES[s.stage + 1];
  const n = s && s.near;
  const maxed = n && n.L >= MAXL;
  const isNight = s && (s.timeOfDay < 6 || s.timeOfDay > 18.5);
  const isDriving = !!s?.vehicle?.driving;
  const joySprintBoost = Math.hypot(knob[0], knob[1]) > 0.93;
  const stagePct = s
    ? nx
      ? Math.min(100, ((s.total - st.req) / (nx.req - st.req)) * 100)
      : 100
    : 0;
  const hasProgress = s && (s.total > 0 || (s.prestige?.currentShares || 0) > 0);

  return (
    <>
      <div className="host" ref={host} />

      {/* ========== RUXY APP-STYLE START SCREEN ========== */}
      {s && !started && (
        <div className="splash-overlay">
          <div className="splash-card">
            <div className="splash-badge">3D OPEN CITY TYCOON</div>
            <h1 className="splash-logo">{GAME_TITLE}</h1>
            <p className="splash-sub">
              Chhote thele se apna business empire khada karo. RUXY City mein gaadi chalao, stocks trade karo aur top tycoon bano.
            </p>

            {hasProgress && (
              <div className="splash-stats">
                <div>
                  <span>RANK</span>
                  <b>{st.title}</b>
                </div>
                <div>
                  <span>BALANCE</span>
                  <b>{R(Math.floor(s.money))}</b>
                </div>
                <div>
                  <span>INCOME</span>
                  <b>{R(s.ips, 1)}/s</b>
                </div>
              </div>
            )}

            <button className="splash-play" onClick={handleStart}>
              <span>{hasProgress ? 'CONTINUE GAME' : 'PLAY NOW'}</span>
              <Icon name="gps" size={18} />
            </button>

            <div className="splash-foot">
              <button
                className="splash-mini-btn"
                onClick={() => game.current.toggleMute()}
              >
                <Icon name={s.muted ? 'volumeOff' : 'volumeOn'} size={15} />
                <span>{s.muted ? 'Sound Off' : 'Sound On'}</span>
              </button>
              <button className="splash-mini-btn" onClick={toggleFullscreen}>
                <FullscreenSvg active={isFs} />
                <span>{isFs ? 'Exit Full' : 'Fullscreen'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {s && started && (
        <>
          {/* ========== TOP-LEFT: GAME PROFILE, WALLET & MENU ========== */}
          <div className="hud-top-left">
            <div className="player-capsule">
              <div className="avatar-badge" style={{ borderColor: st.accent }}>
                <StageIcon id={st.id} size={18} />
                <span className="lvl-chip">{s.stage + 1}</span>
              </div>
              <div className="capsule-body">
                <div className="capsule-row">
                  <span className="money">{R(Math.floor(s.money))}</span>
                  <span className="ips-tag">
                    <Icon name="bolt" size={11} />
                    {R(s.ips, 1)}/s
                  </span>
                </div>
                <div className="capsule-sub">
                  <span className="rank-name">
                    {st.title}
                    {(s.prestige?.currentShares || 0) > 0 && (
                      <em className="share-chip"> · {s.prestige.currentMult.toFixed(1)}x</em>
                    )}
                  </span>
                  <span className="rank-next">
                    {nx ? `${R(Math.max(0, nx.req - s.total))} to ${nx.title}` : 'Max Rank'}
                  </span>
                </div>
                <div className="meter-stack">
                  <div className="xp-bar" title="Career Progress">
                    <i style={{ width: stagePct + '%' }} />
                  </div>
                  <div className="sta-bar" title={isDriving ? 'Nitro Boost' : 'Sprint Stamina'}>
                    <i style={{ width: s.stamina + '%' }} className={s.sprinting ? 'draining' : ''} />
                  </div>
                </div>
              </div>
            </div>

            {/* Compact Game Menu Strip (Phone + Empire + Skills + Missions) */}
            <div className="game-nav">
              <button
                className={'nav-pill phone-pill' + (panel === 'phone' ? ' active' : '')}
                onClick={() => setPanel(panel === 'phone' ? null : 'phone')}
                title="RUXY Phone (P)"
              >
                <PhoneSvg />
                <span>Phone</span>
                {s.phoneBadges > 0 && <em className="badge gold">{s.phoneBadges}</em>}
              </button>
              <button
                className={'nav-pill' + (panel === 'empire' ? ' active' : '')}
                onClick={() => setPanel(panel === 'empire' ? null : 'empire')}
              >
                <Icon name="manager" size={16} />
                <span>Empire</span>
              </button>
              <button
                className={'nav-pill' + (panel === 'upgrades' ? ' active' : '')}
                onClick={() => setPanel(panel === 'upgrades' ? null : 'upgrades')}
              >
                <Icon name="upgrade" size={16} />
                <span>Skills</span>
              </button>
              <button
                className={'nav-pill' + (panel === 'missions' ? ' active' : '')}
                onClick={() => setPanel(panel === 'missions' ? null : 'missions')}
              >
                <Icon name="trophy" size={16} />
                <span>Missions</span>
                {s.unclaimedMissions > 0 && <em className="badge">{s.unclaimedMissions}</em>}
              </button>
            </div>
          </div>

          {/* ========== TOP-RIGHT: ROUND GTA RADAR + UTILITY CONTROLS ========== */}
          <div className="hud-top-right">
            <div className="util-strip">
              <button
                className="u-btn"
                title={s.muted ? 'Sound On' : 'Mute'}
                onClick={() => game.current.toggleMute()}
              >
                <Icon name={s.muted ? 'volumeOff' : 'volumeOn'} size={15} />
              </button>
              <button
                className={'u-btn' + (s.weather?.isRaining ? ' active' : '')}
                title="Baarish Toggle (R)"
                onClick={() => game.current.toggleRain()}
              >
                <RainSvg />
              </button>
              <button
                className="u-btn"
                title={`Waqt (${s.timeMode})`}
                onClick={() => game.current.cycleTimeMode()}
              >
                <Icon name={isNight ? 'moon' : 'sun'} size={15} />
              </button>
              <button
                className="u-btn"
                title={`Camera (${s.camView})`}
                onClick={() => game.current.toggleCamView()}
              >
                <Icon name="camera" size={15} />
              </button>
              <button
                className={'u-btn' + (isFs ? ' active' : '')}
                title="Fullscreen"
                onClick={toggleFullscreen}
              >
                <FullscreenSvg active={isFs} />
              </button>
              <button
                className={'u-btn' + (panel === 'settings' ? ' active' : '')}
                title="Settings"
                onClick={() => setPanel((p) => (p === 'settings' ? null : 'settings'))}
              >
                <Icon name="settings" size={15} />
              </button>
            </div>

            <button
              className="radar-btn"
              title="RUXY City Map & Direct Arrive (M)"
              onClick={() => setPanel('map')}
            >
              <CityMapSvg s={s} round />
              <span className="radar-clock">{formatClock(s.timeOfDay)}</span>
              <span className="radar-tag">MAP</span>
            </button>
          </div>

          {/* ========== TOP-CENTER: LIVE COMBO, EVENTS, DELIVERY & TOASTS ========== */}
          <div className="hud-center">
            {s.combo?.count >= 2 && (
              <div className="combo-pill">
                <div className="combo-head">
                  <b>COMBO x{s.combo.mult.toFixed(1)}</b>
                  <span>{s.combo.count} streak</span>
                </div>
                <div className="combo-bar">
                  <i style={{ width: s.combo.pct + '%' }} />
                </div>
              </div>
            )}

            {s.activeEvent && (
              <div
                className="event-pill"
                style={{ borderColor: s.activeEvent.accent }}
              >
                <span
                  className="ev-dot"
                  style={{ background: s.activeEvent.accent }}
                />
                <span>
                  <b>{s.activeEvent.title}</b> · {s.activeEvent.mult}x · {s.activeEvent.ttl}s
                </span>
              </div>
            )}

            {s.boost?.mult > 1 && s.boost?.secLeft > 0 && (
              <div className="boost-pill">
                <Icon name="bolt" size={13} />
                <span>
                  {s.boost.mult}x Income Boost · {s.boost.secLeft}s
                </span>
              </div>
            )}

            {s.activeDelivery && (
              <div className="delivery-pill">
                <Icon name="gps" size={14} />
                <span>
                  <b>{s.activeDelivery.title}</b> · {s.activeDelivery.dist}m ·{' '}
                  <b>{s.activeDelivery.ttl}s</b> ({R(s.activeDelivery.reward)})
                </span>
                <button
                  className="gps-x"
                  aria-label="Cancel Delivery"
                  onClick={() => game.current.cancelDelivery()}
                >
                  <Icon name="close" size={13} />
                </button>
              </div>
            )}

            {s.waypoint && (
              <div className="gps-pill">
                <Icon name="gps" size={14} />
                <span>
                  {s.waypoint.label} · <b>{s.waypoint.dist}m</b>
                </span>
                <button
                  className="gps-go"
                  onClick={() =>
                    handleArrive({
                      type: 'coord',
                      x: s.waypoint.x,
                      z: s.waypoint.z,
                      label: s.waypoint.label,
                    })
                  }
                >
                  Arrive
                </button>
                <button
                  className="gps-x"
                  aria-label="Cancel GPS"
                  onClick={() => game.current.clearWaypoint()}
                >
                  <Icon name="close" size={13} />
                </button>
              </div>
            )}

            {s.briefcase && !panel && (
              <button
                className="briefcase-pill"
                onClick={() => {
                  setSelectedLoc({ type: 'briefcase' });
                  setPanel('map');
                }}
              >
                <Icon name="briefcase" size={14} />
                <span>
                  Briefcase {R(s.briefcase.reward)} · {s.briefcase.ttl}s
                </span>
              </button>
            )}

            <div className={'toast' + (toast.on ? ' on' : '')}>{toast.m}</div>
          </div>

          {/* ========== NEARBY BUSINESS INTERACT BAR ========== */}
          {n && !panel && (
            <div className="near-card">
              <div className="near-head">
                <span className="near-ico" style={{ background: BIZ[n.i].color }}>
                  <BizIcon id={BIZ[n.i].id} size={17} />
                </span>
                <div className="near-meta">
                  <b>
                    {BIZ[n.i].name} {n.L ? `· L${n.L}` : ''}
                  </b>
                  <span>{n.L ? `${R(n.inc, 1)}/s` : BIZ[n.i].desc}</span>
                </div>
              </div>
              <div className="near-actions">
                <button
                  className="act-primary"
                  disabled={maxed || s.money < n.cost}
                  onClick={() => game.current.act(n.i)}
                >
                  <Icon name={maxed ? 'check' : 'upgrade'} size={15} />
                  <span>{maxed ? 'Max' : `${n.L ? 'Upgrade' : 'Buy'} · ${R(n.cost)}`}</span>
                </button>
                {n.L > 0 && !n.hasManager && (
                  <button
                    className="act-secondary"
                    disabled={s.money < n.managerCost}
                    onClick={() => game.current.hireManager(n.i)}
                  >
                    <Icon name="manager" size={14} />
                    <span>Mgr · {R(n.managerCost)}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ========== BOTTOM-RIGHT: ERGONOMIC THUMB ACTION ARC + DRIVE HUD ========== */}
          <div className="thumb-arc-wrap">
            {isDriving && (
              <div className={'speedo-pill' + (s.vehicle?.boosting ? ' boost' : '')}>
                <b>{s.vehicle.speedKmh}</b>
                <span>KM/H</span>
              </div>
            )}

            <div className="thumb-arc">
              {s.hasAnyVehicle && (
                <button
                  className={'arc-btn drive-btn' + (isDriving ? ' on' : '')}
                  onClick={() => game.current.toggleDrive()}
                  title={isDriving ? 'Exit Vehicle (F)' : 'Drive Vehicle (F)'}
                >
                  <CarSvg />
                  <span>{isDriving ? 'EXIT' : s.vehicle?.nearVehicle ? 'RIDE' : 'CALL'}</span>
                </button>
              )}

              <button
                className={'arc-btn run-btn' + (s.sprinting || s.uiSprint ? ' on' : '')}
                onClick={() => game.current.toggleSprint()}
                title={isDriving ? 'Toggle Nitro Boost (Shift)' : 'Toggle Sprint (Shift)'}
              >
                <Icon name="sprint" size={19} />
                <span>{isDriving ? (s.uiSprint ? 'NOS' : 'NITRO') : s.uiSprint ? 'AUTO' : 'RUN'}</span>
              </button>

              <button
                className="arc-btn jump-btn"
                onPointerDown={(e) => {
                  e.preventDefault();
                  if (isDriving) game.current.honk();
                  else game.current.jump();
                }}
                title={isDriving ? 'Horn (H)' : 'Jump (Space)'}
              >
                {isDriving ? <HornSvg /> : <Icon name="jump" size={22} />}
                <span>{isDriving ? 'HORN' : 'JUMP'}</span>
              </button>
            </div>
          </div>

          {/* ========== RUXY SMARTPHONE OVERLAY ========== */}
          {panel === 'phone' && (
            <PhoneOverlay s={s} game={game} onClose={() => setPanel(null)} />
          )}

          {/* ========== MODULAR CITY MAP SHEET ========== */}
          {panel === 'map' && (
            <MapModal
              s={s}
              selectedLoc={selectedLoc}
              onSelect={setSelectedLoc}
              onArrive={handleArrive}
              onGps={handleGps}
              onClose={() => setPanel(null)}
            />
          )}

          {/* ========== EMPIRE & MANAGERS SHEET ========== */}
          {panel === 'empire' && (
            <div className="modal-backdrop" onClick={() => setPanel(null)}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="sheet-handle" />
                <div className="modal-head">
                  <div className="modal-title">
                    <Icon name="manager" size={20} />
                    <div>
                      <h3>Business Empire & Managers</h3>
                      <p>Managers hire karo taaki kamai auto-collect hoti rahe.</p>
                    </div>
                  </div>
                  <button className="close-btn" onClick={() => setPanel(null)}>
                    <Icon name="close" size={18} />
                  </button>
                </div>
                <div className="list-body">
                  {s.plots.map((pl) => (
                    <div key={pl.id} className="item-card">
                      <span className="loc-ico lg" style={{ background: pl.color }}>
                        <BizIcon id={pl.id} size={20} />
                      </span>
                      <div className="item-info">
                        <b>
                          {pl.name} {pl.L > 0 ? `· L${pl.L}/${MAXL}` : '· Locked'}
                        </b>
                        <span>
                          {pl.L > 0
                            ? `${R(pl.inc, 1)}/s · ${
                                pl.hasManager
                                  ? 'Manager Active'
                                  : `Cash Pile: ${R(Math.floor(pl.pile))}`
                              }`
                            : `Unlock: ${R(pl.cost)}`}
                        </span>
                      </div>
                      <div className="item-actions">
                        <button
                          className="btn-ghost sm"
                          onClick={() => handleArrive({ type: 'biz', index: pl.i })}
                        >
                          <Icon name="arrive" size={14} />
                          <span>Arrive</span>
                        </button>
                        {pl.L > 0 && !pl.hasManager && (
                          <button
                            className="btn-primary sm"
                            disabled={s.money < pl.managerCost}
                            onClick={() => game.current.hireManager(pl.i)}
                          >
                            Mgr · {R(pl.managerCost)}
                          </button>
                        )}
                        {pl.hasManager && (
                          <span className="tag-ok">
                            <Icon name="check" size={14} /> Auto
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========== SKILLS / UPGRADES SHEET ========== */}
          {panel === 'upgrades' && (
            <div className="modal-backdrop" onClick={() => setPanel(null)}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="sheet-handle" />
                <div className="modal-head">
                  <div className="modal-title">
                    <Icon name="upgrade" size={20} />
                    <div>
                      <h3>Raju Skills & Upgrades</h3>
                      <p>Speed, cash magnet, profit boost aur stamina badhao.</p>
                    </div>
                  </div>
                  <button className="close-btn" onClick={() => setPanel(null)}>
                    <Icon name="close" size={18} />
                  </button>
                </div>
                <div className="list-body">
                  {UPGRADES.map((u) => {
                    const lvl = s.upg[u.id] || 0;
                    const isMax = lvl >= u.max;
                    const cost = getUpgradeCost(u, lvl);
                    return (
                      <div key={u.id} className="item-card">
                        <span className="loc-ico lg" style={{ background: '#1e293b' }}>
                          <UpgradeIcon id={u.id} size={20} />
                        </span>
                        <div className="item-info">
                          <b>
                            {u.name} · L{lvl}/{u.max}
                          </b>
                          <span>{u.desc}</span>
                        </div>
                        <button
                          className="btn-primary sm"
                          disabled={isMax || s.money < cost}
                          onClick={() => game.current.buyUpgrade(u.id)}
                        >
                          {isMax ? 'Maxed' : R(cost)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ========== MISSIONS SHEET ========== */}
          {panel === 'missions' && (
            <div className="modal-backdrop" onClick={() => setPanel(null)}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="sheet-handle" />
                <div className="modal-head">
                  <div className="modal-title">
                    <Icon name="trophy" size={20} />
                    <div>
                      <h3>City Missions</h3>
                      <p>Targets pure karo aur bonus cash claim karo.</p>
                    </div>
                  </div>
                  <button className="close-btn" onClick={() => setPanel(null)}>
                    <Icon name="close" size={18} />
                  </button>
                </div>
                <div className="list-body">
                  {s.missions.map((m) => {
                    const pct = Math.min(100, (m.progress / m.target) * 100);
                    return (
                      <div key={m.id} className={'item-card' + (m.claimed ? ' muted' : '')}>
                        <span
                          className="loc-ico lg"
                          style={{ background: m.done ? '#15803d' : '#1e293b' }}
                        >
                          <Icon name={m.claimed ? 'check' : 'target'} size={18} />
                        </span>
                        <div className="item-info">
                          <b>{m.title}</b>
                          <span>{m.desc}</span>
                          <div className="mini-bar">
                            <i style={{ width: pct + '%' }} />
                          </div>
                        </div>
                        {m.claimed ? (
                          <span className="tag-ok">Done</span>
                        ) : (
                          <button
                            className="btn-primary sm"
                            disabled={!m.done}
                            onClick={() => game.current.claimMission(m.id)}
                          >
                            {m.done ? `Claim ${R(m.reward)}` : R(m.reward)}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ========== SETTINGS SHEET ========== */}
          {panel === 'settings' && (
            <div
              className="modal-backdrop"
              onClick={() => {
                setPanel(null);
                setConfirmReset(false);
              }}
            >
              <div className="modal narrow" onClick={(e) => e.stopPropagation()}>
                <div className="sheet-handle" />
                <div className="modal-head">
                  <div className="modal-title">
                    <Icon name="settings" size={20} />
                    <div>
                      <h3>{GAME_TITLE} Settings</h3>
                      <p>Graphics, controls guide aur save data.</p>
                    </div>
                  </div>
                  <button
                    className="close-btn"
                    onClick={() => {
                      setPanel(null);
                      setConfirmReset(false);
                    }}
                  >
                    <Icon name="close" size={18} />
                  </button>
                </div>

                <div className="settings-body">
                  <div className="set-row">
                    <div>
                      <b>Graphics Quality</b>
                      <span>Device ke hisab se crowd, rain aur shadows</span>
                    </div>
                    <div className="seg">
                      {['low', 'med', 'high'].map((q) => (
                        <button
                          key={q}
                          className={s.quality === q ? 'on' : ''}
                          onClick={() => game.current.setQuality(q)}
                        >
                          {q.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="set-row">
                    <div>
                      <b>Controls Guide</b>
                      <span>
                        Mobile: Left Stick (Walk/Drive) · Phone (Garage/Stocks/Spin) · Radar (Map)
                        <br />
                        PC: WASD · Shift (Sprint/Nitro) · F (Drive/Exit) · H (Horn) · R (Rain) · P (Phone) · M (Map)
                      </span>
                    </div>
                  </div>

                  <div className="set-row danger">
                    <div>
                      <b>Reset Progress</b>
                      <span>Saari kamai, gaadiyan aur businesses zero se shuru honge.</span>
                    </div>
                    {!confirmReset ? (
                      <button className="btn-danger" onClick={() => setConfirmReset(true)}>
                        <Icon name="reset" size={15} />
                        <span>Reset</span>
                      </button>
                    ) : (
                      <div className="confirm-inline">
                        <button className="btn-danger" onClick={() => game.current.reset()}>
                          Confirm Reset
                        </button>
                        <button
                          className="btn-ghost sm"
                          onClick={() => setConfirmReset(false)}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========== BOTTOM-LEFT: PRO MOBILE ANALOG JOYSTICK ========== */}
          <div
            className={'joy' + (joyActive ? ' active' : '') + (joySprintBoost ? ' boost' : '')}
            ref={joy}
            onPointerDown={(e) => {
              jid.current = e.pointerId;
              setJoyActive(true);
              e.currentTarget.setPointerCapture(e.pointerId);
              jmove(e);
            }}
            onPointerMove={(e) => {
              if (e.pointerId === jid.current) jmove(e);
            }}
            onPointerUp={jend}
            onPointerCancel={jend}
          >
            <span className="joy-ring" />
            <i style={{ transform: `translate(${knob[0] * 36}px, ${knob[1] * 36}px)` }} />
          </div>

          {/* Floating Cash Popups */}
          {fls.map((f) => (
            <div key={f.id} className="fl" style={{ left: f.x, top: f.y }}>
              {f.text}
            </div>
          ))}
        </>
      )}
    </>
  );
}