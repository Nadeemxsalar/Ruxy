import { useRef } from 'react';
import {
  WORLD_LIMIT,
  MAP_SPAN,
  HOME_POS,
  ROADS,
  DISTRICTS,
  LANDMARKS,
  toMap,
  fromMap,
} from '../maps/mapConfig.js';
import { BOULEVARD_ANGLES } from '../maps/worldBuilder.js';

const SCALE = 92 / MAP_SPAN;

export default function CityMapSvg({
  s,
  interactive = false,
  round = false,
  selected = null,
  onSelect = null,
  onPickCoord = null,
}) {
  const svgRef = useRef(null);

  const px = toMap(s.player.x);
  const py = toMap(s.player.z);
  const homeX = toMap(HOME_POS.x);
  const homeY = toMap(HOME_POS.z);

  const playerAngle = 180 - (s.player.rot * 180) / Math.PI;
  const camLookAngle = -(s.player.yaw * 180) / Math.PI;

  const innerR = ((ROADS.innerMin + ROADS.innerMax) / 2) * SCALE;
  const innerW = (ROADS.innerMax - ROADS.innerMin) * SCALE;
  const outerR = ((ROADS.outerMin + ROADS.outerMax) / 2) * SCALE;
  const outerW = (ROADS.outerMax - ROADS.outerMin) * SCALE;
  const islandR = ROADS.islandRadius * SCALE;

  const handleBgClick = (e) => {
    if (!interactive || !onPickCoord || !svgRef.current) return;
    if (e.target.dataset && e.target.dataset.pin) return;
    const rect = svgRef.current.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * 200;
    const sy = ((e.clientY - rect.top) / rect.height) * 200;
    const wx = Math.max(-WORLD_LIMIT + 3, Math.min(WORLD_LIMIT - 3, fromMap(sx)));
    const wz = Math.max(-WORLD_LIMIT + 3, Math.min(WORLD_LIMIT - 3, fromMap(sy)));
    onPickCoord(Math.round(wx), Math.round(wz));
  };

  const clipId = round ? 'ruxy-radar-clip' : 'ruxy-map-clip';

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 200 200"
      className={'map-svg' + (interactive ? ' interactive' : '') + (round ? ' round' : '')}
      onClick={handleBgClick}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="200" height="200" rx={round ? '100' : '14'} />
        </clipPath>
        <radialGradient id="ruxy-cone-grad" cx="50%" cy="100%" r="100%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Base Terrain */}
        <rect x="0" y="0" width="200" height="200" fill="#0d1522" />

        {/* Radar Rings (minimap) ya Coordinate Grid (full map) */}
        {round ? (
          <g stroke="rgba(148,163,184,0.12)" strokeWidth="0.7" fill="none">
            <circle cx="100" cy="100" r="36" />
            <circle cx="100" cy="100" r="74" />
            <line x1="100" y1="10" x2="100" y2="190" />
            <line x1="10" y1="100" x2="190" y2="100" />
          </g>
        ) : (
          <g stroke="rgba(148,163,184,0.09)" strokeWidth="0.6">
            {[35, 67.5, 100, 132.5, 165].map((g) => (
              <g key={g}>
                <line x1={g} y1="6" x2={g} y2="194" />
                <line x1="6" y1={g} x2="194" y2={g} />
              </g>
            ))}
          </g>
        )}

        {/* District Labels (sirf Full Interactive Map par) */}
        {interactive && (
          <g fill="rgba(148,163,184,0.34)" fontSize="5.2" fontWeight="800" letterSpacing="0.7">
            {DISTRICTS.map((d) => (
              <text key={d.id} x={toMap(d.x)} y={toMap(d.z)} textAnchor="middle">
                {d.name}
              </text>
            ))}
          </g>
        )}

        {/* 4 Radial Boulevards (Inner Ring -> Outer Ring) */}
        <g stroke="#2c3a4f" strokeWidth="4.4" strokeLinecap="round">
          {BOULEVARD_ANGLES.map((deg) => {
            const a = (deg * Math.PI) / 180;
            const ca = Math.cos(a);
            const sa = Math.sin(a);
            return (
              <line
                key={deg}
                x1={toMap(ca * ROADS.innerMax)}
                y1={toMap(sa * ROADS.innerMax)}
                x2={toMap(ca * ROADS.outerMin)}
                y2={toMap(sa * ROADS.outerMin)}
              />
            );
          })}
        </g>

        {/* Connecting Roads to Plots, Home & Landmarks */}
        <g stroke="#2c3a4f" strokeWidth="3.2" strokeLinecap="round">
          {s.plots.map((pl) => {
            const r = Math.hypot(pl.x, pl.z) || 1;
            const startR = r > 36 ? ROADS.outerMax : ROADS.innerMax;
            return (
              <line
                key={pl.id}
                x1={toMap((pl.x / r) * startR)}
                y1={toMap((pl.z / r) * startR)}
                x2={toMap(pl.x)}
                y2={toMap(pl.z)}
              />
            );
          })}
          {/* Home Driveway */}
          <line
            x1={toMap((HOME_POS.x / Math.hypot(HOME_POS.x, HOME_POS.z)) * ROADS.innerMax)}
            y1={toMap((HOME_POS.z / Math.hypot(HOME_POS.x, HOME_POS.z)) * ROADS.innerMax)}
            x2={homeX}
            y2={homeY}
          />
          {/* Park & Helipad Connectors */}
          {LANDMARKS.filter((l) => l.id !== 'chowk').map((lm) => {
            const r = Math.hypot(lm.x, lm.z) || 1;
            const startR = r > 36 ? ROADS.outerMax : ROADS.innerMax;
            return (
              <line
                key={lm.id}
                x1={toMap((lm.x / r) * startR)}
                y1={toMap((lm.z / r) * startR)}
                x2={toMap(lm.x)}
                y2={toMap(lm.z)}
              />
            );
          })}
        </g>

        {/* Outer Ring Boulevard & Inner Roundabout */}
        <circle cx="100" cy="100" r={outerR} fill="none" stroke="#334155" strokeWidth={outerW} />
        <circle
          cx="100"
          cy="100"
          r={outerR}
          fill="none"
          stroke="#94a3b8"
          strokeWidth="0.6"
          strokeDasharray="3 3"
          opacity="0.45"
        />
        <circle cx="100" cy="100" r={innerR} fill="none" stroke="#334155" strokeWidth={innerW} />
        <circle cx="100" cy="100" r={islandR} fill="#1b2636" stroke="#475569" strokeWidth="1" />

        {/* City Landmarks (Chowk, Green Park, Helipad) */}
        {LANDMARKS.map((lm) => {
          const lx = toMap(lm.x);
          const ly = toMap(lm.z);
          const isSel = selected?.type === 'landmark' && selected.id === lm.id;
          return (
            <g
              key={lm.id}
              data-pin="landmark"
              className={interactive ? 'map-pin' : ''}
              onClick={(e) => {
                if (!interactive || !onSelect) return;
                e.stopPropagation();
                onSelect({ type: 'landmark', id: lm.id });
              }}
            >
              {isSel && (
                <circle
                  data-pin="landmark"
                  cx={lx}
                  cy={ly}
                  r="10.5"
                  fill="rgba(56,189,248,0.16)"
                  stroke="#ffffff"
                  strokeWidth="1.2"
                />
              )}

              {lm.id === 'park' && (
                <>
                  <circle
                    data-pin="landmark"
                    cx={lx}
                    cy={ly}
                    r={interactive ? 7.8 : 6.4}
                    fill="rgba(34,197,94,0.28)"
                    stroke="#22c55e"
                    strokeWidth="1.2"
                  />
                  <circle data-pin="landmark" cx={lx} cy={ly} r="2.2" fill="#38bdf8" />
                </>
              )}

              {lm.id === 'helipad' && (
                <>
                  <circle
                    data-pin="landmark"
                    cx={lx}
                    cy={ly}
                    r={interactive ? 7.2 : 5.8}
                    fill="#1e293b"
                    stroke="#38bdf8"
                    strokeWidth="1.3"
                  />
                  <text
                    data-pin="landmark"
                    x={lx}
                    y={ly + 2.3}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize={interactive ? '7' : '5.8'}
                    fontWeight="800"
                  >
                    H
                  </text>
                </>
              )}

              {lm.id === 'chowk' && (
                <polygon
                  data-pin="landmark"
                  points={`${lx},${ly - 4.4} ${lx + 4.4},${ly} ${lx},${ly + 4.4} ${lx - 4.4},${ly}`}
                  fill="#eab308"
                  stroke="#0f172a"
                  strokeWidth="1"
                />
              )}

              {interactive && (
                <text
                  data-pin="landmark"
                  x={lx}
                  y={ly + (lm.id === 'chowk' ? 10 : 13)}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="5.4"
                  fontWeight="800"
                >
                  {lm.tag}
                </text>
              )}
            </g>
          );
        })}

        {/* Active GPS Route Line */}
        {s.waypoint && (
          <g>
            <line
              x1={px}
              y1={py}
              x2={toMap(s.waypoint.x)}
              y2={toMap(s.waypoint.z)}
              stroke="#38bdf8"
              strokeWidth="1.7"
              strokeDasharray="3.5 2.5"
            />
            <circle
              cx={toMap(s.waypoint.x)}
              cy={toMap(s.waypoint.z)}
              r="6"
              fill="rgba(56,189,248,0.22)"
              stroke="#38bdf8"
              strokeWidth="1.4"
            />
          </g>
        )}

        {/* Selected Custom Map Tap Pin */}
        {interactive && selected && selected.type === 'coord' && (
          <g>
            <circle
              cx={toMap(selected.x)}
              cy={toMap(selected.z)}
              r="7"
              fill="rgba(56,189,248,0.2)"
              stroke="#38bdf8"
              strokeWidth="1.4"
            />
            <circle cx={toMap(selected.x)} cy={toMap(selected.z)} r="2.2" fill="#38bdf8" />
          </g>
        )}

        {/* Home Pin */}
        <g
          data-pin="home"
          className={interactive ? 'map-pin' : ''}
          onClick={(e) => {
            if (!interactive || !onSelect) return;
            e.stopPropagation();
            onSelect({ type: 'home' });
          }}
        >
          {selected?.type === 'home' && (
            <circle
              data-pin="home"
              cx={homeX}
              cy={homeY}
              r="9.5"
              fill="rgba(255,255,255,0.15)"
              stroke="#38bdf8"
              strokeWidth="1.3"
            />
          )}
          <rect
            data-pin="home"
            x={homeX - (interactive ? 4.4 : 3.4)}
            y={homeY - (interactive ? 4.4 : 3.4)}
            width={interactive ? 8.8 : 6.8}
            height={interactive ? 8.8 : 6.8}
            rx="2.2"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="1.3"
          />
          {interactive && (
            <text
              data-pin="home"
              x={homeX}
              y={homeY - 7.5}
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="5.8"
              fontWeight="800"
            >
              HOME
            </text>
          )}
        </g>

        {/* All 10 Business Plot Pins */}
        {s.plots.map((pl) => {
          const mx = toMap(pl.x);
          const my = toMap(pl.z);
          const isSel = selected?.type === 'biz' && selected.index === pl.i;
          const fill = pl.L === 0 ? '#f59e0b' : pl.hasManager ? '#38bdf8' : '#34d399';
          return (
            <g
              key={pl.id}
              data-pin="biz"
              className={interactive ? 'map-pin' : ''}
              onClick={(e) => {
                if (!interactive || !onSelect) return;
                e.stopPropagation();
                onSelect({ type: 'biz', index: pl.i });
              }}
            >
              {isSel && (
                <circle
                  data-pin="biz"
                  cx={mx}
                  cy={my}
                  r="9.6"
                  fill="rgba(255,255,255,0.16)"
                  stroke="#ffffff"
                  strokeWidth="1.3"
                />
              )}
              <circle
                data-pin="biz"
                cx={mx}
                cy={my}
                r={interactive ? 5.1 : 3.8}
                fill={fill}
                stroke="#0f172a"
                strokeWidth="1.3"
              />
              {interactive && (
                <text
                  data-pin="biz"
                  x={mx}
                  y={my + 11.2}
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontSize="5.4"
                  fontWeight="700"
                >
                  {pl.tag}
                </text>
              )}
            </g>
          );
        })}

        {/* Golden Briefcase Live Drop Marker */}
        {s.briefcase && (
          <g
            data-pin="briefcase"
            className={interactive ? 'map-pin' : ''}
            onClick={(e) => {
              if (!interactive || !onSelect) return;
              e.stopPropagation();
              onSelect({ type: 'briefcase' });
            }}
          >
            <circle
              data-pin="briefcase"
              cx={toMap(s.briefcase.x)}
              cy={toMap(s.briefcase.z)}
              r={interactive ? 7.8 : 6.2}
              fill="rgba(250,204,21,0.3)"
              stroke="#facc15"
              strokeWidth="1.6"
            />
            <circle
              data-pin="briefcase"
              cx={toMap(s.briefcase.x)}
              cy={toMap(s.briefcase.z)}
              r="3"
              fill="#facc15"
            />
          </g>
        )}

        {/* Camera Vision Cone + Live Player Marker */}
        <g transform={`translate(${px} ${py})`}>
          <g transform={`rotate(${camLookAngle})`}>
            <path d="M 0 0 L -11 -22 A 24 24 0 0 1 11 -22 Z" fill="url(#ruxy-cone-grad)" />
          </g>
          <g transform={`rotate(${playerAngle})`}>
            <circle r={interactive ? 6.2 : 5.6} fill="rgba(56,189,248,0.22)" />
            <polygon
              points="0,-6.6 4.5,4.8 0,2.4 -4.5,4.8"
              fill="#ffffff"
              stroke="#0f172a"
              strokeWidth="1.1"
            />
          </g>
        </g>

        {/* North Compass Indicator */}
        <text
          x="100"
          y={round ? '17' : '12'}
          textAnchor="middle"
          fill="#cbd5e1"
          fontSize="7.5"
          fontWeight="800"
        >
          N
        </text>
      </g>
    </svg>
  );
}