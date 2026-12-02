import { useState } from 'react';
import CityMapSvg from './CityMapSvg.jsx';
import { MAP_META, HOME_POS, LANDMARKS, dist2D } from '../maps/mapConfig.js';
import { STAGES, R } from '../data.js';
import { Icon, BizIcon } from '../icons.jsx';

const LANDMARK_ICON = {
  chowk: 'compass',
  park: 'sun',
  helipad: 'gps',
};

export default function MapModal({
  s,
  selectedLoc,
  onSelect,
  onArrive,
  onGps,
  onClose,
}) {
  const [tab, setTab] = useState('all'); // 'all' | 'biz' | 'places'
  const st = STAGES[s.stage] || STAGES[0];
  const px = s.player.x;
  const pz = s.player.z;

  const selectedDetails = (() => {
    if (!selectedLoc) return null;

    if (selectedLoc.type === 'home') {
      return {
        title: 'Raju ka Ghar',
        subtitle: `${st.title} Residence · Home Colony`,
        status: 'Home Base',
        dist: Math.round(dist2D(px, pz, HOME_POS.x, HOME_POS.z)),
      };
    }

    if (selectedLoc.type === 'landmark') {
      const lm = LANDMARKS.find((l) => l.id === selectedLoc.id);
      if (!lm) return null;
      return {
        title: lm.name,
        subtitle: lm.desc,
        status: 'City Landmark',
        dist: Math.round(dist2D(px, pz, lm.x, lm.z)),
      };
    }

    if (selectedLoc.type === 'briefcase' && s.briefcase) {
      return {
        title: 'Golden Briefcase',
        subtitle: `Bonus: ${R(s.briefcase.reward)} · ${s.briefcase.ttl}s bacha hai`,
        status: 'Live Drop',
        dist: Math.round(dist2D(px, pz, s.briefcase.x, s.briefcase.z)),
      };
    }

    if (selectedLoc.type === 'coord') {
      return {
        title: selectedLoc.label || 'Custom Map Pin',
        subtitle: `X: ${selectedLoc.x}, Z: ${selectedLoc.z}`,
        status: 'Map Pin',
        dist: Math.round(dist2D(px, pz, selectedLoc.x, selectedLoc.z)),
      };
    }

    if (selectedLoc.type === 'biz') {
      const pl = s.plots[selectedLoc.index];
      if (!pl) return null;
      return {
        title: pl.name,
        subtitle:
          pl.L > 0
            ? `Level ${pl.L} · ${R(pl.inc, 1)}/s`
            : `Unlock Cost: ${R(pl.cost)}`,
        status: pl.L === 0 ? 'Available' : pl.hasManager ? 'Auto Manager' : 'Active',
        dist: Math.round(dist2D(px, pz, pl.x, pl.z)),
      };
    }

    return null;
  })();

  const showPlaces = tab === 'all' || tab === 'places';
  const showBiz = tab === 'all' || tab === 'biz';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal map-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />

        <div className="modal-head">
          <div className="modal-title">
            <Icon name="map" size={20} />
            <div>
              <h3>{MAP_META.name} — Live Map</h3>
              <p>Pin ya map par kahin bhi tap karo aur seedha wahin pahuncho.</p>
            </div>
          </div>
          <button className="close-btn" aria-label="Close map" onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="map-layout">
          {/* Interactive 2D Map Stage */}
          <div className="map-stage">
            <CityMapSvg
              s={s}
              interactive
              selected={selectedLoc}
              onSelect={onSelect}
              onPickCoord={(x, z) =>
                onSelect({ type: 'coord', x, z, label: `Map Point (${x}, ${z})` })
              }
            />

            <div className="map-legend">
              <span><i style={{ background: '#f59e0b' }} /> Available</span>
              <span><i style={{ background: '#34d399' }} /> Owned</span>
              <span><i style={{ background: '#38bdf8' }} /> Manager</span>
              <span><i style={{ background: '#22c55e' }} /> Landmarks</span>
              <span><i style={{ background: '#facc15' }} /> Briefcase</span>
            </div>

            {selectedDetails && (
              <div className="selected-bar">
                <div className="sel-info">
                  <div className="sel-status">
                    {selectedDetails.status} · {selectedDetails.dist}m
                  </div>
                  <b>{selectedDetails.title}</b>
                  <span>{selectedDetails.subtitle}</span>
                </div>
                <div className="sel-btns">
                  <button className="btn-primary" onClick={() => onArrive(selectedLoc)}>
                    <Icon name="arrive" size={16} />
                    <span>Direct Arrive</span>
                  </button>
                  <button className="btn-ghost" onClick={() => onGps(selectedLoc)}>
                    <Icon name="gps" size={15} />
                    <span>GPS</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right/Bottom Location Directory */}
          <div className="map-side">
            <div className="map-tabs">
              <button className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>
                All
              </button>
              <button className={tab === 'biz' ? 'on' : ''} onClick={() => setTab('biz')}>
                Business ({s.plots.length})
              </button>
              <button className={tab === 'places' ? 'on' : ''} onClick={() => setTab('places')}>
                Places ({LANDMARKS.length + 1})
              </button>
            </div>

            <div className="map-list">
              {/* Active Briefcase always on top */}
              {s.briefcase && (
                <div
                  className={
                    'loc-row highlight' +
                    (selectedLoc?.type === 'briefcase' ? ' selected' : '')
                  }
                  onClick={() => onSelect({ type: 'briefcase' })}
                >
                  <span className="loc-ico" style={{ background: '#ca8a04' }}>
                    <Icon name="briefcase" size={16} />
                  </span>
                  <div className="loc-info">
                    <b>Golden Briefcase</b>
                    <span>
                      {R(s.briefcase.reward)} · {s.briefcase.ttl}s ·{' '}
                      {Math.round(dist2D(px, pz, s.briefcase.x, s.briefcase.z))}m
                    </span>
                  </div>
                  <button
                    className="mini-arrive gold"
                    onClick={(e) => {
                      e.stopPropagation();
                      onArrive({ type: 'briefcase' });
                    }}
                  >
                    Arrive
                  </button>
                </div>
              )}

              {/* Home + Landmarks */}
              {showPlaces && (
                <>
                  <div
                    className={
                      'loc-row' + (selectedLoc?.type === 'home' ? ' selected' : '')
                    }
                    onClick={() => onSelect({ type: 'home' })}
                  >
                    <span className="loc-ico" style={{ background: '#334155' }}>
                      <Icon name="home" size={16} />
                    </span>
                    <div className="loc-info">
                      <b>Raju ka Ghar</b>
                      <span>
                        {st.title} Residence ·{' '}
                        {Math.round(dist2D(px, pz, HOME_POS.x, HOME_POS.z))}m
                      </span>
                    </div>
                    <button
                      className="mini-arrive"
                      onClick={(e) => {
                        e.stopPropagation();
                        onArrive({ type: 'home' });
                      }}
                    >
                      Arrive
                    </button>
                  </div>

                  {LANDMARKS.map((lm) => (
                    <div
                      key={lm.id}
                      className={
                        'loc-row' +
                        (selectedLoc?.type === 'landmark' && selectedLoc.id === lm.id
                          ? ' selected'
                          : '')
                      }
                      onClick={() => onSelect({ type: 'landmark', id: lm.id })}
                    >
                      <span className="loc-ico" style={{ background: lm.color }}>
                        <Icon name={LANDMARK_ICON[lm.id] || 'arrive'} size={16} />
                      </span>
                      <div className="loc-info">
                        <b>{lm.name}</b>
                        <span>
                          Landmark · {Math.round(dist2D(px, pz, lm.x, lm.z))}m
                        </span>
                      </div>
                      <button
                        className="mini-arrive"
                        onClick={(e) => {
                          e.stopPropagation();
                          onArrive({ type: 'landmark', id: lm.id });
                        }}
                      >
                        Arrive
                      </button>
                    </div>
                  ))}
                </>
              )}

              {/* Business Plots */}
              {showBiz &&
                s.plots.map((pl) => (
                  <div
                    key={pl.id}
                    className={
                      'loc-row' +
                      (selectedLoc?.type === 'biz' && selectedLoc.index === pl.i
                        ? ' selected'
                        : '')
                    }
                    onClick={() => onSelect({ type: 'biz', index: pl.i })}
                  >
                    <span className="loc-ico" style={{ background: pl.color }}>
                      <BizIcon id={pl.id} size={16} />
                    </span>
                    <div className="loc-info">
                      <b>
                        {pl.name} {pl.L > 0 ? `(L${pl.L})` : ''}
                      </b>
                      <span>
                        {pl.L > 0
                          ? `${R(pl.inc, 1)}/s ${pl.hasManager ? '· Auto' : ''}`
                          : `Kimat: ${R(pl.cost)}`}{' '}
                        · {Math.round(dist2D(px, pz, pl.x, pl.z))}m
                      </span>
                    </div>
                    <button
                      className="mini-arrive"
                      onClick={(e) => {
                        e.stopPropagation();
                        onArrive({ type: 'biz', index: pl.i });
                      }}
                    >
                      Arrive
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}