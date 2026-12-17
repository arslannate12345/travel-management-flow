import React, { useState, useEffect, useMemo } from 'react';
import { travelAPI } from '../api/Api';
import { useAuth } from '../context/AuthContext';
import DataTable from '../components/DataTable';
import { KPITile, DoughnutReport, BarReport, ReportCard } from '../components/ReportChart';

const BILLING_STATUS_LABELS = {
  PENDING_MC: 'Pending M&C Approval',
  PENDING_GM: 'Pending GM Approval',
  APPROVED: 'Approved — Sent to Finance',
  REJECTED: 'Rejected',
};

const ASSIGNMENT_OPTIONS = ['GM/Head', 'Section Manager', 'Team Lead', 'CRE', 'RE', 'ARE', 'Site Staff', 'Office Employee', 'Pool'];

const StatusChip = ({ status }) => {
  const tone = status === 'APPROVED' || status === 'APPROVED — Sent to Finance' ? 'chip-green'
    : status === 'REJECTED' ? 'chip-red' : 'chip-amber';
  return <span className={`chip ${tone}`}>{BILLING_STATUS_LABELS[status] || status}</span>;
};

const fmtPKR = (n) => Number(n || 0).toLocaleString();

/* ================= Fleet status / Assigned / Free / Transfer ================= */
const FleetTabs = ({ showToast, initialTab = 'assigned' }) => {
  const [tab, setTab] = useState(initialTab);
  const [vehicles, setVehicles] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [transferSel, setTransferSel] = useState({});  // id -> new assignment
  const [busyId, setBusyId] = useState(null);

  const fetchFleet = async () => {
    try {
      const res = await travelAPI.getFleet();
      setVehicles(res.data.vehicles || []);
      setSummary(res.data.summary || null);
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to load fleet.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchFleet(); }, []);

  const baseCols = (showAssigned) => ([
    {
      key: 'cpac_registration_number', label: 'Reg. Number',
      render: (v) => <><strong>{v.cpac_registration_number}</strong><br />
        <small style={{ color: '#4a5870' }}>{v.actual_registration_number !== v.cpac_registration_number ? `Actual: ${v.actual_registration_number}` : ''}</small></>,
      value: (v) => v.cpac_registration_number,
    },
    {
      key: 'cpac_make', label: 'Make / Model',
      render: (v) => <>{v.cpac_make}{v.actual_make !== v.cpac_make ? <small style={{ color: '#4a5870' }}> (actual: {v.actual_make})</small> : null}<br />
        <small style={{ color: '#4a5870' }}>{v.cpac_model_year}{v.actual_model_year !== v.cpac_model_year ? ` (actual: ${v.actual_model_year})` : ''}</small></>,
      value: (v) => `${v.cpac_make} ${v.cpac_model_year}`,
    },
    { key: 'driver_name', label: 'Driver', value: (v) => v.driver_name || '-', render: (v) => v.driver_name ? <>{v.driver_name}<br /><small style={{ color: '#4a5870' }}>{v.driver_mobile || ''}</small></> : '-', },
    ...(showAssigned ? [{
      key: 'assigned_to', label: 'Assigned To',
      render: (v) => <span className="chip chip-blue">{v.assigned_to || 'Unassigned'}</span>,
      value: (v) => v.assigned_to || 'Unassigned',
    }] : []),
  ]);

  const statusCol = {
    key: 'available', label: 'Status', sortable: false,
    render: (v) => <span className={`chip ${v.available ? 'chip-green' : 'chip-amber'}`}>{v.available ? 'Free' : 'On Duty'}</span>,
    value: (v) => (v.available ? 'Free' : 'On Duty'),
  };

  const transferCol = {
    key: 'transfer', label: 'Transfer', sortable: false,
    render: (v) => (
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <select value={transferSel[v.id] || ''} onChange={(e) => setTransferSel((p) => ({ ...p, [v.id]: e.target.value }))} style={{ minWidth: 140 }}>
          <option value="">New assignment…</option>
          {ASSIGNMENT_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <button className="btn btn-sm btn-primary" disabled={!transferSel[v.id] || busyId === v.id}
          onClick={() => handleTransfer(v)}>🔄</button>
      </div>
    ),
    value: () => '',
  };

  const handleTransfer = async (v) => {
    setBusyId(v.id);
    try {
      const res = await travelAPI.transferVehicle(v.id, { assigned_to: transferSel[v.id] });
      showToast('success', res.data?.message || 'Vehicle transferred.');
      setTransferSel((p) => ({ ...p, [v.id]: '' }));
      fetchFleet();
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Transfer failed.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <div className="loading">Loading fleet...</div>;

  const assigned = vehicles.filter((v) => !v.available);
  const free = vehicles.filter((v) => v.available);

  return (
    <div>
      <div className="kpi-row">
        <KPITile label="Total Vehicles" value={summary?.total ?? vehicles.length} />
        <KPITile label="Assigned (On Duty)" value={summary?.assigned ?? assigned.length} tone="warn" />
        <KPITile label="Free / Available" value={summary?.free ?? free.length} tone="alt" />
      </div>
      <div className="report-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 320px))' }}>
        <DoughnutReport title="Fleet by Vehicle Make" labels={Object.keys(summary?.by_make || {})} values={Object.values(summary?.by_make || {})} />
        <DoughnutReport title="Fleet by Assignment" labels={Object.keys(summary?.by_assignment || {})} values={Object.values(summary?.by_assignment || {})} />
      </div>

      <div className="tab-bar">
        {[['assigned', `🚐 Assigned Vehicles (${assigned.length})`],
        ['free', `🟢 Free Vehicles (${free.length})`],
        ['transfer', `🔄 Transfer Vehicle (${vehicles.length})`]].map(([key, label]) => (
          <button key={key} className={`tab-btn ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === 'assigned' && (
        <DataTable
          title="Assigned Vehicles"
          columns={[...baseCols(true), statusCol]}
          rows={assigned} emptyText="No vehicles are currently assigned."
        />
      )}
      {tab === 'free' && (
        <DataTable
          title="Free Vehicles"
          columns={[...baseCols(true), statusCol]}
          rows={free} emptyText="All vehicles are assigned."
        />
      )}
      {tab === 'transfer' && (
        <DataTable
          title="Transfer Vehicle"
          columns={[...baseCols(true), statusCol, transferCol]}
          rows={vehicles} emptyText="No vehicles configured."
        />
      )}
    </div>
  );
};

/* ================= Monthly Billing ================= */
const MonthlyBillingTab = ({ showToast }) => {
  const now = new Date();
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [forms, setForms] = useState({});
  const [busyId, setBusyId] = useState(null);

  const fetchRows = async () => {
    setLoading(true);
    try {
      const res = await travelAPI.getMonthlyBilling(month);
      setRows(res.data.rows || []);
      setForms({});
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to load billing rows.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRows(); }, [month]);

  const setForm = (id, field, value) =>
    setForms((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));

  const handleSave = async (vehicle) => {
    const f = forms[vehicle.id] || {};
    if (!f.number_of_days || Number(f.number_of_days) <= 0) {
      showToast('error', 'No. of Days is required (numeric value greater than 0).');
      return;
    }
    if (!f.invoice) { showToast('error', 'Invoice document is required.'); return; }
    if (!f.cpac_approval) { showToast('error', 'CPAC Approval document is required.'); return; }
    if (!f.registration_copy) { showToast('error', 'Registration Copy document is required.'); return; }
    if (!f.agreement_copy) { showToast('error', 'Agreement Copy document is required.'); return; }
    setBusyId(vehicle.id);
    try {
      const fd = new FormData();
      fd.append('vehicle', vehicle.id);
      fd.append('period_month', `${month}-01`);
      fd.append('contract_amount', vehicle.contract_amount || 0);
      fd.append('number_of_days', f.number_of_days);
      fd.append('invoice', f.invoice);
      fd.append('cpac_approval', f.cpac_approval);
      fd.append('registration_copy', f.registration_copy);
      fd.append('agreement_copy', f.agreement_copy);
      const res = await travelAPI.createMonthlyBilling(fd);
      showToast('success', res.data?.message || 'Billing entry saved and sent to Monitoring & Control.');
      fetchRows();
    } catch (err) {
      const d = err.response?.data;
      const msg = typeof d === 'string' ? d : d?.error || 'Failed to save the billing entry.';
      showToast('error', msg);
    } finally {
      setBusyId(null);
    }
  };

  // Flatten rows into display objects for DataTable
  const displayRows = useMemo(() => rows.map(({ vehicle, billing }) => ({
    id: vehicle.id,
    vehicle,
    billing,
    reg: vehicle.cpac_registration_number,
    makeModel: `${vehicle.cpac_make} · ${vehicle.cpac_model_year}`,
    assigned_to: vehicle.assigned_to || '-',
    contract: Number(vehicle.contract_amount || 0),
    days: billing?.number_of_days ?? '',
    total: billing ? Number(billing.total_amount) : (vehicle.contract_amount || 0) * (Number(forms[vehicle.id]?.number_of_days) || 0),
    status: billing?.status || '',
    invoice_url: billing?.invoice || '',
    cpac_url: billing?.cpac_approval || '',
    reg_url: billing?.registration_copy || '',
    agr_url: billing?.agreement_copy || '',
    _live: !billing, // still editable
  })), [rows, forms]);

  const totals = useMemo(() => ({
    billed: displayRows.filter((r) => !r._live),
    grand: displayRows.reduce((a, r) => a + (r._live ? 0 : r.total), 0),
  }), [displayRows]);

  const columns = [
    {
      key: 'reg', label: 'Vehicle',
      render: (r) => <><strong>{r.reg}</strong><br /><small style={{ color: '#4a5870' }}>{r.makeModel}</small><br />
        <small style={{ color: '#4a5870' }}>Assigned to: {r.assigned_to}</small></>,
      value: (r) => r.reg,
    },
    { key: 'contract', label: 'Contract Amount (PKR)', align: 'right', render: (r) => fmtPKR(r.contract), value: (r) => r.contract },
    {
      key: 'days', label: 'No. of Days', align: 'center',
      render: (r) => r._live ? (
        <input type="number" min="1" style={{ width: 90 }} value={forms[r.id]?.number_of_days || ''}
          onChange={(e) => setForm(r.id, 'number_of_days', e.target.value.replace(/\D/g, ''))} placeholder="Days" />
      ) : r.days,
      value: (r) => (r._live ? '' : r.days),
    },
    { key: 'total', label: 'Total Amount (PKR)', align: 'right', render: (r) => <strong>{fmtPKR(r.total)}</strong>, value: (r) => r.total },
    ...['invoice', 'cpac_approval', 'registration_copy', 'agreement_copy'].map((field, i) => ({
      key: field, label: ['Invoice', 'CPAC Approval', 'Registration Copy', 'Agreement Copy'][i], sortable: false, align: 'center',
      render: (r) => {
        const urlKey = { invoice: 'invoice_url', cpac_approval: 'cpac_url', registration_copy: 'reg_url', agreement_copy: 'agr_url' }[field];
        return r[urlKey] ? (
          <a className="chip chip-blue" href={r[urlKey]} target="_blank" rel="noreferrer">📄 View</a>
        ) : r._live ? (
          <input type="file" accept="application/pdf" style={{ width: 140 }}
            onChange={(e) => setForm(r.id, field, e.target.files[0] || null)} />
        ) : '-';
      },
      value: (r) => (r[urlKey] ? 'Uploaded' : r._live ? 'Pending upload' : 'Not uploaded'),
    })),
    {
      key: 'status', label: 'Status / Action', sortable: false, align: 'center',
      render: (r) => r._live ? (
        <button className="btn btn-sm btn-primary" disabled={busyId === r.id} onClick={() => handleSave(r.vehicle)}>
          {busyId === r.id ? 'Saving...' : '💾 Save & Submit'}
        </button>
      ) : <StatusChip status={r.status} />,
      value: (r) => (r._live ? 'Not submitted' : BILLING_STATUS_LABELS[r.status] || r.status),
    },
  ];

  if (loading) return <div className="loading">Loading billing rows...</div>;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
        <label style={{ fontWeight: 600 }}>Billing Month:</label>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        <span className="chip chip-blue">{totals.billed.length} submitted</span>
        <span className="chip chip-green">Grand Total: PKR {fmtPKR(totals.grand)}</span>
      </div>
      <DataTable title={`Monthly Billing ${month}`} columns={columns} rows={displayRows}
        emptyText="No vehicles configured yet. Vehicles added by the Admin appear here."
        initialPageSize={10} />
    </div>
  );
};

/* ================= Page with tabs ================= */
const VehicleSection = ({ initialTab }) => {
  const { user } = useAuth();
  const [tab, setTab] = useState(initialTab || 'assignments');
  const [queue, setQueue] = useState([]);
  const [availableVehicles, setAvailableVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);
  const [forms, setForms] = useState({});
  const [blockedIds, setBlockedIds] = useState({});
  const [assigning, setAssigning] = useState(null); // queue row being assigned

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const fetchQueue = async () => {
    try {
      const res = await travelAPI.getVehicleQueue();
      setQueue(res.data.queue || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableVehicles = async () => {
    try {
      const res = await travelAPI.getAvailableVehicles();
      setAvailableVehicles(res.data.vehicles || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchQueue(); fetchAvailableVehicles(); }, []);

  const setForm = (id, field, value) =>
    setForms((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));

  const handleAssign = async (requestId) => {
    const f = forms[requestId] || {};
    if (!f.vehicle_id && !f.vehicle_number?.trim()) { showToast('error', 'Select a vehicle from the system.'); return; }
    setBusyId(requestId);
    try {
      const res = await travelAPI.assignVehicle(requestId, {
        vehicle_id: f.vehicle_id || undefined,
        vehicle_number: f.vehicle_number?.trim() || (f.vehicle_id ? undefined : ''),
        assigned_to: f.assigned_to?.trim() || '',
        driver_name: f.driver_name?.trim() || undefined,
        driver_contact: f.driver_contact?.trim() || '',
      });
      showToast('success', res.data?.message || 'Vehicle assigned.');
      setQueue((prev) => prev.filter((q) => q.request_id !== requestId));
      setAssigning(null);
      setForms((prev) => ({ ...prev, [requestId]: {} }));
      fetchAvailableVehicles();
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to assign the vehicle.';
      showToast('error', msg);
      if (msg.toLowerCase().includes('chargeable job number')) {
        setBlockedIds((prev) => ({ ...prev, [requestId]: msg }));
      }
    } finally {
      setBusyId(null);
    }
  };

  const queueColumns = [
    { key: 'request_id', label: 'Request #', render: (q) => <strong>#{q.request_id}</strong> },
    { key: 'employee_name', label: 'Employee', render: (q) => <>{q.employee_name}<br /><small style={{ color: '#4a5870' }}>{q.employee_code}</small></>, value: (q) => q.employee_name },
    { key: 'purpose', label: 'Purpose', value: (q) => q.purpose },
    { key: 'place_site', label: 'Destination', value: (q) => q.place_site },
    { key: 'duration_from', label: 'Duration', value: (q) => q.duration_from, render: (q) => `${q.duration_from} → ${q.duration_to} (${q.days}d)` },
    {
      key: 'chargeable_job_number', label: 'Job Number', align: 'center',
      render: (q) => q.job_number_assigned
        ? <span className="chip chip-green">{q.chargeable_job_number}</span>
        : <span className="chip chip-amber">Awaiting M&C</span>,
      value: (q) => q.chargeable_job_number,
    },
    {
      key: 'actions', label: 'Assign', sortable: false,
      render: (q) => (
        <button className="btn btn-sm btn-primary" disabled={busyId === q.request_id || !q.job_number_assigned}
          onClick={() => setAssigning(q)}>
          {busyId === q.request_id ? 'Assigning…' : '🚐 Assign'}
        </button>
      ),
      value: () => '',
    },
  ];

  if (loading) return <div className="loading">Loading approved requests...</div>;

  return (
    <div className="page-container">
      {toast && (
        <div className={`toast toast-${toast.type}`} role="alert">
          <span className="toast-icon">{toast.type === 'success' ? '✅' : 'âš ï¸'}</span>
          <span>{toast.text}</span>
          <button className="toast-close" onClick={() => setToast(null)}>&times;</button>
        </div>
      )}
      <h1 className="page-title">Vehicle Section</h1>

      <div className="tab-bar">
        {[['assignments', '🚐 Vehicle Assignment'],
        ['billing', '💰 Monthly Billing'],
        ['assigned', 'ðŸš™ Assigned Vehicles'],
        ['free', '🟢 Free Vehicles'],
        ['transfer', '🔄 Transfer Vehicle']].map(([key, label]) => (
          <button key={key} className={`tab-btn ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === 'billing' && <MonthlyBillingTab showToast={showToast} />}
      {['assigned', 'free', 'transfer'].includes(tab) && <FleetTabs showToast={showToast} initialTab={tab} />}

      {tab === 'assignments' && (
        <div>
          <p style={{ color: '#4a5870', marginBottom: 16 }}>
            Requests below have been approved by the DC. Assign a vehicle and driver to include the details in the official Travel Approval Form.
          </p>
          <DataTable title="Vehicle Assignment Queue" columns={queueColumns} rows={queue}
            emptyText="No requests awaiting vehicle assignment." />
        </div>
      )}

      {assigning && (() => {
        const f = forms[assigning.request_id] || {};
        const sel = availableVehicles.find((v) => v.id === Number(f.vehicle_id));
        return (
          <div className="modal-overlay">
            <div className="modal-card" style={{ textAlign: 'left', maxWidth: 560, width: '100%', maxHeight: '85vh', overflowY: 'auto' }}>
              <h3>🚐 Assign Vehicle — Request #{assigning.request_id}</h3>
              <p style={{ color: '#4a5870', margin: '4px 0 12px' }}>
                {assigning.employee_name} · {assigning.place_site} · {assigning.duration_from} → {assigning.duration_to} ({assigning.days} days)<br />
                <small>Job Number: <strong>{assigning.chargeable_job_number}</strong></small>
              </p>
              <div className="form-group">
                <label>Select Vehicle (from system) *</label>
                <select value={f.vehicle_id || ''}
                  onChange={(e) => setForm(assigning.request_id, 'vehicle_id', e.target.value)}>
                  <option value="">— Choose an available vehicle —</option>
                  {availableVehicles.length === 0 && <option value="" disabled>No free vehicles — free one up via Transfer tab</option>}
                  {availableVehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.cpac_registration_number} — {v.cpac_make} ({v.cpac_model_year}) · Driver: {v.driver_name || '—'}
                    </option>
                  ))}
                </select>
                {sel && (
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 12, marginTop: 10, fontSize: 13 }}>
                    <strong style={{ color: '#80011f' }}>{sel.cpac_registration_number}</strong> — {sel.cpac_make} ({sel.cpac_model_year})<br />
                    <span style={{ color: '#4a5870' }}>
                      Driver: {sel.driver_name || '—'} · {sel.driver_mobile || ''}<br />
                      Assigned to: {sel.assigned_to || '—'}
                    </span>
                  </div>
                )}
                {sel && (
                  <small style={{ display: 'block', color: '#4a5870', marginTop: 8 }}>
                    Driver and vehicle number are taken from the vehicle record automatically. Override below only if needed.
                  </small>
                )}
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Driver Name (optional override)</label>
                  <input value={f.driver_name || ''} placeholder={sel?.driver_name || 'From vehicle record'}
                    onChange={(e) => setForm(assigning.request_id, 'driver_name', e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Driver Contact (optional override)</label>
                  <input value={f.driver_contact || ''} placeholder={sel?.driver_mobile || ''}
                    onChange={(e) => setForm(assigning.request_id, 'driver_contact', e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label>Re-assign To (optional)</label>
                <select value={f.assigned_to || ''} onChange={(e) => setForm(assigning.request_id, 'assigned_to', e.target.value)}>
                  <option value="">Keep current ({sel?.assigned_to || '—'})</option>
                  {ASSIGNMENT_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              {blockedIds[assigning.request_id] && <div className="alert alert-error">{blockedIds[assigning.request_id]}</div>}
              <div className="form-actions">
                <button className="btn btn-primary" disabled={busyId === assigning.request_id || !f.vehicle_id}
                  onClick={() => handleAssign(assigning.request_id)}>
                  {busyId === assigning.request_id ? 'Assigning…' : '✅ Confirm Assignment'}
                </button>
                <button className="btn btn-secondary" onClick={() => setAssigning(null)}>Cancel</button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default VehicleSection;
