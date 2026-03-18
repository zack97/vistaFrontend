import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { chatAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function ChatPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editContent, setEditContent] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectMode, setSelectMode] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioURL, setAudioURL] = useState(null);
  const messagesBoxRef = useRef(null);
  const pollRef = useRef(null);
  const adminIdRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const scrollBottom = () => {
    setTimeout(() => {
      if (messagesBoxRef.current) {
        messagesBoxRef.current.scrollTop = messagesBoxRef.current.scrollHeight;
      }
    }, 50);
  };

  const loadMessages = useCallback(async (forceScroll = false) => {
    if (!adminIdRef.current) return;
    try {
      const res = await chatAPI.getConversation(adminIdRef.current);
      setMessages(prev => {
        const hasNew = res.data.length !== prev.length;
        if (forceScroll || hasNew) scrollBottom();
        return res.data;
      });
    } catch {}
  }, []);

  const startPolling = useCallback(() => {
    clearInterval(pollRef.current);
    pollRef.current = setInterval(() => loadMessages(false), 3000);
  }, [loadMessages]);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    chatAPI.getAdminId()
      .then(res => {
        adminIdRef.current = res.data.admin_id;
        loadMessages(true);
        startPolling();
      })
      .catch(() => toast.error('Service de chat indisponible'))
      .finally(() => setLoading(false));
    return () => clearInterval(pollRef.current);
  }, [user, navigate, loadMessages, startPolling]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMsg.trim() || !adminIdRef.current) return;
    const msgText = newMsg.trim();
    setNewMsg('');
    try {
      await chatAPI.send({ receiver_id: adminIdRef.current, content: msgText, message_type: 'TEXT' });
      await loadMessages(true);
    } catch {
      toast.error('Erreur lors de l\'envoi');
      setNewMsg(msgText);
    }
  };

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file || !adminIdRef.current) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Fichier trop volumineux (max 5MB)'); return; }
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) { toast.error('Format non supporté. Utilisez JPG, PNG, GIF ou PDF'); return; }
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        await chatAPI.send({
          receiver_id: adminIdRef.current,
          content: `📎 ${file.name}`,
          file_data: reader.result,
          file_name: file.name,
          file_type: file.type,
          message_type: 'FILE'
        });
        await loadMessages(true);
        toast.success('Fichier envoyé!');
      } catch { toast.error('Erreur envoi fichier'); }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioURL(URL.createObjectURL(blob));
        stream.getTracks().forEach(t => t.stop());
      };
      mr.start();
      setRecording(true);
    } catch { toast.error('Microphone non disponible — autorisez l\'accès'); }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const cancelAudio = () => { setAudioBlob(null); setAudioURL(null); };

  const sendAudio = async () => {
    if (!audioBlob || !adminIdRef.current) return;
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        await chatAPI.send({
          receiver_id: adminIdRef.current,
          content: '🎵 Message audio',
          file_data: reader.result,
          file_name: 'audio.webm',
          file_type: 'audio/webm',
          message_type: 'FILE'
        });
        setAudioBlob(null); setAudioURL(null);
        await loadMessages(true);
        toast.success('Message audio envoyé!');
      };
      reader.readAsDataURL(audioBlob);
    } catch { toast.error('Erreur envoi audio'); }
  };

  const startEdit = (msg) => {
    if (msg.is_read) { toast.error('Impossible de modifier un message déjà lu'); return; }
    setEditingId(msg.id);
    setEditContent(msg.content);
  };

  const confirmEdit = async (id) => {
    if (!editContent.trim()) return;
    try {
      await chatAPI.editMessage(id, editContent.trim());
      setEditingId(null);
      await loadMessages(false);
      toast.success('Message modifié');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur modification');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce message?')) return;
    try {
      await chatAPI.deleteMessage(id);
      await loadMessages(false);
      toast.success('Message supprimé');
    } catch { toast.error('Erreur suppression'); }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Supprimer ${selectedIds.length} message(s)?`)) return;
    try {
      await chatAPI.deleteMessages(selectedIds);
      setSelectedIds([]);
      setSelectMode(false);
      await loadMessages(false);
      toast.success(`${selectedIds.length} message(s) supprimé(s)`);
    } catch { toast.error('Erreur suppression'); }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const renderContent = (msg) => {
    if (!msg.file_data) return <span style={{ fontSize: 14, lineHeight: 1.55 }}>{msg.content}</span>;
    if (msg.file_type?.startsWith('audio/')) {
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 18 }}>🎵</span>
          <audio controls src={msg.file_data} style={{ height: 32, maxWidth: 200 }} />
        </div>
      );
    }
    if (msg.file_type?.startsWith('image/')) {
      return (
        <div>
          <img src={msg.file_data} alt={msg.file_name}
            style={{ maxWidth: 240, maxHeight: 180, borderRadius: 8, cursor: 'pointer', display: 'block', marginBottom: 4 }}
            onClick={() => window.open(msg.file_data, '_blank')} />
          <span style={{ fontSize: 12, opacity: 0.7 }}>{msg.file_name}</span>
        </div>
      );
    }
    if (msg.file_type === 'application/pdf') {
      return (
        <a href={msg.file_data} download={msg.file_name} target="_blank" rel="noreferrer"
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: 'rgba(255,255,255,0.15)', borderRadius: 8, textDecoration: 'none', color: 'inherit' }}>
          <span style={{ fontSize: 22 }}>📄</span>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{msg.file_name}</div>
            <div style={{ fontSize: 11, opacity: 0.7 }}>Télécharger</div>
          </div>
        </a>
      );
    }
    return <span style={{ fontSize: 14, lineHeight: 1.55 }}>{msg.content}</span>;
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9' }}>
      <div style={{ background: 'linear-gradient(135deg,#0a1628,#1a3a6e)', padding: '48px 0 32px', color: 'white' }}>
        <div className="container">
          <div style={{ fontSize: 12, color: '#c9a84c', fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>Support</div>
          <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: 'clamp(28px,5vw,40px)', marginBottom: 8 }}>Messagerie</h1>
          <p style={{ color: 'rgba(255,255,255,0.6)' }}>Texte, images, PDF et messages vocaux</p>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 40, paddingBottom: 80 }}>
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <div style={{ background: 'white', borderRadius: 20, border: '1px solid #e8e0d5', overflow: 'hidden', boxShadow: '0 4px 16px rgba(10,22,40,0.08)' }}>

            {/* Header */}
            <div style={{ padding: '16px 24px', background: '#0a1628', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(135deg,#c9a84c,#e8c97a)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🏨</div>
                <div>
                  <div style={{ color: 'white', fontWeight: 600, fontSize: 15 }}>HôtelVista Support</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#22c55e' }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
                    En ligne
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {selectMode && selectedIds.length > 0 && (
                  <button onClick={handleBulkDelete}
                    style={{ background: '#ef4444', color: 'white', border: 'none', padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
                    🗑 Supprimer ({selectedIds.length})
                  </button>
                )}
                <button onClick={() => { setSelectMode(!selectMode); setSelectedIds([]); }}
                  style={{ background: selectMode ? 'rgba(201,168,76,0.3)' : 'rgba(255,255,255,0.1)', color: selectMode ? '#c9a84c' : 'rgba(255,255,255,0.7)', border: 'none', padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 12 }}>
                  {selectMode ? '✕ Annuler' : '☑ Sélectionner'}
                </button>
              </div>
            </div>

            {/* Messages — scroll interne uniquement */}
            <div
              ref={messagesBoxRef}
              style={{ height: 460, overflowY: 'auto', padding: '20px 24px', background: '#f8f6f2', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                  <div className="loading-spinner" />
                </div>
              ) : messages.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#718096', padding: '40px 0' }}>
                  <div style={{ fontSize: 52, marginBottom: 16 }}>👋</div>
                  <p style={{ fontSize: 16, fontWeight: 500, color: '#0a1628', marginBottom: 8 }}>Bonjour {user?.first_name}!</p>
                  <p style={{ fontSize: 14 }}>Envoyez un message, une image, un PDF ou un vocal.</p>
                </div>
              ) : messages.map(msg => {
                const isMe = msg.sender_id === user?.id;
                const isSelected = selectedIds.includes(msg.id);
                const isDeleted = msg.is_deleted;
                return (
                  <div key={msg.id}
                    onClick={() => selectMode && isMe && !isDeleted && toggleSelect(msg.id)}
                    style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', alignItems: 'flex-end', gap: 8, cursor: selectMode && isMe ? 'pointer' : 'default', opacity: isSelected ? 0.7 : 1 }}>

                    {selectMode && isMe && !isDeleted && (
                      <div style={{ width: 20, height: 20, borderRadius: 4, border: '2px solid #c9a84c', background: isSelected ? '#c9a84c' : 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 12, color: 'white', marginRight: 4 }}>
                        {isSelected && '✓'}
                      </div>
                    )}
                    {!isMe && (
                      <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,#c9a84c,#e8c97a)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, flexShrink: 0 }}>🏨</div>
                    )}

                    <div style={{ maxWidth: '68%' }}>
                      {editingId === msg.id ? (
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <input value={editContent} onChange={e => setEditContent(e.target.value)}
                            autoFocus onKeyDown={e => { if (e.key === 'Enter') confirmEdit(msg.id); if (e.key === 'Escape') setEditingId(null); }}
                            style={{ padding: '8px 12px', borderRadius: 12, border: '2px solid #c9a84c', fontSize: 14, outline: 'none', minWidth: 200 }} />
                          <button onClick={() => confirmEdit(msg.id)} style={{ background: '#22c55e', color: 'white', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 13 }}>✓</button>
                          <button onClick={() => setEditingId(null)} style={{ background: '#e8e0d5', color: '#718096', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 13 }}>✕</button>
                        </div>
                      ) : (
                        <div>
                          <div style={{ padding: '10px 14px', borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px', background: isDeleted ? '#f1f5f9' : isMe ? '#0a1628' : 'white', color: isDeleted ? '#718096' : isMe ? 'white' : '#0a1628', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', fontStyle: isDeleted ? 'italic' : 'normal' }}>
                            {isDeleted ? <span style={{ fontSize: 14 }}>🗑 Ce message a été supprimé</span> : renderContent(msg)}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3, justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                            <span style={{ fontSize: 10, color: '#718096' }}>
                              {new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                              {msg.is_edited && !isDeleted && <span style={{ marginLeft: 4, color: '#c9a84c' }}>✎ modifié</span>}
                              {isMe && <span style={{ marginLeft: 4 }}>{msg.is_read ? '✓✓' : '✓'}</span>}
                            </span>
                            {isMe && !isDeleted && !selectMode && (
                              <div style={{ display: 'flex', gap: 4 }}>
                                {!msg.is_read && msg.message_type === 'text' && (
                                  <button onClick={() => startEdit(msg)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: '#718096', padding: '2px 6px' }} title="Modifier">✎</button>
                                )}
                                <button onClick={() => handleDelete(msg.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: '#718096', padding: '2px 6px' }} title="Supprimer">🗑</button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Audio preview */}
            {audioURL && (
              <div style={{ padding: '10px 20px', background: '#fdf8f0', borderTop: '1px solid #e8e0d5', display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 20 }}>🎵</span>
                <audio controls src={audioURL} style={{ flex: 1, height: 34 }} />
                <button onClick={sendAudio} style={{ background: 'linear-gradient(135deg,#c9a84c,#e8c97a)', color: '#0a1628', border: 'none', padding: '7px 16px', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>➤ Envoyer</button>
                <button onClick={cancelAudio} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '7px 12px', borderRadius: 8, cursor: 'pointer', fontSize: 13 }}>✕</button>
              </div>
            )}

            {/* Recording indicator */}
            {recording && (
              <div style={{ padding: '8px 20px', background: '#fee2e2', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#991b1b' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block', animation: 'pulse 1s infinite' }} />
                Enregistrement en cours... relâchez 🎤 pour arrêter
              </div>
            )}

            {/* Input */}
            <form onSubmit={handleSend} style={{ padding: '14px 20px', borderTop: '1px solid #e8e0d5', display: 'flex', gap: 10, alignItems: 'center', background: 'white' }}>
              <input ref={fileInputRef} type="file" accept="image/*,.pdf" onChange={handleFile} style={{ display: 'none' }} />

              <button type="button" onClick={() => fileInputRef.current?.click()}
                title="Image ou PDF"
                style={{ width: 44, height: 44, borderRadius: '50%', border: 'none', background: '#f1f5f9', color: '#718096', fontSize: 20, cursor: 'pointer', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onMouseEnter={e => e.currentTarget.style.background = '#e8e0d5'}
                onMouseLeave={e => e.currentTarget.style.background = '#f1f5f9'}>
                📎
              </button>

              <button type="button"
                onMouseDown={startRecording} onMouseUp={stopRecording}
                onTouchStart={startRecording} onTouchEnd={stopRecording}
                title="Maintenez pour enregistrer"
                style={{ width: 44, height: 44, borderRadius: '50%', border: 'none', cursor: 'pointer', flexShrink: 0, background: recording ? '#ef4444' : '#f1f5f9', color: recording ? 'white' : '#718096', fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s', boxShadow: recording ? '0 0 0 4px rgba(239,68,68,0.2)' : 'none' }}>
                {recording ? '⏹' : '🎤'}
              </button>

              <input value={newMsg} onChange={e => setNewMsg(e.target.value)}
                placeholder={recording ? '🔴 Enregistrement...' : 'Écrivez votre message...'}
                disabled={recording}
                style={{ flex: 1, padding: '13px 18px', border: '1.5px solid #e8e0d5', borderRadius: 28, fontSize: 14, outline: 'none', fontFamily: 'DM Sans, sans-serif', background: '#fdf8f0' }}
                onFocus={e => e.target.style.borderColor = '#c9a84c'}
                onBlur={e => e.target.style.borderColor = '#e8e0d5'} />

              <button type="submit" disabled={!newMsg.trim() || recording}
                style={{ background: newMsg.trim() && !recording ? 'linear-gradient(135deg,#c9a84c,#e8c97a)' : '#e8e0d5', color: newMsg.trim() && !recording ? '#0a1628' : '#718096', border: 'none', borderRadius: '50%', width: 44, height: 44, fontSize: 18, cursor: newMsg.trim() && !recording ? 'pointer' : 'not-allowed', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>➤</button>
            </form>

            <div style={{ padding: '6px 20px 10px', background: 'white', fontSize: 11, color: '#718096', textAlign: 'center' }}>
              📎 Images & PDF (max 5MB) &nbsp;·&nbsp; 🎤 Maintenez pour vocal &nbsp;·&nbsp; ✎ Modifier avant lecture &nbsp;·&nbsp; 🗑 Supprimer
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, marginTop: 24 }}>
            {[
              { icon: '💬', title: 'Texte', desc: 'Tapez et appuyez sur ➤' },
              { icon: '📎', title: 'Fichiers', desc: 'Images et PDF (max 5MB)' },
              { icon: '🎤', title: 'Vocal', desc: 'Maintenez le bouton 🎤' },
              { icon: '✎', title: 'Modifier', desc: 'Avant que le message soit lu' },
              { icon: '🗑', title: 'Supprimer', desc: 'Un ou plusieurs messages' },
            ].map(item => (
              <div key={item.title} style={{ background: 'white', borderRadius: 12, padding: '14px 18px', border: '1px solid #e8e0d5', display: 'flex', gap: 10 }}>
                <span style={{ fontSize: 22 }}>{item.icon}</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 3 }}>{item.title}</div>
                  <div style={{ fontSize: 12, color: '#718096' }}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.3); opacity: 0.6; }
        }
      `}</style>
    </div>
  );
}