import React, { useState } from 'react';

const ReceiptThumb = ({ url, label = '🧾 Receipt' }) => {
  const [open, setOpen] = useState(false);
  if (!url) return <span style={{ color: '#94a3b8' }}>—</span>;
  const isPdf = url.toLowerCase().endsWith('.pdf');
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="View receipt"
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          background: '#fbeef0', border: '1px solid #eec8d0', color: '#80011f',
          borderRadius: 8, padding: '4px 10px', cursor: 'pointer', fontWeight: 600,
          fontSize: 13, transition: 'all 0.15s ease',
        }}
      >
        {label}
      </button>
      {open && (
        <div className="modal-overlay" onClick={() => setOpen(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: 480, width: '92%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', gap: 10 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>🧾 Fuel Receipt</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <a href={url} target="_blank" rel="noreferrer" className="btn btn-sm btn-secondary">Open ↗</a>
                <button className="btn btn-sm btn-secondary" onClick={() => setOpen(false)}>✕</button>
              </div>
            </div>
            {isPdf ? (
              <iframe src={url} title="Fuel receipt" style={{ width: '100%', height: '60vh', border: 'none', borderRadius: 8 }} />
            ) : (
              <div style={{ textAlign: 'center' }}>
                <img
                  src={url}
                  alt="Fuel receipt"
                  style={{
                    maxWidth: '100%', maxHeight: '60vh', borderRadius: 8,
                    border: '1px solid #e2e8f0', display: 'inline-block',
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default ReceiptThumb;
