'use client';
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/services/api';
import { Activity, Clock, User, Download, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import styles from '../../tasks/Tasks.module.css';
import { Input } from '@/components/ui/Input';

interface ActivityLog {
  _id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  createdAt: string;
}

export default function AdminActivityPage() {
  const { user } = useAuth();
  const router = useRouter();
  
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Pagination & Filtering
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const limit = 15;

  const fetchLogs = async () => {
    try {
      const res = await api.get(`/admin/activity?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`);
      setLogs(res.data.data || []);
      setTotal(res.data.total || 0);
    } catch (error) {
      console.error('Failed to fetch activity logs', error);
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
      fetchLogs();
    }
  }, [user, router, page, search]);

  const handleExportCSV = () => {
    const csvRows = ['Date,User,Action,Details'];
    logs.forEach(log => {
      csvRows.push(`"${new Date(log.createdAt).toLocaleString()}","${log.userName}","${log.action}","${log.details}"`);
    });
    const blob = new Blob([csvRows.join('\\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'TICKTICK_Activity_Logs.csv';
    a.click();
  };
  
  const handleExportPDF = async () => {
    const html2canvas = (await import('html2canvas')).default;
    const { jsPDF } = await import('jspdf');
    
    const exportDiv = document.createElement('div');
    exportDiv.style.position = 'absolute';
    exportDiv.style.left = '-9999px';
    exportDiv.style.top = '-9999px';
    exportDiv.style.width = '1200px';
    exportDiv.style.background = '#fff';
    exportDiv.style.color = '#000';
    exportDiv.style.padding = '40px';
    exportDiv.style.fontFamily = 'sans-serif';
    
    let tableHTML = `
      <h1 style="color: #111; margin-bottom: 20px;">TICKTICK Activity Logs</h1>
      <p style="color: #666; margin-bottom: 30px;">Generated on ${new Date().toLocaleDateString()}</p>
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="background: #f1f5f9; color: #334155; text-align: left;">
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1;">Date & Time</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1;">User</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1;">Action</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1;">Details</th>
          </tr>
        </thead>
        <tbody>
    `;
    
    logs.forEach((log, i) => {
      const bg = i % 2 === 0 ? '#ffffff' : '#f8fafc';
      tableHTML += `
        <tr style="background: ${bg};">
          <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">${new Date(log.createdAt).toLocaleString()}</td>
          <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${log.userName}</td>
          <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">${log.action}</td>
          <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">${log.details}</td>
        </tr>
      `;
    });
    
    tableHTML += `</tbody></table>`;
    exportDiv.innerHTML = tableHTML;
    document.body.appendChild(exportDiv);
    
    const canvas = await html2canvas(exportDiv, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('l', 'mm', 'a4');
    
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save('TICKTICK_Activity_Logs.pdf');
    
    document.body.removeChild(exportDiv);
  };

  const totalPages = Math.ceil(total / limit);

  if (!user || user.role !== 'admin') return null;

  return (
    <div className={\`\${styles.container} scroll-area animate-fade-in\`}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Activity size={32} color="var(--card-blue)" /> Global Activity Monitor
          </h1>
          <p className={styles.subtitle}>Real-time logs of all user actions across the platform.</p>
        </div>
      </header>

      <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          <Input 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            placeholder="Search logs..." 
            style={{ width: '300px' }}
          />
          
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button onClick={handleExportCSV} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}><FileText size={16} /> CSV</button>
            <button onClick={handleExportPDF} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--card-pink)', color: '#111', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}><Download size={16} /> PDF</button>
          </div>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading activity logs...</p>
        ) : logs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            <Activity size={48} style={{ opacity: 0.2, margin: '0 auto 16px' }} />
            <p>No activity recorded yet.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {logs.map((log) => (
              <div 
                key={log._id} 
                style={{ 
                  display: 'flex', 
                  gap: '16px', 
                  padding: '16px', 
                  background: 'rgba(0,0,0,0.2)', 
                  borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.03)'
                }}
              >
                <div style={{ 
                  width: '40px', height: '40px', 
                  borderRadius: '50%', 
                  background: 'rgba(59, 130, 246, 0.1)', 
                  color: 'var(--card-blue)', 
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <User size={20} />
                </div>
                
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <h4 style={{ fontWeight: 600, color: 'white', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {log.userName}
                      <span style={{ fontSize: '0.8rem', padding: '2px 8px', borderRadius: '12px', background: 'rgba(168, 85, 247, 0.1)', color: '#a855f7', fontWeight: 500 }}>
                        {log.action}
                      </span>
                    </h4>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={14} /> {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>{log.details}</p>
                </div>
              </div>
            ))}
            
            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px', paddingTop: '24px', borderTop: '1px solid var(--border-light)' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Showing {Math.min((page - 1) * limit + 1, total)} to {Math.min(page * limit, total)} of {total} logs
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button 
                    disabled={page === 1}
                    onClick={() => setPage(p => p - 1)}
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-light)', color: page === 1 ? 'var(--text-muted)' : '#fff', padding: '8px 12px', borderRadius: '6px', cursor: page === 1 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center' }}
                  ><ChevronLeft size={16} /> Prev</button>
                  <button 
                    disabled={page === totalPages}
                    onClick={() => setPage(p => p + 1)}
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-light)', color: page === totalPages ? 'var(--text-muted)' : '#fff', padding: '8px 12px', borderRadius: '6px', cursor: page === totalPages ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center' }}
                  >Next <ChevronRight size={16} /></button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
