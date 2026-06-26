'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { Note } from '@/types';
import { Lock, Unlock, Image as ImageIcon, Plus, Palette, X, Fingerprint, Trash2, KeyRound, ListTodo } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useRouter } from 'next/navigation';

export default function NotesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);

  // Editor State
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [newNote, setNewNote] = useState({ title: '', content: '', color: '#1f2937', imageUrl: '' });
  const [showColorPicker, setShowColorPicker] = useState(false);

  // Security State
  const [securityModal, setSecurityModal] = useState<{ isOpen: boolean; action: 'set' | 'unlock'; noteId?: string | null }>({ isOpen: false, action: 'unlock', noteId: null });
  const [pin, setPin] = useState(['', '', '', '']);
  const [isScanning, setIsScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);

  const colors = ['#1f2937', '#7f1d1d', '#14532d', '#1e3a8a', '#4c1d95', '#831843', '#0f766e', '#b45309'];

  const fetchNotes = async () => {
    try {
      const res = await api.get('/notes');
      setNotes(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchNotes();
  }, [user]);

  const handleSaveNote = async () => {
    if (!newNote.title && !newNote.content) {
      setIsEditorOpen(false);
      return;
    }
    try {
      const res = await api.post('/notes', { ...newNote, isLocked: false });
      setNotes([res.data, ...notes]);
      setNewNote({ title: '', content: '', color: '#1f2937', imageUrl: '' });
      setIsEditorOpen(false);
    } catch (e) {
      console.error('Failed to add note', e);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/notes/${id}`);
      setNotes(notes.filter(n => n._id !== id));
    } catch (e) {
      console.error('Failed to delete note', e);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setNewNote({ ...newNote, imageUrl: reader.result as string });
      reader.readAsDataURL(file);
    }
  };

  // --- Security Logic ---
  const handleLockToggle = (note: Note) => {
    if (note.isLocked) {
      setSecurityModal({ isOpen: true, action: 'unlock', noteId: note._id });
    } else {
      setSecurityModal({ isOpen: true, action: 'set', noteId: note._id });
    }
  };

  const handlePinInput = (index: number, val: string) => {
    if (val.length > 1) return;
    const newPin = [...pin];
    newPin[index] = val;
    setPin(newPin);
    if (val && index < 3) {
      const next = document.getElementById(`pin-${index + 1}`);
      next?.focus();
    }
  };

  const submitPinAction = async () => {
    const fullPin = pin.join('');
    if (fullPin.length !== 4) return alert('Enter a 4 digit PIN');
    
    if (securityModal.action === 'set' && securityModal.noteId) {
      // Lock Note
      try {
        const res = await api.put(`/notes/${securityModal.noteId}`, { isLocked: true, pin: fullPin });
        setNotes(notes.map(n => n._id === securityModal.noteId ? res.data : n));
        closeSecurityModal();
      } catch (e) {
        console.error(e);
      }
    } else if (securityModal.action === 'unlock' && securityModal.noteId) {
      // Unlock Note
      const targetNote = notes.find(n => n._id === securityModal.noteId);
      if (targetNote?.pin === fullPin) {
        try {
          const res = await api.put(`/notes/${securityModal.noteId}`, { isLocked: false, pin: null });
          setNotes(notes.map(n => n._id === securityModal.noteId ? res.data : n));
          const unlockedId = securityModal.noteId;
          closeSecurityModal();
          router.push(`/notes/${unlockedId}`);
        } catch (e) {
          console.error(e);
        }
      } else {
        alert('Incorrect PIN!');
        setPin(['', '', '', '']);
      }
    }
  };

  const handleFingerprintScan = () => {
    setIsScanning(true);
    // Simulate biometric scan delay
    setTimeout(async () => {
      setIsScanning(false);
      setScanSuccess(true);
      
      if (securityModal.action === 'unlock' && securityModal.noteId) {
        // Biometric overrides PIN
        setTimeout(async () => {
          try {
            const res = await api.put(`/notes/${securityModal.noteId}`, { isLocked: false, pin: null });
            setNotes(notes.map(n => n._id === securityModal.noteId ? res.data : n));
            const unlockedId = securityModal.noteId;
            closeSecurityModal();
            router.push(`/notes/${unlockedId}`);
          } catch (e) {
            console.error(e);
          }
        }, 800);
      } else if (securityModal.action === 'set' && securityModal.noteId) {
        // Register fingerprint
        setTimeout(async () => {
          try {
            const res = await api.put(`/notes/${securityModal.noteId}`, { isLocked: true, pin: 'BIO_ONLY' });
            setNotes(notes.map(n => n._id === securityModal.noteId ? res.data : n));
            closeSecurityModal();
          } catch (e) {
            console.error(e);
          }
        }, 800);
      }
    }, 1500);
  };

  const closeSecurityModal = () => {
    setSecurityModal({ isOpen: false, action: 'set', noteId: null });
    setPin(['', '', '', '']);
    setIsScanning(false);
    setScanSuccess(false);
  };

  // Render Note Content with support for Markdown-like bullets (dash or asterisk)
  const renderContent = (content: string) => {
    const lines = content.split('\n');
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {lines.map((line, i) => {
          if (line.trim().startsWith('-') || line.trim().startsWith('*')) {
            return (
              <div key={i} style={{ display: 'flex', gap: '8px' }}>
                <span style={{ color: 'rgba(255,255,255,0.5)' }}>•</span>
                <span>{line.replace(/^[-*]\s*/, '')}</span>
              </div>
            );
          }
          return <span key={i} style={{ minHeight: '1lh' }}>{line}</span>;
        })}
      </div>
    );
  };

  if (loading) return <div style={{ padding: '24px' }}>Loading notes...</div>;

  return (
    <div className="scroll-area animate-fade-in" style={{ padding: '24px', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <header style={{ marginBottom: '32px' }}>
        <h1 className="text-gradient" style={{ fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <ListTodo size={32} color="var(--card-yellow)" /> Keep Notes
        </h1>
        <p className="text-muted">Securely store your ideas with beautiful colors and military-grade (simulated) biometric locks.</p>
      </header>

      {/* Note Editor */}
      <div style={{ maxWidth: '600px', margin: '0 auto 40px', width: '100%', position: 'relative' }}>
        <div style={{ 
          background: newNote.color, 
          borderRadius: '12px', 
          boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
          border: '1px solid rgba(255,255,255,0.1)',
          transition: 'all 0.3s ease',
          overflow: 'hidden'
        }}>
          {newNote.imageUrl && (
            <div style={{ position: 'relative', width: '100%', maxHeight: '200px', overflow: 'hidden' }}>
              <img src={newNote.imageUrl} alt="Attachment" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <button onClick={() => setNewNote({...newNote, imageUrl: ''})} style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(0,0,0,0.5)', borderRadius: '50%', padding: '4px', color: 'white', border: 'none', cursor: 'pointer' }}><X size={16} /></button>
            </div>
          )}
          
          <input 
            type="text" 
            placeholder={isEditorOpen ? "Title" : "Take a note..."}
            value={newNote.title}
            onChange={e => setNewNote({...newNote, title: e.target.value})}
            onFocus={() => setIsEditorOpen(true)}
            style={{ width: '100%', padding: '16px', background: 'transparent', border: 'none', color: 'white', fontSize: '1.1rem', fontWeight: 600, outline: 'none' }}
          />
          
          {isEditorOpen && (
            <>
              <textarea 
                placeholder="Take a note..."
                value={newNote.content}
                onChange={e => setNewNote({...newNote, content: e.target.value})}
                style={{ width: '100%', padding: '0 16px 16px', background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.9)', fontSize: '1rem', outline: 'none', minHeight: '100px', resize: 'vertical' }}
              />
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <div style={{ position: 'relative' }}>
                    <button onClick={() => setShowColorPicker(!showColorPicker)} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.7)', cursor: 'pointer', padding: '4px' }} title="Change Color">
                      <Palette size={18} />
                    </button>
                    {showColorPicker && (
                      <div style={{ position: 'absolute', top: '100%', left: 0, background: 'var(--panel-bg)', padding: '8px', borderRadius: '8px', display: 'flex', gap: '4px', zIndex: 10, border: '1px solid var(--border-light)' }}>
                        {colors.map(c => (
                          <div key={c} onClick={() => { setNewNote({...newNote, color: c}); setShowColorPicker(false); }} style={{ width: '24px', height: '24px', borderRadius: '50%', background: c, cursor: 'pointer', border: newNote.color === c ? '2px solid white' : 'none' }}></div>
                        ))}
                      </div>
                    )}
                  </div>
                  <label style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.7)', cursor: 'pointer', padding: '4px' }} title="Add Image">
                    <ImageIcon size={18} />
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                  </label>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Button onClick={() => setIsEditorOpen(false)} variant="ghost" style={{ fontWeight: 600 }}>Cancel</Button>
                  <Button onClick={handleSaveNote} variant="primary" style={{ fontWeight: 600 }}>Save Note</Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Masonry Layout for Notes */}
      <div style={{ columns: '1', columnGap: '16px', '@media (min-width: 600px)': { columns: '2' }, '@media (min-width: 900px)': { columns: '3' }, '@media (min-width: 1200px)': { columns: '4' } } as any}>
        <style>{`
          .masonry-container { column-count: 1; column-gap: 16px; }
          @media (min-width: 600px) { .masonry-container { column-count: 2; } }
          @media (min-width: 900px) { .masonry-container { column-count: 3; } }
          @media (min-width: 1200px) { .masonry-container { column-count: 4; } }
          .note-card { break-inside: avoid; margin-bottom: 16px; border-radius: 12px; overflow: hidden; position: relative; border: 1px solid rgba(255,255,255,0.1); transition: transform 0.2s; cursor: pointer; }
          .note-card:hover { transform: translateY(-4px); box-shadow: 0 12px 24px rgba(0,0,0,0.4); }
          .note-overlay { position: absolute; top: 0; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.7); backdrop-filter: blur(8px); cursor: pointer; flex-direction: column; gap: 12px; z-index: 5; }
          .fingerprint-scanner { width: 80px; height: 80px; border-radius: 50%; border: 2px solid var(--card-blue); display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; cursor: pointer; background: rgba(59, 130, 246, 0.1); }
          .fingerprint-scanner::after { content: ''; position: absolute; top: -100%; left: 0; width: 100%; height: 10px; background: rgba(59, 130, 246, 0.8); box-shadow: 0 0 20px 5px rgba(59, 130, 246, 0.5); }
          .scanning::after { animation: scan 1.5s infinite linear; }
          @keyframes scan { 0% { top: -10%; } 50% { top: 110%; } 100% { top: -10%; } }
          .pin-input { width: 50px; height: 60px; text-align: center; font-size: 2rem; background: rgba(0,0,0,0.3); border: 2px solid var(--border-light); border-radius: 12px; color: white; outline: none; }
          .pin-input:focus { border-color: var(--card-blue); }
          .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        `}</style>
        
        <div className="masonry-container">
          {notes.map(note => (
            <div key={note._id} className="note-card" style={{ background: note.color }} onClick={() => { if (!note.isLocked) router.push(`/notes/${note._id}`); }}>
              {/* Note Content */}
              {note.imageUrl && !note.isLocked && <img src={note.imageUrl} alt="Attached" style={{ width: '100%', display: 'block', maxHeight: '300px', objectFit: 'cover' }} />}
              
              <div style={{ padding: '16px', position: 'relative' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '8px', color: 'white' }}>{note.title}</h3>
                
                {/* Lock Overlay */}
                {note.isLocked ? (
                  <div className="note-overlay" onClick={(e) => { e.stopPropagation(); handleLockToggle(note); }}>
                    <Lock size={48} color="rgba(255,255,255,0.8)" />
                    <span style={{ fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>Tap to unlock</span>
                  </div>
                ) : (
                  <div className="line-clamp-2" style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.95rem', lineHeight: 1.5, wordBreak: 'break-word' }}>
                    {renderContent(note.content)}
                  </div>
                )}

                {/* Note Actions */}
                <div style={{ position: 'absolute', bottom: '12px', right: '12px', display: 'flex', gap: '8px', opacity: note.isLocked ? 0 : 1, transition: 'opacity 0.2s', zIndex: 10 }}>
                  <button onClick={(e) => { e.stopPropagation(); handleLockToggle(note); }} style={{ background: 'rgba(0,0,0,0.3)', border: 'none', color: 'white', padding: '6px', borderRadius: '50%', cursor: 'pointer' }} title="Lock Note">
                    <Lock size={14} />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); handleDelete(note._id!); }} style={{ background: 'rgba(0,0,0,0.3)', border: 'none', color: 'white', padding: '6px', borderRadius: '50%', cursor: 'pointer' }} title="Delete Note">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Security Modal */}
      <Modal isOpen={securityModal.isOpen} onClose={closeSecurityModal} title={securityModal.action === 'set' ? "Set PIN to Lock Note" : "Authentication Required"}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px 0' }}>
          
          <div style={{ display: 'flex', gap: '12px', marginBottom: '32px' }}>
            {pin.map((p, i) => (
              <input 
                key={i}
                id={`pin-${i}`}
                type="password"
                autoComplete="new-password"
                data-lpignore="true"
                className="pin-input"
                maxLength={1}
                value={p}
                onChange={e => handlePinInput(i, e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Backspace' && !pin[i] && i > 0) {
                    document.getElementById(`pin-${i - 1}`)?.focus();
                  }
                }}
              />
            ))}
          </div>

          <Button onClick={submitPinAction} variant="primary" style={{ width: '100%', marginBottom: '24px' }}>
            {securityModal.action === 'set' ? 'Lock Note with PIN' : 'Unlock with PIN'}
          </Button>

          <>
            <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: '16px', marginBottom: '24px' }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-light)' }}></div>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>OR</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-light)' }}></div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
              <p style={{ color: 'var(--text-muted)' }}>
                {securityModal.action === 'set' ? 'Scan Fingerprint to Register Lock' : 'Scan Fingerprint to Unlock'}
              </p>
              <div 
                className={`fingerprint-scanner ${isScanning ? 'scanning' : ''}`} 
                onClick={handleFingerprintScan}
                style={{ background: scanSuccess ? 'rgba(16, 185, 129, 0.2)' : '' }}
              >
                <Fingerprint size={48} color={scanSuccess ? '#10b981' : 'var(--card-blue)'} />
              </div>
              <p style={{ fontSize: '0.85rem', color: scanSuccess ? '#10b981' : 'var(--card-blue)', opacity: 0.8, minHeight: '1.5em' }}>
                {isScanning ? 'Scanning biometrics...' : scanSuccess ? (securityModal.action === 'set' ? 'Fingerprint Registered!' : 'Identity Verified!') : 'Tap sensor to begin'}
              </p>
            </div>
          </>
        </div>
      </Modal>

    </div>
  );
}
