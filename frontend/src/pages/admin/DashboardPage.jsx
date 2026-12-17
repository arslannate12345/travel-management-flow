import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { roleLabels } from '../../App';

const AdminDashboardPage = () => {
  const { user } = useAuth();

  return (
    <div className="page-container">
      <h1 className="page-title">Admin Dashboard</h1>
      <p className="admin-welcome">Welcome, Admin <strong>{user?.full_name}</strong></p>
      <div className="quick-actions">
        <h2>Administration</h2>
        <div className="action-grid">
          <Link to="/admin/users" className="action-card">
            <span className="action-icon">👥</span>
            <span className="action-label">Manage Users</span>
          </Link>
          <Link to="/admin/config" className="action-card">
            <span className="action-icon">⚙️</span>
            <span className="action-label">Configuration</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
