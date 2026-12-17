import React, { useState, useEffect } from 'react';
import { travelAPI } from '../../api/Api';

const MAKES = [
  'Toyota Hilux Revo', 'Toyota Hilux Vego', 'Toyota Corolla GLI', 'Toyota Corolla XLI',
  'Toyota Yaris', 'Honda City', 'Suzuki WagonR', 'Suzuki Cultus',
  'Suzuki Bolan', 'Suzuki Mehran', 'Suzuki Jimny',
];
const MODEL_YEARS = ['2010', '2011', '2012', '2013', '2014', '2015', '2016', '2017', '2018', '2019', '2020', '2021', '2022'];
const ASSIGNED_TO = ['GM/Head', 'Section Manager', 'Team Lead', 'CRE', 'RE', 'ARE', 'Site Staff', 'Office Employee', 'Pool'];

const EMPTY = {
  cpac_make: '', actual_make: '', cpac_model_year: '', actual_model_year: '',
  cpac_registration_number: '', actual_registration_number: '', assigned_to: '',
  driver_name: '', driver_license_number: '', driver_cnic: '', driver_mobile: '',
  renter_name: '', renter_cnic: '', renter_mobile: '', renter_ntn: '',
  contract_amount: '', registration_copy: null, rental_agreement: null, cpac_approval: null,
};

const AddVehiclePage = () => {
  const [vehicles, setVehicles] = useState([]);
  const [tab, setTab] = useState('individual'); // 'individual' | 'import'
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [importFile, setImportFile] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [importBusy, setImportBusy] = useState(false);
  const [editingMissing, setEditingMissing] = useState([]);

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const fetchVehicles = async () => {
    try {
      const res = await travelAPI.getVehicles();
      setVehicles(res.data.vehicles || []);
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to load vehicles.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchVehicles(); }, []);

  const set = (field, value) => setForm((p) => ({ ...p, [field]: value }));

  const buildPayload = () => {
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') fd.append(k, v);
    });
    return fd;
  };

  const validate = () => {
    if (!form.cpac_make) return 'CPAC Approved Vehicle Make is required.';
    if (!form.actual_make) return 'Actual Vehicle Make is required.';
    if (!form.cpac_model_year) return 'CPAC Approved Vehicle Model is required.';
    if (!form.actual_model_year) return 'Actual Vehicle Model is required.';
    if (!form.cpac_registration_number?.trim()) return 'CPAC Approved Vehicle Registration Number is required.';
    if (!form.actual_registration_number?.trim()) return 'Actual Vehicle Registration Number is required.';
    if (!form.assigned_to) return 'Vehicle Assigned to is required.';
    if (!form.driver_name?.trim()) return "Driver's Name is required.";
    if (form.driver_cnic && !/^\d{13}$/.test(form.driver_cnic)) return "Driver's CNIC must be exactly 13 digits.";
    if (form.driver_mobile && !/^\d{11}$/.test(form.driver_mobile)) return "Driver's Mobile Number must be exactly 11 digits.";
    if (form.renter_cnic && !/^\d{13}$/.test(form.renter_cnic)) return "Renter's CNIC must be exactly 13 digits.";
    if (form.renter_mobile && !/^\d{11}$/.test(form.renter_mobile)) return "Renter's Mobile Number must be exactly 11 digits.";
    if (form.contract_amount && isNaN(Number(form.contract_amount))) return 'Contract Amount must be a numeric value.';
    // All three attachments are mandatory on every save. When editing an
    // imported vehicle, uploading the missing ones is the point of the edit,
    // so files must be chosen for any attachment the vehicle does not have.
    if (!editingId) {
      if (!form.registration_copy) return 'Registration Copy (PDF) is required.';
      if (!form.rental_agreement) return 'Rental Agreement (PDF) is required.';
      if (!form.cpac_approval) return 'CPAC Approval Copy (PDF) is required.';
    }
    return null;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const err = validate();
    if (err) { showToast('error', err); return; }
    setBusy(true);
    try {
      if (editingId) {
        await travelAPI.updateVehicle(editingId, buildPayload());
        showToast('success', 'Vehicle updated successfully.');
      } else {
        const res = await travelAPI.createVehicle(buildPayload());
        showToast('success', res.data?.message || 'Vehicle saved successfully.');
      }
      setForm(EMPTY);
      setEditingId(null);
      fetchVehicles();
    } catch (e2) {
      const d = e2.response?.data;
      const msg = typeof d === 'string' ? d : d?.error || Object.values(d || {})[0] || 'Failed to save the vehicle.';
      showToast('error', Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    if (!importFile) { showToast('error', 'Please choose an Excel (.xlsx) file first.'); return; }
    setImportBusy(true);
    setImportResult(null);
    try {
      const fd = new FormData();
      fd.append('file', importFile);
      const res = await travelAPI.importVehicles(fd);
      setImportResult(res.data);
      showToast('success', res.data?.message || 'Import finished.');
      setImportFile(null);
      fetchVehicles();
      document.getElementById('vehicle-import-file').value = '';
    } catch (e2) {
      showToast('error', e2.response?.data?.error || 'Failed to import vehicles.');
    } finally {
      setImportBusy(false);
    }
  };

  const downloadTemplate = async () => {
    try {
      await travelAPI.downloadVehicleImportTemplate();
      showToast('success', 'Template downloaded. Fill it in and upload it here.');
    } catch (e2) {
      showToast('error', 'Failed to download the template.');
    }
  };

  // Attachments the vehicle still does not have (e.g. after a bulk import).
  const missingDocs = (v) =>
    [
      ['registration_copy', 'Registration Copy'],
      ['rental_agreement', 'Rental Agreement'],
      ['cpac_approval', 'CPAC Approval'],
    ]
      .filter(([f]) => !v[f])
      .map(([, label]) => label);

  const startEdit = (v) => {
    setEditingId(v.id);
    setEditingMissing(missingDocs(v));
    setForm({
      cpac_make: v.cpac_make, actual_make: v.actual_make,
      cpac_model_year: v.cpac_model_year, actual_model_year: v.actual_model_year,
      cpac_registration_number: v.cpac_registration_number,
      actual_registration_number: v.actual_registration_number,
      assigned_to: v.assigned_to || '', driver_name: v.driver_name || '',
      driver_license_number: v.driver_license_number || '',
      driver_cnic: v.driver_cnic || '', driver_mobile: v.driver_mobile || '',
      renter_name: v.renter_name || '', renter_cnic: v.renter_cnic || '',
      renter_mobile: v.renter_mobile || '', renter_ntn: v.renter_ntn || '',
      contract_amount: v.contract_amount ?? '', registration_copy: null, rental_agreement: null, cpac_approval: null,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this vehicle?')) return;
    try {
      await travelAPI.deleteVehicle(id);
      showToast('success', 'Vehicle deleted.');
      fetchVehicles();
    } catch (e2) {
      showToast('error', e2.response?.data?.error || 'Failed to delete the vehicle.');
    }
  };

  const docUrl = (v) => (v && typeof v === 'string' ? v : '');

  const printQr = (v) => {
    const win = window.open('', '_blank', 'width=420,height=560');
    if (!win) return;
    win.document.write(`
      <html><head><title>Vehicle QR — ${v.cpac_registration_number}</title></head>
      <body style="font-family:Arial,sans-serif;text-align:center;padding:24px">
        <h2 style="color:#0b3d2e;margin-bottom:4px">NESPAK — Vehicle QR</h2>
        <p style="margin:0 0 12px">${v.cpac_make} · ${v.cpac_model_year}</p>
        <h1 style="margin:0 0 16px">${v.cpac_registration_number}</h1>
        <img src="${v.qr_code}" style="width:320px;height:320px" />
        <p style="margin-top:12px;font-size:12px;color:#64748b">Scan this QR code with any phone camera<br/>to open the vehicle record.</p>
        <script>window.onload = () => window.print();</script>
      </body></html>`);
    win.document.close();
  };

  return (
    <div className="page-container">
      {toast && (
        <div className={`toast toast-${toast.type}`} role="alert">
          <span className="toast-icon">{toast.type === 'success' ? '✅' : '⚠️'}</span>
          <span>{toast.text}</span>
          <button className="toast-close" onClick={() => setToast(null)}>&times;</button>
        </div>
      )}
      <h1 className="page-title">Add Vehicle</h1>
      <p style={{ color: '#64748b', marginBottom: 16 }}>
        Configure vehicles here. Once saved, a vehicle becomes available to the Vehicle Section for assignment.
      </p>

      <div className="tab-bar" style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button
          className={`btn ${tab === 'individual' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('individual')}
        >🚗 Individual Addition</button>
        <button
          className={`btn ${tab === 'import' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('import')}
        >📥 Import Data (Excel)</button>
      </div>

      {tab === 'import' && (
        <form className="form-card" onSubmit={handleImport} encType="multipart/form-data">
          <h3 style={{ marginTop: 0 }}>Bulk Vehicle Import</h3>
          <p style={{ color: '#64748b' }}>
            Download the Excel template, fill it with vehicle data (all vehicle fields are included as columns),
            then upload it here to add vehicles in bulk. The template also has a <strong>Field Guide</strong> sheet
            describing every column.
          </p>
          <div className="alert alert-info modern" role="alert" style={{ marginBottom: 8 }}>
            📎 The three attachments (Registration Copy, Rental Agreement, CPAC Approval) cannot be part of the
            Excel import — they are uploaded individually afterwards via the <strong>Edit</strong> action on each
            imported vehicle. All three remain mandatory.
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Step 1 — Download the template</label>
              <button type="button" className="btn btn-secondary" onClick={downloadTemplate}>
                ⬇️ Download Excel Template (.xlsx)
              </button>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Step 2 — Upload the filled template</label>
              <input id="vehicle-import-file" type="file" accept=".xlsx,.xlsm"
                onChange={(e) => setImportFile(e.target.files[0] || null)} />
              <small style={{ color: '#64748b' }}>
                Only .xlsx files produced from the template are accepted. Duplicate registration numbers are skipped.
              </small>
            </div>
          </div>
          <div className="action-buttons">
            <button type="submit" className="btn btn-primary" disabled={importBusy}>
              {importBusy ? 'Importing...' : '📥 Upload & Import Vehicles'}
            </button>
          </div>
          {importResult && (
            <div style={{ marginTop: 16 }}>
              <div className="alert alert-info modern" role="alert">
                ✅ {importResult.created} vehicle(s) created
                {importResult.skipped?.length > 0 && ` — ${importResult.skipped.length} row(s) skipped`}.
              </div>
              {importResult.skipped?.length > 0 && (
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead><tr><th>Excel Row</th><th>Problem</th></tr></thead>
                    <tbody>
                      {importResult.skipped.map((s, i) => (
                        <tr key={i}><td>{s.row}</td><td>{s.error}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </form>
      )}

      {tab === 'individual' && (
      <form className="form-card" onSubmit={handleSave} encType="multipart/form-data">
        {editingId && (
          <div className="alert alert-info modern" role="alert" style={{ marginBottom: 12 }}>
            Editing vehicle #{editingId} — all three attachments are mandatory.
            {' '}Existing documents are kept unless you choose a replacement file.
          </div>
        )}
        <div className="form-row">
          <div className="form-group">
            <label>CPAC Approved Vehicle Make *</label>
            <select value={form.cpac_make} onChange={(e) => set('cpac_make', e.target.value)} required>
              <option value="">Select make</option>
              {MAKES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Actual Vehicle Make *</label>
            <select value={form.actual_make} onChange={(e) => set('actual_make', e.target.value)} required>
              <option value="">Select make</option>
              {MAKES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>CPAC Approved Vehicle Model *</label>
            <select value={form.cpac_model_year} onChange={(e) => set('cpac_model_year', e.target.value)} required>
              <option value="">Select model</option>
              {MODEL_YEARS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Actual Vehicle Model *</label>
            <select value={form.actual_model_year} onChange={(e) => set('actual_model_year', e.target.value)} required>
              <option value="">Select model</option>
              {MODEL_YEARS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>CPAC Approved Vehicle Registration Number *</label>
            <input value={form.cpac_registration_number} onChange={(e) => set('cpac_registration_number', e.target.value)}
              placeholder="e.g. LEA-4521" required />
          </div>
          <div className="form-group">
            <label>Actual Vehicle Registration Number *</label>
            <input value={form.actual_registration_number} onChange={(e) => set('actual_registration_number', e.target.value)}
              placeholder="e.g. LEA-4521" required />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Vehicle Assigned to *</label>
            <select value={form.assigned_to} onChange={(e) => set('assigned_to', e.target.value)} required>
              <option value="">Select assignment</option>
              {ASSIGNED_TO.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="form-group" />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Driver's Name *</label>
            <input value={form.driver_name} onChange={(e) => set('driver_name', e.target.value)} placeholder="Driver name" required />
          </div>
          <div className="form-group">
            <label>Driver's License Number</label>
            <input value={form.driver_license_number} onChange={(e) => set('driver_license_number', e.target.value)} placeholder="e.g. LHR-2019-123456" />
          </div>
          <div className="form-group">
            <label>Driver's CNIC</label>
            <input value={form.driver_cnic} onChange={(e) => set('driver_cnic', e.target.value.replace(/\D/g, '').slice(0, 13))}
              placeholder="13 digits" inputMode="numeric" />
          </div>
          <div className="form-group">
            <label>Driver's Mobile Number</label>
            <input value={form.driver_mobile} onChange={(e) => set('driver_mobile', e.target.value.replace(/\D/g, '').slice(0, 11))}
              placeholder="11 digits e.g. 03001234567" inputMode="numeric" />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Renter's Name</label>
            <input value={form.renter_name} onChange={(e) => set('renter_name', e.target.value)} placeholder="Renter name" />
          </div>
          <div className="form-group">
            <label>Renter's CNIC</label>
            <input value={form.renter_cnic} onChange={(e) => set('renter_cnic', e.target.value.replace(/\D/g, '').slice(0, 13))}
              placeholder="13 digits" inputMode="numeric" />
          </div>
          <div className="form-group">
            <label>Renter's Mobile Number</label>
            <input value={form.renter_mobile} onChange={(e) => set('renter_mobile', e.target.value.replace(/\D/g, '').slice(0, 11))}
              placeholder="11 digits" inputMode="numeric" />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Renter's NTN Number</label>
            <input value={form.renter_ntn} onChange={(e) => set('renter_ntn', e.target.value)} placeholder="e.g. 1234567-8" />
          </div>
          <div className="form-group">
            <label>Contract Amount (PKR)</label>
            <input type="number" step="0.01" min="0" value={form.contract_amount}
              onChange={(e) => set('contract_amount', e.target.value)} placeholder="e.g. 150000" />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Registration Copy (PDF) *</label>
            <input type="file" accept="application/pdf" onChange={(e) => set('registration_copy', e.target.files[0] || null)} />
            {editingId ? (
              <small style={{ color: '#4a5870' }}>
                {form.registration_copy ? 'Will be replaced with the selected file.' : 'Existing copy kept if unchanged.'}
              </small>
            ) : null}
          </div>
          <div className="form-group">
            <label>Rental Agreement (PDF) *</label>
            <input type="file" accept="application/pdf" onChange={(e) => set('rental_agreement', e.target.files[0] || null)} />
            {editingId ? (
              <small style={{ color: '#4a5870' }}>
                {form.rental_agreement ? 'Will be replaced with the selected file.' : 'Existing agreement kept if unchanged.'}
              </small>
            ) : null}
          </div>
          <div className="form-group">
            <label>CPAC Approval Copy (PDF) *</label>
            <input type="file" accept="application/pdf" onChange={(e) => set('cpac_approval', e.target.files[0] || null)} />
            {editingId ? (
              <small style={{ color: '#4a5870' }}>
                {form.cpac_approval ? 'Will be replaced with the selected file.' : 'Existing copy kept if unchanged.'}
              </small>
            ) : null}
          </div>
        </div>
        {editingId && editingMissing.length > 0 && (
          <div className="alert alert-info modern" role="alert" style={{ marginTop: 8 }}>
            ⚠️ Missing attachments for this vehicle: <strong>{editingMissing.join(', ')}</strong>.
            Please choose the file(s) above — all three documents are mandatory before the vehicle can be saved.
          </div>
        )}
        <div className="action-buttons">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving...' : editingId ? '💾 Update Vehicle' : '💾 Save Vehicle'}
          </button>
          {editingId && (
            <button type="button" className="btn btn-secondary" onClick={() => { setEditingId(null); setForm(EMPTY); }}>
              Cancel
            </button>
          )}
        </div>
      </form>
      )}

      <h2 style={{ marginTop: 32, marginBottom: 8 }}>Configured Vehicles</h2>
      {loading ? <div className="loading">Loading vehicles...</div> : vehicles.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🚗</span>
          <p>No vehicles configured yet.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Make</th><th>Model</th><th>Reg. Number</th><th>Assigned To</th>
                <th>Driver</th><th>Renter</th><th>Contract (PKR)</th><th>Status</th><th>Docs</th><th>QR Code</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v.id}>
                  <td>{v.cpac_make}{v.actual_make !== v.cpac_make ? ` (actual: ${v.actual_make})` : ''}</td>
                  <td>{v.cpac_model_year}{v.actual_model_year !== v.cpac_model_year ? ` (actual: ${v.actual_model_year})` : ''}</td>
                  <td>{v.cpac_registration_number}{v.actual_registration_number && v.actual_registration_number !== v.cpac_registration_number ? ` (actual: ${v.actual_registration_number})` : ''}</td>
                  <td>{v.assigned_to || '-'}</td>
                  <td>{v.driver_name || '-'}{v.driver_mobile ? <><br /><small>{v.driver_mobile}</small></> : null}</td>
                  <td>{v.renter_name || '-'}{v.renter_mobile ? <><br /><small>{v.renter_mobile}</small></> : null}</td>
                  <td>{v.contract_amount ? Number(v.contract_amount).toLocaleString() : '-'}</td>
                  <td>
                    <span className={`status-badge ${v.available ? 'status-approved' : 'status-pending'}`}>
                      {v.available ? 'Available' : 'Assigned'}
                    </span>
                  </td>
                  <td>
                    {docUrl(v.registration_copy) && <a href={v.registration_copy} target="_blank" rel="noreferrer">Registration</a>}
                    {' '}
                    {docUrl(v.rental_agreement) && <a href={v.rental_agreement} target="_blank" rel="noreferrer">Agreement</a>}
                    {' '}
                    {docUrl(v.cpac_approval) && <a href={v.cpac_approval} target="_blank" rel="noreferrer">CPAC</a>}
                    {missingDocs(v).length > 0 && (
                      <div style={{ marginTop: 4 }}>
                        <span className="status-badge status-pending" title="Upload via Edit — all three attachments are mandatory">
                          ⚠️ Missing: {missingDocs(v).join(', ')}
                        </span>
                      </div>
                    )}
                    {missingDocs(v).length === 3 && !docUrl(v.registration_copy) && !docUrl(v.rental_agreement) && !docUrl(v.cpac_approval) && null}
                  </td>
                  <td>
                    {v.qr_code ? (
                      <>
                        <img src={v.qr_code} alt="Vehicle QR" style={{ width: 64, height: 64, cursor: 'pointer', borderRadius: 6, border: '1px solid #e2e8f0' }}
                          onClick={() => window.open(v.qr_code, '_blank')} title="Click to enlarge / scan" />
                        <br />
                        <button className="btn btn-sm btn-secondary" style={{ marginTop: 4 }} onClick={() => printQr(v)}>🖨 Print</button>
                      </>
                    ) : '-'}
                  </td>
                  <td className="actions-cell">
                    <button className="btn btn-sm btn-secondary" onClick={() => startEdit(v)}>Edit</button>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDelete(v.id)}>Delete</button>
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

export default AddVehiclePage;
