'use client';
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Users, Trash2, Power, Download, FileText, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import styles from '../tasks/Tasks.module.css';
import { Input } from '@/components/ui/Input';

interface AdminStats {
  totalUsers: number;
  totalTasks: number;
  totalCategories: number;
  totalNotifications: number;
}

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export default function AdminPage() {
  const { user, login } = useAuth();
  const router = useRouter();
  
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Pagination & Filtering
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const limit = 10;
  
  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const fetchAdminData = async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get(`/admin/users?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`)
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data.data);
      setTotal(usersRes.data.total);
    } catch (error) {
      console.error('Failed to fetch admin data', error);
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
      fetchAdminData();
    }
  }, [user, router, page, search]);

  const toggleUserStatus = async (id: string) => {
    try {
      await api.put(`/admin/users/${id}/status`);
      fetchAdminData();
    } catch (error) {
      console.error('Failed to toggle status', error);
    }
  };

  const deleteUser = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this user and all their data?')) {
      try {
        await api.delete(`/admin/users/${id}`);
        fetchAdminData();
      } catch (error) {
        console.error('Failed to delete user', error);
      }
    }
  };
  
  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (window.confirm(`Are you sure you want to delete ${selectedIds.length} users?`)) {
      await api.post('/admin/users/bulk-delete', { userIds: selectedIds });
      setSelectedIds([]);
      fetchAdminData();
    }
  };
  
  const handleBulkStatus = async (isActive: boolean) => {
    if (selectedIds.length === 0) return;
    await api.post('/admin/users/bulk-status', { userIds: selectedIds, isActive });
    setSelectedIds([]);
    fetchAdminData();
  };

  const handleImpersonate = (u: AdminUser) => {
    if (window.confirm(`Impersonate ${u.name}? You will be logged in as them.`)) {
      login(`mock-token-${u._id}`, u as any);
      router.push('/');
    }
  };

  const handleExportCSV = () => {
    const csvRows = ['Name,Email,Role,Status'];
    users.forEach(u => {
      csvRows.push(`"${u.name}","${u.email}",${u.role},${u.isActive ? 'Active' : 'Deactivated'}`);
    });
    const blob = new Blob([csvRows.join('\\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'TICKTICK_Users.csv';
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
      <h1 style="color: #111; margin-bottom: 20px;">TICKTICK Users Report</h1>
      <p style="color: #666; margin-bottom: 30px;">Generated on ${new Date().toLocaleDateString()}</p>
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="background: #f1f5f9; color: #334155; text-align: left;">
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1;">Name</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1;">Email</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1;">Role</th>
            <th style="padding: 12px; border-bottom: 2px solid #cbd5e1;">Status</th>
          </tr>
        </thead>
        <tbody>
    `;
    
    users.forEach((u, i) => {
      const bg = i % 2 === 0 ? '#ffffff' : '#f8fafc';
      const statusColor = u.isActive ? '#22c55e' : '#ef4444';
      
      tableHTML += `
        <tr style="background: ${bg};">
          <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${u.name}</td>
          <td style="padding: 12px; border-bottom: 1px solid #e2e8f0;">${u.email}</td>
          <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; text-transform: capitalize;">${u.role}</td>
          <td style="padding: 12px; border-bottom: 1px solid #e2e8f0; color: ${statusColor};">${u.isActive ? 'Active' : 'Deactivated'}</td>
        </tr>
      `;
    });
    
    tableHTML += `</tbody></table>`;
    exportDiv.innerHTML = tableHTML;
    document.body.appendChild(exportDiv);
    
    const canvas = await html2canvas(exportDiv, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save('TICKTICK_Users_Report.pdf');
    
    document.body.removeChild(exportDiv);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === users.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(users.map(u => u._id));
    }
  };

  const toggleSelectUser = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const totalPages = Math.ceil(total / limit);

  if (!user || user.role !== 'admin') return null;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient">Admin Dashboard</h1>
          <p className={styles.subtitle}>Manage platform users and statistics.</p>
        </div>
      </header>

      {loading ? (
        <p>Loading admin data...</p>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px', marginBottom: '32px' }}>
            <div style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)' }} className="animate-scale-in">
              <h3 style={{ color: 'var(--text-muted)', marginBottom: '8px', fontSize: '1.1rem' }}>Total Users</h3>
              <p style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{stats?.totalUsers}</p>
            </div>
            <div onClick={() => router.push('/admin/tasks')} style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)', cursor: 'pointer', border: '1px solid transparent', transition: 'border 0.2s' }} className="animate-scale-in delay-100" onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--card-blue)'} onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}>
              <h3 style={{ color: 'var(--text-muted)', marginBottom: '8px', fontSize: '1.1rem' }}>Total Tasks</h3>
              <p style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{stats?.totalTasks}</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--card-blue)', marginTop: '8px', fontWeight: 600 }}>Manage Tasks &rarr;</p>
            </div>
            <div onClick={() => router.push('/admin/categories')} style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)', cursor: 'pointer', border: '1px solid transparent', transition: 'border 0.2s' }} className="animate-scale-in delay-200" onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--card-pink)'} onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}>
              <h3 style={{ color: 'var(--text-muted)', marginBottom: '8px', fontSize: '1.1rem' }}>Categories</h3>
              <p style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{stats?.totalCategories}</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--card-pink)', marginTop: '8px', fontWeight: 600 }}>Manage Categories &rarr;</p>
            </div>
            <div onClick={() => router.push('/admin/notifications')} style={{ background: 'var(--panel-bg)', padding: '24px', borderRadius: 'var(--radius-lg)', cursor: 'pointer', border: '1px solid transparent', transition: 'border 0.2s' }} className="animate-scale-in delay-200" onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--card-purple)'} onMouseOut={(e) => e.currentTarget.style.borderColor = 'transparent'}>
              <h3 style={{ color: 'var(--text-muted)', marginBottom: '8px', fontSize: '1.1rem' }}>Notifications</h3>
              <p style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{stats?.totalNotifications}</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--card-purple)', marginTop: '8px', fontWeight: 600 }}>Manage Alerts &rarr;</p>
            </div>
          </div>

          <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                <Users size={24} /> User Management
              </h2>
              
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <Input 
                  value={search} 
                  onChange={(e) => setSearch(e.target.value)} 
                  placeholder="Search users..." 
                  style={{ width: '250px' }}
                />
                
                {selectedIds.length > 0 && (
                  <div style={{ display: 'flex', gap: '8px', padding: '0 12px', borderRight: '1px solid var(--border-light)' }}>
                    <button onClick={() => handleBulkStatus(false)} style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#f59e0b', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>Suspend</button>
                    <button onClick={() => handleBulkStatus(true)} style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#10b981', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>Activate</button>
                    <button onClick={handleBulkDelete} style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>Delete</button>
                  </div>
                )}
                
                <button onClick={handleExportCSV} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}><FileText size={16} /> CSV</button>
                <button onClick={handleExportPDF} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--card-pink)', color: '#111', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}><Download size={16} /> PDF</button>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-strong)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '16px', width: '40px' }}>
                      <input type="checkbox" checked={selectedIds.length === users.length && users.length > 0} onChange={toggleSelectAll} />
                    </th>
                    <th style={{ padding: '16px' }}>Name</th>
                    <th style={{ padding: '16px' }}>Email</th>
                    <th style={{ padding: '16px' }}>Role</th>
                    <th style={{ padding: '16px' }}>Status</th>
                    <th style={{ padding: '16px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>No users found</td></tr>
                  ) : (
                    users.map(u => (
                      <tr key={u._id} style={{ borderBottom: '1px solid var(--border-light)', background: selectedIds.includes(u._id) ? 'rgba(255,255,255,0.02)' : 'transparent' }}>
                        <td style={{ padding: '16px' }}>
                          <input type="checkbox" checked={selectedIds.includes(u._id)} onChange={() => toggleSelectUser(u._id)} />
                        </td>
                        <td style={{ padding: '16px', fontWeight: 600 }}>
                          {u.name} {u._id === user.id && '(You)'}
                        </td>
                        <td style={{ padding: '16px', color: 'var(--text-muted)' }}>{u.email}</td>
                        <td style={{ padding: '16px' }}>
                          <span style={{ 
                            padding: '4px 12px', 
                            borderRadius: '16px', 
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            background: u.role === 'admin' ? 'rgba(168, 85, 247, 0.1)' : 'rgba(0,0,0,0.05)',
                            color: u.role === 'admin' ? '#a855f7' : 'var(--text-muted)'
                          }}>
                            {u.role.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ padding: '16px' }}>
                          <span style={{ 
                            color: u.isActive ? '#10b981' : '#f87171',
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}>
                            <span style={{
                              width: '8px',
                              height: '8px',
                              borderRadius: '50%',
                              background: u.isActive ? '#10b981' : '#f87171'
                            }}></span>
                            {u.isActive ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td style={{ padding: '16px', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button 
                            onClick={() => handleImpersonate(u)} 
                            style={{ color: 'var(--card-yellow)', background: 'rgba(254, 240, 138, 0.1)', padding: '8px', borderRadius: '8px', cursor: 'pointer', border: 'none', display: 'flex', alignItems: 'center' }}
                            title="Impersonate User"
                          >
                            <Play size={18} />
                          </button>
                          {u._id !== user.id && (
                            <>
                              <button 
                                onClick={() => toggleUserStatus(u._id)} 
                                style={{ color: u.isActive ? '#f59e0b' : '#10b981', background: 'rgba(0,0,0,0.05)', padding: '8px', borderRadius: '8px', cursor: 'pointer', border: 'none', display: 'flex', alignItems: 'center' }}
                                title={u.isActive ? "Deactivate User" : "Activate User"}
                              >
                                <Power size={18} />
                              </button>
                              <button 
                                onClick={() => deleteUser(u._id)} 
                                style={{ color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)', padding: '8px', borderRadius: '8px', cursor: 'pointer', border: 'none', display: 'flex', alignItems: 'center' }}
                                title="Delete User"
                              >
                                <Trash2 size={18} />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            
            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px', paddingTop: '24px', borderTop: '1px solid var(--border-light)' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Showing {Math.min((page - 1) * limit + 1, total)} to {Math.min(page * limit, total)} of {total} users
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
        </>
      )}
    </div>
  );
}
