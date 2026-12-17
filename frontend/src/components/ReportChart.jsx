import React, { useState } from 'react';
import {
  Chart as ChartJS,
  ArcElement, BarElement, LineElement, PointElement, CategoryScale,
  LinearScale, Tooltip, Legend, Filler, RadialLinearScale,
} from 'chart.js';
import { Doughnut, Bar, Line, PolarArea, Radar } from 'react-chartjs-2';

ChartJS.register(ArcElement, BarElement, LineElement, PointElement,
  CategoryScale, LinearScale, Tooltip, Legend, Filler, RadialLinearScale);

const PALETTE = ['#80011f', '#a8334d', '#e08a00', '#14213d', '#4a5870',
  '#e3a9b5', '#10b981', '#f59e0b', '#ef4444', '#6b7a90'];

export const ReportCard = ({ title, children, hint }) => (
  <div className="report-card">
    <h3>{title}{hint && <small style={{ marginLeft: 6, textTransform: 'none', letterSpacing: 0, fontWeight: 400, color: '#94a3b8' }}>{hint}</small>}</h3>
    {children}
  </div>
);

export const DoughnutReport = ({ title, labels, values, unit = '' }) => {
  const total = values.reduce((a, b) => a + b, 0);
  return (
    <ReportCard title={title}>
      {total === 0 ? (
        <div className="empty-state"><span className="empty-icon">📊</span><p>No data yet.</p></div>
      ) : (
        <Doughnut
          data={{
            labels,
            datasets: [{
              data: values,
              backgroundColor: PALETTE,
              borderWidth: 2, borderColor: '#fff',
              hoverOffset: 8,
            }],
          }}
          options={{
            responsive: true, maintainAspectRatio: true,
            plugins: {
              legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
              tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${ctx.parsed}${unit} (${((ctx.parsed / total) * 100).toFixed(0)}%)` } },
            },
            cutout: '58%',
          }}
        />
      )}
    </ReportCard>
  );
};

export const PolarReport = ({ title, labels, values, unit = '' }) => {
  const total = values.reduce((a, b) => a + b, 0);
  return (
    <ReportCard title={title}>
      {total === 0 ? (
        <div className="empty-state"><span className="empty-icon">🛞️</span><p>No data yet.</p></div>
      ) : (
        <PolarArea
          data={{
            labels,
            datasets: [{ data: values, backgroundColor: PALETTE.map((c) => c + 'cc'), borderWidth: 1 }],
          }}
          options={{
            responsive: true, maintainAspectRatio: true,
            plugins: {
              legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
              tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${ctx.parsed.r ?? ctx.parsed}${unit}` } },
            },
            scales: { r: { ticks: { backdropColor: 'transparent', font: { size: 9 } }, grid: { color: '#e2e8f0' } } },
          }}
        />
      )}
    </ReportCard>
  );
};

export const RadarReport = ({ title, labels, values, label = 'Score', max }) => (
  <ReportCard title={title}>
    {values.every((v) => !v) ? (
      <div className="empty-state"><span className="empty-icon">🎯</span><p>No data yet.</p></div>
    ) : (
      <Radar
        data={{
          labels,
          datasets: [{
            label, data: values,
            backgroundColor: 'rgba(128, 1, 31, 0.18)', borderColor: '#80011f',
            pointBackgroundColor: '#80011f', pointRadius: 3, borderWidth: 2,
          }],
        }}
        options={{
          responsive: true, maintainAspectRatio: true,
          plugins: { legend: { display: false } },
          scales: { r: { beginAtZero: true, max, ticks: { backdropColor: 'transparent', font: { size: 9 } } } },
        }}
      />
    )}
  </ReportCard>
);

export const BarReport = ({ title, labels, values, label, unit = '', horizontal = false, color }) => (
  <ReportCard title={title}>
    {values.every((v) => !v) ? (
      <div className="empty-state"><span className="empty-icon">📊</span><p>No data yet.</p></div>
    ) : (
      <Bar
        data={{
          labels,
          datasets: [{ label, data: values, backgroundColor: color || PALETTE[0], borderRadius: 6, maxBarThickness: 42, hoverBackgroundColor: color ? color + 'dd' : PALETTE[1] }],
        }}
        options={{
          indexAxis: horizontal ? 'y' : 'x',
          responsive: true, maintainAspectRatio: true,
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ` ${label}: ${ctx.parsed.x ?? ctx.parsed.y}${unit}` } } },
          scales: {
            x: { grid: { display: !horizontal }, ticks: { font: { size: 10.5 } } },
            y: { beginAtZero: true, grid: { display: horizontal }, ticks: { font: { size: 10.5 } } },
          },
        }}
      />
    )}
  </ReportCard>
);

export const LineReport = ({ title, labels, values, label }) => (
  <ReportCard title={title}>
    <Line
      data={{
        labels,
        datasets: [{
          label, data: values, borderColor: PALETTE[0],
          backgroundColor: 'rgba(37, 99, 235, 0.12)', fill: true,
          tension: 0.35, pointRadius: 3, pointBackgroundColor: PALETTE[0],
        }],
      }}
      options={{
        responsive: true, maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: { x: { ticks: { font: { size: 10.5 } } }, y: { beginAtZero: true, ticks: { font: { size: 10.5 } } } },
      }}
    />
  </ReportCard>
);

/** Small inline sparkline (no axes) ” great inside KPI tiles. */
export const Sparkline = ({ values, color = '#80011f', height = 34, width = 110 }) => {
  if (!values || values.length < 2) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const stepX = width / (values.length - 1);
  const pts = values.map((v, i) => `${i * stepX},${height - 4 - ((v - min) / range) * (height - 8)}`);
  return (
    <svg width={width} height={height} style={{ display: 'block' }} aria-hidden="true">
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={pts[pts.length - 1].split(',')[0]} cy={pts[pts.length - 1].split(',')[1]} r="2.5" fill={color} />
    </svg>
  );
};

/** Interactive KPI tile with optional sparkline and click-through. */
export const KPITile = ({ label, value, tone = '', icon, sub, spark, sparkColor, onClick }) => (
  <div className={`kpi-tile ${tone} ${onClick ? 'clickable' : ''}`} onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}>
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
      <div>
        <div className="kpi-value">{value}</div>
        <div className="kpi-label">{icon ? `${icon} ` : ''}{label}</div>
      </div>
      {spark && <Sparkline values={spark} color={sparkColor || 'rgba(255,255,255,0.85)'} />}
    </div>
    {sub && <div className="kpi-sub">{sub}</div>}
  </div>
);

const heatColor = (t) => {
  // white -> blue ramp
  const stops = [
    [255, 255, 255], [219, 234, 254], [147, 197, 253], [59, 130, 246], [29, 78, 216], [30, 58, 138],
  ];
  const i = Math.min(stops.length - 2, Math.floor(t * (stops.length - 1)));
  const f = t * (stops.length - 1) - i;
  const c = stops[i].map((v, k) => Math.round(v + f * (stops[i + 1][k] - v)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};

/**
 * HeatMap ” matrix of rows x columns with intensity coloring and tooltips.
 * data: [{ row, values: [n...] }]; columns: [labels]; max: optional shared max.
 */
export const HeatMap = ({ title, columns, data, max: maxProp, legend = true }) => {
  const [hover, setHover] = useState(null);
  const max = maxProp ?? Math.max(1, ...data.flatMap((d) => d.values));
  return (
    <ReportCard title={title}>
      {data.length === 0 ? (
        <div className="empty-state"><span className="empty-icon">🔥</span><p>No data yet.</p></div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <div className="heatmap-grid" style={{ gridTemplateColumns: `minmax(110px, auto) repeat(${columns.length}, minmax(34px, 1fr))` }}>
            <div />
            {columns.map((c) => <div key={c} className="heatmap-col-label">{c}</div>)}
            {data.map((d) => (
              <React.Fragment key={d.row}>
                <div className="heatmap-row-label" title={d.row}>{d.row}</div>
                {d.values.map((v, i) => (
                  <div
                    key={i}
                    className={`heatmap-cell ${hover && (hover.row === d.row || hover.col === i) ? 'hl' : ''}`}
                    style={{ background: heatColor(v / max) }}
                    onMouseEnter={() => setHover({ row: d.row, col: i, v })}
                    onMouseLeave={() => setHover(null)}
                    title={`${d.row} · ${columns[i]}: ${v}`}
                  >
                    {v > 0 && <span>{v}</span>}
                  </div>
                ))}
              </React.Fragment>
            ))}
          </div>
          {legend && (
            <div className="heatmap-legend">
              <span>Less</span>
              {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                <span key={t} className="heatmap-legend-swatch" style={{ background: heatColor(t) }} />
              ))}
              <span>More</span>
              {hover && <span style={{ marginLeft: 8, color: '#334155', fontWeight: 600 }}>{hover.row} · {columns[hover.col]} = {hover.v}</span>}
            </div>
          )}
        </div>
      )}
    </ReportCard>
  );
};

/* ---------------- Geo map (coordinates) ---------------- */

// Approximate lat/lng for cities used by the app (NESPAK Pakistan offices).
const CITY_COORDS = {
  Islamabad: [33.6844, 73.0479],
  Rawalpindi: [33.5651, 73.0169],
  Lahore: [31.5204, 74.3587],
  Karachi: [24.8607, 67.0011],
  Peshawar: [34.0151, 71.5249],
  Quetta: [30.1798, 66.9750],
  Multan: [30.1575, 71.5249],
  Faisalabad: [31.4180, 73.0790],
  Gilgit: [35.9208, 74.3144],
  Skardu: [35.2971, 75.6333],
  Murree: [33.9066, 73.3919],
  Abbottabad: [34.1688, 73.2215],
};

/** Equirectangular projection of Pakistan bounding box into an SVG. */
const PK_BOUNDS = { minLat: 23.5, maxLat: 37.2, minLng: 60.5, maxLng: 78.0 };

export const GeoMap = ({ title, points }) => {
  // points: [{ name, count, lat?, lng? }]
  const pts = points
    .map((p) => ({ ...p, coord: p.lat && p.lng ? [p.lat, p.lng] : CITY_COORDS[p.name] }))
    .filter((p) => p.coord);
  const W = 640, H = 420;
  const proj = ([lat, lng]) => {
    const x = ((lng - PK_BOUNDS.minLng) / (PK_BOUNDS.maxLng - PK_BOUNDS.minLng)) * (W - 60) + 30;
    const y = H - 30 - ((lat - PK_BOUNDS.minLat) / (PK_BOUNDS.maxLat - PK_BOUNDS.minLat)) * (H - 60);
    return [x, y];
  };
  const maxC = Math.max(1, ...pts.map((p) => p.count || 0));
  return (
    <ReportCard title={title} hint="bubble size = number of requests">
      {pts.length === 0 ? (
        <div className="empty-state"><span className="empty-icon">🧭️</span><p>No geo-tagged destinations yet.</p></div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: 480, background: 'linear-gradient(180deg,#fdf6f7 0%, #fbeef0 100%)', borderRadius: 12 }}>
            {/* graticule */}
            {[24, 26, 28, 30, 32, 34, 36].map((lat) => {
              const [, y] = proj([lat, 0]);
              return <line key={lat} x1={20} x2={W - 20} y1={y} y2={y} stroke="#cbd5e1" strokeWidth="0.6" strokeDasharray="4 4" />;
            })}
            {[62, 66, 70, 74, 78].map((lng) => {
              const [x] = proj([0, lng]);
              return <line key={lng} y1={20} y2={H - 20} x1={x} x2={x} stroke="#cbd5e1" strokeWidth="0.6" strokeDasharray="4 4" />;
            })}
            {/* rough landmass hint: Pakistan border polygon (approx) */}
            <polygon
              points={[
                proj([37.0, 74.5]), proj([36.9, 71.5]), proj([35.0, 69.5]), proj([33.9, 71.0]),
                proj([32.5, 70.7]), proj([31.0, 70.3]), proj([29.4, 66.9]), proj([28.0, 62.5]),
                proj([25.3, 61.6]), proj([24.2, 63.3]), proj([24.9, 66.5]), proj([25.6, 68.7]),
                proj([27.9, 70.5]), proj([28.9, 70.9]), proj([30.0, 72.0]), proj([31.4, 73.0]),
                proj([31.9, 74.4]), proj([32.5, 74.9]), proj([33.8, 74.0]), proj([35.0, 75.0]),
                proj([36.6, 76.0]), proj([37.1, 75.2]),
              ].map((p) => p.join(',')).join(' ')}
              fill="#f6dfe4" stroke="#a8334d" strokeWidth="1.5" opacity="0.75"
            />
            {pts.map((p, i) => {
              const [x, y] = proj(p.coord);
              const r = 8 + Math.sqrt(p.count / maxC) * 22;
              return (
                <g key={i} className="geo-bubble">
                  <circle cx={x} cy={y} r={r} fill="#80011f" fillOpacity="0.28" stroke="#80011f" strokeWidth="1.5" />
                  <circle cx={x} cy={y} r="3" fill="#5c0016" />
                  <text x={x} y={y - r - 6} textAnchor="middle" fontSize="11" fontWeight="600" fill="#80011f">{p.name}</text>
                  <text x={x} y={y + r + 13} textAnchor="middle" fontSize="10" fill="#4a5870">{p.count}</text>
                  <title>{`${p.name} ” ${p.count} request(s)`}</title>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </ReportCard>
  );
};
