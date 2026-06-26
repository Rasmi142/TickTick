'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { Note } from '@/types';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Lock, Trash2, Calendar, Edit2, Share2, Copy, Save, X, MessageCircle, Send, Globe, Briefcase, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function NoteViewPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const router = useRouter();
  
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({ title: '', content: '', imageUrl: '' });
  const [showShare, setShowShare] = useState(false);

  useEffect(() => {
    if (user && id) {
      const fetchNote = async () => {
        try {
          const res = await api.get(`/notes/${id}`);
          
          if (res.data.isLocked) {
            // Note shouldn't be accessed directly if locked, redirect back to notes
            router.push('/notes');
            return;
          }
          
          setNote(res.data);
          setEditData({ title: res.data.title, content: res.data.content, imageUrl: res.data.imageUrl || '' });
        } catch (e) {
          console.error(e);
          setError('Note not found or access denied.');
        } finally {
          setLoading(false);
        }
      };
      fetchNote();
    }
  }, [user, id, router]);

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this note?')) {
      try {
        await api.delete(`/notes/${id}`);
        router.push('/notes');
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleUpdate = async () => {
    try {
      const res = await api.put(`/notes/${id}`, { title: editData.title, content: editData.content, imageUrl: editData.imageUrl });
      setNote(res.data);
      setIsEditing(false);
    } catch (e) {
      console.error(e);
      alert('Failed to update note');
    }
  };

  const handleCopy = () => {
    if (note) {
      navigator.clipboard.writeText(`${note.title}\n\n${note.content}`);
      alert('Copied to clipboard!');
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
            return <div key={i} style={{ height: '8px' }}></div>;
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
        <Button variant="primary" onClick={() => router.push('/notes')}>Back to Notes</Button>
      </div>
    );
  }

  return (
    <div className="scroll-area animate-fade-in" style={{ padding: 0, minHeight: '100%', position: 'relative', background: note.color }}>
      {/* Dark overlay for readability */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', pointerEvents: 'none', zIndex: 0 }}></div>
      
      <div style={{ position: 'relative', zIndex: 1, padding: '24px', maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        
        {/* Navigation Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <button 
            onClick={() => router.push('/notes')} 
            style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)', padding: '8px 16px', borderRadius: '24px', cursor: 'pointer', backdropFilter: 'blur(10px)', fontWeight: 600, transition: 'all 0.2s' }}
          >
            <ArrowLeft size={18} /> Back to Notes
          </button>
          
          <div style={{ display: 'flex', gap: '12px' }}>
            {!isEditing && (
              <button 
                onClick={() => setIsEditing(true)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '50%', cursor: 'pointer' }}
                title="Edit Note"
              >
                <Edit2 size={18} />
              </button>
            )}
            
            <button 
              onClick={handleDelete}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '50%', cursor: 'pointer', transition: 'all 0.2s' }}
              title="Delete Note"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>

        {/* Note Hero Area */}
        {note.imageUrl && (
          <div style={{ width: '100%', maxHeight: '400px', overflow: 'hidden', borderRadius: '16px', marginBottom: '32px', boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}>
            <img src={note.imageUrl} alt={note.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        )}

        {/* Note Content Area */}
        <div style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)', padding: '40px', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.1)', flex: 1, boxShadow: '0 20px 40px rgba(0,0,0,0.2)', position: 'relative' }}>
          
          {/* Action Row */}
          {!isEditing && (
            <div style={{ position: 'absolute', top: '24px', right: '24px', display: 'flex', gap: '12px' }}>
              <button onClick={handleCopy} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.1)', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '12px', cursor: 'pointer' }} title="Copy to Clipboard">
                <Copy size={16} /> Copy
              </button>
              <div style={{ position: 'relative' }}>
                <button onClick={() => setShowShare(!showShare)} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(59, 130, 246, 0.3)', color: '#60a5fa', border: 'none', padding: '6px 12px', borderRadius: '12px', cursor: 'pointer' }} title="Share">
                  <Share2 size={16} /> Share
                </button>
                {showShare && (
                  <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: '8px', background: '#1f2937', padding: '8px', borderRadius: '12px', display: 'flex', gap: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)', zIndex: 50, border: '1px solid rgba(255,255,255,0.1)' }}>
                    <a href={`https://api.whatsapp.com/send?text=${shareText}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', background: '#25D366', color: 'white', borderRadius: '50%', textDecoration: 'none' }}><MessageCircle size={18} /></a>
                    <a href={`https://twitter.com/intent/tweet?text=${shareText}`} target="_blank" rel="noopener noreferrer" title="Twitter" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', background: '#1DA1F2', color: 'white', borderRadius: '50%', textDecoration: 'none' }}><Send size={18} /></a>
                    <a href={`https://www.facebook.com/sharer/sharer.php?u=${currentUrl}`} target="_blank" rel="noopener noreferrer" title="Facebook" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', background: '#1877F2', color: 'white', borderRadius: '50%', textDecoration: 'none' }}><Globe size={18} /></a>
                    <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${currentUrl}`} target="_blank" rel="noopener noreferrer" title="LinkedIn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', background: '#0A66C2', color: 'white', borderRadius: '50%', textDecoration: 'none' }}><Briefcase size={18} /></a>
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
                onChange={e => setEditData({...editData, title: e.target.value})}
                style={{ fontSize: '2.5rem', fontWeight: 800, color: 'white', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', padding: '16px', borderRadius: '12px', width: '100%', outline: 'none' }}
              />
              <textarea 
                value={editData.content}
                onChange={e => setEditData({...editData, content: e.target.value})}
                style={{ fontSize: '1.2rem', color: 'rgba(255,255,255,0.9)', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', padding: '16px', borderRadius: '12px', width: '100%', outline: 'none', minHeight: '300px', resize: 'vertical' }}
              />
              
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '8px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.1)', padding: '8px 16px', borderRadius: '12px', cursor: 'pointer', color: 'white', border: '1px solid rgba(255,255,255,0.2)' }}>
                  <ImageIcon size={18} /> {editData.imageUrl ? 'Change Image' : 'Add Image'}
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => setEditData({ ...editData, imageUrl: reader.result as string });
                      reader.readAsDataURL(file);
                    }
                  }} />
                </label>
                {editData.imageUrl && (
                  <Button onClick={() => setEditData({...editData, imageUrl: ''})} variant="ghost" style={{ padding: '8px 16px' }}>Remove Image</Button>
                )}
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '16px' }}>
                <Button onClick={() => { setIsEditing(false); setEditData({ title: note?.title || '', content: note?.content || '', imageUrl: note?.imageUrl || '' }); }} variant="ghost" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><X size={18} /> Cancel</Button>
                <Button onClick={handleUpdate} variant="primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Save size={18} /> Save Changes</Button>
              </div>
            </div>
          ) : (
            <>
              <h1 style={{ fontSize: '3rem', fontWeight: 800, color: 'white', marginBottom: '16px', lineHeight: 1.2, paddingRight: '120px', wordBreak: 'break-word' }}>
                {note.title || 'Untitled Note'}
              </h1>
              
              <div style={{ display: 'flex', gap: '16px', color: 'rgba(255,255,255,0.5)', fontSize: '0.9rem', marginBottom: '40px', paddingBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={14} /> {new Date(note.updatedAt).toLocaleString()}
                </span>
              </div>

              <div style={{ fontSize: '1.2rem', color: 'rgba(255,255,255,0.9)', lineHeight: 1.8, letterSpacing: '0.2px', wordBreak: 'break-word' }}>
                {renderContent(note.content)}
              </div>
            </>
          )}
        </div>
        
      </div>
    </div>
  );
}
