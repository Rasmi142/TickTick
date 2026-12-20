'use client';
import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/services/api';
import { HelpCircle, CheckCircle2, RotateCcw, Trash2, Mail } from 'lucide-react';
import styles from '../../tasks/Tasks.module.css';

interface SupportTicket {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export default function AdminSupportPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [loading, setLoading] = useState(true);

  const fetchTickets = async () => {
    try {
      const res = await api.get('/admin/support');
      setTickets(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to fetch support tickets', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role !== 'admin') {
      router.push('/');
      return;
    }
    if (user?.role === 'admin') {
      fetchTickets();
    }
  }, [user, router]);

  const toggleStatus = async (ticket: SupportTicket) => {
    const nextStatus = ticket.status === 'open' ? 'resolved' : 'open';
    await api.put(`/admin/support/${ticket._id}`, { status: nextStatus });
    fetchTickets();
  };

  const deleteTicket = async (id: string) => {
    if (window.confirm('Delete this support ticket?')) {
      await api.delete(`/admin/support/${id}`);
      fetchTickets();
    }
  };

  if (!user || user.role !== 'admin') return null;

  const filtered = tickets.filter((t) => (filter === 'all' ? true : t.status === filter));

  return (
    <div className={styles.container} style={{ maxWidth: '1050px', margin: '0 auto', paddingBottom: '40px' }}>
      <header className={styles.header} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="text-gradient" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <HelpCircle size={28} /> Support Inbox
          </h1>
          <p className={styles.subtitle}>Review Contact Us inquiries submitted by platform users.</p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          {(['all', 'open', 'resolved'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              style={{
                padding: '8px 16px',
                borderRadius: '18px',
                border: '1px solid var(--border-strong)',
                background: filter === tab ? 'var(--sidebar-yellow)' : 'var(--panel-bg)',
                color: filter === tab ? '#111' : 'var(--foreground)',
                fontWeight: 700,
                textTransform: 'capitalize',
                cursor: 'pointer',
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>

      {loading ? (
        <p>Loading support tickets...</p>
      ) : filtered.length === 0 ? (
        <div style={{ background: 'var(--panel-bg)', padding: '48px', borderRadius: 'var(--radius-lg)', textAlign: 'center', color: 'var(--text-muted)' }}>
          No support inquiries in this view.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filtered.map((t) => (
            <div key={t._id} style={{ background: 'var(--panel-bg)', padding: '22px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap', marginBottom: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700 }}>{t.subject}</h3>
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: '12px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        background: t.status === 'open' ? 'rgba(245, 158, 11, 0.16)' : 'rgba(16, 185, 129, 0.16)',
                        color: t.status === 'open' ? '#f59e0b' : '#10b981',
                        textTransform: 'uppercase',
                      }}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    From <strong>{t.name}</strong> ({t.email}) &bull; {new Date(t.createdAt).toLocaleString()}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <a
                    href={`mailto:${t.email}?subject=${encodeURIComponent(`Re: ${t.subject}`)}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 12px', borderRadius: '8px', background: 'rgba(59, 130, 246, 0.14)', color: 'var(--card-blue)', fontWeight: 600, fontSize: '0.84rem', textDecoration: 'none' }}
                  >
                    <Mail size={15} /> Reply
                  </a>
                  <button
                    onClick={() => toggleStatus(t)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 12px', borderRadius: '8px', border: 'none', background: t.status === 'open' ? 'rgba(16, 185, 129, 0.16)' : 'var(--border)', color: t.status === 'open' ? '#10b981' : 'var(--foreground)', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}
                  >
                    {t.status === 'open' ? <><CheckCircle2 size={15} /> Resolve</> : <><RotateCcw size={15} /> Reopen</>}
                  </button>
                  <button
                    onClick={() => deleteTicket(t._id)}
                    style={{ padding: '7px 10px', borderRadius: '8px', border: 'none', background: 'rgba(239, 68, 68, 0.14)', color: '#ef4444', cursor: 'pointer' }}
                    title="Delete Ticket"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <p style={{ margin: 0, color: 'var(--foreground)', lineHeight: 1.55, fontSize: '0.94rem', whiteSpace: 'pre-wrap' }}>
                {t.message}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
