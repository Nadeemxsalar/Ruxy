import { useState } from 'react';
import {
  VEHICLES,
  DELIVERY_JOBS,
  DAILY_REWARDS,
  SPIN_PRIZES,
  R,
} from '../data.js';
import { Icon } from '../icons.jsx';

export default function PhoneOverlay({ s, game, onClose }) {
  const [app, setApp] = useState('garage'); // 'garage' | 'stocks' | 'jobs' | 'spin' | 'prestige'
  const [wheelDeg, setWheelDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState('');

  if (!s) return null;

  const handleSpin = () => {
    if (spinning) return;
    const res = game.current?.spinWheel();
    if (!res) return;

    setSpinning(true);
    setSpinResult('');
    const segAngle = 360 / SPIN_PRIZES.length;
    const targetSliceCenter = res.prizeIndex * segAngle + segAngle / 2;
    const currentMod = ((wheelDeg % 360) + 360) % 360;
    const delta = ((360 - targetSliceCenter - currentMod + 360) % 360) + 360 * 5;
    const nextDeg = wheelDeg + delta;
    setWheelDeg(nextDeg);

    setTimeout(() => {
      setSpinning(false);
      setSpinResult(`${res.prize.label}: ${res.summary}`);
    }, 2400);
  };

  const dailyBadges = (s.unclaimedDaily ? 1 : 0) + (s.spin?.free ? 1 : 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal phone-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />

        {/* Smartphone Top Notch & Header */}
        <div className="phone-topbar">
          <div className="phone-brand">
            <span className="phone-dot" />
            <div>
              <h3>RUXY OS</h3>
              <p>Balance: {R(Math.floor(s.money))}</p>
            </div>
          </div>
          <button className="close-btn" aria-label="Close phone" onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>

        {/* App Dock Tabs */}
        <div className="phone-tabs">
          <button className={app === 'garage' ? 'on' : ''} onClick={() => setApp('garage')}>
            Garage
          </button>
          <button className={app === 'stocks' ? 'on' : ''} onClick={() => setApp('stocks')}>
            Stocks
          </button>
          <button className={app === 'jobs' ? 'on' : ''} onClick={() => setApp('jobs')}>
            Jobs
          </button>
          <button className={app === 'spin' ? 'on' : ''} onClick={() => setApp('spin')}>
            Spin/Daily {dailyBadges > 0 && <em className="mini-badge">{dailyBadges}</em>}
          </button>
          <button className={app === 'prestige' ? 'on' : ''} onClick={() => setApp('prestige')}>
            Empire+
          </button>
        </div>

        {/* ================= APP 1: GARAGE ================= */}
        {app === 'garage' && (
          <div className="list-body">
            {VEHICLES.map((v) => {
              const owned = !!s.ownedVehicles?.[v.id];
              const isSelected = s.activeVehicle === v.id;
              const isDrivingThis = s.vehicle?.driving && s.vehicle?.activeId === v.id;

              return (
                <div
                  key={v.id}
                  className={'item-card' + (isSelected ? ' selected-card' : '')}
                >
                  <span
                    className="loc-ico lg veh-badge"
                    style={{ background: v.color, borderColor: v.accent }}
                  >
                    {v.tag.slice(0, 3)}
                  </span>
                  <div className="item-info">
                    <b>
                      {v.name} {isDrivingThis ? '· Driving' : isSelected ? '· Active' : ''}
                    </b>
                    <span>
                      Top {Math.round(v.maxSpeed * 3.2)} km/h · Nitro {Math.round(v.boostSpeed * 3.2)} km/h
                    </span>
                    <span className="muted-line">{v.desc}</span>
                  </div>

                  <div className="item-actions">
                    {!owned ? (
                      <button
                        className="btn-primary sm"
                        disabled={s.money < v.cost}
                        onClick={() => game.current?.buyVehicle(v.id)}
                      >
                        Buy · {R(v.cost)}
                      </button>
                    ) : (
                      <>
                        {isDrivingThis ? (
                          <button
                            className="btn-ghost sm"
                            onClick={() => {
                              game.current?.exitVehicle();
                              onClose();
                            }}
                          >
                            Exit
                          </button>
                        ) : (
                          <button
                            className="btn-primary sm"
                            onClick={() => {
                              game.current?.callAndDriveVehicle(v.id);
                              onClose();
                            }}
                          >
                            Drive
                          </button>
                        )}
                        <button
                          className="btn-ghost sm"
                          title="Horn"
                          onClick={() => game.current?.honk(v.id)}
                        >
                          Horn
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ================= APP 2: RUXY SENSEX STOCKS ================= */}
        {app === 'stocks' && (
          <div className="list-body">
            {(s.stocks || []).map((st) => {
              const up = st.deltaPct >= 0;
              const maxAffordable = Math.floor(s.money / Math.max(1, st.price));
              const qtyBatch = maxAffordable >= 5 ? 5 : 1;

              return (
                <div key={st.id} className="item-card">
                  <span className="loc-ico lg stock-badge" style={{ background: st.color }}>
                    {st.ticker}
                  </span>
                  <div className="item-info">
                    <b>
                      {st.name} · {R(st.price, 1)}
                    </b>
                    <span>
                      <strong className={up ? 'pct-up' : 'pct-down'}>
                        {up ? `+${st.deltaPct}%` : `${st.deltaPct}%`}
                      </strong>{' '}
                      · Held: <b>{st.owned}</b> shares
                    </span>
                  </div>
                  <div className="item-actions">
                    <button
                      className="btn-primary sm"
                      disabled={s.money < st.price}
                      onClick={() => game.current?.buyStock(st.id, qtyBatch)}
                    >
                      Buy {qtyBatch}
                    </button>
                    <button
                      className="btn-ghost sm"
                      disabled={st.owned <= 0}
                      onClick={() => game.current?.sellStock(st.id, st.owned)}
                    >
                      Sell All
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ================= APP 3: LIVE RUSH DELIVERY JOBS ================= */}
        {app === 'jobs' && (
          <div className="list-body">
            {s.activeDelivery && (
              <div className="active-job-banner">
                <div>
                  <b>Active: {s.activeDelivery.title}</b>
                  <span>
                    {s.activeDelivery.ttl}s bacha · {s.activeDelivery.dist}m door · Reward{' '}
                    {R(s.activeDelivery.reward)}
                  </span>
                </div>
                <button
                  className="btn-ghost sm"
                  onClick={() => game.current?.cancelDelivery()}
                >
                  Cancel
                </button>
              </div>
            )}

            {DELIVERY_JOBS.map((job) => {
              const estReward = Math.max(
                job.baseReward,
                Math.ceil(job.baseReward + (s.ips || 0) * job.ipsMult)
              );
              return (
                <div key={job.id} className="item-card">
                  <span className="loc-ico lg" style={{ background: '#0284c7' }}>
                    <Icon name="gps" size={18} />
                  </span>
                  <div className="item-info">
                    <b>{job.title}</b>
                    <span>
                      {job.item} · Limit {job.timeLimit}s · Bonus <b>{R(estReward)}</b>
                    </span>
                  </div>
                  <button
                    className="btn-primary sm"
                    onClick={() => {
                      game.current?.startDelivery(job.id);
                      onClose();
                    }}
                  >
                    Start Job
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* ================= APP 4: LUCKY SPIN & DAILY STREAK ================= */}
        {app === 'spin' && (
          <div className="list-body spin-tab-body">
            <div className="wheel-box">
              <div className="wheel-pointer" />
              <div
                className="wheel-disc"
                style={{ transform: `rotate(${wheelDeg}deg)` }}
              >
                {SPIN_PRIZES.map((p, idx) => {
                  const rot = idx * (360 / SPIN_PRIZES.length);
                  return (
                    <div
                      key={p.id}
                      className="wheel-slice"
                      style={{
                        transform: `rotate(${rot}deg)`,
                        borderTopColor: p.color,
                      }}
                    >
                      <span>{p.label.split(' ')[0]}</span>
                    </div>
                  );
                })}
              </div>

              <button
                className="btn-primary spin-go"
                disabled={spinning || (!s.spin?.free && s.money < (s.spin?.cost || 0))}
                onClick={handleSpin}
              >
                {spinning
                  ? 'Spinning...'
                  : s.spin?.free
                  ? 'FREE SPIN'
                  : `Spin · ${R(s.spin?.cost || 0)}`}
              </button>
              {spinResult && <div className="spin-result">{spinResult}</div>}
            </div>

            <div className="daily-card">
              <div className="daily-head">
                <div>
                  <b>Daily Login Streak (Day {s.daily?.streak || 0}/7)</b>
                  <span>
                    Next: {DAILY_REWARDS[s.daily?.nextDayIndex || 0]?.label}
                  </span>
                </div>
                <button
                  className="btn-primary sm"
                  disabled={!s.daily?.canClaim}
                  onClick={() => game.current?.claimDaily()}
                >
                  {s.daily?.canClaim ? 'Claim Reward' : 'Claimed Today'}
                </button>
              </div>
              <div className="daily-grid">
                {DAILY_REWARDS.map((d, idx) => {
                  const claimedDone = idx < (s.daily?.streak || 0) && !s.daily?.canClaim;
                  const isCur = idx === (s.daily?.nextDayIndex || 0);
                  return (
                    <div
                      key={d.day}
                      className={
                        'day-pill' +
                        (claimedDone ? ' done' : '') +
                        (isCur ? ' cur' : '')
                      }
                    >
                      <span>D{d.day}</span>
                      <b>{R(d.cash)}</b>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================= APP 5: PRESTIGE / EMPIRE EXPANSION ================= */}
        {app === 'prestige' && (
          <div className="list-body">
            <div className="prestige-card">
              <div className="prestige-kicker">GOLDEN SHARES EMPIRE</div>
              <h4>Current Profit Boost: {s.prestige?.currentMult?.toFixed(1)}x</h4>
              <p>
                Empire expand karne par businesses, skills aur paise reset honge, lekin har{' '}
                <b>Golden Share</b> se aapko <b>+50% permanent kamai</b> aur ₹500 starting capital milega.
              </p>

              <div className="prestige-metrics">
                <div>
                  <span>CURRENT SHARES</span>
                  <b>{s.prestige?.currentShares || 0}</b>
                </div>
                <div>
                  <span>ON EXPAND</span>
                  <b className="pct-up">+{s.prestige?.gainShares || 0} Shares</b>
                </div>
                <div>
                  <span>NEW BOOST</span>
                  <b className="gold-txt">{s.prestige?.nextMult?.toFixed(1)}x</b>
                </div>
              </div>

              <button
                className="btn-primary prestige-btn"
                disabled={!s.prestige?.canPrestige}
                onClick={() => {
                  game.current?.doPrestige();
                  onClose();
                }}
              >
                {s.prestige?.canPrestige
                  ? `Expand Empire (+${s.prestige.gainShares} Golden Shares)`
                  : `Total ₹10 Cr kamai par unlock (${R(Math.floor(s.total || 0))})`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}