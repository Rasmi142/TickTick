'use client';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Category } from '@/types';
import api from '@/services/api';
import { useAuth } from './AuthContext';

interface CategoryContextType {
  categories: Category[];
  loading: boolean;
  fetchCategories: () => Promise<void>;
  addCategory: (name: string) => Promise<void>;
  updateCategory: (id: string, name: string) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
}

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);

export const CategoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, workspaceMode } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCategories = async () => {
    if (!user) {
      setCategories([]);
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      const res = await api.get('/categories');
      const mapped = (res.data || []).map((c: any) => ({
        ...c,
        id: c._id || c.id,
        _id: c._id || c.id,
      }));
      setCategories(mapped);
    } catch (error) {
      console.error('Failed to fetch categories', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'ticktick_categories' || e.key === 'ticktick_workspace_mode') {
        fetchCategories();
      }
    };
    const handleModeChange = () => fetchCategories();

    window.addEventListener('storage', handleStorage);
    window.addEventListener('ticktick_workspace_changed', handleModeChange);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('ticktick_workspace_changed', handleModeChange);
    };
  }, [user, workspaceMode]);

  const addCategory = async (categoryName: string) => {
    try {
      const res = await api.post('/categories', { categoryName });
      const newCat = {
        ...res.data,
        id: res.data._id || res.data.id,
        _id: res.data._id || res.data.id,
      };
      setCategories(prev => [...prev, newCat]);
    } catch (error) {
      console.error('Failed to add category', error);
      throw error;
    }
  };

  const updateCategory = async (id: string, categoryName: string) => {
    try {
      const res = await api.put(`/categories/${id}`, { categoryName });
      const updatedCat = {
        ...res.data,
        id: res.data._id || res.data.id,
        _id: res.data._id || res.data.id,
      };
      setCategories(prev => prev.map(c => (c.id === id || c._id === id) ? updatedCat : c));
    } catch (error) {
      console.error('Failed to update category', error);
      throw error;
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      await api.delete(`/categories/${id}`);
      setCategories(prev => prev.filter(c => c.id !== id && c._id !== id));
    } catch (error) {
      console.error('Failed to delete category', error);
      throw error;
    }
  };

  return (
    <CategoryContext.Provider value={{ categories, loading, fetchCategories, addCategory, updateCategory, deleteCategory }}>
      {children}
    </CategoryContext.Provider>
  );
};

export const useCategory = () => {
  const context = useContext(CategoryContext);
  if (context === undefined) {
    throw new Error('useCategory must be used within a CategoryProvider');
  }
  return context;
};
