import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const demoAccounts = [
  { user: 'admin', label: 'Admin', icon: '🛡️' },
  { user: 'tl', label: 'Team Lead', icon: '🧭' },
  { user: 'mc', label: 'M & C', icon: '📊' },
  { user: 'cm', label: 'DC', icon: '🏗️' },
  { user: 'gm', label: 'GM', icon: '📈' },
  { user: 'finance', label: 'Finance', icon: '💰' },
  { user: 'vehicle', label: 'Vehicle Section', icon: '🚐' },
  { user: 'driver', label: 'Driver', icon: '🛞' },
  { user: 'employee', label: 'Employee', icon: '🧳' },
];

/* Inline brand illustrations, matching the official sign-in template */
const RideArt = ({ mode }) => {
  const road = (
    <path d="M10 148H390" stroke="#e3a9b5" strokeWidth="3" strokeDasharray="22 14" />
  );
  if (mode === 'air') {
    return (
      <svg viewBox="0 0 400 160" role="img" aria-label="Aircraft">
        <path d="M45 80q0-16 30-16h245q42 4 45 20-8 14-45 14H100q-40-2-55-18z" fill="#fbeef0" />
        <path d="M60 68L48 22h28l45 44zM170 92l-45 44h32l80-44z" fill="#e3a9b5" />
        <path d="M130 76h8m16 0h8m16 0h8m16 0h8m16 0h8m16 0h8M316 74h20" stroke="#a8334d" strokeWidth="8" strokeLinecap="round" />
        {road}
      </svg>
    );
  }
  if (mode === 'car') {
    return (
      <svg viewBox="0 0 400 160" role="img" aria-label="Car">
        <path d="M60 122V96q0-10 14-12l40-6 36-32q6-5 16-5h62q10 0 17 7l31 32 40 8q18 4 18 20v14z" fill="#fbeef0" />
        <path d="M134 76l28-24h28v24zM200 52h42l24 24h-66z" fill="#a8334d" />
        <circle cx="116" cy="124" r="17" fill="#14213d" stroke="#ffffff" strokeWidth="3" />
        <circle cx="116" cy="124" r="6" fill="#e3a9b5" />
        <circle cx="280" cy="124" r="17" fill="#14213d" stroke="#ffffff" strokeWidth="3" />
        <circle cx="280" cy="124" r="6" fill="#e3a9b5" />
        {road}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 400 160" role="img" aria-label="Coach">
      <rect x="50" y="34" width="300" height="90" rx="16" fill="#fbeef0" />
      <path d="M68 50h46v32H68zM124 50h46v32h-46zM180 50h46v32h-46zM236 50h46v32h-46zM292 50h42v44h-42z" fill="#a8334d" />
      <path d="M50 100h300v8H50z" fill="#e08a00" />
      <circle cx="108" cy="124" r="17" fill="#14213d" stroke="#ffffff" strokeWidth="3" />
      <circle cx="108" cy="124" r="6" fill="#e3a9b5" />
      <circle cx="288" cy="124" r="17" fill="#14213d" stroke="#ffffff" strokeWidth="3" />
      <circle cx="288" cy="124" r="6" fill="#e3a9b5" />
      {road}
    </svg>
  );
};

const rideCopy = {
  air: { strong: 'Air travel.', text: ' Request flights, track approvals and receive tickets.' },
  car: { strong: 'Official vehicle.', text: ' Book a car and driver for local or outstation duty.' },
  bus: { strong: 'Group transport.', text: ' Arrange coaches for site visits and team movements.' },
};

const Login = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [activeChip, setActiveChip] = useState(null);
  const [mode, setMode] = useState('car');

  /* Remember last used employee ID on this device */
  useEffect(() => {
    const saved = localStorage.getItem('tms_remember_id');
    if (saved) {
      setUsername(saved);
      setRemember(true);
      setActiveChip(demoAccounts.find((a) => a.user === saved)?.user || null);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (remember) {
        localStorage.setItem('tms_remember_id', username);
      } else {
        localStorage.removeItem('tms_remember_id');
      }
      await login(username, password);
    } catch (err) {
      setError('Invalid username or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (u) => {
    setUsername(u);
    setPassword(u);
    setActiveChip(u);
    setError('');
  };

  const detectCaps = (e) => setCapsOn(e.getModifierState && e.getModifierState('CapsLock'));
  const copy = rideCopy[mode];

  return (
    <div className="tms-login">
      <section className="tms-brand">
        <div className="tms-brand-top">
          <div className="tms-brand-title">IEI Division</div>
        </div>
        <div className="tms-brand-body">
          <h2 className="tms-brand-headline">Travel Management System</h2>
          <p className="tms-brand-tagline">
            One portal for official travel, from request to settlement.
          </p>
          <div className="tms-ride-box">
            <RideArt mode={mode} />
            <p className="tms-ride-caption">
              <strong>{copy.strong}</strong>
              {copy.text}
            </p>
            <div className="tms-mode-tabs">
              <button type="button" className={`tms-mode-tab${mode === 'air' ? ' on' : ''}`} onClick={() => setMode('air')}>Flight</button>
              <button type="button" className={`tms-mode-tab${mode === 'car' ? ' on' : ''}`} onClick={() => setMode('car')}>Car</button>
              <button type="button" className={`tms-mode-tab${mode === 'bus' ? ' on' : ''}`} onClick={() => setMode('bus')}>Coach</button>
            </div>
          </div>
        </div>
        <div className="tms-legal-note">
          Authorised users only. Activity on this system is logged and monitored.
        </div>
      </section>

      <main className="tms-auth">
        <div />
        <form className="tms-form" onSubmit={handleSubmit}>
          <div className="tms-form-head">
            <h1>Sign in</h1>
            <p>Use your official account to continue.</p>
          </div>

          {error && (
            <div className="tms-error" role="alert">
              <span>⚠</span> {error}
            </div>
          )}

          <div className="tms-field">
            <label htmlFor="user">Employee ID or official email</label>
            <input
              id="user"
              className="tms-input"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => { setUsername(e.target.value); setActiveChip(null); }}
              required
              autoFocus
            />
          </div>

          <div className="tms-field">
            <div className="tms-label-row">
              <label htmlFor="pass">Password</label>
              <button type="button" className="tms-forgot" onClick={() => setShowPass(!showPass)} title="Show or hide the password">
                {showPass ? 'Hide password' : 'Show password'}
              </button>
            </div>
            <div className="tms-pass-wrap">
              <input
                id="pass"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyUp={detectCaps}
                required
              />
              <button
                type="button"
                className="tms-pass-toggle"
                onClick={() => setShowPass(!showPass)}
                title={showPass ? 'Hide password' : 'Show password'}
              >
                {showPass ? 'Hide' : 'Show'}
              </button>
            </div>
            {capsOn && <span className="tms-caps-hint">⇪ Caps Lock is on</span>}
          </div>

          <label className="tms-remember">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Remember my ID on this device
          </label>

          <button type="submit" className="tms-signin-btn" disabled={loading}>
            {loading ? (
              <span style={{ display: 'flex', gap: 6 }}>
                <span className="tms-loader-dot" />
                <span className="tms-loader-dot" />
                <span className="tms-loader-dot" />
              </span>
            ) : (
              'Sign in'
            )}
          </button>

          <div className="tms-quick">
            <div className="tms-quick-label">Quick fill — click a role</div>
            <div className="tms-quick-chips">
              {demoAccounts.map((a) => (
                <button
                  key={a.user}
                  type="button"
                  className={`tms-chip${activeChip === a.user ? ' active' : ''}`}
                  onClick={() => fillDemo(a.user)}
                  title={`Fill credentials for ${a.label}`}
                >
                  <span className="tms-chip-icon">{a.icon}</span>
                  <span className="tms-chip-text">
                    <b>{a.label}</b>
                    <small>{a.user}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <p className="tms-help">
            Need access? <a href="#help">Contact IT Helpdesk</a>
          </p>
        </form>

        <footer className="tms-footer">
          <span>© 2026 IEI Division</span>
          <a href="#privacy">Privacy</a>
          <a href="#terms">Acceptable use</a>
          <span>Version 1.0</span>
        </footer>
      </main>
    </div>
  );
};

export default Login;
