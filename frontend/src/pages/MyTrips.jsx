import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { travelAPI } from '../api/Api';
import ReceiptThumb from '../components/ReceiptThumb';

const MyTrips = () => {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // {type: 'verify'|'verifyFuel'|'verifyMaint', trip, item}
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');

  const loadTrips = async () => {
    try {
      const res = await travelAPI.getMyTrips();
      setTrips(res.data.trips || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadTrips(); }, []);

  const openVerifyTrip = (t) => { setModal({ type: 'verifyTrip', trip: t }); setRemarks(''); setError(''); };
  const openVerifyFuel = (t, f) => { setModal({ type: 'verifyFuel', trip: t, item: f }); setError(''); };
  const openVerifyMaint = (t, m) => { setModal({ type: 'verifyMaint', trip: t, item: m }); setError(''); };

  const close = () => setModal(null);

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      if (modal.type === 'verifyTrip') {
        await travelAPI.verifyTrip(modal.trip.request_id, { remarks });
        setMessage({ text: 'Trip readings verified. All start/end readings have been confirmed by you.' });
      } else if (modal.type === 'verifyFuel') {
        await travelAPI.verifyFueling(modal.item.id);
        setMessage({ text: 'Fueling record verified successfully.' });
      } else if (modal.type === 'verifyMaint') {
        await travelAPI.verifyMaintenance(modal.item.id);
        setMessage({ text: 'Maintenance record verified successfully.' });
      }
      setModal(null);
      await loadTrips();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to verify');
    } finally {
      setBusy(false);
    }
  };

  const title = modal?.trip ? `Request #${modal.trip.request_id}` : '';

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
      <h1 className="page-title">🚗 My Trips</h1>
      <p style={{ color: '#64748b', marginBottom: 16 }}>
        Trips with an assigned vehicle. The driver records the trip readings, fueling and maintenance
        from their login — you review the details here and verify them.
      </p>

      {loading ? <div className="loading">Loading...</div> : trips.length === 0 ? (
        <div className="empty-state">
          <p>No vehicle-assigned trips yet. Once your request is approved and a vehicle is assigned, it will appear here.</p>
          <Link to="/travel/my" className="btn btn-primary">My Requests</Link>
        </div>
      ) : (
        trips.map((t) => (
          <div key={t.request_id} className="detail-card" style={{ marginBottom: 16 }}>
            <div className="section-header">
              <h3>Request #{t.request_id} — {t.place_site || 'Trip'}</h3>
              <div className="actions-cell">
                {t.trip_started && !t.readings_verified && (
                  <button className="btn btn-primary" onClick={() => openVerifyTrip(t)}>✅ Verify Trip Readings</button>
                )}
              </div>
            </div>
            <div className="detail-grid-fields">
              <div className="detail-field"><span className="field-label">Purpose</span><span className="field-value">{t.purpose}</span></div>
              <div className="detail-field"><span className="field-label">Vehicle</span><span className="field-value">{t.vehicle_number}</span></div>
              <div className="detail-field"><span className="field-label">Driver</span><span className="field-value">{t.driver_name}</span></div>
              <div className="detail-field">
                <span className="field-label">Trip Status</span>
                <span className="field-value">
                  {t.trip_ended ? '✅ Ended' : t.trip_started ? '🟢 In Progress' : '⚪ Not Started'}
                </span>
              </div>
              <div className="detail-field">
                <span className="field-label">Readings Verification</span>
                <span className="field-value">
                  {t.readings_verified
                    ? `✅ Verified${t.readings_verified_at ? ` on ${new Date(t.readings_verified_at).toLocaleString()}` : ''}`
                    : '⏳ Awaiting your verification'}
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
                      <tr><th>Maintenance Type</th><th>Current Reading</th><th>ODO Meter Picture</th><th>Bill</th><th>Recorded</th><th>Verification</th></tr>
                    </thead>
                    <tbody>
                      {t.maintenances.map((m, i) => (
                        <tr key={i}>
                          <td>{m.maintenance_type}</td>
                          <td>{m.current_reading} km</td>
                          <td><ReceiptThumb url={m.odometer_picture} /></td>
                          <td><ReceiptThumb url={m.bill} /></td>
                          <td>{new Date(m.recorded_at).toLocaleString()}</td>
                          <td>
                            {m.verified ? (
                              <span>✅ {m.verified_by_name || 'Verified'}</span>
                            ) : (
                              <button className="btn btn-sm btn-primary" onClick={() => openVerifyMaint(t, m)}>✅ Verify</button>
                            )}
                          </td>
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
                      <tr><th>Before Reading</th><th>After Reading</th><th>Liters</th><th>Price (PKR)</th><th>Receipt</th><th>Verification</th></tr>
                    </thead>
                    <tbody>
                      {t.fuelings.map((f, i) => (
                        <tr key={i}>
                          <td>{f.before_reading}</td>
                          <td>{f.after_reading}</td>
                          <td>{f.liters}</td>
                          <td>{f.price_pkr}</td>
                          <td><ReceiptThumb url={f.receipt} /></td>
                          <td>
                            {f.verified ? (
                              <span>✅ {f.verified_by_name || 'Verified'}</span>
                            ) : (
                              <button className="btn btn-sm btn-primary" onClick={() => openVerifyFuel(t, f)}>✅ Verify</button>
                            )}
                          </td>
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
          <div className="modal-card" style={{ textAlign: 'left', maxWidth: 460, width: '100%' }}>
            <h3>
              {modal.type === 'verifyTrip' ? `✅ Verify Trip Readings — ${title}`
                : modal.type === 'verifyFuel' ? `⛽ Verify Fueling — ${title}`
                  : `🔧 Verify Maintenance — ${title}`}
            </h3>
            <p style={{ color: '#64748b' }}>
              {modal.type === 'verifyTrip'
                ? 'Please review the start and end odometer readings and their pictures before confirming.'
                : 'Please review the details and attached document before confirming.'}
            </p>
            {modal.type === 'verifyTrip' && (
              <div className="form-group">
                <label>Verification Remarks (optional)</label>
                <textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Readings match the odometer pictures." />
              </div>
            )}
            {error && <div className="alert alert-error">{error}</div>}
            <div className="form-actions">
              <button type="button" className="btn btn-primary" onClick={confirm} disabled={busy}>
                {busy ? 'Verifying...' : '✅ Confirm Verification'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={close}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyTrips;
