'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { Note } from '@/types';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Lock, Trash2, Calendar, FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function NoteViewPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const router = useRouter();
  
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
            onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
            onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
          >
            <ArrowLeft size={18} /> Back to Notes
          </button>
          
          <div style={{ display: 'flex', gap: '12px' }}>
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
        <div style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)', padding: '40px', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.1)', flex: 1, boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
          <h1 style={{ fontSize: '3rem', fontWeight: 800, color: 'white', marginBottom: '16px', lineHeight: 1.2 }}>
            {note.title || 'Untitled Note'}
          </h1>
          
          <div style={{ display: 'flex', gap: '16px', color: 'rgba(255,255,255,0.5)', fontSize: '0.9rem', marginBottom: '40px', paddingBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} /> {new Date(note.updatedAt).toLocaleString()}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileText size={14} /> {note.content.length} characters
            </span>
          </div>

          <div style={{ fontSize: '1.2rem', color: 'rgba(255,255,255,0.9)', lineHeight: 1.8, letterSpacing: '0.2px' }}>
            {renderContent(note.content)}
          </div>
        </div>
        
      </div>
    </div>
  );
}
