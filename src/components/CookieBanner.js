import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function CookieBanner() {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('hotel_cookie_consent');
    if (!consent) setTimeout(() => setVisible(true), 1500);
  }, []);

  const accept = () => {
    localStorage.setItem('hotel_cookie_consent', 'accepted');
    setVisible(false);
  };

  const decline = () => {
    localStorage.setItem('hotel_cookie_consent', 'declined');
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div style={{
      position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
      zIndex: 9999, width: '90%', maxWidth: 560,
      background: '#0a1628', color: 'white',
      borderRadius: 16, padding: '18px 24px',
      boxShadow: '0 8px 40px rgba(0,0,0,0.35)',
      display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap',
      animation: 'slideUp 0.4s ease'
    }}>
      <div style={{ flex: 1, minWidth: 200 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <span style={{ fontSize: 20 }}>🍪</span>
          <span style={{ fontWeight: 700, fontSize: 15 }}>Cookies</span>
        </div>
        <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', margin: 0, lineHeight: 1.5 }}>
          {t('cookie_text')}
        </p>
      </div>
      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
        <button onClick={decline}
          style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)', border: '1px solid rgba(255,255,255,0.2)', padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontSize: 13 }}>
          {t('cookie_decline')}
        </button>
        <button onClick={accept}
          style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c97a)', color: '#0a1628', border: 'none', padding: '8px 18px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 700 }}>
          {t('cookie_accept')}
        </button>
      </div>
      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateX(-50%) translateY(20px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
      `}</style>
    </div>
  );
}
