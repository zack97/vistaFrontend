import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Horizontal banner ad (top of pages)
export function AdBannerTop() {
  const [closed, setClosed] = useState(false);
  const navigate = useNavigate();
  if (closed) return null;
  return (
    <div style={{
      background: 'linear-gradient(90deg,#0a1628,#1a3a6e,#0a1628)',
      color: 'white', padding: '10px 20px',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16,
      position: 'relative', flexWrap: 'wrap'
    }}>
      <span style={{ fontSize: 16 }}>🌟</span>
      <span style={{ fontSize: 13, fontWeight: 500 }}>
        Offre limitée — <strong style={{ color: '#c9a84c' }}>-15% sur les suites</strong> ce week-end!
      </span>
      <button onClick={() => navigate('/rooms')}
        style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c97a)', color: '#0a1628', border: 'none', padding: '5px 14px', borderRadius: 20, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
        En profiter
      </button>
      <button onClick={() => setClosed(true)}
        style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>
        ✕
      </button>
    </div>
  );
}

// Inline card ad (inside pages)
export function AdCard({ style }) {
  const [closed, setClosed] = useState(false);
  const navigate = useNavigate();
  if (closed) return null;
  return (
    <div style={{
      background: 'linear-gradient(135deg,#fdf8f0,#fff)',
      border: '1px solid #e8e0d5', borderRadius: 16,
      padding: '20px 24px', position: 'relative',
      display: 'flex', gap: 16, alignItems: 'center',
      ...style
    }}>
      <div style={{ fontSize: 11, color: '#718096', position: 'absolute', top: 8, right: 36, background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>Publicité</div>
      <button onClick={() => setClosed(true)}
        style={{ position: 'absolute', top: 8, right: 10, background: 'none', border: 'none', color: '#718096', cursor: 'pointer', fontSize: 14 }}>✕</button>
      <div style={{ width: 52, height: 52, borderRadius: 12, background: 'linear-gradient(135deg,#c9a84c,#e8c97a)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>🛁</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, fontSize: 14, color: '#0a1628', marginBottom: 3 }}>Spa & Bien-être inclus</div>
        <div style={{ fontSize: 12, color: '#718096', marginBottom: 8 }}>Réservez une suite et profitez de l'accès spa offert</div>
        <button onClick={() => navigate('/rooms')}
          style={{ background: '#0a1628', color: 'white', border: 'none', padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
          Voir les suites →
        </button>
      </div>
    </div>
  );
}

// Sidebar ad (vertical)
export function AdSidebar() {
  const [closed, setClosed] = useState(false);
  const navigate = useNavigate();
  if (closed) return null;
  return (
    <div style={{
      background: 'linear-gradient(180deg,#0a1628,#1a3a6e)',
      borderRadius: 16, padding: '20px', color: 'white',
      textAlign: 'center', position: 'relative'
    }}>
      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>Publicité</div>
      <button onClick={() => setClosed(true)}
        style={{ position: 'absolute', top: 8, right: 10, background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', fontSize: 14 }}>✕</button>
      <div style={{ fontSize: 36, marginBottom: 10 }}>🍽</div>
      <div style={{ fontFamily: 'Playfair Display, serif', fontSize: 16, marginBottom: 6 }}>Restaurant Gastronomique</div>
      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginBottom: 14 }}>Dîner aux chandelles inclus pour tout séjour 2 nuits+</div>
      <button onClick={() => navigate('/rooms')}
        style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c97a)', color: '#0a1628', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer', width: '100%' }}>
        Réserver
      </button>
    </div>
  );
}
