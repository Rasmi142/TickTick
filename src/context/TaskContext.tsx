'use client';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Task } from '@/types';
import api from '@/services/api';
import { useAuth } from './AuthContext';

interface TaskContextType {
  tasks: Task[];
  loading: boolean;
  fetchTasks: () => Promise<void>;
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'userId'>) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
}

const TaskContext = createContext<TaskContextType | undefined>(undefined);

export const TaskProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, workspaceMode } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = async () => {
    if (!user) {
      setTasks([]);
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      const res = await api.get('/tasks');
      const mappedTasks = (res.data || []).map((t: any) => ({
        ...t,
        id: t._id || t.id,
        _id: t._id || t.id,
      }));
      setTasks(mappedTasks);
    } catch (error) {
      console.error('Failed to fetch tasks', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'ticktick_tasks' || e.key === 'ticktick_users' || e.key === 'ticktick_workspace_mode') {
        fetchTasks();
      }
    };
    const handleModeChange = () => fetchTasks();

    window.addEventListener('storage', handleStorage);
    window.addEventListener('ticktick_workspace_changed', handleModeChange);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('ticktick_workspace_changed', handleModeChange);
    };
  }, [user, workspaceMode]);

  const addTask = async (taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'userId'>) => {
    try {
      const res = await api.post('/tasks', taskData);
      const newTask = {
        ...res.data,
        id: res.data._id || res.data.id,
        _id: res.data._id || res.data.id,
      };
      setTasks(prev => [...prev, newTask]);
    } catch (error) {
      console.error('Failed to add task', error);
      throw error;
    }
  };

  const updateTask = async (id: string, updates: Partial<Task>) => {
    try {
      const res = await api.put(`/tasks/${id}`, updates);
      const updatedTask = {
        ...res.data,
        id: res.data._id || res.data.id,
        _id: res.data._id || res.data.id,
      };
      setTasks(prev => prev.map(task => (task.id === id || task._id === id) ? updatedTask : task));
    } catch (error) {
      console.error('Failed to update task', error);
      throw error;
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await api.delete(`/tasks/${id}`);
      setTasks(prev => prev.filter(task => task.id !== id && task._id !== id));
    } catch (error) {
      console.error('Failed to delete task', error);
      throw error;
    }
  };

  return (
    <TaskContext.Provider value={{ tasks, loading, fetchTasks, addTask, updateTask, deleteTask }}>
      {children}
    </TaskContext.Provider>
  );
};

export const useTask = () => {
  const context = useContext(TaskContext);
  if (context === undefined) {
    throw new Error('useTask must be used within a TaskProvider');
  }
  return context;
};
