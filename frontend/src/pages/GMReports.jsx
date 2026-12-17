import React, { useState, useEffect } from 'react';
import { travelAPI } from '../api/Api';
import VehicleStats from './VehicleStats';
import { HeatMap, GeoMap, KPITile } from '../components/ReportChart';

const COLORS = ['#80011f', '#a8334d', '#e08a00', '#14213d', '#4a5870', '#e3a9b5', '#10b981', '#6b7a90'];

const DonutChart = ({ data }) => {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  let acc = 0;
  const R = 60, C = 2 * Math.PI * R;
  return (
    <svg viewBox="0 0 160 160" width="200" height="200">
      {data.map((d, i) => {
        const frac = d.value / total;
        const dash = `${frac * C} ${C}`;
        const offset = -acc * C;
        acc += frac;
        return (
          <circle key={i} cx="80" cy="80" r={R} fill="none" stroke={COLORS[i % COLORS.length]}
            strokeWidth="24" strokeDasharray={dash} strokeDashoffset={offset}
            transform="rotate(-90 80 80)" />
        );
      })}
      <text x="80" y="76" textAnchor="middle" fontSize="24" fontWeight="bold" fill="#14213d">{total}</text>
      <text x="80" y="96" textAnchor="middle" fontSize="11" fill="#64748b">Requests</text>
    </svg>
  );
};

const BarChart = ({ data, color = '#80011f', valueLabel }) => {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div>
      {data.map((d, i) => (
        <div key={i} style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 3 }}>
            <span style={{ color: '#14213d', fontWeight: 500 }}>{d.label}</span>
            <span style={{ color: '#4a5870' }}>{valueLabel ? valueLabel(d.value) : d.value}</span>
          </div>
          <div style={{ background: '#efe6e7', borderRadius: 6, height: 10 }}>
            <div style={{
              width: `${(d.value / max) * 100}%`, background: color,
              height: '100%', borderRadius: 6,
              transition: 'width 0.6s ease',
            }} />
          </div>
        </div>
      ))}
      {data.length === 0 && <p style={{ color: '#94a3b8' }}>No data yet.</p>}
    </div>
  );
};

const LineChart = ({ data }) => {
  if (data.length === 0) return <p style={{ color: '#94a3b8' }}>No trend data yet.</p>;
  const W = 600, H = 180, P = 30;
  const max = Math.max(...data.map((d) => d.count), 1);
  const stepX = data.length > 1 ? (W - 2 * P) / (data.length - 1) : 0;
  const pts = data.map((d, i) => [
    P + i * stepX,
    H - P - (d.count / max) * (H - 2 * P),
  ]);
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: 700 }}>
      <path d={path} fill="none" stroke="#80011f" strokeWidth="3" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p[0]} cy={p[1]} r="4" fill="#80011f" />
          <text x={p[0]} y={p[1] - 10} textAnchor="middle" fontSize="11" fill="#14213d">{data[i].count}</text>
          <text x={p[0]} y={H - 8} textAnchor="middle" fontSize="10" fill="#64748b">{data[i].month}</text>
        </g>
      ))}
    </svg>
  );
};

const COORDS = {
  Islamabad: [33.6844, 73.0479],
  Rawalpindi: [33.5651, 73.0169],
  Lahore: [31.5204, 74.3587],
  Karachi: [24.8607, 67.0011],
  Peshawar: [34.0151, 71.5249],
  Quetta: [30.1798, 66.9750],
  Multan: [30.1575, 71.5249],
  Faisalabad: [31.4180, 73.0790],
};

const GMReports = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await travelAPI.getGMReports();
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="loading">Loading reports...</div>;
  if (!data) return <div className="empty-state"><p>Failed to load reports.</p></div>;

  const statusData = [
    { label: 'Pending', value: data.pending, color: '#f59e0b' },
    { label: 'Approved', value: data.approved, color: '#10b981' },
    { label: 'Rejected', value: data.rejected, color: '#ef4444' },
  ];

  return (
    <div className="page-container">
      <h1 className="page-title">📈 GM Reports & Analytics</h1>
      <p style={{ color: '#4a5870', marginBottom: 16 }}>
        Organization-wide overview for data-driven decision making.
      </p>

      <div className="kpi-row">
        <KPITile label="Total Requests" value={data.total_requests} icon="📊" spark={data.monthly_trend.map((m) => m.count)} />
        <KPITile label="Pending" value={data.pending} icon="⌛" tone="warn" />
        <KPITile label="Approved" value={data.approved} icon="✅" tone="alt" sub={data.total_requests ? `${Math.round((data.approved / data.total_requests) * 100)}% of all requests` : ''} />
        <KPITile label="Rejected" value={data.rejected} icon="❌" tone="rose" />
        <KPITile label="Fuel Consumed" value={`${data.fuel_totals.liters.toFixed(1)} L`} icon="⛽" tone="alt" />
        <KPITile label="Fuel Spend" value={`PKR ${data.fuel_totals.pkr.toLocaleString()}`} icon="💰" tone="warn" />
      </div>

      <div className="stats-grid" style={{ display: 'none' }}>
        <div className="stat-card" style={{ borderTopColor: '#80011f' }}>
          <span className="stat-icon">📊</span>
          <div className="stat-info">
            <span className="stat-value">{data.total_requests}</span>
            <span className="stat-label">Total Requests</span>
          </div>
        </div>
        <div className="stat-card" style={{ borderTopColor: '#f59e0b' }}>
          <span className="stat-icon">⌛</span>
          <div className="stat-info">
            <span className="stat-value">{data.pending}</span>
            <span className="stat-label">Pending</span>
          </div>
        </div>
        <div className="stat-card" style={{ borderTopColor: '#10b981' }}>
          <span className="stat-icon">✅</span>
          <div className="stat-info">
            <span className="stat-value">{data.approved}</span>
            <span className="stat-label">Approved</span>
          </div>
        </div>
        <div className="stat-card" style={{ borderTopColor: '#ef4444' }}>
          <span className="stat-icon">❌</span>
          <div className="stat-info">
            <span className="stat-value">{data.rejected}</span>
            <span className="stat-label">Rejected</span>
          </div>
        </div>
        <div className="stat-card" style={{ borderTopColor: '#a8334d' }}>
          <span className="stat-icon">⛽</span>
          <div className="stat-info">
            <span className="stat-value">{data.fuel_totals.liters.toFixed(1)} L</span>
            <span className="stat-label">Fuel Consumed</span>
          </div>
        </div>
        <div className="stat-card" style={{ borderTopColor: '#06b6d4' }}>
          <span className="stat-icon">💰</span>
          <div className="stat-info">
            <span className="stat-value">PKR {data.fuel_totals.pkr.toLocaleString()}</span>
            <span className="stat-label">Fuel Spend</span>
          </div>
        </div>
      </div>

      <div className="detail-grid" style={{ marginTop: 16 }}>
        <div className="detail-card">
          <h3>Request Status Breakdown</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <DonutChart data={statusData.filter((d) => d.value > 0)} />
            <div>
              {statusData.map((d, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ width: 12, height: 12, borderRadius: 3, background: COLORS[i], display: 'inline-block' }} />
                  <span style={{ fontSize: 14, color: '#14213d' }}>{d.label}: <strong>{d.value}</strong></span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="detail-card">
          <h3>Top Destinations / Sites</h3>
          <BarChart data={data.by_destination.map((d) => ({ label: d.name, value: d.count }))} color="#a8334d" />
        </div>

        <div className="detail-card full-width">
          <h3>Monthly Request Trend</h3>
          <LineChart data={data.monthly_trend} />
        </div>

        <div className="detail-card">
          <h3>Most Active Employees</h3>
          <BarChart data={data.by_employee.map((d) => ({ label: d.name || 'Unknown', value: d.count }))} color="#10b981" />
        </div>

        <div className="detail-card">
          <h3>⛽ Fuel Spend per Vehicle</h3>
          <BarChart
            data={data.fuel_by_vehicle.map((d) => ({ label: d.vehicle, value: d.pkr }))}
            color="#f59e0b"
            valueLabel={(v) => `PKR ${v.toLocaleString()}`}
          />
        </div>
      </div>

      <div className="detail-grid" style={{ marginTop: 16 }}>
        <div className="detail-card full-width">
          <h3>🔥 Request Activity HeatMap ” Top Employees × Month</h3>
          <HeatMap
            columns={data.heatmap_months || []}
            data={data.heatmap_rows || []}
          />
        </div>
      </div>

      <div className="detail-grid" style={{ marginTop: 16 }}>
        <GeoMap title="🧭️ Request Destinations ” Geographic Distribution" points={data.geo_points || []} />
        <div className="detail-card">
          <h3>🧭 Destination Coordinates</h3>
          <div className="table-wrapper" style={{ maxHeight: 420 }}>
            <table className="data-table">
              <thead><tr><th>City</th><th>Requests</th><th>Coordinates</th></tr></thead>
              <tbody>
                {(data.geo_points || []).map((g) => (
                  <tr key={g.name}>
                    <td><strong>{g.name}</strong></td>
                    <td>{g.count}</td>
                    <td className="num">
                      {COORDS[g.name] ? `${COORDS[g.name][0].toFixed(4)}N, ${COORDS[g.name][1].toFixed(4)}E` : '”'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 24 }}>
        <h2 style={{ marginBottom: 8 }}>🚐 Vehicle Fleet Analytics</h2>
        <p style={{ color: '#4a5870', marginBottom: 12 }}>
          Fleet utilization, vehicle usage and fuel-efficiency KPIs (same data as the Vehicle Section dashboard).
        </p>
        <VehicleStats embedded />
      </div>
    </div>
  );
};

export default GMReports;
