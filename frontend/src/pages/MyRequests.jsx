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

const MyRequests = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const res = await travelAPI.getRequests();
        setRequests(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, []);

  const filtered = requests.filter((req) => {
    if (!filter) return true;
    return req.status.toLowerCase().includes(filter.toLowerCase());
  });

  const canSubmit = (req) => req.status === 'DRAFT' && req.employee.id === user.id;

  return (
    <div className="page-container">
      <div className="section-header">
        <h1 className="page-title">My Travel Requests</h1>
        <Link to="/travel/new" className="btn btn-primary">+ New Request</Link>
      </div>

      <div className="filters-bar">
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="filter-select">
          <option value="">All Status</option>
          <option value="DRAFT">Draft</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="APPROVED_BY_TEAM_LEAD">Approved by TL</option>
          <option value="APPROVED_BY_MONITORING">Approved by M&C</option>
          <option value="APPROVED_BY_CONSTRUCTION">Approved by CM</option>
          <option value="COMPLETED">Completed</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {loading ? (
        <div className="loading">Loading requests...</div>
      ) : filtered.length > 0 ? (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Purpose</th>
                <th>Destination</th>
                <th>Duration</th>
                <th>Days</th>
                <th>Mode</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((req) => (
                <tr key={req.id}>
                  <td>#{req.id}</td>
                  <td>{req.purpose}</td>
                  <td>{req.place_site_name || '-'}</td>
                  <td>{req.duration_from} → {req.duration_to}</td>
                  <td>{req.days}</td>
                  <td>{req.mode_of_travel_name || '-'}</td>
                  <td><span className={`status-badge ${statusClass(req.status)}`}>{req.status}</span></td>
                  <td>
                    <div className="actions-cell">
                      <Link to={`/travel/${req.id}`} className="btn btn-sm btn-secondary">View</Link>
                      {canSubmit(req) && (
                        <Link to={`/travel/${req.id}/edit`} className="btn btn-sm btn-secondary">Edit</Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state">
          <p>No travel requests found.</p>
          <Link to="/travel/new" className="btn btn-primary">Create New Request</Link>
        </div>
      )}
    </div>
  );
};

export default MyRequests;
