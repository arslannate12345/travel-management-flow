import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { travelAPI } from '../api/Api';

const field = (label, value) => (
  <div className="detail-field">
    <span className="field-label">{label}</span>
    <span className="field-value">{value || '-'}</span>
  </div>
);

const VehicleScan = () => {
  const { qrUid } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    travelAPI.scanVehicle(qrUid)
      .then((res) => setData(res.data))
      .catch(() => setError('Invalid or unknown vehicle QR code.'))
      .finally(() => setLoading(false));
  }, [qrUid]);

  if (loading) return <div className="loading">Reading vehicle QR code...</div>;
  if (error) return <div className="page-container"><div className="empty-state"><span className="empty-icon">❌</span><p>{error}</p></div></div>;

  const v = data.vehicle;
  return (
    <div className="page-container">
      <div className="detail-card">
        <div className="section-header">
          <h3>🚗 Vehicle Record — Scanned via QR Code</h3>
          <span className="status-badge status-approved">{v.available ? 'Available' : 'Assigned'}</span>
        </div>
        <img src={v.qr_code} alt="Vehicle QR" style={{ width: 140, borderRadius: 8, border: '1px solid #e2e8f0', margin: '12px auto', display: 'block' }} />

        {/* Basic vehicle details — shown prominently right after scanning */}
        <div className="basic-vehicle-details" style={{
          background: 'linear-gradient(135deg, #26323e 0%, #7a1f2b 130%)',
          borderRadius: 14, padding: '20px 24px', margin: '16px 0', color: 'white',
          display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'space-between'
        }}>
          <div style={{ flex: '1 1 180px', textAlign: 'center' }}>
            <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>Registration No.</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{v.cpac_registration_number}</div>
          </div>
          <div style={{ flex: '1 1 140px', textAlign: 'center', borderLeft: '1px solid rgba(255,255,255,0.2)' }}>
            <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>Year</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{v.cpac_model_year}</div>
          </div>
          <div style={{ flex: '1 1 160px', textAlign: 'center', borderLeft: '1px solid rgba(255,255,255,0.2)' }}>
            <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>Car Make</div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{v.cpac_make}</div>
          </div>
          <div style={{ flex: '1 1 140px', textAlign: 'center', borderLeft: '1px solid rgba(255,255,255,0.2)' }}>
            <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>Model</div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{v.cpac_model_year}</div>
          </div>
        </div>

        <div className="detail-grid-fields">
          {field('CPAC Make', v.cpac_make)}
          {field('Actual Make', v.actual_make)}
          {field('CPAC Model', v.cpac_model_year)}
          {field('Actual Model', v.actual_model_year)}
          {field('CPAC Registration Number', v.cpac_registration_number)}
          {field('Actual Registration Number', v.actual_registration_number)}
          {field('Assigned To', v.assigned_to)}
          {field("Driver's Name", v.driver_name)}
          {field("Driver's License", v.driver_license_number)}
          {field("Driver's CNIC", v.driver_cnic)}
          {field("Driver's Mobile", v.driver_mobile)}
          {field("Renter's Name", v.renter_name)}
          {field("Renter's CNIC", v.renter_cnic)}
          {field("Renter's Mobile", v.renter_mobile)}
          {field("Renter's NTN", v.renter_ntn)}
          {field('Contract Amount (PKR)', v.contract_amount ? Number(v.contract_amount).toLocaleString() : '')}
        </div>
        <div className="detail-grid-fields" style={{ marginTop: 12 }}>
          {field('Registration Copy', v.registration_copy && <a href={v.registration_copy} target="_blank" rel="noreferrer">View</a>)}
          {field('Rental Agreement', v.rental_agreement && <a href={v.rental_agreement} target="_blank" rel="noreferrer">View</a>)}
          {field('CPAC Approval', v.cpac_approval && <a href={v.cpac_approval} target="_blank" rel="noreferrer">View</a>)}
        </div>
        {data.recent_assignments?.length > 0 && (
          <>
            <h4 style={{ margin: '16px 0 8px' }}>Recent Assignments</h4>
            <div className="table-wrapper">
              <table className="data-table">
                <thead><tr><th>Request #</th><th>Driver</th><th>Assigned At</th></tr></thead>
                <tbody>
                  {data.recent_assignments.map((a, i) => (
                    <tr key={i}>
                      <td>#{a.request_id}</td>
                      <td>{a.driver_name}</td>
                      <td>{new Date(a.assigned_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default VehicleScan;
