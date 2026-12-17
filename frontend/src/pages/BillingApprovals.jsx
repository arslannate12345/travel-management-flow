import React, { useState, useEffect } from 'react';
import { travelAPI } from '../api/Api';
import { useAuth } from '../context/AuthContext';

const BILLING_STATUS_LABELS = {
  PENDING_MC: 'Pending Monitoring & Control',
  PENDING_GM: 'Pending GM',
  APPROVED: 'Approved — Sent to Finance',
  REJECTED: 'Rejected',
};

const BillingApprovals = () => {
  const { user, isMonitoring, isGM, isFinance, isAdmin } = useAuth();
  const [billings, setBillings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [comments, setComments] = useState({});
  const [toast, setToast] = useState(null);

  const roleTitle = isFinance
    ? 'Billing Records (Approved)'
    : isGM ? 'Monthly Billing — GM Approval' : 'Monthly Billing — Monitoring & Control Approval';

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const fetchBillings = async () => {
    try {
      const res = await travelAPI.getPendingBillings();
      setBillings(res.data.billings || []);
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to load billing records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBillings(); }, []);

  const canAct = (b) =>
    (isMonitoring && b.status === 'PENDING_MC') ||
    (isGM && b.status === 'PENDING_GM') ||
    (isAdmin && (b.status === 'PENDING_MC' || b.status === 'PENDING_GM'));

  const handleAction = async (id, action) => {
    setBusyId(id);
    try {
      const res = await travelAPI.approveMonthlyBilling(id, { action, comments: comments[id] || '' });
      showToast('success', res.data?.message || 'Done.');
      fetchBillings();
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <div className="loading">Loading billing records...</div>;

  return (
    <div className="page-container">
      {toast && (
        <div className={`toast toast-${toast.type}`} role="alert">
          <span className="toast-icon">{toast.type === 'success' ? '✅' : '⚠️'}</span>
          <span>{toast.text}</span>
          <button className="toast-close" onClick={() => setToast(null)}>&times;</button>
        </div>
      )}
      <h1 className="page-title">{roleTitle}</h1>
      {billings.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">💰</span>
          <p>No billing records to show.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Vehicle</th><th>Month</th><th>Contract (PKR)</th><th>Days</th>
                <th>Total (PKR)</th><th>Documents</th><th>Status</th>
                {(!isFinance || isAdmin) && <th>Comments</th>}
                {(!isFinance || isAdmin) && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {billings.map((b) => (
                <tr key={b.id}>
                  <td>
                    <strong>{b.vehicle_reg_number}</strong>
                    <br /><small>{b.vehicle_display_name}</small>
                  </td>
                  <td>{b.period_month?.slice(0, 7)}</td>
                  <td>{Number(b.contract_amount).toLocaleString()}</td>
                  <td>{b.number_of_days}</td>
                  <td style={{ fontWeight: 600 }}>{Number(b.total_amount).toLocaleString()}</td>
                  <td>
                    {['invoice', 'cpac_approval', 'registration_copy', 'agreement_copy'].map((f) =>
                      b[f] ? (
                        <a key={f} href={b[f]} target="_blank" rel="noreferrer" style={{ marginRight: 8 }}>
                          {f === 'invoice' ? 'Invoice' : f === 'cpac_approval' ? 'CPAC' :
                            f === 'registration_copy' ? 'Registration' : 'Agreement'}
                        </a>
                      ) : null
                    )}
                  </td>
                  <td>
                    <span className={`status-badge ${b.status === 'APPROVED' ? 'status-approved' : b.status === 'REJECTED' ? 'status-rejected' : 'status-pending'}`}>
                      {BILLING_STATUS_LABELS[b.status] || b.status}
                    </span>
                    {b.mc_comments && <><br /><small>M&C: {b.mc_comments}</small></>}
                    {b.gm_comments && <><br /><small>GM: {b.gm_comments}</small></>}
                  </td>
                  {(!isFinance || isAdmin) && (
                    <td>
                      {canAct(b) ? (
                        <input value={comments[b.id] || ''} placeholder="Comments (optional)"
                          onChange={(e) => setComments((p) => ({ ...p, [b.id]: e.target.value }))} />
                      ) : '-'}
                    </td>
                  )}
                  {(!isFinance || isAdmin) && (
                    <td>
                      {canAct(b) ? (
                        <div className="action-buttons">
                          <button className="btn btn-sm btn-primary" disabled={busyId === b.id}
                            onClick={() => handleAction(b.id, 'approve')}>
                            {b.status === 'PENDING_MC' ? '✅ Approve (→ GM)' : '✅ Approve (→ Finance)'}
                          </button>
                          <button className="btn btn-sm btn-danger" disabled={busyId === b.id}
                            onClick={() => handleAction(b.id, 'reject')}>✖ Reject</button>
                        </div>
                      ) : '-'}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default BillingApprovals;
