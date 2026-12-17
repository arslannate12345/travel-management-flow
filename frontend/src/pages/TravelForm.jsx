import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { travelAPI, configAPI } from '../api/Api';
import { useAuth } from '../context/AuthContext';

const TimePicker = ({ label, value, onChange, error, min }) => {
  // value is 'HH:MM' (24h). Split into 12h components for friendly pickers.
  let hh = '', mm = '', ap = 'AM';
  if (value) {
    const [H, M] = value.split(':').map(Number);
    ap = H >= 12 ? 'PM' : 'AM';
    hh = String(H % 12 === 0 ? 12 : H % 12);
    mm = String(M).padStart(2, '0');
  }
  const set = (nh, nm, nap) => {
    const hour = nh === '' || nm === '' ? '' : `${String(nap === 'PM' ? (nh % 12) + 12 : nh % 12).padStart(2, '0')}:${nm}`;
    onChange(hour);
  };
  const minTime = min ? `${String(min.getHours()).padStart(2, '0')}:${String(min.getMinutes()).padStart(2, '0')}` : null;
  return (
    <div className="form-group">
      <label>{label} *</label>
      <div className="time-picker">
        <select className="tp-part" value={hh} aria-label="Hour"
          onChange={(e) => set(e.target.value ? Number(e.target.value) : '', mm === '' ? '00' : mm, ap)}>
          <option value="">HH</option>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
            <option key={h} value={h}>{String(h).padStart(2, '0')}</option>
          ))}
        </select>
        <span className="tp-colon">:</span>
        <select className="tp-part" value={mm} aria-label="Minutes"
          onChange={(e) => set(hh === '' ? 12 : Number(hh), e.target.value, ap)}>
          <option value="">MM</option>
          {Array.from({ length: 60 }, (_, i) => i).map((m) => (
            <option key={m} value={String(m).padStart(2, '0')}>{String(m).padStart(2, '0')}</option>
          ))}
        </select>
        <div className="tp-ampm">
          <button type="button" className={`tp-am${ap === 'AM' ? ' on' : ''}`}
            onClick={() => set(hh === '' ? 12 : Number(hh), mm === '' ? '00' : mm, 'AM')}>AM</button>
          <button type="button" className={`tp-pm${ap === 'PM' ? ' on' : ''}`}
            onClick={() => set(hh === '' ? 12 : Number(hh), mm === '' ? '00' : mm, 'PM')}>PM</button>
        </div>
      </div>
      {minTime && value && value < minTime && (
        <span className="error-text">Time must be after Time From</span>
      )}
      {error && <span className="error-text">{error}</span>}
    </div>
  );
};

const TravelForm = ({ editId }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState({
    destinations: [],
    modes: [],
    accommodations: [],
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [successModal, setSuccessModal] = useState(null);

  const [formData, setFormData] = useState({
    purpose: '',
    place_site: '',
    duration_from: '',
    duration_to: '',
    mode_of_travel: '',
    accommodation: '',
    remarks: '',
    within_city: false,
    time_from: '',
    time_to: '',
  });

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const [destRes, modeRes, accRes] = await Promise.all([
          configAPI.getDestinations(),
          configAPI.getModes(),
          configAPI.getAccommodations(),
        ]);
        setConfig({
          destinations: destRes.data,
          modes: modeRes.data,
          accommodations: accRes.data,
        });
      } catch (err) {
        console.error(err);
      }
    };
    fetchConfig();

    if (editId) {
      const fetchEdit = async () => {
        try {
          const res = await travelAPI.getRequest(editId);
          const req = res.data;
          setFormData({
            purpose: req.purpose || '',
            place_site: req.place_site ? String(req.place_site) : '',
            duration_from: req.duration_from || '',
            duration_to: req.duration_to || '',
            mode_of_travel: req.mode_of_travel ? String(req.mode_of_travel) : '',
            accommodation: req.accommodation ? String(req.accommodation) : (req.within_city ? 'NA' : ''),
            remarks: req.remarks || '',
            within_city: req.within_city || false,
            time_from: req.time_from || '',
            time_to: req.time_to || '',
          });
        } catch (err) {
          console.error(err);
        }
      };
      fetchEdit();
    }
  }, [editId]);

  const isWithinCity = formData.within_city || formData.place_site === 'WITHIN_CITY';

  const handleChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      // If Duration From moves past the selected Duration To, clear Duration To
      if (field === 'duration_from' && next.duration_to && value && value > next.duration_to) {
        next.duration_to = '';
      }
      return next;
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.purpose?.trim()) errs.purpose = 'Purpose is required';
    if (!formData.within_city && !formData.place_site) errs.place_site = 'Place/Site is required';
    if (isWithinCity) {
      if (!formData.time_from) errs.time_from = 'Time From is required for Within City travel';
      if (!formData.time_to) errs.time_to = 'Time To is required for Within City travel';
      if (formData.time_from && formData.time_to && formData.time_from >= formData.time_to) {
        errs.time_to = 'Time To must be after Time From';
      }
    }
    if (!formData.duration_from) errs.duration_from = isWithinCity ? 'Date is required' : 'Duration From is required';
    if (!isWithinCity && !formData.duration_to) errs.duration_to = 'Duration To is required';
    if (!formData.mode_of_travel) errs.mode_of_travel = 'Mode of Travel is required';
    if (!formData.accommodation) errs.accommodation = 'Accommodation is required';

    if (formData.duration_from && formData.duration_to) {
      const from = new Date(formData.duration_from);
      const to = new Date(formData.duration_to);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (from < today) errs.duration_from = 'Date cannot be in the past';
      if (to < today) errs.duration_to = 'Date cannot be in the past';
      if (from > to) errs.duration_to = 'End date must be after start date';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const data = {
        ...formData,
        within_city: isWithinCity,
        place_site: (!isWithinCity && Number(formData.place_site)) || null,
        mode_of_travel: Number(formData.mode_of_travel) || null,
        accommodation: formData.accommodation === 'NA' ? null : (Number(formData.accommodation) || null),
        duration_to: isWithinCity ? formData.duration_from : formData.duration_to,
        time_from: isWithinCity ? formData.time_from : null,
        time_to: isWithinCity ? formData.time_to : null,
      };

      if (editId) {
        await travelAPI.updateRequest(editId, data);
        setSuccessModal({
          type: 'update',
          text: 'Your travel request has been updated successfully.',
        });
      } else {
        const res = await travelAPI.createRequest(data);
        await travelAPI.submitRequest(res.data.id);
        setSuccessModal({
          type: 'submit',
          text: 'Travel request submitted successfully! It is now awaiting Team Lead approval and will then be forwarded to Monitoring & Control and the DC for final approval.',
        });
        return;
      }
      navigate('/travel/my');
    } catch (err) {
      setErrors({ submit: err.response?.data?.detail || 'Failed to save request' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      {successModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <span className="modal-icon">✅</span>
            <h3>Success!</h3>
            <p>{successModal.text}</p>
            <button
              className="btn btn-primary"
              onClick={() => {
                setSuccessModal(null);
                navigate('/travel/my');
              }}
            >
              Go to My Requests
            </button>
          </div>
        </div>
      )}
      <h1 className="page-title">{editId ? 'Edit Travel Request' : 'New Travel Request'}</h1>

      <form className="form-card" onSubmit={handleSubmit}>
        <div className="form-section">
          <h3>Employee Information</h3>
          <div className="form-row">
            <div className="form-group read-only">
              <label>Name</label>
              <input type="text" value={user?.full_name || ''} disabled />
            </div>
            <div className="form-group read-only">
              <label>Designation</label>
              <input type="text" value={user?.designation || ''} disabled />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group read-only">
              <label>Grade</label>
              <input type="text" value={user?.grade || ''} disabled />
            </div>
            <div className="form-group read-only">
              <label>Employee Code</label>
              <input type="text" value={user?.employee_code || ''} disabled />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group read-only">
              <label>Company Name</label>
              <input type="text" value={user?.company_name || ''} disabled />
            </div>
            <div className="form-group read-only">
              <label>Section</label>
              <input type="text" value={user?.section || ''} disabled />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>Travel Details</h3>
          <div className="form-group">
            <label>Purpose *</label>
            <textarea
              value={formData.purpose}
              onChange={(e) => handleChange('purpose', e.target.value)}
              placeholder="Enter the purpose of travel"
              rows="3"
            />
            {errors.purpose && <span className="error-text">{errors.purpose}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Place/Site *</label>
              <select
                value={isWithinCity ? 'WITHIN_CITY' : formData.place_site}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === 'WITHIN_CITY') {
                    setFormData((prev) => ({ ...prev, within_city: true, place_site: 'WITHIN_CITY' }));
                  } else {
                    setFormData((prev) => ({ ...prev, within_city: false, place_site: v, time_from: '', time_to: '' }));
                  }
                  if (errors.place_site) setErrors((prev) => ({ ...prev, place_site: '' }));
                }}
              >
                <option value="">Select Place/Site</option>
                <option value="WITHIN_CITY">🏙️ Within City</option>
                {config.destinations.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              {errors.place_site && <span className="error-text">{errors.place_site}</span>}
            </div>
            <div className="form-group">
              <label>{isWithinCity ? '📅 Date *' : 'Duration From *'}</label>
              <input
                type="date"
                value={formData.duration_from}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => handleChange('duration_from', e.target.value)}
              />
              {errors.duration_from && <span className="error-text">{errors.duration_from}</span>}
            </div>
          </div>

          {!isWithinCity && (
            <div className="form-row">
              <div className="form-group">
                <label>Duration To *</label>
                <input
                  type="date"
                  value={formData.duration_to}
                  min={formData.duration_from || new Date().toISOString().split('T')[0]}
                  onChange={(e) => handleChange('duration_to', e.target.value)}
                />
                {errors.duration_to && <span className="error-text">{errors.duration_to}</span>}
              </div>
              <div className="form-group read-only">
                <label>Days</label>
                <input
                  type="text"
                  value={
                    formData.duration_from && formData.duration_to
                      ? Math.max(0, (new Date(formData.duration_to) - new Date(formData.duration_from)) / (1000 * 60 * 60 * 24))
                      : ''
                  }
                  disabled
                />
              </div>
            </div>
          )}

          {isWithinCity && (
            <div className="form-row">
              <TimePicker label="⏰ Time From" value={formData.time_from}
                onChange={(v) => handleChange('time_from', v)}
                error={errors.time_from} />
              <TimePicker label="⏰ Time To" value={formData.time_to} min={formData.time_from}
                onChange={(v) => handleChange('time_to', v)}
                error={errors.time_to} />
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label>Mode of Travel *</label>
              <select
                value={formData.mode_of_travel}
                onChange={(e) => handleChange('mode_of_travel', e.target.value)}
              >
                <option value="">Select Mode</option>
                {config.modes.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
              {errors.mode_of_travel && <span className="error-text">{errors.mode_of_travel}</span>}
            </div>
            <div className="form-group">
              <label>Accommodation *</label>
              <select
                value={formData.accommodation}
                onChange={(e) => handleChange('accommodation', e.target.value)}
              >
                <option value="">Select Accommodation</option>
                <option value="NA">N/A</option>
                {config.accommodations.filter((a) => a.name !== 'N/A').map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
              {errors.accommodation && <span className="error-text">{errors.accommodation}</span>}
            </div>
          </div>

          <div className="form-group">
            <label>Remarks</label>
            <textarea
              value={formData.remarks}
              onChange={(e) => handleChange('remarks', e.target.value)}
              placeholder="Any additional remarks"
              rows="2"
            />
          </div>

          {errors.submit && <div className="alert alert-error">{errors.submit}</div>}

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : editId ? 'Update' : 'Submit Request'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/travel/my')}>
              Cancel
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default TravelForm;
