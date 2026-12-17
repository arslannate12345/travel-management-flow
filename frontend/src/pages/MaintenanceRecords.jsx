import React, { useState, useEffect, useMemo } from 'react';
import { travelAPI } from '../api/Api';
import ReceiptThumb from '../components/ReceiptThumb';

const MaintenanceRecords = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => {
    travelAPI.getMaintenanceRecords()
      .then((res) => setRecords(res.data.records || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const vehicles = useMemo(
    () => [...new Set(records.map((r) => r.vehicle_number).filter(Boolean))],
    [records]
  );

  const filtered = useMemo(() => {
    const s = search.toLowerCase();
    return records.filter((r) => {
      if (vehicleFilter && r.vehicle_number !== vehicleFilter) return false;
      if (typeFilter && r.maintenance_type !== typeFilter) return false;
      if (!s) return true;
      return (
        r.employee_name.toLowerCase().includes(s) ||
        r.vehicle_number.toLowerCase().includes(s) ||
        String(r.request_id).includes(s)
      );
    });
  }, [records, search, vehicleFilter, typeFilter]);

  return (
    <div className="page-container">
      <h1 className="page-title">ðŸ”§ Maintenance Records</h1>
      <p style={{ color: '#4a5870', marginBottom: 16 }}>
        All vehicle maintenance entries with maintenance type, current reading,
        ODO Meter picture and the mandatory maintenance bill.
      </p>

      {!loading && (
        <div className="stats-grid">
          <div className="stat-card" style={{ borderTopColor: '#80011f' }}>
            <span className="stat-icon">ðŸ§¾</span>
            <div className="stat-info">
              <span className="stat-value">{records.length}</span>
              <span className="stat-label">Maintenance Records</span>
            </div>
          </div>
          <div className="stat-card" style={{ borderTopColor: '#10b981' }}>
            <span className="stat-icon">🚗</span>
            <div className="stat-info">
              <span className="stat-value">{vehicles.length}</span>
              <span className="stat-label">Vehicles Serviced</span>
            </div>
          </div>
        </div>
      )}

      <div className="form-row" style={{ marginTop: 16 }}>
        <div className="form-group">
          <label>🔍 Search</label>
          <input type="text" placeholder="Employee, vehicle or request #"
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="form-group">
          <label>🚗 Vehicle</label>
          <select value={vehicleFilter} onChange={(e) => setVehicleFilter(e.target.value)}>
            <option value="">All Vehicles</option>
            {vehicles.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>ðŸ”§ Maintenance Type</label>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All Types</option>
            <option value="Oil">Oil</option>
            <option value="Oil Filter">Oil Filter</option>
            <option value="Air Filter">Air Filter</option>
          </select>
        </div>
      </div>

      {loading ? <div className="loading">Loading...</div> : filtered.length === 0 ? (
        <div className="empty-state"><p>No maintenance records found.</p></div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Request #</th>
                <th>Employee</th>
                <th>Vehicle</th>
                <th>Dates</th>
                <th>Maintenance Type</th>
                <th>Current Reading</th>
                <th>ODO Meter Picture</th>
                <th>Bill</th>
                <th>Recorded</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td><strong>#{r.request_id}</strong></td>
                  <td>{r.employee_name} ({r.employee_code})</td>
                  <td>{r.vehicle_number || '-'}</td>
                  <td>{r.duration_from} â†’ {r.duration_to}</td>
                  <td><span className="status-badge status-pending">{r.maintenance_type}</span></td>
                  <td>{r.current_reading} km</td>
                  <td><ReceiptThumb url={r.odometer_picture} /></td>
                  <td><ReceiptThumb url={r.bill} /></td>
                  <td>{new Date(r.recorded_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default MaintenanceRecords;
