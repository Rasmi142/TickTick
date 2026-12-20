'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { Note } from '@/types';
import {
  Lock,
  Unlock,
  Image as ImageIcon,
  Palette,
  X,
  Fingerprint,
  Trash2,
  ListTodo,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useRouter } from 'next/navigation';
import {
  clearNoteViewSession,
  getUserBiometricCredId,
  grantNoteViewSession,
  isWebAuthnSupported,
  registerUserBiometric,
  verifyUserBiometric,
} from '@/services/biometrics';

export default function NotesPage() {
  const { user, canEdit, workspaceMode } = useAuth();
  const router = useRouter();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);

  // Editor State
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [newNote, setNewNote] = useState({ title: '', content: '', color: '#1f2937', imageUrl: '' });
  const [showColorPicker, setShowColorPicker] = useState(false);

  // Security State: 'set' | 'unlock' | 'remove'
  const [securityModal, setSecurityModal] = useState<{
    isOpen: boolean;
    action: 'set' | 'unlock' | 'remove';
    noteId?: string | null;
  }>({ isOpen: false, action: 'unlock', noteId: null });
  const [pin, setPin] = useState(['', '', '', '']);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioBusy, setBioBusy] = useState(false);
  const [securityError, setSecurityError] = useState('');
  const [securitySuccess, setSecuritySuccess] = useState('');

  const colors = ['#1f2937', '#7f1d1d', '#14532d', '#1e3a8a', '#4c1d95', '#831843', '#0f766e', '#b45309'];

  const fetchNotes = async () => {
    try {
      const res = await api.get('/notes');
      const mapped = (res.data || []).map((n: any) => ({
        ...n,
        _id: n._id || n.id,
        id: n._id || n.id,
      }));
      setNotes(mapped);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Auto-relock any previously viewed locked note upon returning to /notes
    clearNoteViewSession();
    isWebAuthnSupported().then(setBioAvailable).catch(() => setBioAvailable(false));
  }, []);

  useEffect(() => {
    if (user) fetchNotes();
  }, [user, workspaceMode]);

  const handleSaveNote = async () => {
    if (!newNote.title && !newNote.content) {
      setIsEditorOpen(false);
      return;
    }
    try {
      const res = await api.post('/notes', { ...newNote, isLocked: false, lockType: 'none' });
      const createdNote = {
        ...res.data,
        _id: res.data._id || res.data.id,
        id: res.data._id || res.data.id,
      };
      setNotes([createdNote, ...notes]);
      setNewNote({ title: '', content: '', color: '#1f2937', imageUrl: '' });
      setIsEditorOpen(false);
    } catch (e) {
      console.error('Failed to add note', e);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/notes/${id}`);
      setNotes(notes.filter((n) => n._id !== id));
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

  const openSecurityModal = (note: Note, forcedAction?: 'set' | 'unlock' | 'remove') => {
    setSecurityError('');
    setSecuritySuccess('');
    setPin(['', '', '', '']);
    const action = forcedAction || (note.isLocked ? 'unlock' : 'set');
    setSecurityModal({ isOpen: true, action, noteId: note._id });
  };

  const closeSecurityModal = () => {
    setSecurityModal({ isOpen: false, action: 'unlock', noteId: null });
    setPin(['', '', '', '']);
    setBioBusy(false);
    setSecurityError('');
    setSecuritySuccess('');
  };

  const handlePinInput = (index: number, val: string) => {
    if (!/^\d*$/.test(val) || val.length > 1) return;
    const newPin = [...pin];
    newPin[index] = val;
    setPin(newPin);
    if (val && index < 3) {
      document.getElementById(`pin-${index + 1}`)?.focus();
    }
  };

  const activeModalNote = notes.find((n) => n._id === securityModal.noteId || n.id === securityModal.noteId) || null;
  const userId = user?.id || user?._id || '';

  const submitPinAction = async () => {
    setSecurityError('');
    const fullPin = pin.join('').trim();
    if (fullPin.length !== 4) {
      setSecurityError('Please enter all 4 digits of your PIN.');
      return;
    }

    if (securityModal.action === 'set' && securityModal.noteId) {
      try {
        const res = await api.put(`/notes/${securityModal.noteId}`, {
          isLocked: true,
          lockType: 'pin',
          pin: fullPin,
          biometricCredentialId: '',
        });
        const updated = { ...res.data, _id: res.data._id || res.data.id, id: res.data._id || res.data.id };
        setNotes(notes.map((n) => (n._id === securityModal.noteId || n.id === securityModal.noteId ? updated : n)));
        closeSecurityModal();
      } catch (e) {
        setSecurityError('Failed to lock note.');
      }
    } else if (securityModal.action === 'unlock' && activeModalNote) {
      const notePin = String(activeModalNote.pin || '').trim();
      if (activeModalNote.lockType === 'biometric' && notePin !== fullPin) {
        setSecurityError('This note is protected by Biometrics. Click "Use My Biometrics to Unlock".');
        return;
      }
      if (notePin === fullPin) {
        const targetId = activeModalNote._id || activeModalNote.id;
        grantNoteViewSession(targetId);
        closeSecurityModal();
        router.push(`/notes/${targetId}`);
      } else {
        setSecurityError('Incorrect 4-digit PIN.');
        setPin(['', '', '', '']);
      }
    } else if (securityModal.action === 'remove' && activeModalNote) {
      const notePin = String(activeModalNote.pin || '').trim();
      if (notePin === fullPin) {
        try {
          const targetId = activeModalNote._id || activeModalNote.id;
          const res = await api.put(`/notes/${targetId}`, {
            isLocked: false,
            lockType: 'none',
            pin: '',
            biometricCredentialId: '',
          });
          const updated = { ...res.data, _id: res.data._id || res.data.id, id: res.data._id || res.data.id };
          setNotes(notes.map((n) => (n._id === targetId || n.id === targetId ? updated : n)));
          closeSecurityModal();
        } catch {
          setSecurityError('Failed to remove lock.');
        }
      } else {
        setSecurityError('Incorrect PIN. Cannot remove lock without verification.');
        setPin(['', '', '', '']);
      }
    }
  };

  // Real Biometrics Flow (Registration & Verification)
  const handleUseBiometrics = async () => {
    setSecurityError('');
    setSecuritySuccess('');
    setBioBusy(true);

    try {
      if (securityModal.action === 'set' && securityModal.noteId) {
        let credId = getUserBiometricCredId(userId);
        if (!credId) {
          credId = await registerUserBiometric(userId, user?.email || 'user@ticktick.com', user?.name || 'User');
        } else {
          // Verify existing owner biometric right now before locking
          await verifyUserBiometric(credId);
        }

        const res = await api.put(`/notes/${securityModal.noteId}`, {
          isLocked: true,
          lockType: 'biometric',
          pin: '',
          biometricCredentialId: credId,
        });
        setNotes(notes.map((n) => (n._id === securityModal.noteId ? { ...res.data, _id: res.data._id || res.data.id } : n)));
        setSecuritySuccess('Original user biometrics verified & lock enabled!');
        setTimeout(() => closeSecurityModal(), 700);
      } else if (securityModal.action === 'unlock' && activeModalNote) {
        const expectedCredId = activeModalNote.biometricCredentialId || getUserBiometricCredId(userId) || '';
        const verified = await verifyUserBiometric(expectedCredId);
        if (verified) {
          setSecuritySuccess('Biometric identity verified!');
          const targetId = activeModalNote._id!;
          grantNoteViewSession(targetId);
          setTimeout(() => {
            closeSecurityModal();
            router.push(`/notes/${targetId}`);
          }, 450);
        }
      } else if (securityModal.action === 'remove' && activeModalNote) {
        const expectedCredId = activeModalNote.biometricCredentialId || getUserBiometricCredId(userId) || '';
        const verified = await verifyUserBiometric(expectedCredId);
        if (verified) {
          const res = await api.put(`/notes/${activeModalNote._id}`, {
            isLocked: false,
            lockType: 'none',
            pin: '',
            biometricCredentialId: '',
          });
          setNotes(notes.map((n) => (n._id === activeModalNote._id ? { ...res.data, _id: res.data._id || res.data.id } : n)));
          setSecuritySuccess('Biometrics verified — Lock permanently removed.');
          setTimeout(() => closeSecurityModal(), 650);
        }
      }
    } catch (err: any) {
      setSecurityError(err?.message || 'Biometric verification failed or cancelled.');
    } finally {
      setBioBusy(false);
    }
  };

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

  const isPinLocked = activeModalNote?.lockType === 'pin' || (!!activeModalNote?.pin && activeModalNote.lockType !== 'biometric');
  const isBioLocked = activeModalNote?.lockType === 'biometric' || !!activeModalNote?.biometricCredentialId;

  return (
    <div className="scroll-area animate-fade-in" style={{ padding: '24px', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <header style={{ marginBottom: '32px' }}>
        <h1 className="text-gradient" style={{ fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <ListTodo size={32} color="var(--card-yellow)" /> Keep Notes
        </h1>
        <p className="text-muted">
          Protected with PIN or real device Biometrics (Fingerprint / Windows Hello). Locked notes automatically re-lock when you exit.
        </p>
      </header>

      {/* Note Editor (hidden in View-Only mode) */}
      {canEdit && (
        <div style={{ maxWidth: '600px', margin: '0 auto 40px', width: '100%', position: 'relative' }}>
          <div
            style={{
              background: newNote.color,
              borderRadius: '14px',
              boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
              border: '1px solid rgba(255,255,255,0.12)',
              transition: 'all 0.3s ease',
              position: 'relative',
            }}
          >
            {newNote.imageUrl && (
              <div style={{ position: 'relative', width: '100%', maxHeight: '200px', overflow: 'hidden', borderTopLeftRadius: '14px', borderTopRightRadius: '14px' }}>
                <img src={newNote.imageUrl} alt="Attachment" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button
                  onClick={() => setNewNote({ ...newNote, imageUrl: '' })}
                  style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(0,0,0,0.5)', borderRadius: '50%', padding: '4px', color: 'white', border: 'none', cursor: 'pointer' }}
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <input
              type="text"
              placeholder={isEditorOpen ? 'Title' : 'Take a note...'}
              value={newNote.title}
              onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
              onFocus={() => setIsEditorOpen(true)}
              style={{ width: '100%', padding: '16px', background: 'transparent', border: 'none', color: 'white', fontSize: '1.1rem', fontWeight: 600, outline: 'none' }}
            />

            {isEditorOpen && (
              <>
                <textarea
                  placeholder="Take a note..."
                  value={newNote.content}
                  onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
                  style={{ width: '100%', padding: '0 16px 16px', background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.9)', fontSize: '1rem', outline: 'none', minHeight: '100px', resize: 'vertical' }}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ position: 'relative' }}>
                      <button
                        onClick={() => setShowColorPicker(!showColorPicker)}
                        style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.7)', cursor: 'pointer', padding: '4px' }}
                        title="Change Color"
                      >
                        <Palette size={18} />
                      </button>
                      {showColorPicker && (
                        <div
                          style={{
                            position: 'absolute',
                            top: 'calc(100% + 10px)',
                            left: 0,
                            background: 'var(--panel-bg)',
                            padding: '10px 12px',
                            borderRadius: '14px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            zIndex: 60,
                            border: '1px solid var(--border-strong)',
                            boxShadow: '0 12px 32px rgba(0,0,0,0.55)',
                            width: 'max-content',
                          }}
                        >
                          {colors.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => {
                                setNewNote({ ...newNote, color: c });
                                setShowColorPicker(false);
                              }}
                              title={`Color ${c}`}
                              aria-label={`Select color ${c}`}
                              style={{
                                width: '26px',
                                height: '26px',
                                borderRadius: '50%',
                                background: c,
                                cursor: 'pointer',
                                border: newNote.color === c ? '2.5px solid #ffffff' : '1.5px solid rgba(255,255,255,0.28)',
                                boxShadow: newNote.color === c ? '0 0 0 2px rgba(255,255,255,0.3)' : 'none',
                                flexShrink: 0,
                              }}
                            />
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
      )}

      {/* Masonry Layout for Notes */}
      <div>
        <style>{`
          .masonry-container { column-count: 1; column-gap: 16px; }
          @media (min-width: 600px) { .masonry-container { column-count: 2; } }
          @media (min-width: 900px) { .masonry-container { column-count: 3; } }
          @media (min-width: 1200px) { .masonry-container { column-count: 4; } }
          .note-card { break-inside: avoid; margin-bottom: 16px; border-radius: 12px; overflow: hidden; position: relative; border: 1px solid rgba(255,255,255,0.1); transition: transform 0.2s; cursor: pointer; min-height: 160px; }
          .note-card:hover { transform: translateY(-4px); box-shadow: 0 12px 24px rgba(0,0,0,0.4); }
          .note-overlay { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.72); backdrop-filter: blur(8px); cursor: pointer; flex-direction: column; gap: 10px; z-index: 5; }
          .pin-input { width: 50px; height: 58px; text-align: center; font-size: 1.8rem; background: rgba(0,0,0,0.3); border: 2px solid var(--border-strong); border-radius: 12px; color: white; outline: none; }
          .pin-input:focus { border-color: var(--card-blue); }
          .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        `}</style>

        {notes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--text-muted)' }}>
            No notes yet. Click &quot;Take a note...&quot; above to create your first note!
          </div>
        ) : (
          <div className="masonry-container">
            {notes.map((note) => (
              <div
                key={note._id}
                className="note-card"
                style={{ background: note.color }}
                onClick={() => {
                  if (note.isLocked) {
                    openSecurityModal(note, 'unlock');
                  } else {
                    router.push(`/notes/${note._id}`);
                  }
                }}
              >
                {note.imageUrl && !note.isLocked && (
                  <img src={note.imageUrl} alt="Attached" style={{ width: '100%', display: 'block', maxHeight: '300px', objectFit: 'cover' }} />
                )}

                <div style={{ padding: '16px', paddingBottom: '44px', position: 'relative', minHeight: '160px' }}>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: '8px', color: 'white' }}>{note.title}</h3>

                  {note.isLocked ? (
                    <div className="note-overlay" onClick={(e) => { e.stopPropagation(); openSecurityModal(note, 'unlock'); }}>
                      {note.lockType === 'biometric' ? (
                        <Fingerprint size={40} color="var(--card-blue)" />
                      ) : (
                        <Lock size={38} color="rgba(255,255,255,0.85)" />
                      )}
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'rgba(255,255,255,0.9)' }}>
                        {note.lockType === 'biometric' ? 'Biometric Protected — Tap to Verify' : 'PIN Locked — Tap to Unlock'}
                      </span>
                    </div>
                  ) : (
                    <div className="line-clamp-2" style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.95rem', lineHeight: 1.5, wordBreak: 'break-word' }}>
                      {renderContent(note.content)}
                    </div>
                  )}

                  {/* Note Actions */}
                  {canEdit && (
                    <div style={{ position: 'absolute', bottom: '12px', right: '12px', display: 'flex', gap: '8px', zIndex: 10 }}>
                      {note.isLocked ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openSecurityModal(note, 'remove');
                          }}
                          style={{ background: 'rgba(0,0,0,0.45)', border: 'none', color: '#fbbf24', padding: '6px 10px', borderRadius: '999px', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}
                          title="Remove Lock (Verification Required)"
                        >
                          <Unlock size={13} /> Remove Lock
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openSecurityModal(note, 'set');
                          }}
                          style={{ background: 'rgba(0,0,0,0.35)', border: 'none', color: 'white', padding: '6px', borderRadius: '50%', cursor: 'pointer' }}
                          title="Lock Note"
                        >
                          <Lock size={14} />
                        </button>
                      )}
                      {!note.isLocked && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(note._id!);
                          }}
                          style={{ background: 'rgba(0,0,0,0.35)', border: 'none', color: 'white', padding: '6px', borderRadius: '50%', cursor: 'pointer' }}
                          title="Delete Note"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Security Verification Modal */}
      <Modal
        isOpen={securityModal.isOpen}
        onClose={closeSecurityModal}
        title={
          securityModal.action === 'set'
            ? 'Protect Note with Lock'
            : securityModal.action === 'remove'
              ? 'Verify Identity to Remove Lock'
              : 'Unlock Protected Note'
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '16px 0' }}>
          {securityError && (
            <div style={{ width: '100%', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.4)', color: '#f87171', padding: '10px 14px', borderRadius: '10px', marginBottom: '16px', fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} />
              <span>{securityError}</span>
            </div>
          )}

          {securitySuccess && (
            <div style={{ width: '100%', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.4)', color: '#10b981', padding: '10px 14px', borderRadius: '10px', marginBottom: '16px', fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={16} />
              <span>{securitySuccess}</span>
            </div>
          )}

          {(securityModal.action === 'set' || isPinLocked) && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitPinAction();
              }}
              style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            >
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '14px', textAlign: 'center' }}>
                {securityModal.action === 'set'
                  ? 'Enter a 4-digit PIN to lock this note'
                  : securityModal.action === 'remove'
                    ? 'Re-enter your 4-digit PIN to permanently remove lock'
                    : 'Enter your 4-digit PIN (note auto re-locks when you go back)'}
              </p>

              <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
                {pin.map((p, i) => (
                  <input
                    key={i}
                    id={`pin-${i}`}
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    data-lpignore="true"
                    className="pin-input"
                    maxLength={1}
                    autoFocus={i === 0}
                    value={p}
                    onChange={(e) => handlePinInput(i, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !pin[i] && i > 0) {
                        document.getElementById(`pin-${i - 1}`)?.focus();
                      }
                    }}
                  />
                ))}
              </div>

              <Button type="submit" variant="primary" style={{ width: '100%', marginBottom: '18px' }}>
                {securityModal.action === 'set'
                  ? 'Lock Note with PIN'
                  : securityModal.action === 'remove'
                    ? 'Verify PIN & Remove Lock'
                    : 'Unlock Note with PIN'}
              </Button>
            </form>
          )}

          {(securityModal.action === 'set' || isBioLocked) && (
            <>
              {(securityModal.action === 'set' || isPinLocked) && (
                <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: '12px', marginBottom: '18px' }}>
                  <div style={{ flex: 1, height: '1px', background: 'var(--border-strong)' }} />
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>OR</span>
                  <div style={{ flex: 1, height: '1px', background: 'var(--border-strong)' }} />
                </div>
              )}

              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '68px', height: '68px', borderRadius: '50%', border: '2px solid var(--card-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(59, 130, 246, 0.1)' }}>
                  <Fingerprint size={38} color="var(--card-blue)" />
                </div>

                <Button
                  onClick={handleUseBiometrics}
                  variant="primary"
                  isLoading={bioBusy}
                  style={{ width: '100%', background: 'var(--card-blue)', color: '#111', fontWeight: 700 }}
                >
                  <Fingerprint size={18} />
                  {securityModal.action === 'set'
                    ? 'Register & Lock with My Biometrics'
                    : securityModal.action === 'remove'
                      ? 'Use My Biometrics to Remove Lock'
                      : 'Use My Biometrics to Unlock'}
                </Button>

                {!bioAvailable && (
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center', margin: 0 }}>
                    Device biometric hardware prompt requires HTTPS/localhost with Windows Hello, Touch ID, or Fingerprint enabled.
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
