'use client';
import React, { useEffect, useState } from 'react';
import api from '@/services/api';
import { Tag, Edit, Trash2, Plus } from 'lucide-react';
import styles from '../../tasks/Tasks.module.css';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await api.get('/admin/categories');
        setCategories(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchCats();
  }, []);

  const handleDelete = (id: string) => {
    if (window.confirm('Delete category? (Mock action)')) {
      setCategories(categories.filter(c => (c.id || c._id) !== id));
    }
  };

  if (loading) return <div className={styles.container}>Loading Categories...</div>;

  return (
    <div className={styles.container} style={{ maxWidth: '800px', margin: '0 auto' }}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient">Category Management</h1>
          <p className={styles.subtitle}>Manage system-wide categories.</p>
        </div>
        <button className="pill-button bg-pink" onClick={() => alert('Mock Add Category')} style={{padding: '10px 24px', fontSize: '1rem'}}>
          <Plus size={20} /> Add Category
        </button>
      </header>

      <div style={{ background: 'var(--panel-bg)', borderRadius: 'var(--radius-lg)', padding: '24px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border-strong)', textAlign: 'left', color: 'var(--text-muted)' }}>
              <th style={{ padding: '16px' }}>Category Name</th>
              <th style={{ padding: '16px' }}>User ID</th>
              <th style={{ padding: '16px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map(c => (
              <tr key={c.id || c._id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                <td style={{ padding: '16px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Tag size={16} color="var(--card-pink)" /> {c.categoryName}
                </td>
                <td style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{c.userId}</td>
                <td style={{ padding: '16px', textAlign: 'right' }}>
                  <button onClick={() => alert('Mock Edit')} style={{ background: 'transparent', border: 'none', color: 'var(--card-blue)', cursor: 'pointer', marginRight: '16px' }}><Edit size={18} /></button>
                  <button onClick={() => handleDelete(c.id || c._id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={18} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
