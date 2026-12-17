import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { travelAPI } from '../api/Api';
import { useAuth } from '../context/AuthContext';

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

const Approvals = () => {
  const { user } = useAuth();
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actioning, setActioning] = useState(null);
  const [comments, setComments] = useState({});
  const [jobNumbers, setJobNumbers] = useState({});
  const [toast, setToast] = useState(null); // { type: 'success'|'error', text }

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const fetchApprovals = async () => {
    try {
      const res = await travelAPI.getMyApprovals();
      setApprovals(res.data.approvals || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchApprovals(); }, []);

  const handleAction = async (approvalId, action) => {
    if (user?.role === 'MONITORING_CONTROL' && action === 'approve') {
      const cjn = (jobNumbers[approvalId] || '').trim();
      if (!cjn) {
        showToast('error', 'Chargeable Job Number is required for Monitoring & Control approval.');
        return;
      }
    }
    setActioning(approvalId);
    try {
      const res = await travelAPI.approveRequest(approvalId, {
        action,
        comments: comments[approvalId] || '',
        chargeable_job_number: (jobNumbers[approvalId] || '').trim() || undefined,
      });
      setApprovals((prev) => prev.filter((a) => a.approval_step_id !== approvalId));
      // Backend returns a proper chain-forwarding message (e.g. "forwarded to Monitoring & Control")
      showToast('success', res.data?.message || 'Action completed successfully.');
    } catch (err) {
      console.error(err);
      showToast('error', err.response?.data?.error || 'Failed to process the approval action.');
    } finally {
      setActioning(null);
    }
  };

  if (loading) return <div className="loading">Loading approvals...</div>;

  return (
    <div className="page-container">
      {toast && (
        <div className={`toast toast-${toast.type}`} role="alert">
          <span className="toast-icon">{toast.type === 'success' ? '✅' : '⚠️'}</span>
          <span>{toast.text}</span>
          <button className="toast-close" onClick={() => setToast(null)}>&times;</button>
        </div>
      )}
      <h1 className="page-title">Pending Approvals</h1>

      {approvals.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🎉</span>
          <p>No pending approvals.</p>
        </div>
      ) : (
        <div className="approvals-list">
          {approvals.map((item) => (
            <div key={item.approval_step_id} className="approval-card">
              <div className="approval-card-header">
                <h3>Travel Request #{item.request_id}</h3>
                <span className={`status-badge ${statusClass(item.status)}`}>{item.status}</span>
              </div>
              <div className="approval-card-body">
                <div className="approval-details">
                  <div className="detail-row">
                    <span className="detail-label">Employee:</span>
                    <span className="detail-value">{item.employee_name} ({item.employee_code})</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Purpose:</span>
                    <span className="detail-value">{item.purpose}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Destination:</span>
                    <span className="detail-value">{item.place_site}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Duration:</span>
                    <span className="detail-value">{item.duration_from} → {item.duration_to} ({item.days} days)</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Mode:</span>
                    <span className="detail-value">{item.mode_of_travel}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Accommodation:</span>
                    <span className="detail-value">{item.accommodation}</span>
                  </div>
                  {item.remarks && (
                    <div className="detail-row">
                      <span className="detail-label">Remarks:</span>
                      <span className="detail-value">{item.remarks}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="approval-card-footer">
                {user?.role === 'MONITORING_CONTROL' && (
                  <div className="form-group" style={{ marginBottom: 8 }}>
                    <label>Chargeable Job Number <span style={{ color: '#C0392B' }}>*</span></label>
                    <input
                      className="comment-input"
                      placeholder="e.g. IEI-2025-0456 / A-12-345"
                      value={jobNumbers[item.approval_step_id] || ''}
                      onChange={(e) => setJobNumbers((prev) => ({ ...prev, [item.approval_step_id]: e.target.value }))}
                    />
                  </div>
                )}
                <textarea
                  className="comment-input"
                  placeholder="Add comments (optional)..."
                  value={comments[item.approval_step_id] || ''}
                  onChange={(e) => setComments((prev) => ({ ...prev, [item.approval_step_id]: e.target.value }))}
                  rows="2"
                />
                <div className="action-buttons">
                  <button
                    className="btn btn-success"
                    onClick={() => handleAction(item.approval_step_id, 'approve')}
                    disabled={actioning === item.approval_step_id}
                  >
                    {actioning === item.approval_step_id ? 'Processing...' : 'Approve'}
                  </button>
                  <button
                    className="btn btn-danger"
                    onClick={() => handleAction(item.approval_step_id, 'reject')}
                    disabled={actioning === item.approval_step_id}
                  >
                    {actioning === item.approval_step_id ? 'Processing...' : 'Reject'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Approvals;
