import React, { useState, useEffect, useRef, useCallback } from 'react';
import { chatAPI } from '../../services/api';
import { AdminSidebar } from './AdminReservations';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function AdminChat() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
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
  const messagesEndRef = useRef(null);
  const pollRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const loadConversations = useCallback(async () => {
    try {
      const res = await chatAPI.getConversations();
      setConversations(res.data);
    } catch { } finally { setLoading(false); }
  }, []);

  const loadMessages = useCallback(async (userId) => {
    try {
      const res = await chatAPI.getConversation(userId);
      setMessages(res.data);
      loadConversations();
    } catch { }
  }, [loadConversations]);

  useEffect(() => {
    loadConversations();
    return () => clearInterval(pollRef.current);
  }, [loadConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (activeConv) {
      loadMessages(activeConv.other_user_id);
      clearInterval(pollRef.current);
      pollRef.current = setInterval(() => loadMessages(activeConv.other_user_id), 3000);
    }
    return () => clearInterval(pollRef.current);
  }, [activeConv, loadMessages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMsg.trim() || !activeConv) return;
    const txt = newMsg.trim();
    setNewMsg('');
    try {
      await chatAPI.send({ receiver_id: activeConv.other_user_id, content: txt, message_type: 'TEXT' });
      loadMessages(activeConv.other_user_id);
    } catch { toast.error('Erreur envoi'); setNewMsg(txt); }
  };

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file || !activeConv) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Fichier trop volumineux (max 5MB)'); return; }
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) { toast.error('Format non supporté'); return; }
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        await chatAPI.send({ receiver_id: activeConv.other_user_id, content: `📎 ${file.name}`, file_data: reader.result, file_name: file.name, file_type: file.type, message_type: 'FILE' });
        loadMessages(activeConv.other_user_id);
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
    } catch { toast.error('Microphone non disponible'); }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const cancelAudio = () => { setAudioBlob(null); setAudioURL(null); };

  const sendAudio = async () => {
    if (!audioBlob || !activeConv) return;
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        await chatAPI.send({ receiver_id: activeConv.other_user_id, content: '🎵 Message audio', file_data: reader.result, file_name: 'audio.webm', file_type: 'audio/webm', message_type: 'FILE' });
        setAudioBlob(null); setAudioURL(null);
        loadMessages(activeConv.other_user_id);
        toast.success('Message audio envoyé!');
      };
      reader.readAsDataURL(audioBlob);
    } catch { toast.error('Erreur envoi audio'); }
  };

  const startEdit = (msg) => {
    if (msg.is_read) { toast.error('Message déjà lu, impossible de modifier'); return; }
    setEditingId(msg.id); setEditContent(msg.content);
  };

  const confirmEdit = async (id) => {
    if (!editContent.trim()) return;
    try {
      await chatAPI.editMessage(id, editContent.trim());
      setEditingId(null);
      loadMessages(activeConv.other_user_id);
      toast.success('Message modifié');
    } catch (err) { toast.error(err.response?.data?.message || 'Erreur'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce message?')) return;
    try {
      await chatAPI.deleteMessage(id);
      loadMessages(activeConv.other_user_id);
    } catch { toast.error('Erreur'); }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    if (!window.confirm(`Supprimer ${selectedIds.length} message(s)?`)) return;
    try {
      await chatAPI.deleteMessages(selectedIds);
      setSelectedIds([]); setSelectMode(false);
      loadMessages(activeConv.other_user_id);
      toast.success('Messages supprimés');
    } catch { toast.error('Erreur'); }
  };

  const toggleSelect = (id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);

  const renderContent = (msg) => {
    if (!msg.file_data) return <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>{msg.content}</p>;
    if (msg.file_type?.startsWith('audio/')) {
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>🎵</span>
          <audio controls src={msg.file_data} style={{ height: 28, maxWidth: 180 }} />
        </div>
      );
    }
    if (msg.file_type?.startsWith('image/')) {
      return (
        <div>
          <img src={msg.file_data} alt={msg.file_name} style={{ maxWidth: 200, maxHeight: 150, borderRadius: 8, cursor: 'pointer', display: 'block', marginBottom: 4 }} onClick={() => window.open(msg.file_data, '_blank')} />
          <span style={{ fontSize: 11, opacity: 0.7 }}>{msg.file_name}</span>
        </div>
      );
    }
    if (msg.file_type === 'application/pdf') {
      return (
        <a href={msg.file_data} download={msg.file_name} target="_blank" rel="noreferrer"
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: 'rgba(255,255,255,0.15)', borderRadius: 8, textDecoration: 'none', color: 'inherit' }}>
          <span style={{ fontSize: 20 }}>📄</span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600 }}>{msg.file_name}</div>
            <div style={{ fontSize: 11, opacity: 0.7 }}>Télécharger</div>
          </div>
        </a>
      );
    }
    return <p style={{ margin: 0, fontSize: 13 }}>{msg.content}</p>;
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f1f5f9' }}>
      <AdminSidebar active="chat" />
      <div style={{ marginLeft: 260, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px 32px', borderBottom: '1px solid #e8e0d5', background: 'white' }}>
          <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: 22, color: '#0a1628' }}>Messagerie</h1>
          <p style={{ color: '#718096', fontSize: 13 }}>Texte, images, PDF, vocal — modifier et supprimer</p>
        </div>

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden', height: 'calc(100vh - 88px)' }}>

          {/* Conversations */}
          <div style={{ width: 280, background: 'white', borderRight: '1px solid #e8e0d5', overflowY: 'auto', flexShrink: 0 }}>
            {loading ? <div style={{ padding: 20, textAlign: 'center', color: '#718096' }}>Chargement...</div>
            : conversations.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: '#718096' }}>
                <div style={{ fontSize: 36, marginBottom: 10 }}>💬</div>
                <p style={{ fontSize: 13 }}>Aucune conversation</p>
              </div>
            ) : conversations.map(conv => (
              <div key={conv.conversation_id} onClick={() => { setActiveConv(conv); setSelectMode(false); setSelectedIds([]); }}
                style={{ padding: '14px 18px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9', background: activeConv?.conversation_id === conv.conversation_id ? '#fdf8f0' : 'white', borderLeft: activeConv?.conversation_id === conv.conversation_id ? '3px solid #c9a84c' : '3px solid transparent' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg,#c9a84c,#e8c97a)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: '#0a1628', flexShrink: 0 }}>{conv.other_user_name?.[0]}</div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#0a1628' }}>{conv.other_user_name}</div>
                      <div style={{ fontSize: 11, color: '#718096' }}>Client</div>
                    </div>
                  </div>
                  {conv.unread_count > 0 && <span style={{ background: '#c9a84c', color: '#0a1628', borderRadius: '50%', width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>{conv.unread_count}</span>}
                </div>
                <div style={{ fontSize: 11, color: '#718096', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingLeft: 42 }}>{conv.last_message}</div>
              </div>
            ))}
          </div>

          {/* Messages */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#f8f6f2' }}>
            {!activeConv ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: '#718096' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>💬</div>
                <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: 18, color: '#0a1628', marginBottom: 6 }}>Sélectionnez une conversation</h3>
              </div>
            ) : (
              <>
                <div style={{ padding: '12px 20px', background: 'white', borderBottom: '1px solid #e8e0d5', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg,#c9a84c,#e8c97a)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#0a1628' }}>{activeConv.other_user_name?.[0]}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{activeConv.other_user_name}</div>
                      <div style={{ fontSize: 11, color: '#22c55e' }}>● En ligne</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {selectMode && selectedIds.length > 0 && (
                      <button onClick={handleBulkDelete} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '5px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
                        🗑 ({selectedIds.length})
                      </button>
                    )}
                    <button onClick={() => { setSelectMode(!selectMode); setSelectedIds([]); }}
                      style={{ background: selectMode ? '#fef3c7' : '#f1f5f9', color: selectMode ? '#92400e' : '#718096', border: 'none', padding: '5px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12 }}>
                      {selectMode ? '✕' : '☑'}
                    </button>
                  </div>
                </div>

                <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {messages.map(msg => {
                    const isMe = msg.sender_id === user?.id;
                    const isSelected = selectedIds.includes(msg.id);
                    const isDeleted = msg.is_deleted;
                    return (
                      <div key={msg.id}
                        onClick={() => selectMode && isMe && !isDeleted && toggleSelect(msg.id)}
                        style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', alignItems: 'flex-end', gap: 6, cursor: selectMode && isMe ? 'pointer' : 'default', opacity: isSelected ? 0.7 : 1 }}>

                        {selectMode && isMe && !isDeleted && (
                          <div style={{ width: 18, height: 18, borderRadius: 3, border: '2px solid #c9a84c', background: isSelected ? '#c9a84c' : 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 11, color: 'white' }}>
                            {isSelected && '✓'}
                          </div>
                        )}
                        {!isMe && <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#e8e0d5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{msg.sender_name?.[0]}</div>}

                        <div style={{ maxWidth: '65%' }}>
                          {editingId === msg.id ? (
                            <div style={{ display: 'flex', gap: 6 }}>
                              <input value={editContent} onChange={e => setEditContent(e.target.value)} autoFocus
                                onKeyDown={e => { if (e.key === 'Enter') confirmEdit(msg.id); if (e.key === 'Escape') setEditingId(null); }}
                                style={{ padding: '7px 10px', borderRadius: 10, border: '2px solid #c9a84c', fontSize: 13, outline: 'none', minWidth: 180 }} />
                              <button onClick={() => confirmEdit(msg.id)} style={{ background: '#22c55e', color: 'white', border: 'none', borderRadius: 6, padding: '5px 10px', cursor: 'pointer' }}>✓</button>
                              <button onClick={() => setEditingId(null)} style={{ background: '#e8e0d5', color: '#718096', border: 'none', borderRadius: 6, padding: '5px 10px', cursor: 'pointer' }}>✕</button>
                            </div>
                          ) : (
                            <div>
                              <div style={{ padding: '9px 12px', borderRadius: isMe ? '14px 14px 4px 14px' : '14px 14px 14px 4px', background: isDeleted ? '#f1f5f9' : isMe ? '#0a1628' : 'white', color: isDeleted ? '#718096' : isMe ? 'white' : '#0a1628', boxShadow: '0 1px 2px rgba(0,0,0,0.07)', fontStyle: isDeleted ? 'italic' : 'normal' }}>
                                {isDeleted ? <p style={{ margin: 0, fontSize: 12 }}>🗑 Ce message a été supprimé</p> : renderContent(msg)}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2, justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                                <span style={{ fontSize: 10, color: '#718096' }}>
                                  {new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                                  {msg.is_edited && !isDeleted && <span style={{ color: '#c9a84c', marginLeft: 4 }}>✎</span>}
                                </span>
                                {isMe && !isDeleted && !selectMode && (
                                  <div style={{ display: 'flex', gap: 2 }}>
                                    {!msg.is_read && msg.message_type === 'text' && (
                                      <button onClick={() => startEdit(msg)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, color: '#718096', padding: '1px 5px' }}>✎</button>
                                    )}
                                    <button onClick={() => handleDelete(msg.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, color: '#718096', padding: '1px 5px' }}>🗑</button>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Audio preview */}
                {audioURL && (
                  <div style={{ padding: '8px 18px', background: '#fdf8f0', borderTop: '1px solid #e8e0d5', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span>🎵</span>
                    <audio controls src={audioURL} style={{ flex: 1, height: 30 }} />
                    <button onClick={sendAudio} style={{ background: '#22c55e', color: 'white', border: 'none', padding: '5px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Envoyer</button>
                    <button onClick={cancelAudio} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '5px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 12 }}>✕</button>
                  </div>
                )}

                {recording && (
                  <div style={{ padding: '6px 18px', background: '#fee2e2', display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#991b1b' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }}></span>
                    Enregistrement... relâchez pour arrêter
                  </div>
                )}

                <form onSubmit={handleSend} style={{ padding: '12px 18px', background: 'white', borderTop: '1px solid #e8e0d5', display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input ref={fileInputRef} type="file" accept="image/*,.pdf" onChange={handleFile} style={{ display: 'none' }} />
                  <button type="button" onClick={() => fileInputRef.current?.click()}
                    style={{ width: 38, height: 38, borderRadius: '50%', border: 'none', background: '#f1f5f9', color: '#718096', fontSize: 16, cursor: 'pointer', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>📎</button>
                  <button type="button"
                    onMouseDown={startRecording} onMouseUp={stopRecording}
                    onTouchStart={startRecording} onTouchEnd={stopRecording}
                    style={{ width: 38, height: 38, borderRadius: '50%', border: 'none', cursor: 'pointer', flexShrink: 0, background: recording ? '#ef4444' : '#f1f5f9', color: recording ? 'white' : '#718096', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {recording ? '⏹' : '🎤'}
                  </button>
                  <input value={newMsg} onChange={e => setNewMsg(e.target.value)} placeholder="Tapez votre réponse..."
                    disabled={recording}
                    style={{ flex: 1, padding: '10px 14px', border: '1.5px solid #e8e0d5', borderRadius: 22, fontSize: 13, outline: 'none', fontFamily: 'DM Sans, sans-serif' }} />
                  <button type="submit" disabled={!newMsg.trim() || recording}
                    style={{ background: newMsg.trim() && !recording ? '#0a1628' : '#e8e0d5', color: newMsg.trim() && !recording ? 'white' : '#718096', border: 'none', borderRadius: '50%', width: 38, height: 38, fontSize: 16, cursor: 'pointer', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>➤</button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}