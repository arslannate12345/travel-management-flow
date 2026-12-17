import React, { useState, useEffect } from 'react';
import { travelAPI, configAPI } from '../../api/Api';
import { useAuth } from '../../context/AuthContext';

const CrudAdmin = ({ title, getFn, createFn, updateFn, deleteFn, getListFn }) => {
  const [items, setItems] = useState([]);
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchItems = async () => {
    try {
      const res = await getListFn();
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchItems(); }, []);

  const handleSave = async () => {
    try {
      const data = { ...formData };
      if (editing) {
        await updateFn(editing, data);
      } else {
        await createFn(data);
      }
      setFormData({ name: '', description: '' });
      setEditing(null);
      fetchItems();
    } catch (err) { console.error(err); }
  };

  const startEdit = (item) => {
    setEditing(item.id);
    setFormData({ name: item.name || '', description: item.description || '' });
  };

  const deleteItem = async (id) => {
    if (!window.confirm('Delete this item?')) return;
    try {
      await deleteFn(id);
      fetchItems();
    } catch (err) { console.error(err); }
  };

  return (
    <div className="page-container">
      <h1 className="page-title">{title}</h1>
      <form className="form-card" onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
        <div className="form-row">
          <div className="form-group">
            <label>Name</label>
            <input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required placeholder={`Enter ${title.toLowerCase()} name`} />
          </div>
          <div className="form-group">
            <label>Description</label>
            <input value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Description" />
          </div>
          <div className="form-group" style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Add'}</button>
            {editing && <button type="button" className="btn btn-secondary" onClick={() => { setEditing(null); setFormData({ name: '', description: '' }); }}>Cancel</button>}
          </div>
        </div>
      </form>
      {loading ? <div className="loading">Loading...</div> : (
        <div className="table-wrapper" style={{ marginTop: 16 }}>
          <table className="data-table">
            <thead><tr><th>Name</th><th>Description</th><th>Actions</th></tr></thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.description || '-'}</td>
                  <td className="actions-cell">
                    <button className="btn btn-sm btn-secondary" onClick={() => startEdit(item)}>Edit</button>
                    <button className="btn btn-sm btn-danger" onClick={() => deleteItem(item.id)}>Delete</button>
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

const ConfigPage = () => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div className="page-container">
        <h1 className="page-title">Configuration</h1>
      </div>
      <CrudAdmin
        title="Companies"
        getListFn={configAPI.getCompanies}
        createFn={configAPI.createCompany}
        updateFn={configAPI.updateCompany}
        deleteFn={configAPI.deleteCompany}
      />
      <CrudAdmin
        title="Travel Modes"
        getListFn={configAPI.getModes}
        createFn={configAPI.createMode}
        updateFn={configAPI.updateMode}
        deleteFn={configAPI.deleteMode}
      />
      <CrudAdmin
        title="Destinations"
        getListFn={configAPI.getDestinations}
        createFn={configAPI.createDestination}
        updateFn={configAPI.updateDestination}
        deleteFn={configAPI.deleteDestination}
      />
      <CrudAdmin
        title="Purposes"
        getListFn={configAPI.getPurposes}
        createFn={configAPI.createPurpose}
        updateFn={configAPI.updatePurpose}
        deleteFn={configAPI.deletePurpose}
      />
      <CrudAdmin
        title="Accommodations"
        getListFn={configAPI.getAccommodations}
        createFn={configAPI.createAccommodation}
        updateFn={configAPI.updateAccommodation}
        deleteFn={configAPI.deleteAccommodation}
      />
    </div>
  );
};

export default ConfigPage;
