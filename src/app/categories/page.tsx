'use client';
import React, { useState } from 'react';
import { useCategory } from '@/context/CategoryContext';
import { useAuth } from '@/context/AuthContext';
import { Modal } from '@/components/ui/Modal';
import { FolderPlus, Trash2, Edit2, LayoutGrid, Plus, Folder, AlertCircle } from 'lucide-react';
import styles from '../tasks/Tasks.module.css';

export default function CategoriesPage() {
  const { categories, loading, addCategory, updateCategory, deleteCategory } = useCategory();
  const { canEdit } = useAuth();
  const [newCategory, setNewCategory] = useState('');
  
  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<{ id: string; categoryName: string } | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<{ id: string; categoryName: string } | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    await addCategory(newCategory);
    setNewCategory('');
    setIsAddModalOpen(false);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCategory && editingCategory.categoryName.trim()) {
      await updateCategory(editingCategory.id, editingCategory.categoryName);
      setEditingCategory(null);
    }
  };

  const confirmDelete = async () => {
    if (categoryToDelete) {
      await deleteCategory(categoryToDelete.id);
      setCategoryToDelete(null);
    }
  };

  const colors = ['var(--card-purple)', 'var(--card-pink)', 'var(--card-yellow)', 'var(--card-blue)', 'var(--card-green)'];

  return (
    <div className={`${styles.container} scroll-area animate-fade-in`}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <LayoutGrid size={32} color="var(--card-purple)" /> Categories
          </h1>
          <p className={styles.subtitle}>
            {canEdit ? 'Organize and manage your task groupings' : 'View-Only Categories (Viewer Role)'}
          </p>
        </div>
        {canEdit && (
          <button 
            onClick={() => setIsAddModalOpen(true)}
            style={{ background: 'var(--card-purple)', color: '#111', padding: '12px 24px', borderRadius: 'var(--radius-md)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
          >
            <Plus size={20} /> Create Category
          </button>
        )}
      </header>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '64px', color: 'var(--text-muted)' }}>
          <p>Loading categories...</p>
        </div>
      ) : (
        <>
          {categories.length === 0 ? (
            <div className={styles.emptyState}>
              <FolderPlus size={48} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
              <p>No categories found. Create one to start organizing your tasks.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px', marginTop: '16px' }}>
              {categories.map((cat, index) => {
                const color = colors[index % colors.length];
                return (
                  <div key={cat.id} className="animate-scale-in" style={{ background: 'var(--panel-bg)', borderRadius: 'var(--radius-lg)', padding: '24px', position: 'relative', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: color }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: `${color}20`, color: color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Folder size={20} />
                      </div>
                      {canEdit && (
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button onClick={() => setEditingCategory({ id: cat.id, categoryName: cat.categoryName })} style={{ padding: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', color: 'var(--text-muted)' }}>
                            <Edit2 size={16} />
                          </button>
                          <button onClick={() => setCategoryToDelete({ id: cat.id, categoryName: cat.categoryName })} style={{ padding: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', color: '#ef4444' }}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 600, color: 'white' }}>{cat.categoryName}</h3>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Add Category Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Create New Category">
        <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Category Name</label>
            <input 
              type="text" 
              placeholder="e.g. Marketing, Development..." 
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              style={{ width: '100%', padding: '12px', background: 'var(--input-bg)', border: '1px solid var(--border-strong)', borderRadius: '8px', color: 'var(--foreground)' }}
              autoFocus
              required
            />
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button type="button" onClick={() => setIsAddModalOpen(false)} style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'var(--border)', border: '1px solid var(--border-strong)', color: 'var(--foreground)', fontWeight: 600 }}>Cancel</button>
            <button type="submit" style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'var(--card-purple)', color: '#111', fontWeight: 700 }}>Create Category</button>
          </div>
        </form>
      </Modal>

      {/* Edit Category Modal */}
      <Modal isOpen={!!editingCategory} onClose={() => setEditingCategory(null)} title="Edit Category">
        <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Category Name</label>
            <input 
              type="text" 
              value={editingCategory?.categoryName || ''}
              onChange={(e) => setEditingCategory(prev => prev ? { ...prev, categoryName: e.target.value } : null)}
              style={{ width: '100%', padding: '12px', background: 'var(--input-bg)', border: '1px solid var(--border-strong)', borderRadius: '8px', color: 'var(--foreground)' }}
              autoFocus
              required
            />
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button type="button" onClick={() => setEditingCategory(null)} style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'var(--border)', border: '1px solid var(--border-strong)', color: 'var(--foreground)', fontWeight: 600 }}>Cancel</button>
            <button type="submit" style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'var(--card-blue)', color: '#111', fontWeight: 700 }}>Save Changes</button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={!!categoryToDelete} onClose={() => setCategoryToDelete(null)} title="Delete Category">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', background: 'rgba(239, 68, 68, 0.1)', padding: '16px', borderRadius: '8px' }}>
            <AlertCircle color="#ef4444" size={24} />
            <p style={{ color: 'var(--text-muted)', lineHeight: 1.5, fontSize: '0.95rem' }}>
              Are you sure you want to delete the category <strong style={{ color: 'var(--foreground)' }}>{categoryToDelete?.categoryName}</strong>? This action cannot be undone.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={() => setCategoryToDelete(null)} style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'var(--border)', border: '1px solid var(--border-strong)', color: 'var(--foreground)', fontWeight: 600 }}>Cancel</button>
            <button onClick={confirmDelete} style={{ flex: 1, padding: '12px', borderRadius: '8px', background: '#ef4444', color: 'white', fontWeight: 600 }}>Delete Category</button>
          </div>
        </div>
      </Modal>

    </div>
  );
}
