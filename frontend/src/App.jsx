import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import TravelForm from './pages/TravelForm';
import MyRequests from './pages/MyRequests';
import Approvals from './pages/Approvals';
import Documents from './pages/Documents';
import VehicleSection from './pages/VehicleSection';
import BillingApprovals from './pages/BillingApprovals';
import MyTrips from './pages/MyTrips';
import DriverTrips from './pages/DriverTrips';
import VehicleStats from './pages/VehicleStats';
import FuelRecords from './pages/FuelRecords';
import MaintenanceRecords from './pages/MaintenanceRecords';
import VehicleScan from './pages/VehicleScan';
import GMReports from './pages/GMReports';
import RequestDetail from './pages/RequestDetail';
import ConfigPage from './pages/admin/ConfigPage';
import AddVehiclePage from './pages/admin/AddVehiclePage';
import UsersPage from './pages/admin/UsersPage';
import AdminDashboardPage from './pages/admin/DashboardPage';
import { travelAPI } from './api/Api';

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

export { roleLabels };

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="loading">Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

const AppRoutes = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/vehicle-scan/:qrUid" element={<VehicleScan />} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/dashboard" element={
          <ProtectedRoute allowedRoles={['EMPLOYEE', 'TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER', 'GM', 'FINANCE', 'VEHICLE_SECTION', 'DRIVER', 'ADMIN']}>
            <Dashboard />
          </ProtectedRoute>
        } />
        <Route path="/travel/new" element={
          <ProtectedRoute allowedRoles={['EMPLOYEE']}>
            <TravelForm />
          </ProtectedRoute>
        } />
        <Route path="/travel/:id/edit" element={
          <ProtectedRoute allowedRoles={['EMPLOYEE']}>
            <TravelForm />
          </ProtectedRoute>
        } />
        <Route path="/travel/my" element={
          <ProtectedRoute allowedRoles={['EMPLOYEE']}>
            <MyRequests />
          </ProtectedRoute>
        } />
        <Route path="/travel/:id" element={
          <ProtectedRoute allowedRoles={['EMPLOYEE', 'TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER', 'GM', 'FINANCE', 'ADMIN']}>
            <RequestDetail />
          </ProtectedRoute>
        } />
        <Route path="/approvals" element={
          <ProtectedRoute allowedRoles={['TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER']}>
            <Approvals />
          </ProtectedRoute>
        } />
        <Route path="/documents" element={
          <ProtectedRoute allowedRoles={['EMPLOYEE', 'TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER', 'GM', 'FINANCE', 'ADMIN']}>
            <Documents />
          </ProtectedRoute>
        } />
        <Route path="/vehicle-stats" element={
          <ProtectedRoute allowedRoles={['VEHICLE_SECTION', 'GM', 'ADMIN']}>
            <VehicleStats />
          </ProtectedRoute>
        } />
        <Route path="/vehicle" element={
          <ProtectedRoute allowedRoles={['VEHICLE_SECTION', 'ADMIN']}>
            <VehicleSection />
          </ProtectedRoute>
        } />
        <Route path="/billing/approvals" element={
          <ProtectedRoute allowedRoles={['MONITORING_CONTROL', 'GM', 'FINANCE', 'ADMIN']}>
            <BillingApprovals />
          </ProtectedRoute>
        } />
        <Route path="/admin/add-vehicle" element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AddVehiclePage />
          </ProtectedRoute>
        } />
        <Route path="/admin/users" element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <UsersPage />
          </ProtectedRoute>
        } />
        <Route path="/admin/config" element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <ConfigPage />
          </ProtectedRoute>
        } />
        <Route path="/admin/dashboard" element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminDashboardPage />
          </ProtectedRoute>
        } />
        <Route path="/my-trips" element={
          <ProtectedRoute allowedRoles={['EMPLOYEE', 'ADMIN', 'DRIVER']}>
            <MyTrips />
          </ProtectedRoute>
        } />
        <Route path="/driver/trips" element={
          <ProtectedRoute allowedRoles={['DRIVER', 'ADMIN']}>
            <DriverTrips />
          </ProtectedRoute>
        } />
        <Route path="/finance/fuel-records" element={
          <ProtectedRoute allowedRoles={['FINANCE', 'ADMIN']}>
            <FuelRecords />
          </ProtectedRoute>
        } />
        <Route path="/finance/maintenance-records" element={
          <ProtectedRoute allowedRoles={['FINANCE', 'ADMIN']}>
            <MaintenanceRecords />
          </ProtectedRoute>
        } />
        <Route path="/vehicle-scan/:qrUid" element={
          <ProtectedRoute>
            <VehicleScan />
          </ProtectedRoute>
        } />
        <Route path="/gm/reports" element={
          <ProtectedRoute allowedRoles={['GM', 'ADMIN']}>
            <GMReports />
          </ProtectedRoute>
        } />
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
    </Layout>
  );
};

const App = () => {
  return <AppRoutes />;
};

export default App;
