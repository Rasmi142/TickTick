'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { Note } from '@/types';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Lock,
  Unlock,
  Trash2,
  Calendar,
  Edit2,
  Share2,
  Copy,
  Save,
  X,
  MessageCircle,
  Send,
  Globe,
  Briefcase,
  Image as ImageIcon,
  Fingerprint,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import {
  clearNoteViewSession,
  getUserBiometricCredId,
  grantNoteViewSession,
  hasNoteViewSession,
  verifyUserBiometric,
} from '@/services/biometrics';

export default function NoteViewPage() {
  const { id } = useParams();
  const { user, canEdit } = useAuth();
  const router = useRouter();

  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({ title: '', content: '', imageUrl: '' });
  const [showShare, setShowShare] = useState(false);

  // Track inline unlock gate if note is accessed while locked / after page reload
  const [isUnlockedForView, setIsUnlockedForView] = useState(false);
  const [gatePin, setGatePin] = useState(['', '', '', '']);
  const [gateError, setGateError] = useState('');
  const [gateBioBusy, setGateBioBusy] = useState(false);

  // Remove Lock Verification Modal
  const [showRemoveLockModal, setShowRemoveLockModal] = useState(false);
  const [pin, setPin] = useState(['', '', '', '']);
  const [bioBusy, setBioBusy] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  // Session clearing happens automatically via AppLayout & /notes when navigating away (avoids React StrictMode double-mount relock bug)

  useEffect(() => {
    if (user && id) {
      const fetchNote = async () => {
        try {
          const res = await api.get(`/notes/${id}`);
          const noteIdStr = String(id);
          const loadedNote = { ...res.data, _id: res.data._id || res.data.id, id: res.data._id || res.data.id };
          setNote(loadedNote);
          setEditData({ title: loadedNote.title, content: loadedNote.content, imageUrl: loadedNote.imageUrl || '' });

          // Open immediately if unlocked via /notes modal or not locked; otherwise show inline PIN/Biometric unlock gate
          setIsUnlockedForView(!loadedNote.isLocked || hasNoteViewSession(noteIdStr));
        } catch (e) {
          console.error(e);
          setError('Note not found or access denied.');
        } finally {
          setLoading(false);
        }
      };
      fetchNote();
    }
  }, [user, id]);

  const handleGateUnlockPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note) return;
    setGateError('');
    const entered = gatePin.join('').trim();
    if (entered.length !== 4) {
      setGateError('Please enter all 4 digits of your PIN.');
      return;
    }
    if (String(note.pin || '').trim() === entered) {
      grantNoteViewSession(String(id));
      setIsUnlockedForView(true);
      setGatePin(['', '', '', '']);
    } else {
      setGateError('Incorrect 4-digit PIN.');
      setGatePin(['', '', '', '']);
    }
  };

  const handleGateUnlockBiometric = async () => {
    if (!note) return;
    setGateError('');
    setGateBioBusy(true);
    try {
      const userId = user?.id || user?._id || '';
      const credId = note.biometricCredentialId || getUserBiometricCredId(userId) || '';
      const verified = await verifyUserBiometric(credId);
      if (verified) {
        grantNoteViewSession(String(id));
        setIsUnlockedForView(true);
      }
    } catch (err: any) {
      setGateError(err?.message || 'Biometric verification failed.');
    } finally {
      setGateBioBusy(false);
    }
  };

  const handleBackToNotes = () => {
    clearNoteViewSession();
    router.push('/notes');
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this note?')) {
      try {
        await api.delete(`/notes/${id}`);
        clearNoteViewSession();
        router.push('/notes');
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleUpdate = async () => {
    try {
      const res = await api.put(`/notes/${id}`, {
        title: editData.title,
        content: editData.content,
        imageUrl: editData.imageUrl,
      });
      setNote({ ...res.data, _id: res.data._id || res.data.id, id: res.data._id || res.data.id });
      setIsEditing(false);
    } catch (e) {
      console.error(e);
      alert('Failed to update note');
    }
  };

  const handlePinInput = (index: number, val: string) => {
    if (!/^\d*$/.test(val) || val.length > 1) return;
    const next = [...pin];
    next[index] = val;
    setPin(next);
    if (val && index < 3) {
      document.getElementById(`remove-pin-${index + 1}`)?.focus();
    }
  };

  const submitRemoveLockPin = async () => {
    if (!note) return;
    setVerifyError('');
    const entered = pin.join('');
    if (entered.length !== 4) {
      setVerifyError('Enter your 4-digit PIN.');
      return;
    }
    if (note.pin !== entered) {
      setVerifyError('Incorrect PIN. Cannot remove lock.');
      setPin(['', '', '', '']);
      return;
    }
    try {
      const res = await api.put(`/notes/${id}`, {
        isLocked: false,
        lockType: 'none',
        pin: '',
        biometricCredentialId: '',
      });
      setNote({ ...res.data, isLocked: false, lockType: 'none' });
      clearNoteViewSession();
      setShowRemoveLockModal(false);
      setPin(['', '', '', '']);
    } catch {
      setVerifyError('Failed to remove lock.');
    }
  };

  const submitRemoveLockBiometric = async () => {
    if (!note) return;
    setVerifyError('');
    setBioBusy(true);
    try {
      const userId = user?.id || user?._id || '';
      const credId = note.biometricCredentialId || getUserBiometricCredId(userId) || '';
      const verified = await verifyUserBiometric(credId);
      if (verified) {
        const res = await api.put(`/notes/${id}`, {
          isLocked: false,
          lockType: 'none',
          pin: '',
          biometricCredentialId: '',
        });
        setNote({ ...res.data, isLocked: false, lockType: 'none' });
        clearNoteViewSession();
        setShowRemoveLockModal(false);
      }
    } catch (err: any) {
      setVerifyError(err?.message || 'Biometric verification failed.');
    } finally {
      setBioBusy(false);
    }
  };

  const handleCopy = () => {
    if (note) {
      navigator.clipboard.writeText(`${note.title}\n\n${note.content}`);
    }
  };

  const shareText = note ? encodeURIComponent(`${note.title}\n\n${note.content}`) : '';
  const currentUrl = typeof window !== 'undefined' ? encodeURIComponent(window.location.href) : '';

  const renderContent = (content: string) => {
    const lines = content.split('\n');
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {lines.map((line, i) => {
          if (line.trim().startsWith('-') || line.trim().startsWith('*')) {
            return (
              <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <span style={{ color: 'rgba(255,255,255,0.7)', marginTop: '2px' }}>•</span>
                <span style={{ flex: 1 }}>{line.replace(/^[-*]\s*/, '')}</span>
              </div>
            );
          }
          if (line.trim() === '') {
            return <div key={i} style={{ height: '8px' }} />;
          }
          return <p key={i} style={{ margin: 0 }}>{line}</p>;
        })}
      </div>
    );
  };

  if (loading) return <div style={{ padding: '24px' }}>Loading note...</div>;

  if (error || !note) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <h2 style={{ color: 'white', marginBottom: '16px' }}>{error || 'Note not found'}</h2>
        <Button variant="primary" onClick={handleBackToNotes}>Back to Notes</Button>
      </div>
    );
  }

  // Inline Unlock Gate when note is locked & not yet unlocked in this view
  if (note.isLocked && !isUnlockedForView) {
    const useBio = note.lockType === 'biometric' || !!note.biometricCredentialId;
    return (
      <div className="scroll-area animate-fade-in" style={{ padding: '24px', minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ maxWidth: '420px', width: '100%', background: 'var(--panel-bg)', border: '1px solid var(--border-strong)', borderRadius: '24px', padding: '28px', textAlign: 'center', boxShadow: '0 20px 50px rgba(0,0,0,0.45)' }}>
          <div style={{ width: '64px', height: '64px', margin: '0 auto 14px', borderRadius: '50%', background: 'rgba(59,130,246,0.12)', border: '2px solid var(--card-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {useBio ? <Fingerprint size={34} color="var(--card-blue)" /> : <Lock size={32} color="var(--sidebar-yellow)" />}
          </div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '6px' }}>{note.title || 'Protected Note'}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '20px' }}>
            {useBio ? 'Verify with your original biometrics to unlock this note.' : 'Enter your 4-digit PIN to view this note.'}
          </p>

          {gateError && (
            <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.4)', color: '#f87171', padding: '10px 12px', borderRadius: '10px', marginBottom: '16px', fontSize: '0.84rem' }}>
              {gateError}
            </div>
          )}

          {!useBio ? (
            <form onSubmit={handleGateUnlockPin} style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: '10px' }}>
                {gatePin.map((p, i) => (
                  <input
                    key={i}
                    id={`gate-pin-${i}`}
                    type="password"
                    inputMode="numeric"
                    maxLength={1}
                    autoFocus={i === 0}
                    value={p}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!/^\d*$/.test(val) || val.length > 1) return;
                      const next = [...gatePin];
                      next[i] = val;
                      setGatePin(next);
                      if (val && i < 3) document.getElementById(`gate-pin-${i + 1}`)?.focus();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !gatePin[i] && i > 0) {
                        document.getElementById(`gate-pin-${i - 1}`)?.focus();
                      }
                    }}
                    style={{ width: '48px', height: '56px', textAlign: 'center', fontSize: '1.6rem', background: 'rgba(0,0,0,0.3)', border: '2px solid var(--border-strong)', borderRadius: '12px', color: 'white' }}
                  />
                ))}
              </div>
              <Button type="submit" variant="primary" style={{ width: '100%' }}>
                Unlock Note with PIN
              </Button>
            </form>
          ) : (
            <Button
              onClick={handleGateUnlockBiometric}
              isLoading={gateBioBusy}
              variant="primary"
              style={{ width: '100%', background: 'var(--card-blue)', color: '#111', fontWeight: 700 }}
            >
              <Fingerprint size={18} /> Use My Biometrics to Unlock
            </Button>
          )}

          <button
            onClick={handleBackToNotes}
            style={{ marginTop: '14px', color: 'var(--text-muted)', fontSize: '0.86rem', fontWeight: 600 }}
          >
            ← Back to Notes
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="scroll-area animate-fade-in" style={{ padding: 0, minHeight: '100%', position: 'relative', background: note.color }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', pointerEvents: 'none', zIndex: 0 }} />

      <div style={{ position: 'relative', zIndex: 1, padding: '24px', maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        {/* Navigation Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '12px' }}>
          <button
            onClick={handleBackToNotes}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)', padding: '8px 16px', borderRadius: '24px', cursor: 'pointer', backdropFilter: 'blur(10px)', fontWeight: 600 }}
          >
            <ArrowLeft size={18} /> Back to Notes {note.isLocked ? '(Auto-Lock)' : ''}
          </button>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            {canEdit && note.isLocked && (
              <button
                onClick={() => {
                  setVerifyError('');
                  setPin(['', '', '', '']);
                  setShowRemoveLockModal(true);
                }}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(251, 191, 36, 0.18)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.4)', padding: '8px 14px', borderRadius: '999px', cursor: 'pointer', fontWeight: 700, fontSize: '0.84rem' }}
                title="Remove Note Lock"
              >
                <Unlock size={15} /> Remove Lock
              </button>
            )}

            {canEdit && !isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '50%', cursor: 'pointer' }}
                title="Edit Note"
              >
                <Edit2 size={18} />
              </button>
            )}

            {canEdit && (
              <button
                onClick={handleDelete}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '50%', cursor: 'pointer' }}
                title="Delete Note"
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        </div>

        {note.imageUrl && (
          <div style={{ width: '100%', maxHeight: '400px', overflow: 'hidden', borderRadius: '16px', marginBottom: '32px', boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}>
            <img src={note.imageUrl} alt={note.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        )}

        <div style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)', padding: '32px', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.1)', flex: 1, boxShadow: '0 20px 40px rgba(0,0,0,0.2)', position: 'relative' }}>
          {!isEditing && (
            <div style={{ position: 'absolute', top: '24px', right: '24px', display: 'flex', gap: '10px' }}>
              <button onClick={handleCopy} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.1)', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '12px', cursor: 'pointer' }} title="Copy to Clipboard">
                <Copy size={16} /> Copy
              </button>
              <div style={{ position: 'relative' }}>
                <button onClick={() => setShowShare(!showShare)} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(59, 130, 246, 0.3)', color: '#60a5fa', border: 'none', padding: '6px 12px', borderRadius: '12px', cursor: 'pointer' }} title="Share">
                  <Share2 size={16} /> Share
                </button>
                {showShare && (
                  <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: '8px', background: '#1f2937', padding: '8px', borderRadius: '12px', display: 'flex', gap: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)', zIndex: 50, border: '1px solid rgba(255,255,255,0.1)' }}>
                    <a href={`https://api.whatsapp.com/send?text=${shareText}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', background: '#25D366', color: 'white', borderRadius: '50%' }}><MessageCircle size={18} /></a>
                    <a href={`https://twitter.com/intent/tweet?text=${shareText}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', background: '#1DA1F2', color: 'white', borderRadius: '50%' }}><Send size={18} /></a>
                    <a href={`https://www.facebook.com/sharer/sharer.php?u=${currentUrl}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', background: '#1877F2', color: 'white', borderRadius: '50%' }}><Globe size={18} /></a>
                    <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${currentUrl}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', background: '#0A66C2', color: 'white', borderRadius: '50%' }}><Briefcase size={18} /></a>
                  </div>
                )}
              </div>
            </div>
          )}

          {isEditing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <input
                type="text"
                value={editData.title}
                onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                style={{ fontSize: '2rem', fontWeight: 800, color: 'white', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', padding: '16px', borderRadius: '12px', width: '100%', outline: 'none' }}
              />
              <textarea
                value={editData.content}
                onChange={(e) => setEditData({ ...editData, content: e.target.value })}
                style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.9)', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', padding: '16px', borderRadius: '12px', width: '100%', outline: 'none', minHeight: '260px', resize: 'vertical' }}
              />

              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '8px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.1)', padding: '8px 16px', borderRadius: '12px', cursor: 'pointer', color: 'white', border: '1px solid rgba(255,255,255,0.2)' }}>
                  <ImageIcon size={18} /> {editData.imageUrl ? 'Change Image' : 'Add Image'}
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => setEditData({ ...editData, imageUrl: reader.result as string });
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </label>
                {editData.imageUrl && (
                  <Button onClick={() => setEditData({ ...editData, imageUrl: '' })} variant="ghost" style={{ padding: '8px 16px' }}>Remove Image</Button>
                )}
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '16px' }}>
                <Button onClick={() => { setIsEditing(false); setEditData({ title: note?.title || '', content: note?.content || '', imageUrl: note?.imageUrl || '' }); }} variant="ghost" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><X size={18} /> Cancel</Button>
                <Button onClick={handleUpdate} variant="primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Save size={18} /> Save Changes</Button>
              </div>
            </div>
          ) : (
            <>
              <h1 style={{ fontSize: '2.4rem', fontWeight: 800, color: 'white', marginBottom: '16px', lineHeight: 1.2, paddingRight: '140px', wordBreak: 'break-word' }}>
                {note.title || 'Untitled Note'}
              </h1>

              <div style={{ display: 'flex', gap: '16px', alignItems: 'center', color: 'rgba(255,255,255,0.6)', fontSize: '0.88rem', marginBottom: '32px', paddingBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={14} /> {new Date(note.updatedAt).toLocaleString()}
                </span>
                {note.isLocked && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#fbbf24', fontWeight: 600 }}>
                    <Lock size={13} /> Auto-locks when you return
                  </span>
                )}
              </div>

              <div style={{ fontSize: '1.15rem', color: 'rgba(255,255,255,0.92)', lineHeight: 1.8, letterSpacing: '0.2px', wordBreak: 'break-word' }}>
                {renderContent(note.content)}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Verify Identity to Permanently Remove Lock */}
      <Modal
        isOpen={showRemoveLockModal}
        onClose={() => setShowRemoveLockModal(false)}
        title="Verify Identity to Remove Lock"
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '16px 0' }}>
          {verifyError && (
            <div style={{ width: '100%', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.4)', color: '#f87171', padding: '10px 14px', borderRadius: '10px', marginBottom: '16px', fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} />
              <span>{verifyError}</span>
            </div>
          )}

          {note.lockType === 'biometric' || note.biometricCredentialId ? (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', margin: 0 }}>
                Re-verify with your original registered biometrics to permanently cancel this note&apos;s lock.
              </p>
              <Button
                onClick={submitRemoveLockBiometric}
                variant="primary"
                isLoading={bioBusy}
                style={{ width: '100%', background: 'var(--card-blue)', color: '#111', fontWeight: 700 }}
              >
                <Fingerprint size={18} /> Use My Biometrics to Remove Lock
              </Button>
            </div>
          ) : (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', margin: 0 }}>
                Re-enter your 4-digit PIN to permanently remove this note&apos;s lock.
              </p>
              <div style={{ display: 'flex', gap: '12px' }}>
                {pin.map((p, i) => (
                  <input
                    key={i}
                    id={`remove-pin-${i}`}
                    type="password"
                    inputMode="numeric"
                    maxLength={1}
                    value={p}
                    onChange={(e) => handlePinInput(i, e.target.value)}
                    style={{ width: '48px', height: '56px', textAlign: 'center', fontSize: '1.6rem', background: 'rgba(0,0,0,0.3)', border: '2px solid var(--border-strong)', borderRadius: '12px', color: 'white' }}
                  />
                ))}
              </div>
              <Button onClick={submitRemoveLockPin} variant="primary" style={{ width: '100%' }}>
                Verify PIN &amp; Remove Lock
              </Button>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
