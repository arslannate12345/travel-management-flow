import React, { useState, useEffect, useRef } from 'react';
import { authAPI } from '../../api/Api';

const roleLabels = {
  EMPLOYEE: 'Employee',
  TEAM_LEAD: 'Team Lead',
  MONITORING_CONTROL: 'Monitoring & Control',
  CONSTRUCTION_MANAGER: 'Document Controller',
  GM: 'GM',
  FINANCE: 'Finance',
  VEHICLE_SECTION: 'Vehicle Section',
  ADMIN: 'Admin',
};

const roleIcons = {
  EMPLOYEE: '🧳',
  TEAM_LEAD: '🧭',
  MONITORING_CONTROL: '📊',
  CONSTRUCTION_MANAGER: '📁',
  GM: '📈',
  FINANCE: '💰',
  VEHICLE_SECTION: '🚐',
  ADMIN: '🛡️',
};

const emptyForm = {
  username: '', first_name: '', last_name: '', email: '',
  role: 'EMPLOYEE', designation: '', grade: '', employee_code: '',
  company_name: '', section: '', password: '',
};

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [modal, setModal] = useState(null); // {mode: 'add'|'edit', user}
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const usernameRef = useRef(null);

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchUsers = async () => {
    try {
      const res = await authAPI.getUsers();
      setUsers(Array.isArray(res.data) ? res.data : res.data.results || []);
    } catch (err) {
      console.error('Failed to fetch users', err);
      showToast('error', 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  useEffect(() => {
    if (modal?.mode === 'add' && usernameRef.current) usernameRef.current.focus();
  }, [modal]);

  const openAdd = () => { setForm(emptyForm); setError(''); setModal({ mode: 'add' }); };
  const openEdit = (u) => {
    setForm({
      username: u.username, first_name: u.first_name || '', last_name: u.last_name || '',
      email: u.email || '', role: u.role, designation: u.designation || '', grade: u.grade || '',
      employee_code: u.employee_code || '', company_name: u.company_name || '',
      section: u.section || '', password: '',
    });
    setError('');
    setModal({ mode: 'edit', user: u });
  };

  const setField = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const validate = () => {
    if (!form.username.trim()) return 'Username is required';
    if (modal.mode === 'add' && !form.password) return 'Password is required';
    if (!form.first_name.trim()) return 'First name is required';
    if (!form.role) return 'Role is required';
    return '';
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const v = validate();
    if (v) { setError(v); return; }
    setBusy(true);
    setError('');
    try {
      if (modal.mode === 'add') {
        await authAPI.createUser(form);
        showToast('success', `User "${form.username}" created successfully.`);
      } else {
        const payload = { ...form };
        if (!payload.password) delete payload.password; // keep existing password
        await authAPI.updateUserAdmin(modal.user.id, payload);
        showToast('success', `User "${form.username}" updated successfully.`);
      }
      setModal(null);
      await fetchUsers();
    } catch (err) {
      const data = err.response?.data || {};
      const first = Object.values(data)[0];
      setError(Array.isArray(first) ? first[0] : (typeof first === 'string' ? first : 'Failed to save user.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (u) => {
    setBusy(true);
    try {
      await authAPI.deleteUser(u.id);
      showToast('success', `User "${u.username}" deleted.`);
      setConfirmDelete(null);
      await fetchUsers();
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Failed to delete user.');
    } finally {
      setBusy(false);
    }
  };

  const filtered = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false;
    const s = search.toLowerCase();
    if (!s) return true;
    return (
      u.username.toLowerCase().includes(s) ||
      `${u.first_name} ${u.last_name}`.toLowerCase().includes(s) ||
      (u.email || '').toLowerCase().includes(s) ||
      (u.employee_code || '').toLowerCase().includes(s)
    );
  });

  return (
    <div className="page-container">
      {toast && (
        <div className={`toast toast-${toast.type}`} role="alert">
          <span className="toast-icon">{toast.type === 'success' ? '✅' : '⚠️'}</span>
          <span>{toast.text}</span>
          <button className="toast-close" onClick={() => setToast(null)}>&times;</button>
        </div>
      )}
      <div className="section-header">
        <h1 className="page-title">👥 User Management</h1>
        <button className="btn btn-primary" onClick={openAdd}>＋ Add User</button>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>🔍 Search</label>
          <input
            type="text"
            placeholder="Search by username, name, email or code"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Filter by Role</label>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">All Roles</option>
            {Object.entries(roleLabels).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? <div className="loading">Loading users...</div> : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Email</th>
                <th>Designation</th>
                <th>Grade</th>
                <th>Employee Code</th>
                <th>Company</th>
                <th>Section</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="user-avatar-sm">{(u.first_name || u.username || '?').charAt(0).toUpperCase()}</span>
                      <div>
                        <div style={{ fontWeight: 600 }}>{u.full_name || u.username}</div>
                        <small style={{ color: '#64748b' }}>@{u.username}</small>
                      </div>
                    </div>
                  </td>
                  <td><span className="status-badge">{roleIcons[u.role]} {roleLabels[u.role] || u.role}</span></td>
                  <td>{u.email || '-'}</td>
                  <td>{u.designation || '-'}</td>
                  <td>{u.grade || '-'}</td>
                  <td>{u.employee_code || '-'}</td>
                  <td>{u.company_name || '-'}</td>
                  <td>{u.section || '-'}</td>
                  <td>
                    <div className="actions-cell">
                      <button className="btn btn-sm btn-secondary" onClick={() => openEdit(u)}>✏️ Edit</button>
                      <button className="btn btn-sm btn-danger" onClick={() => setConfirmDelete(u)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="9" style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>No users match your search.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit modal */}
      {modal && (
        <div className="modal-overlay">
          <div className="modal-card" style={{ textAlign: 'left', maxWidth: 560, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3>{modal.mode === 'add' ? '＋ Add New User' : `✏️ Edit User — @${modal.user.username}`}</h3>
            <form onSubmit={handleSave}>
              <div className="form-row">
                <div className="form-group">
                  <label>Username *</label>
                  <input
                    ref={usernameRef}
                    value={form.username}
                    disabled={modal.mode === 'edit'}
                    onChange={(e) => setField('username', e.target.value)}
                    placeholder="e.g. jdoe"
                  />
                </div>
                <div className="form-group">
                  <label>{modal.mode === 'add' ? 'Password *' : 'New Password (blank = keep)'}</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setField('password', e.target.value)}
                    placeholder={modal.mode === 'edit' ? 'Leave blank to keep current' : 'Set initial password'}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>First Name *</label>
                  <input value={form.first_name} onChange={(e) => setField('first_name', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Last Name</label>
                  <input value={form.last_name} onChange={(e) => setField('last_name', e.target.value)} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Role *</label>
                  <select value={form.role} onChange={(e) => setField('role', e.target.value)}>
                    {Object.entries(roleLabels).map(([k, v]) => (
                      <option key={k} value={k}>{roleIcons[k]} {v}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Designation</label>
                  <input value={form.designation} onChange={(e) => setField('designation', e.target.value)} placeholder="e.g. Assistant Engineer" />
                </div>
                <div className="form-group">
                  <label>Grade</label>
                  <input value={form.grade} onChange={(e) => setField('grade', e.target.value)} placeholder="e.g. C1" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Employee Code</label>
                  <input value={form.employee_code} onChange={(e) => setField('employee_code', e.target.value)} placeholder="e.g. EMP010" />
                </div>
                <div className="form-group">
                  <label>Section</label>
                  <input value={form.section} onChange={(e) => setField('section', e.target.value)} placeholder="e.g. IEI" />
                </div>
              </div>
              <div className="form-group">
                <label>Company Name</label>
                <input value={form.company_name} onChange={(e) => setField('company_name', e.target.value)} placeholder="e.g. Nespak House" />
              </div>
              {error && <div className="alert alert-error">{error}</div>}
              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Saving...' : modal.mode === 'add' ? 'Create User' : 'Save Changes'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {confirmDelete && (
        <div className="modal-overlay">
          <div className="modal-card">
            <span className="modal-icon">⚠️</span>
            <h3>Delete User?</h3>
            <p>
              Are you sure you want to delete <strong>@{confirmDelete.username}</strong> ({roleLabels[confirmDelete.role] || confirmDelete.role})?
              This will also remove their travel requests and cannot be undone.
            </p>
            <div className="form-actions" style={{ justifyContent: 'center' }}>
              <button className="btn btn-danger" disabled={busy} onClick={() => handleDelete(confirmDelete)}>
                {busy ? 'Deleting...' : 'Yes, Delete'}
              </button>
              <button className="btn btn-secondary" onClick={() => setConfirmDelete(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersPage;
