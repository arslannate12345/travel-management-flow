import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { travelAPI, configAPI } from '../api/Api';
import { useAuth } from '../context/AuthContext';
import ReceiptThumb from '../components/ReceiptThumb';

const statusClass = (status) => {
  const map = {
    DRAFT: 'status-draft',
    SUBMITTED: 'status-submitted',
    APPROVED_BY_TEAM_LEAD: 'status-approved',
    APPROVED_BY_MONITORING: 'status-approved',
    APPROVED_BY_CONSTRUCTION: 'status-approved',
    REJECTED: 'status-rejected',
    COMPLETED: 'status-completed',
  };
  return map[status] || 'status-default';
};

const roleLabel = (role) => {
  const map = {
    TEAM_LEAD: 'Team Lead',
    MONITORING_CONTROL: 'Monitoring & Control',
    CONSTRUCTION_MANAGER: 'Document Controller',
  };
  return map[role] || role.replace('_', ' ');
};

const RequestDetail = () => {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await travelAPI.getRequest(id);
        setRequest(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handlePrint = async () => {
    // Fetch the same formal server-generated PDF (with auth) and open it for printing.
    try {
      const res = await travelAPI.getPdfBlob(request.id);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      window.open(url, '_blank');
      setTimeout(() => window.URL.revokeObjectURL(url), 60000);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || 'Failed to open the document for printing.');
    }
  };

  const handleDownloadPdf = async () => {
    try {
      await travelAPI.downloadPdf(request.id);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || 'Failed to download the document.');
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!request) return <div className="empty-state"><p>Request not found.</p><Link to="/dashboard" className="btn btn-primary">Go to Dashboard</Link></div>;

  return (
    <div className="page-container">
      <div className="print-header">
        <img src="/nespak-logo.png" alt="NESPAK" className="print-logo" />
        <div className="print-header-text">
          <h2>Travel Approval Form</h2>
          <span>IEI Division, NESPAK</span>
        </div>
      </div>
      <div className="section-header">
        <h1 className="page-title">Travel Request #{request.id}</h1>
        <div className="actions-cell">
          <button className="btn btn-secondary" onClick={handlePrint}>🖨️ Print</button>
          <button className="btn btn-secondary" onClick={handleDownloadPdf}>📄 Download PDF</button>
          <Link to="/dashboard" className="btn btn-secondary">Back</Link>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-card">
          <h3>Employee Information</h3>
          <div className="detail-grid-fields">
            <div className="detail-field">
              <span className="field-label">Name</span>
              <span className="field-value">{request.employee_name}</span>
            </div>
            <div className="detail-field">
              <span className="field-label">Designation</span>
              <span className="field-value">{request.employee?.designation || '-'}</span>
            </div>
            <div className="detail-field">
              <span className="field-label">Grade</span>
              <span className="field-value">{request.employee?.grade || '-'}</span>
            </div>
            <div className="detail-field">
              <span className="field-label">Employee Code</span>
              <span className="field-value">{request.employee_code}</span>
            </div>
            <div className="detail-field">
              <span className="field-label">Company</span>
              <span className="field-value">{request.employee?.company_name || '-'}</span>
            </div>
            <div className="detail-field">
              <span className="field-label">Section</span>
              <span className="field-value">{request.employee?.section || '-'}</span>
            </div>
          </div>
        </div>

        <div className="detail-card">
          <h3>Travel Details</h3>
          <div className="detail-grid-fields">
            <div className="detail-field full-width">
              <span className="field-label">Purpose</span>
              <span className="field-value">{request.purpose}</span>
            </div>
            <div className="detail-field">
              <span className="field-label">Place/Site</span>
              <span className="field-value">{request.within_city ? '🏙️ Within City' : (request.place_site_name || '-')}</span>
            </div>
            {request.within_city && (
              <>
                <div className="detail-field">
                  <span className="field-label">Time From</span>
                  <span className="field-value">{request.time_from || '-'}</span>
                </div>
                <div className="detail-field">
                  <span className="field-label">Time To</span>
                  <span className="field-value">{request.time_to || '-'}</span>
                </div>
              </>
            )}
            <div className="detail-field">
              <span className="field-label">Duration From</span>
              <span className="field-value">{request.duration_from}</span>
            </div>
            <div className="detail-field">
              <span className="field-label">Duration To</span>
              <span className="field-value">{request.duration_to}</span>
            </div>
            <div className="detail-field">
              <span className="field-label">Days</span>
              <span className="field-value">{request.days}</span>
            </div>
            <div className="detail-field">
              <span className="field-label">Mode of Travel</span>
              <span className="field-value">{request.mode_of_travel_name || '-'}</span>
            </div>
            <div className="detail-field">
              <span className="field-label">Accommodation</span>
              <span className="field-value">{request.accommodation_name || 'N/A'}</span>
            </div>
            {request.remarks && (
              <div className="detail-field full-width">
                <span className="field-label">Remarks</span>
                <span className="field-value">{request.remarks}</span>
              </div>
            )}
            {request.chargeable_job_number && (
              <div className="detail-field full-width">
                <span className="field-label">Chargeable Job Number</span>
                <span className="field-value">{request.chargeable_job_number}</span>
              </div>
            )}
          </div>
        </div>

        {request.vehicle_assignment && (
          <div className="detail-card">
            <h3>Vehicle Assignment</h3>
            <div className="detail-grid-fields">
              <div className="detail-field">
                <span className="field-label">Vehicle Number</span>
                <span className="field-value">{request.vehicle_assignment.vehicle_number}</span>
              </div>
              <div className="detail-field">
                <span className="field-label">Vehicle Type</span>
                <span className="field-value">{request.vehicle_assignment.vehicle_type || '-'}</span>
              </div>
              <div className="detail-field">
                <span className="field-label">Driver Name</span>
                <span className="field-value">{request.vehicle_assignment.driver_name}</span>
              </div>
              <div className="detail-field">
                <span className="field-label">Driver Contact</span>
                <span className="field-value">{request.vehicle_assignment.driver_contact || '-'}</span>
              </div>
              <div className="detail-field">
                <span className="field-label">Assigned By</span>
                <span className="field-value">{request.vehicle_assignment.assigned_by_name || '-'}</span>
              </div>
            </div>
          </div>
        )}

        {request.trip_log && (
          <div className="detail-card">
            <h3>🚗 Trip & Fueling Record</h3>
            <div className="detail-grid-fields">
              <div className="detail-field">
                <span className="field-label">Start Reading</span>
                <span className="field-value">
                  {request.trip_log.start_reading || '-'}
                  {request.trip_log.start_reading_picture && (
                    <> — <a href={request.trip_log.start_reading_picture} target="_blank" rel="noreferrer">📷 Picture</a></>
                  )}
                </span>
              </div>
              <div className="detail-field">
                <span className="field-label">Started At</span>
                <span className="field-value">{request.trip_log.started_at ? new Date(request.trip_log.started_at).toLocaleString() : '-'}</span>
              </div>
              <div className="detail-field">
                <span className="field-label">End Reading</span>
                <span className="field-value">
                  {request.trip_log.end_reading || '-'}
                  {request.trip_log.end_reading_picture && (
                    <> — <a href={request.trip_log.end_reading_picture} target="_blank" rel="noreferrer">📷 Picture</a></>
                  )}
                </span>
              </div>
              <div className="detail-field">
                <span className="field-label">Ended At</span>
                <span className="field-value">{request.trip_log.ended_at ? new Date(request.trip_log.ended_at).toLocaleString() : '-'}</span>
              </div>
            </div>
            {request.trip_log.fuelings?.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <h4 style={{ marginBottom: 8 }}>⛽ Fueling Records</h4>
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr><th>Before</th><th>After</th><th>Liters</th><th>Price (PKR)</th><th>Receipt</th></tr>
                    </thead>
                    <tbody>
                      {request.trip_log.fuelings.map((f, i) => (
                        <tr key={i}>
                          <td>{f.before_reading}</td>
                          <td>{f.after_reading}</td>
                          <td>{f.liters}</td>
                          <td>{f.price_pkr}</td>
                          <td><ReceiptThumb url={f.receipt} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="detail-card full-width">
          <h3>Approval Status</h3>
          <div className="approval-timeline">
            {request.approvals?.map((approval, i) => (
              <div key={i} className={`timeline-item ${approval.status === 'APPROVED' ? 'approved' : approval.status === 'REJECTED' ? 'rejected' : 'pending'}`}>
                <div className="timeline-dot"></div>
                <div className="timeline-content">
                  <span className="timeline-role">{roleLabel(approval.role)}</span>
                  <span className={`timeline-status status-badge ${approval.status === 'APPROVED' ? 'status-approved' : approval.status === 'REJECTED' ? 'status-rejected' : 'status-pending'}`}>
                    {approval.status}
                  </span>
                  {approval.comments && <p className="timeline-comments">"{approval.comments}"</p>}
                  {approval.approver && <span className="timeline-approver">by {approval.approver.full_name}</span>}
                </div>
              </div>
            ))}
          </div>
          <div className="status-summary">
            <span className={`status-badge ${statusClass(request.status)}`}>{request.status}</span>
            {request.rejection_reason && (
              <div className="rejection-info">
                <strong>Rejection Reason:</strong> {request.rejection_reason}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RequestDetail;
