import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { travelAPI, authAPI } from '../api/Api';
import VehicleStats from './VehicleStats';
import { KPITile, DoughnutReport } from '../components/ReportChart';

const ActivityBars = ({ values }) => {
  const max = Math.max(...(values.length ? values : [0]), 1);
  const labels = ['5w ago', '4w ago', '3w ago', '2w ago', 'Last week', 'This week'];
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 160, padding: '8px 4px 0' }}>
      {values.map((v, i) => (
        <div key={i} style={{ flex: 1, textAlign: 'center' }} title={`${labels[i]}: ${v} request(s)`}>
          <div style={{ fontSize: 11.5, color: '#80011f', fontWeight: 600, marginBottom: 4 }}>{v || ''}</div>
          <div style={{
            height: `${Math.max(4, (v / max) * 120)}px`,
            background: i === values.length - 1
              ? 'linear-gradient(180deg, #80011f, #5c0016)'
              : 'linear-gradient(180deg, #e3a9b5, #d9a1ad)',
            borderRadius: '8px 8px 3px 3px',
            transition: 'height 0.5s ease',
            boxShadow: '0 2px 6px rgba(37, 99, 235, 0.25)',
          }} />
          <div style={{ fontSize: 10, color: '#4a5870', marginTop: 6 }}>{labels[i]}</div>
        </div>
      ))}
      {values.length === 0 && <p style={{ color: '#94a3b8' }}>No activity yet.</p>}
    </div>
  );
};

const Dashboard = () => {
  const { user, isAdmin, isEmployee, isTeamLead, isMonitoring, isConstructionManager, isGM, isFinance, isVehicleSection, isDriver } = useAuth();
  const [stats, setStats] = useState({});
  const [recentRequests, setRecentRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const statsRes = await travelAPI.getDashboardStats();
        setStats(statsRes.data.stats || {});
        if (isEmployee) {
          const reqRes = await travelAPI.getRequests();
          setRecentRequests(reqRes.data.slice(0, 5));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isEmployee]);

  const statCards = [];
  if (isEmployee) {
    statCards.push({ label: 'My Requests', value: stats.my_requests || 0, icon: '📋', color: '#80011f' });
    statCards.push({ label: 'Pending', value: stats.pending || 0, icon: '⏳', color: '#f59e0b' });
    statCards.push({ label: 'Approved', value: stats.approved || 0, icon: '✅', color: '#10b981' });
    statCards.push({ label: 'Rejected', value: stats.rejected || 0, icon: '❌', color: '#ef4444' });
  } else if (isTeamLead || isMonitoring || isConstructionManager) {
    statCards.push({ label: 'Pending Approvals', value: stats.pending_approvals || 0, icon: '✅', color: '#f59e0b' });
    statCards.push({ label: 'Total Requests', value: stats.total_requests || 0, icon: '📊', color: '#80011f' });
  } else if (isGM || isFinance) {
    statCards.push({ label: 'Total Requests', value: stats.total_requests || 0, icon: '📊', color: '#80011f' });
    statCards.push({ label: 'Pending', value: stats.pending || 0, icon: '⏳', color: '#f59e0b' });
    statCards.push({ label: 'Approved', value: stats.approved || 0, icon: '✅', color: '#10b981' });
    statCards.push({ label: 'Rejected', value: stats.rejected || 0, icon: '❌', color: '#ef4444' });
    if (stats.active_trips !== undefined) statCards.push({ label: 'Active Trips', value: stats.active_trips, icon: '🚗', color: '#a8334d' });
    if (stats.total_fuel_liters !== undefined) statCards.push({ label: 'Fuel (L)', value: stats.total_fuel_liters.toFixed(1), icon: '⛽', color: '#06b6d4' });
    if (stats.total_fuel_cost_pkr !== undefined) statCards.push({ label: 'Fuel Spend (PKR)', value: stats.total_fuel_cost_pkr.toLocaleString(), icon: '💰', color: '#f97316' });
    if (stats.total_vehicles !== undefined) statCards.push({ label: 'Fleet Vehicles', value: stats.total_vehicles, icon: '🚗', color: '#80011f' });
    if (stats.assigned_vehicles !== undefined) statCards.push({ label: 'Vehicle Assignments', value: stats.assigned_vehicles, icon: '🚐', color: '#10b981' });
    if (stats.awaiting_assignment !== undefined) statCards.push({ label: 'Awaiting Vehicle', value: stats.awaiting_assignment, icon: '⏳', color: '#f59e0b' });
  } else if (isDriver) {
    statCards.push({ label: 'Assigned Trips', value: stats.assigned_trips || 0, icon: '🚐', color: '#80011f' });
    statCards.push({ label: 'Active Trips', value: stats.active_trips || 0, icon: '🟢', color: '#10b981' });
    statCards.push({ label: 'Completed Trips', value: stats.completed_trips || 0, icon: '🏁', color: '#a8334d' });
  } else if (isAdmin) {
    statCards.push({ label: 'Total Requests', value: stats.total_requests || 0, icon: '📊', color: '#80011f' });
    statCards.push({ label: 'Pending', value: stats.pending || 0, icon: '⏳', color: '#f59e0b' });
    statCards.push({ label: 'Approved', value: stats.approved || 0, icon: '✅', color: '#10b981' });
    statCards.push({ label: 'Rejected', value: stats.rejected || 0, icon: '❌', color: '#ef4444' });
  }

  if (isVehicleSection) {
    return (
      <div className="dashboard">
        <h1 className="page-title">Welcome back, {user?.full_name || user?.username}!</h1>
        <VehicleStats embedded />
        <div className="quick-actions">
          <h2>Quick Actions</h2>
          <div className="action-grid">
            <Link to="/vehicle" className="action-card">
              <span className="action-icon">🚐</span>
              <span className="action-label">Assign Vehicles</span>
            </Link>
            <Link to="/documents" className="action-card">
              <span className="action-icon">📄</span>
              <span className="action-label">Documents</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const toneMap = { '#80011f': '', '#f59e0b': 'warn', '#10b981': 'alt', '#ef4444': 'rose', '#a8334d': 'alt', '#06b6d4': 'alt', '#f97316': 'warn' };
  const statusCards = statCards.filter((s) => s.label !== 'Total Requests');
  const totalForDonut = statusCards.reduce((a, s) => a + (Number(s.value) || 0), 0);

  return (
    <div className="dashboard">
      <h1 className="page-title">Welcome back, {user?.full_name || user?.username}!</h1>
      <div className="kpi-row">
        {statCards.map((stat, i) => (
          <KPITile
            key={i}
            label={stat.label}
            value={typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value}
            icon={stat.icon}
            tone={toneMap[stat.color] || ''}
            spark={stats.weekly_activity}
          />
        ))}
      </div>

      {totalForDonut > 0 && statCards.length >= 3 && (
        <div className="report-grid" style={{ gridTemplateColumns: 'minmax(260px, 380px) 1fr' }}>
          <DoughnutReport
            title="Request Status Breakdown"
            labels={statusCards.filter((s) => Number(s.value) > 0).map((s) => s.label)}
            values={statusCards.filter((s) => Number(s.value) > 0).map((s) => Number(s.value))}
          />
          <div className="report-card">
            <h3>📅 6-Week Activity Trend</h3>
            <ActivityBars values={stats.weekly_activity || []} />
          </div>
        </div>
      )}

      {isDriver && (
        <div className="quick-actions">
          <h2>Quick Actions</h2>
          <div className="action-grid">
            <Link to="/driver/trips" className="action-card">
              <span className="action-icon">🛞</span>
              <span className="action-label">Driver — Trip Actions</span>
            </Link>
          </div>
        </div>
      )}

      {isEmployee && (
        <div className="section">
          <div className="section-header">
            <h2>Recent Requests</h2>
            <Link to="/travel/my" className="btn btn-sm btn-secondary">View All</Link>
          </div>
          {loading ? (
            <div className="loading">Loading...</div>
          ) : recentRequests.length > 0 ? (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Purpose</th>
                    <th>Destination</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Days</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRequests.map((req) => (
                    <tr key={req.id}>
                      <td><strong>TR-{String(req.id).padStart(5, '0')}</strong></td>
                      <td>{req.purpose}</td>
                      <td>{req.place_site_name || '-'}</td>
                      <td>{req.duration_from}</td>
                      <td>{req.duration_to}</td>
                      <td style={{ textAlign: 'center' }}>{req.days}</td>
                      <td><span className={`status-badge status-${req.status.toLowerCase().replace(/[^a-z]/g, '')}`}>{req.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>No travel requests yet.</p>
              <Link to="/travel/new" className="btn btn-primary">Create New Request</Link>
            </div>
          )}
        </div>
      )}

      <div className="quick-actions">
        <h2>Quick Actions</h2>
        <div className="action-grid">
          {isEmployee && (
            <Link to="/travel/new" className="action-card">
              <span className="action-icon">✈️</span>
              <span className="action-label">New Travel Request</span>
            </Link>
          )}
          {isEmployee && (
            <Link to="/travel/my" className="action-card">
              <span className="action-icon">📋</span>
              <span className="action-label">View My Requests</span>
            </Link>
          )}
          {(isTeamLead || isMonitoring || isConstructionManager) && (
            <Link to="/approvals" className="action-card">
              <span className="action-icon">✅</span>
              <span className="action-label">Review Approvals</span>
            </Link>
          )}
          {isEmployee && (
            <Link to="/my-trips" className="action-card">
              <span className="action-icon">🚗</span>
              <span className="action-label">My Trips & Fueling</span>
            </Link>
          )}
          {isGM && (
            <Link to="/gm/reports" className="action-card">
              <span className="action-icon">📈</span>
              <span className="action-label">Reports & Analytics</span>
            </Link>
          )}
          {isFinance && (
            <Link to="/finance/fuel-records" className="action-card">
              <span className="action-icon">⛽</span>
              <span className="action-label">Fuel Records</span>
            </Link>
          )}
          {isAdmin && (
            <>
              <Link to="/admin/config" className="action-card">
                <span className="action-icon">⚙️</span>
                <span className="action-label">Configuration</span>
              </Link>
              <Link to="/admin/users" className="action-card">
                <span className="action-icon">👥</span>
                <span className="action-label">Manage Users</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
