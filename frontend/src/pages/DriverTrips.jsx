import React, { useState, useEffect } from 'react';
import { travelAPI } from '../api/Api';
import ReceiptThumb from '../components/ReceiptThumb';

const DriverTrips = () => {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // {type, trip}
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');

  const loadTrips = async () => {
    try {
      const res = await travelAPI.getDriverTrips();
      setTrips(res.data.trips || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadTrips(); }, []);

  const openStart = (t) => { setModal({ type: 'start', trip: t }); setForm({}); setError(''); };
  const openEnd = (t) => { setModal({ type: 'end', trip: t }); setForm({}); setError(''); };
  const openFuel = (t) => { setModal({ type: 'fuel', trip: t }); setForm({}); setError(''); };
  const openMaint = (t) => { setModal({ type: 'maintenance', trip: t }); setForm({}); setError(''); };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      if (modal.type === 'start') {
        if (!form.start_reading || !form.reading_picture) {
          setError('Odometer reading and picture are required.');
          setBusy(false);
          return;
        }
        fd.append('start_reading', form.start_reading);
        fd.append('reading_picture', form.reading_picture);
        await travelAPI.startTrip(modal.trip.request_id, fd);
        setMessage({ type: 'start', text: 'Trip started! Your odometer reading picture has been saved to the record.' });
      } else if (modal.type === 'end') {
        if (!form.end_reading || !form.reading_picture) {
          setError('End odometer reading and picture are required.');
          setBusy(false);
          return;
        }
        fd.append('end_reading', form.end_reading);
        fd.append('reading_picture', form.reading_picture);
        await travelAPI.endTrip(modal.trip.request_id, fd);
        setMessage({ type: 'end', text: 'Trip ended successfully! The closing odometer reading and picture have been saved to the record.' });
      } else if (modal.type === 'fuel') {
        if (!form.before_reading || !form.after_reading || !form.liters || !form.price_pkr || !form.receipt) {
          setError('All fields including the fuel receipt are required.');
          setBusy(false);
          return;
        }
        fd.append('before_reading', form.before_reading);
        fd.append('after_reading', form.after_reading);
        fd.append('liters', form.liters);
        fd.append('price_pkr', form.price_pkr);
        fd.append('receipt', form.receipt);
        await travelAPI.addFueling(modal.trip.request_id, fd);
        setMessage({ type: 'fuel', text: 'Fueling recorded! The receipt has been stored for Finance.' });
      } else if (modal.type === 'maintenance') {
        if (!form.maintenance_type || !form.current_reading || !form.odometer_picture || !form.bill) {
          setError('Maintenance Type, Current Reading, ODO Meter picture and Maintenance Bill are all required.');
          setBusy(false);
          return;
        }
        fd.append('maintenance_type', form.maintenance_type);
        fd.append('current_reading', form.current_reading);
        fd.append('odometer_picture', form.odometer_picture);
        fd.append('bill', form.bill);
        await travelAPI.addMaintenance(modal.trip.request_id, fd);
        setMessage({ type: 'maintenance', text: 'Maintenance recorded! The bill and ODO Meter picture have been stored.' });
      }
      setModal(null);
      await loadTrips();
    } catch (err) {
      setError(err.response?.data?.error || Object.values(err.response?.data || {})[0] || 'Failed to submit');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-container">
      {message && (
        <div className="modal-overlay">
          <div className="modal-card">
            <span className="modal-icon">✅</span>
            <h3>Success!</h3>
            <p>{message.text}</p>
            <button className="btn btn-primary" onClick={() => setMessage(null)}>Close</button>
          </div>
        </div>
      )}
      <h1 className="page-title">🚗 Driver — My Trips</h1>
      <p style={{ color: '#64748b', marginBottom: 16 }}>
        Trips assigned to you as the driver. Start and end the trip with odometer reading pictures,
        record fuel fill-ups with receipts, and log maintenance here.
      </p>

      {loading ? <div className="loading">Loading...</div> : trips.length === 0 ? (
        <div className="empty-state">
          <p>No trips assigned to you yet. Once the Vehicle Section assigns you as a driver, it will appear here.</p>
        </div>
      ) : (
        trips.map((t) => (
          <div key={t.request_id} className="detail-card" style={{ marginBottom: 16 }}>
            <div className="section-header">
              <h3>Request #{t.request_id} — {t.place_site || 'Trip'}</h3>
              <div className="actions-cell">
                {!t.trip_started && (
                  <button className="btn btn-primary" onClick={() => openStart(t)}>▶️ Start Trip</button>
                )}
                {t.trip_started && !t.trip_ended && (
                  <button className="btn btn-primary" onClick={() => openFuel(t)}>⛽ Fueling</button>
                )}
                {t.trip_started && !t.trip_ended && (
                  <button className="btn btn-secondary" onClick={() => openMaint(t)}>🔧 Maintenance</button>
                )}
                {t.trip_started && !t.trip_ended && (
                  <button className="btn btn-secondary" onClick={() => openEnd(t)}>🏁 End Trip</button>
                )}
              </div>
            </div>
            <div className="detail-grid-fields">
              <div className="detail-field"><span className="field-label">Purpose</span><span className="field-value">{t.purpose}</span></div>
              <div className="detail-field"><span className="field-label">Vehicle</span><span className="field-value">{t.vehicle_number}</span></div>
              <div className="detail-field"><span className="field-label">Travelling Employee</span><span className="field-value">{t.employee_name}</span></div>
              <div className="detail-field">
                <span className="field-label">Trip Status</span>
                <span className="field-value">
                  {t.trip_ended ? '✅ Ended' : t.trip_started ? '🟢 In Progress' : '⚪ Not Started'}
                </span>
              </div>
              <div className="detail-field">
                <span className="field-label">Employee Verification</span>
                <span className="field-value">
                  {t.readings_verified ? '✅ Verified by employee' : '⏳ Awaiting employee verification'}
                </span>
              </div>
            </div>

            {(t.trip_started || t.trip_ended) && (
              <div className="readings-row" style={{ display: 'flex', gap: 16, marginTop: 14, flexWrap: 'wrap' }}>
                {t.trip_started && (
                  <div className="reading-box" style={{ flex: '1 1 220px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 12 }}>
                    <div style={{ fontWeight: 700, marginBottom: 6 }}>▶️ Start Reading</div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: '#1d4ed8' }}>{t.start_reading} km</div>
                    <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>
                      {t.started_at ? new Date(t.started_at).toLocaleString() : ''}
                    </div>
                    <img
                      src={t.start_reading_picture}
                      alt="Start odometer"
                      style={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 8, border: '1px solid #e2e8f0', cursor: 'pointer' }}
                      onClick={() => window.open(t.start_reading_picture, '_blank')}
                    />
                  </div>
                )}
                {t.trip_ended && (
                  <div className="reading-box" style={{ flex: '1 1 220px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 12 }}>
                    <div style={{ fontWeight: 700, marginBottom: 6 }}>🏁 End Reading</div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: '#059669' }}>
                      {t.end_reading} km
                      {t.start_reading && (
                        <span style={{ fontSize: 13, fontWeight: 600, color: '#64748b', marginLeft: 8 }}>
                          (+{Math.max(0, t.end_reading - t.start_reading)} km travelled)
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>
                      {t.ended_at ? new Date(t.ended_at).toLocaleString() : ''}
                    </div>
                    <img
                      src={t.end_reading_picture}
                      alt="End odometer"
                      style={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 8, border: '1px solid #e2e8f0', cursor: 'pointer' }}
                      onClick={() => window.open(t.end_reading_picture, '_blank')}
                    />
                  </div>
                )}
              </div>
            )}
            {t.maintenances?.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <h4 style={{ marginBottom: 8 }}>🔧 Maintenance Records</h4>
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr><th>Maintenance Type</th><th>Current Reading</th><th>ODO Meter Picture</th><th>Bill</th><th>Recorded</th><th>Verified</th></tr>
                    </thead>
                    <tbody>
                      {t.maintenances.map((m, i) => (
                        <tr key={i}>
                          <td>{m.maintenance_type}</td>
                          <td>{m.current_reading} km</td>
                          <td><ReceiptThumb url={m.odometer_picture} /></td>
                          <td><ReceiptThumb url={m.bill} /></td>
                          <td>{new Date(m.recorded_at).toLocaleString()}</td>
                          <td>{m.verified ? `✅ ${m.verified_by_name || ''}` : '⏳'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {t.fuelings?.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <h4 style={{ marginBottom: 8 }}>⛽ Fueling Records</h4>
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr><th>Before Reading</th><th>After Reading</th><th>Liters</th><th>Price (PKR)</th><th>Receipt</th><th>Verified</th></tr>
                    </thead>
                    <tbody>
                      {t.fuelings.map((f, i) => (
                        <tr key={i}>
                          <td>{f.before_reading}</td>
                          <td>{f.after_reading}</td>
                          <td>{f.liters}</td>
                          <td>{f.price_pkr}</td>
                          <td><ReceiptThumb url={f.receipt} /></td>
                          <td>{f.verified ? `✅ ${f.verified_by_name || ''}` : '⏳'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ))
      )}

      {modal && (
        <div className="modal-overlay">
          <div className="modal-card" style={{ textAlign: 'left', maxWidth: 480, width: '100%' }}>
            <h3>
              {modal.type === 'start' ? `▶️ Start Trip — Request #${modal.trip.request_id}`
                : modal.type === 'end' ? `🏁 End Trip — Request #${modal.trip.request_id}`
                  : modal.type === 'maintenance' ? `🔧 Maintenance — Request #${modal.trip.request_id}`
                    : `⛽ Fueling — Request #${modal.trip.request_id}`}
            </h3>
            <form onSubmit={submit}>
              {(modal.type === 'start' || modal.type === 'end') && (
                <>
                  {modal.type === 'start' && (
                    <div className="form-group">
                      <label>Odometer Reading (km) *</label>
                      <input type="text" value={form.start_reading || ''} placeholder="e.g. 45230"
                        onChange={(e) => setForm({ ...form, start_reading: e.target.value })} />
                    </div>
                  )}
                  {modal.type === 'end' && (
                    <div className="form-group">
                      <label>Odometer Reading at End (km) *</label>
                      <input type="text" value={form.end_reading || ''} placeholder="e.g. 45890"
                        onChange={(e) => setForm({ ...form, end_reading: e.target.value })} />
                      <small style={{ color: '#64748b' }}>
                        Should be equal to or greater than the start reading
                        {modal.trip.start_reading ? ` (${modal.trip.start_reading})` : ''}.
                      </small>
                    </div>
                  )}
                  <div className="form-group">
                    <label>📸 Reading Picture *</label>
                    <input type="file" accept="image/*" capture="environment"
                      onChange={(e) => setForm({ ...form, reading_picture: e.target.files[0] })} />
                    <small style={{ color: '#64748b' }}>
                      {modal.type === 'start'
                        ? "Take/upload a clear photo of the vehicle's odometer."
                        : "Take/upload a clear photo of the odometer at trip end."}
                    </small>
                  </div>
                </>
              )}
              {modal.type === 'maintenance' && (
                <>
                  <div className="form-group">
                    <label>Maintenance Type *</label>
                    <select value={form.maintenance_type || ''}
                      onChange={(e) => setForm({ ...form, maintenance_type: e.target.value })} required>
                      <option value="">Select maintenance type</option>
                      <option value="Oil">Oil</option>
                      <option value="Oil Filter">Oil Filter</option>
                      <option value="Air Filter">Air Filter</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Current Reading (km) *</label>
                    <input type="text" value={form.current_reading || ''} placeholder="e.g. 45230"
                      onChange={(e) => setForm({ ...form, current_reading: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>📸 ODO Meter Picture *</label>
                    <input type="file" accept="image/*" capture="environment"
                      onChange={(e) => setForm({ ...form, odometer_picture: e.target.files[0] })} />
                    <small style={{ color: '#64748b' }}>
                      Take/upload a clear photo of the vehicle's odometer.
                    </small>
                  </div>
                  <div className="form-group">
                    <label>🧾 Maintenance Bill *</label>
                    <input type="file" accept="image/*,application/pdf"
                      onChange={(e) => setForm({ ...form, bill: e.target.files[0] })} />
                    <small style={{ color: '#64748b' }}>
                      Bill of maintenance is mandatory when maintenance is selected.
                    </small>
                  </div>
                </>
              )}
              {modal.type === 'fuel' && (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Before Reading *</label>
                      <input type="text" value={form.before_reading || ''}
                        onChange={(e) => setForm({ ...form, before_reading: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>After Reading *</label>
                      <input type="text" value={form.after_reading || ''}
                        onChange={(e) => setForm({ ...form, after_reading: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>No. of Liters *</label>
                      <input type="number" step="0.01" min="0.01" value={form.liters || ''}
                        onChange={(e) => setForm({ ...form, liters: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Price (PKR) *</label>
                      <input type="number" step="0.01" min="0.01" value={form.price_pkr || ''}
                        onChange={(e) => setForm({ ...form, price_pkr: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>🧾 Fuel Receipt *</label>
                    <input type="file" accept="image/*,application/pdf"
                      onChange={(e) => setForm({ ...form, receipt: e.target.files[0] })} />
                  </div>
                </>
              )}
              {error && <div className="alert alert-error">{error}</div>}
              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Saving...' : 'Submit'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DriverTrips;
