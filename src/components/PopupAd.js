import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function PopupAd() {
  const [visible, setVisible] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const seen = sessionStorage.getItem('hotel_popup_seen');
    if (!seen) {
      setTimeout(() => setVisible(true), 3000);
    }
  }, []);

  const close = () => {
    sessionStorage.setItem('hotel_popup_seen', 'true');
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 10000,
      background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20, animation: 'fadeIn 0.3s ease'
    }} onClick={close}>
      <div style={{
        background: 'white', borderRadius: 24, overflow: 'hidden',
        maxWidth: 480, width: '100%', boxShadow: '0 24px 80px rgba(0,0,0,0.4)',
        animation: 'popIn 0.35s ease', position: 'relative'
      }} onClick={e => e.stopPropagation()}>

        {/* Close button */}
        <button onClick={close} style={{
          position: 'absolute', top: 14, right: 14, zIndex: 10,
          background: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '50%',
          width: 32, height: 32, cursor: 'pointer', fontSize: 16,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
        }}>✕</button>

        {/* Image banner */}
        <div style={{
          background: 'linear-gradient(135deg,#0a1628 0%,#1a3a6e 50%,#0a1628 100%)',
          padding: '40px 32px 32px', textAlign: 'center', position: 'relative', overflow: 'hidden'
        }}>
          <div style={{ position: 'absolute', top: -20, right: -20, width: 120, height: 120, borderRadius: '50%', background: 'rgba(201,168,76,0.15)' }} />
          <div style={{ position: 'absolute', bottom: -30, left: -30, width: 160, height: 160, borderRadius: '50%', background: 'rgba(201,168,76,0.1)' }} />
          <div style={{ fontSize: 48, marginBottom: 12 }}>🏨</div>
          <div style={{ color: '#c9a84c', fontSize: 11, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', marginBottom: 10 }}>Offre Spéciale</div>
          <h2 style={{ fontFamily: 'Playfair Display, serif', color: 'white', fontSize: 28, marginBottom: 8, lineHeight: 1.2 }}>
            -20% sur votre première réservation
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14, marginBottom: 0 }}>
            Utilisez le code <strong style={{ color: '#c9a84c' }}>VISTA20</strong> lors de votre réservation
          </p>
        </div>

        {/* Body */}
        <div style={{ padding: '24px 32px 28px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 24 }}>
            {[
              { icon: '⭐', label: 'Note 5/5' },
              { icon: '🛁', label: 'Luxe & Spa' },
              { icon: '🍳', label: 'Petit-déjeuner' },
            ].map(item => (
              <div key={item.label} style={{ textAlign: 'center', padding: '10px 6px', background: '#fdf8f0', borderRadius: 10, border: '1px solid #e8e0d5' }}>
                <div style={{ fontSize: 20, marginBottom: 4 }}>{item.icon}</div>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#0a1628' }}>{item.label}</div>
              </div>
            ))}
          </div>
          <button onClick={() => { close(); navigate('/rooms'); }}
            style={{ width: '100%', background: 'linear-gradient(135deg,#c9a84c,#e8c97a)', color: '#0a1628', border: 'none', borderRadius: 12, padding: '14px', fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', marginBottom: 10 }}>
            🛎 Réserver maintenant
          </button>
          <button onClick={close}
            style={{ width: '100%', background: 'none', color: '#718096', border: 'none', fontSize: 13, cursor: 'pointer', padding: '6px' }}>
            Non merci, continuer sans l'offre
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes popIn { from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: scale(1); } }
      `}</style>
    </div>
  );
}
