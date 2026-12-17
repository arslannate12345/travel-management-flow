import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { travelAPI, authAPI } from '../api/Api';

const roleLabels = {
  EMPLOYEE: 'Employee',
  TEAM_LEAD: 'Team Lead',
  MONITORING_CONTROL: 'Monitoring & Control',
  CONSTRUCTION_MANAGER: 'Document Controller',
  GM: 'GM',
  FINANCE: 'Finance',
  VEHICLE_SECTION: 'Vehicle Section',
  DRIVER: 'Driver',
  ADMIN: 'Admin',
};

const Sidebar = () => {
  const { user, logout, isAdmin, isEmployee, isTeamLead, isMonitoring, isConstructionManager, isGM, isFinance, isDriver } = useAuth();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(true);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const menuItems = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊', roles: ['EMPLOYEE', 'TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER', 'GM', 'FINANCE', 'VEHICLE_SECTION', 'DRIVER', 'ADMIN'] },
    { to: '/travel/new', label: 'New Travel Request', icon: '✈️', roles: ['EMPLOYEE'] },
    { to: '/travel/my', label: 'My Requests', icon: '📋', roles: ['EMPLOYEE'] },
    { to: '/my-trips', label: 'My Trips', icon: '🚗', roles: ['EMPLOYEE', 'DRIVER'] },
    ...(isDriver ? [
      { to: '/driver/trips', label: 'Driver — Trip Actions', icon: '🛞', roles: ['DRIVER'] },
    ] : []),
    { to: '/approvals', label: 'Approvals', icon: '✅', roles: ['TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER'] },
    { to: '/documents', label: 'Documents', icon: '📄', roles: ['EMPLOYEE', 'TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER', 'GM', 'FINANCE', 'ADMIN'] },
    { to: '/vehicle', label: 'Vehicle Assignment', icon: '🚐', roles: ['VEHICLE_SECTION', 'ADMIN'] },
    ...(isMonitoring ? [
      { to: '/billing/approvals', label: 'Billing Approvals', icon: '💰', roles: ['MONITORING_CONTROL'] },
    ] : []),
    ...(isFinance ? [
      { to: '/finance/fuel-records', label: 'Fuel Records', icon: '⛽', roles: ['FINANCE'] },
      { to: '/finance/maintenance-records', label: 'Maintenance Records', icon: '🔧', roles: ['FINANCE'] },
      { to: '/billing/approvals', label: 'Billing Records', icon: '💰', roles: ['FINANCE'] },
    ] : []),
    ...(isGM ? [
      { to: '/gm/reports', label: 'Reports & Analytics', icon: '📈', roles: ['GM'] },
      { to: '/billing/approvals', label: 'Billing Approvals', icon: '💰', roles: ['GM'] },
    ] : []),
    ...(isAdmin ? [
      { to: '/admin/add-vehicle', label: 'Add Vehicle', icon: '🚙', roles: ['ADMIN'] },
      { to: '/admin/config', label: 'Configuration', icon: '⚙️', roles: ['ADMIN'] },
      { to: '/admin/users', label: 'Users', icon: '👥', roles: ['ADMIN'] },
    ] : []),
  ];

  const visibleItems = menuItems.filter(item => item.roles.includes(user.role));

  return (
    <aside className={`sidebar ${expanded ? 'expanded' : 'collapsed'}`}>
      <div className="sidebar-header">
        <div className="logo">
          <span className="logo-mark">✈</span>
          {expanded && (
            <div className="logo-text">
              <span className="logo-title">IEI Division</span>
              <span className="logo-subtitle">Travel Management System</span>
            </div>
          )}
        </div>
        <button className="toggle-btn" onClick={() => setExpanded(!expanded)} title={expanded ? 'Collapse menu' : 'Expand menu'}>
          {expanded ? '‹' : '›'}
        </button>
      </div>
      <nav className="sidebar-nav">
        {visibleItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            {expanded && <span className="nav-label">{item.label}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button className="logout-btn" onClick={handleLogout}>
          <span className="nav-icon">🚪</span>
          {expanded && <span className="nav-label">Logout</span>}
        </button>
      </div>
    </aside>
  );
};

const Header = () => {
  const { user } = useAuth();
  return (
    <header className="header">
      <div className="header-left">
        <h2 className="header-title">Travel Management System — IEI Division</h2>
      </div>
      <div className="header-right">
        <div className="user-info">
          <div className="user-avatar">
            {(user?.first_name || user?.username || '?').charAt(0).toUpperCase()}
          </div>
          <div className="user-details">
            <span className="user-name">{user?.full_name || user?.username}</span>
            <span className="user-role">{user ? roleLabels[user.role] : ''}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

const Layout = ({ children }) => {
  return (
    <div className="layout">
      <Sidebar />
      <div className="main-content">
        <Header />
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
