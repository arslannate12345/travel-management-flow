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

const Documents = () => {
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        const res = await travelAPI.getMyDocuments();
        setDocuments(res.data.documents || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDocuments();
  }, []);

  const handleDownload = async (id) => {
    setBusyId(id);
    try {
      await travelAPI.downloadPdf(id);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || 'Failed to download the document.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <div className="loading">Loading documents...</div>;

  return (
    <div className="page-container">
      <div className="section-header">
        <h1 className="page-title">Approved Travel Documents</h1>
        <span className="status-badge status-approved">Available after CM approval</span>
      </div>

      {documents.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">ðŸ“„</span>
          <p>No approved documents available yet.</p>
          <p style={{ fontSize: 13, color: '#4a5870' }}>
            Documents become available for download once the DC gives final approval.
          </p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ref. No.</th>
                <th>Employee</th>
                <th>Purpose</th>
                <th>Destination</th>
                <th>Duration</th>
                <th>Days</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => (
                <tr key={doc.request_id}>
                  <td>TR-{String(doc.request_id).padStart(5, '0')}</td>
                  <td>{doc.employee_name} ({doc.employee_code})</td>
                  <td>{doc.purpose}</td>
                  <td>{doc.place_site || '-'}</td>
                  <td>{doc.duration_from} â†’ {doc.duration_to}</td>
                  <td>{doc.days}</td>
                  <td><span className={`status-badge ${statusClass(doc.status)}`}>{doc.status}</span></td>
                  <td>
                    <div className="actions-cell">
                      <button
                        className="btn btn-sm btn-secondary"
                        onClick={() => handleDownload(doc.request_id)}
                        disabled={busyId === doc.request_id}
                      >
                        {busyId === doc.request_id ? 'Downloading...' : 'â¬‡ Download PDF'}
                      </button>
                      <Link to={`/travel/${doc.request_id}`} className="btn btn-sm btn-secondary">View</Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Documents;
