import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

const FLAGS = { fr: '🇫🇷', en: '🇬🇧', nl: '🇳🇱' };
const LABELS = { fr: 'FR', en: 'EN', nl: 'NL' };

export default function LanguageSwitcher() {
  const { lang, changeLang } = useLanguage();
  const [open, setOpen] = useState(false);

  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)}
        style={{
          background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)',
          color: 'white', borderRadius: 8, padding: '6px 10px', cursor: 'pointer',
          display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600,
          transition: 'all 0.2s'
        }}
        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
        onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}>
        <span>{LABELS[lang]}</span>
        <span style={{ fontSize: 10, opacity: 0.7 }}>▼</span>
      </button>

      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 99 }} onClick={() => setOpen(false)} />
          <div style={{
            position: 'absolute', top: '110%', right: 0, zIndex: 100,
            background: 'white', borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
            overflow: 'hidden', minWidth: 120, border: '1px solid #e8e0d5'
          }}>
            {Object.keys(FLAGS).map(l => (
              <button key={l} onClick={() => { changeLang(l); setOpen(false); }}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                  padding: '10px 16px', border: 'none', cursor: 'pointer', fontSize: 13,
                  background: lang === l ? '#fdf8f0' : 'white',
                  color: lang === l ? '#c9a84c' : '#0a1628',
                  fontWeight: lang === l ? 700 : 400,
                  transition: 'background 0.15s'
                }}
                onMouseEnter={e => { if (lang !== l) e.currentTarget.style.background = '#f8f6f2'; }}
                onMouseLeave={e => { if (lang !== l) e.currentTarget.style.background = 'white'; }}>
                <span style={{ fontSize: 18 }}>{FLAGS[l]}</span>
                <span>{{ fr: 'Français', en: 'English', nl: 'Nederlands' }[l]}</span>
                {lang === l && <span style={{ marginLeft: 'auto', fontSize: 12 }}>✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
