import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (data) => api.post('/auth/login/', data),
  logout: () => api.post('/auth/logout/'),
  getUsers: () => api.get('/auth/users/'),
  createUser: (data) => api.post('/auth/users/', data),
  updateUserAdmin: (id, data) => api.patch(`/auth/users/${id}/`, data),
  deleteUser: (id) => api.delete(`/auth/users/${id}/`),
  getUserMe: () => api.get('/auth/users/me/'),
  getUserProfile: () => api.get('/auth/users/me/profile/'),
  updateUser: (data) => api.patch('/auth/users/me/', data),
  changePassword: (data) => api.post('/auth/users/me/change-password/', data),
};

export const travelAPI = {
  getRequests: (params) => api.get('/travel/', { params }),
  createRequest: (data) => api.post('/travel/', data),
  getRequest: (id) => api.get(`/travel/${id}/`),
  updateRequest: (id, data) => api.patch(`/travel/${id}/`, data),
  deleteRequest: (id) => api.delete(`/travel/${id}/`),
  submitRequest: (id) => api.post(`/travel/${id}/submit/`),
  approveRequest: (id, data) => api.post(`/travel/${id}/approve/`, data),
  getMyApprovals: () => api.get('/travel/my-approvals/'),
  getMyDocuments: () => api.get('/travel/my-documents/'),
  getVehicleQueue: () => api.get('/travel/vehicle-queue/'),
  getVehicleOptions: () => api.get('/travel/vehicles/options/'),
  getVehicles: () => api.get('/travel/vehicles/'),
  createVehicle: (data) => api.post('/travel/vehicles/', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateVehicle: (id, data) => api.put(`/travel/vehicles/${id}/`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteVehicle: (id) => api.delete(`/travel/vehicles/${id}/`),
  downloadVehicleImportTemplate: async () => {
    const res = await api.get('/travel/vehicles/import/template/', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'vehicle_import_template.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  importVehicles: (formData) => api.post('/travel/vehicles/import/', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getAvailableVehicles: () => api.get('/travel/vehicles/available/'),
  getMonthlyBilling: (month) => api.get('/travel/billing/monthly/', { params: month ? { month } : {} }),
  createMonthlyBilling: (data) => api.post('/travel/billing/monthly/', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  approveMonthlyBilling: (id, data) => api.post(`/travel/billing/monthly/${id}/approve/`, data),
  getPendingBillings: () => api.get('/travel/billing/pending/'),
  getFleet: () => api.get('/travel/fleet/'),
  transferVehicle: (id, data) => api.post(`/travel/fleet/${id}/transfer/`, data),
  assignVehicle: (id, data) => api.post(`/travel/${id}/assign-vehicle/`, data),
  getPdfBlob: (id) => api.get(`/travel/${id}/pdf/`, { responseType: 'blob' }),
  downloadPdf: async (id) => {
    const res = await api.get(`/travel/${id}/pdf/`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `NESPAK_Travel_Request_${id}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  getDashboardStats: () => api.get('/travel/dashboard/stats/'),
  getMyTrips: () => api.get('/travel/my-trips/'),
  getDriverTrips: () => api.get('/travel/driver-trips/'),
  verifyTrip: (id, data = {}) => api.post(`/travel/${id}/verify-trip/`, data),
  verifyFueling: (id) => api.post(`/travel/fueling/${id}/verify/`),
  verifyMaintenance: (id) => api.post(`/travel/maintenance/${id}/verify/`),
  startTrip: (id, formData) => api.post(`/travel/${id}/start-trip/`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  endTrip: (id, formData) => api.post(`/travel/${id}/end-trip/`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  addFueling: (id, formData) => api.post(`/travel/${id}/fueling/`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  addMaintenance: (id, formData) => api.post(`/travel/${id}/maintenance/`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getMaintenanceRecords: () => api.get('/travel/maintenance-records/'),
  scanVehicle: (qrUid) => api.get(`/travel/vehicle-scan/${qrUid}/`),
  getFuelRecords: () => api.get('/travel/fuel-records/'),
  getMaintenanceRecords: () => api.get('/travel/maintenance-records/'),
  getGMReports: () => api.get('/travel/reports/gm/'),
  getVehicleStats: () => api.get('/travel/reports/vehicles/'),
};

export const configAPI = {
  getCompanies: () => api.get('/config/companies/'),
  createCompany: (data) => api.post('/config/companies/', data),
  updateCompany: (id, data) => api.put(`/config/companies/${id}/`, data),
  deleteCompany: (id) => api.delete(`/config/companies/${id}/`),
  getPurposes: () => api.get('/config/purposes/'),
  createPurpose: (data) => api.post('/config/purposes/', data),
  updatePurpose: (id, data) => api.put(`/config/purposes/${id}/`, data),
  deletePurpose: (id) => api.delete(`/config/purposes/${id}/`),
  getDestinations: () => api.get('/config/destinations/'),
  createDestination: (data) => api.post('/config/destinations/', data),
  updateDestination: (id, data) => api.put(`/config/destinations/${id}/`, data),
  deleteDestination: (id) => api.delete(`/config/destinations/${id}/`),
  getModes: () => api.get('/config/modes/'),
  createMode: (data) => api.post('/config/modes/', data),
  updateMode: (id, data) => api.put(`/config/modes/${id}/`, data),
  deleteMode: (id) => api.delete(`/config/modes/${id}/`),
  getAccommodations: () => api.get('/config/accommodations/'),
  createAccommodation: (data) => api.post('/config/accommodations/', data),
  updateAccommodation: (id, data) => api.put(`/config/accommodations/${id}/`, data),
  deleteAccommodation: (id) => api.delete(`/config/accommodations/${id}/`),
};

export default api;
