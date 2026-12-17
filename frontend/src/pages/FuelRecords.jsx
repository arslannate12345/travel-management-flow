import React, { useState, useEffect, useMemo } from 'react';
import { travelAPI } from '../api/Api';
import ReceiptThumb from '../components/ReceiptThumb';
import { KPITile, DoughnutReport, BarReport } from '../components/ReportChart';

const FuelRecords = () => {
  const [records, setRecords] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await travelAPI.getFuelRecords();
        setRecords(res.data.records || []);
        setTotals(res.data.totals || {});
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const vehicles = useMemo(
    () => [...new Set(records.map((r) => r.vehicle_number).filter(Boolean))],
    [records]
  );

  const filtered = useMemo(() => {
    const s = search.toLowerCase();
    return records.filter((r) => {
      if (vehicleFilter && r.vehicle_number !== vehicleFilter) return false;
      if (!s) return true;
      return (
        r.employee_name.toLowerCase().includes(s) ||
        r.vehicle_number.toLowerCase().includes(s) ||
        String(r.request_id).includes(s) ||
        r.driver_name.toLowerCase().includes(s)
      );
    });
  }, [records, search, vehicleFilter]);

  const filteredTotals = useMemo(() => ({
    liters: filtered.reduce((a, r) => a + (parseFloat(r.liters) || 0), 0),
    pkr: filtered.reduce((a, r) => a + (parseFloat(r.price_pkr) || 0), 0),
  }), [filtered]);

  return (
    <div className="page-container">
      <h1 className="page-title">â›½ Fuel Records — Travel Allowance</h1>
      <p style={{ color: '#4a5870', marginBottom: 16 }}>
        Compiled fueling records against each trip and each car, for travel allowance disbursement.
      </p>

      {!loading && (
        <div className="stats-grid">
          <div className="stat-card" style={{ borderTopColor: '#80011f' }}>
            <span className="stat-icon">ðŸ§¾</span>
            <div className="stat-info">
              <span className="stat-value">{totals.count ?? records.length}</span>
              <span className="stat-label">Fueling Records</span>
            </div>
          </div>
          <div className="stat-card" style={{ borderTopColor: '#10b981' }}>
            <span className="stat-icon">ðŸ›¢ï¸</span>
            <div className="stat-info">
              <span className="stat-value">{Number(totals.total_liters || 0).toFixed(1)} L</span>
              <span className="stat-label">Total Liters</span>
            </div>
          </div>
          <div className="stat-card" style={{ borderTopColor: '#f59e0b' }}>
            <span className="stat-icon">ðŸ’°</span>
            <div className="stat-info">
              <span className="stat-value">PKR {Number(totals.total_pkr || 0).toLocaleString()}</span>
              <span className="stat-label">Total Amount</span>
            </div>
          </div>
          <div className="stat-card" style={{ borderTopColor: '#a8334d' }}>
            <span className="stat-icon">ðŸ“Š</span>
            <div className="stat-info">
              <span className="stat-value">{Number(totals.total_pkr && totals.total_liters ? totals.total_pkr / totals.total_liters : 0).toFixed(2)}</span>
              <span className="stat-label">PKR / Liter Avg</span>
            </div>
          </div>
        </div>
      )}

      <div className="form-row" style={{ marginTop: 16 }}>
        <div className="form-group">
          <label>🔍 Search</label>
          <input type="text" placeholder="Employee, vehicle, driver or request #"
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="form-group">
          <label>🚗 Vehicle</label>
          <select value={vehicleFilter} onChange={(e) => setVehicleFilter(e.target.value)}>
            <option value="">All Vehicles</option>
            {vehicles.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
      </div>

      {!loading && records.length > 0 && (
        <div className="report-grid" style={{ marginTop: 16 }}>
          <DoughnutReport
            title="Fuel Spend Share by Vehicle (PKR)"
            labels={[...new Set(records.map((r) => r.vehicle_number || 'Unknown'))]}
            values={[...new Set(records.map((r) => r.vehicle_number || 'Unknown'))].map((v) =>
              Math.round(records.filter((r) => (r.vehicle_number || 'Unknown') === v).reduce((a, r) => a + (parseFloat(r.price_pkr) || 0), 0)))}
          />
          <BarReport
            title="Liters by Vehicle"
            labels={[...new Set(records.map((r) => r.vehicle_number || 'Unknown'))]}
            values={[...new Set(records.map((r) => r.vehicle_number || 'Unknown'))].map((v) =>
              Math.round(records.filter((r) => (r.vehicle_number || 'Unknown') === v).reduce((a, r) => a + (parseFloat(r.liters) || 0), 0)))}
            label="Liters" horizontal unit=" L" color="#10b981"
          />
        </div>
      )}

      {loading ? <div className="loading">Loading...</div> : filtered.length === 0 ? (
        <div className="empty-state"><p>No fueling records found.</p></div>
      ) : (
        <>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Request #</th>
                  <th>Employee</th>
                  <th>Vehicle</th>
                  <th>Driver</th>
                  <th>Dates</th>
                  <th>Before</th>
                  <th>After</th>
                  <th>Liters</th>
                  <th>Price (PKR)</th>
                  <th>Receipt</th>
                  <th>Recorded</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td><strong>#{r.request_id}</strong></td>
                    <td>{r.employee_name} ({r.employee_code})</td>
                    <td>{r.vehicle_number || '-'}</td>
                    <td>{r.driver_name || '-'}</td>
                    <td>{r.duration_from} â†’ {r.duration_to}</td>
                    <td>{r.before_reading}</td>
                    <td>{r.after_reading}</td>
                    <td>{r.liters}</td>
                    <td>{Number(r.price_pkr).toLocaleString()}</td>
                    <td><ReceiptThumb url={r.receipt_url} /></td>
                    <td>{new Date(r.recorded_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan="7"><strong>Filter Totals</strong></td>
                  <td><strong>{filteredTotals.liters.toFixed(1)} L</strong></td>
                  <td colSpan="3"><strong>PKR {filteredTotals.pkr.toLocaleString()}</strong></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default FuelRecords;
