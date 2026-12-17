import React, { useState, useEffect } from 'react';
import { travelAPI } from '../api/Api';
import DataTable from '../components/DataTable';
import { DoughnutReport, BarReport, LineReport, KPITile, PolarReport, RadarReport, HeatMap } from '../components/ReportChart';

const VehicleStats = ({ embedded = false }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await travelAPI.getVehicleStats();
        setData(res.data);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load vehicle statistics.');
      }
    };
    load();
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <div className="loading">Loading vehicle statistics...</div>;

  const { kpi, vehicles, drivers } = data;

  const kpiCards = [
    { label: 'Fleet Vehicles', value: kpi.total_vehicles, tone: '', icon: '🚐' },
    { label: 'Assigned Requests', value: kpi.assigned_requests, tone: 'alt', icon: '📋' },
    { label: 'Awaiting Assignment', value: kpi.awaiting_assignment, tone: 'warn', icon: '⏳' },
    { label: 'Active Trips', value: kpi.active_trips, tone: 'rose', icon: '🚗' },
    { label: 'Completed Trips', value: kpi.completed_trips, tone: '', icon: '✅' },
    { label: 'Trips This Month', value: kpi.trips_this_month, tone: 'alt', icon: '📅' },
  ];

  const vehicleColumns = [
    { key: 'vehicle_number', label: 'Vehicle', render: (v) => <strong>{v.vehicle_number}</strong>, value: (v) => v.vehicle_number },
    { key: 'vehicle_type', label: 'Type', value: (v) => v.vehicle_type || '—' },
    { key: 'trips', label: 'Trips', align: 'center' },
    { key: 'total_km', label: 'Total KM', align: 'right', render: (v) => (v.total_km > 0 ? v.total_km.toLocaleString() : '—'), value: (v) => v.total_km },
    { key: 'avg_km_per_trip', label: 'Avg KM / Trip', align: 'right', render: (v) => (v.avg_km_per_trip != null ? `${v.avg_km_per_trip} km` : '—'), value: (v) => v.avg_km_per_trip ?? '' },
    { key: 'liters', label: 'Fuel (L)', align: 'right', render: (v) => v.liters.toFixed(1), value: (v) => Number(v.liters.toFixed(1)) },
    { key: 'fuel_pkr', label: 'Fuel PKR', align: 'right', render: (v) => v.fuel_pkr.toLocaleString(), value: (v) => v.fuel_pkr },
    { key: 'avg_pkr_per_km', label: 'PKR / KM', align: 'right', render: (v) => (v.avg_pkr_per_km != null ? `PKR ${v.avg_pkr_per_km}` : '—'), value: (v) => v.avg_pkr_per_km ?? '' },
  ];

  return (
    <div className={embedded ? '' : 'page-container'}>
      {!embedded && <h1 className="page-title">🚐 Vehicle Section Dashboard</h1>}
      {!embedded && (
        <p style={{ color: '#4a5870', marginBottom: 16 }}>
          Fleet utilization, vehicle usage and fuel-efficiency analytics.
        </p>
      )}

      <div className="kpi-row">
        {kpiCards.map((c, i) => <KPITile key={i} label={c.label} value={c.value ?? '—'} tone={c.tone} />)}
      </div>

      <div className="report-grid">
        <DoughnutReport
          title="Trips by Vehicle"
          labels={vehicles.map((v) => v.vehicle_number)}
          values={vehicles.map((v) => v.trips)}
        />
        <DoughnutReport
          title="Fuel Spend Share (PKR)"
          labels={vehicles.filter((v) => v.fuel_pkr > 0).map((v) => v.vehicle_number)}
          values={vehicles.filter((v) => v.fuel_pkr > 0).map((v) => Math.round(v.fuel_pkr))}
        />
        <BarReport
          title="Average KM per Trip"
          labels={vehicles.filter((v) => v.avg_km_per_trip != null).map((v) => v.vehicle_number)}
          values={vehicles.filter((v) => v.avg_km_per_trip != null).map((v) => v.avg_km_per_trip)}
          label="Avg KM" horizontal unit=" km"
        />
        <BarReport
          title="Top Drivers (Trips)"
          labels={drivers.map((d) => d.driver_name || 'Unknown')}
          values={drivers.map((d) => d.trips)}
          label="Trips" horizontal
        />
      </div>

      <div className="report-grid">
        <PolarReport
          title="Fuel Consumption Mix (Liters)"
          labels={vehicles.filter((v) => v.liters > 0).map((v) => v.vehicle_number)}
          values={vehicles.filter((v) => v.liters > 0).map((v) => Math.round(v.liters))}
        />
        <RadarReport
          title="Vehicle Efficiency Radar (Avg KM / Trip)"
          labels={vehicles.filter((v) => v.avg_km_per_trip != null).map((v) => v.vehicle_number)}
          values={vehicles.filter((v) => v.avg_km_per_trip != null).map((v) => v.avg_km_per_trip)}
          label="Avg KM"
          max={Math.max(...vehicles.map((v) => v.avg_km_per_trip || 0), 10) * 1.2}
        />
      </div>

      <HeatMap
        title="🔥 Vehicle × Trip-Count HeatMap"
        columns={['Trips', 'Total KM (÷10)', 'Fuel L', 'Fuel PKR (÷1000)']}
        data={vehicles.slice(0, 10).map((v) => ({
          row: v.vehicle_number,
          values: [v.trips, Math.round(v.total_km / 10), Math.round(v.liters), Math.round(v.fuel_pkr / 1000)],
        }))}
        legend={false}
      />

      <div className="report-card" style={{ marginTop: 8 }}>
        <h3>🚗 Fleet Register — Full Vehicle Analytics</h3>
        <DataTable title="Fleet Register" columns={vehicleColumns} rows={vehicles}
          emptyText="No vehicles assigned yet." searchable={false} />
      </div>
    </div>
  );
};

export default VehicleStats;
