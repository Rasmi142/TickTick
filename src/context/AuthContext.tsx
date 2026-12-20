'use client';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '@/types';
import api from '@/services/api';
import { mockDB } from '@/services/mockDB';

export type WorkspaceMode = 'team' | 'personal';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  workspaceMode: WorkspaceMode;
  workspaceRole: 'Owner' | 'Admin' | 'Editor' | 'Viewer';
  hasExternalTeam: boolean;
  sharedTeamName: string | null;
  sharedTeamRole: 'Owner' | 'Admin' | 'Editor' | 'Viewer' | null;
  canEdit: boolean;
  canManageTeam: boolean;
  switchWorkspaceMode: (mode: WorkspaceMode) => Promise<void>;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('team');

  const syncDefaultModeForUser = (userData: any) => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem('ticktick_workspace_mode');
    if (saved === 'personal' || saved === 'team') {
      setWorkspaceMode(saved);
      return;
    }
    // For invited external team members without an explicit preference yet, start cleanly in their Private Account
    const initialMode: WorkspaceMode = userData?.hasExternalTeam ? 'personal' : 'team';
    localStorage.setItem('ticktick_workspace_mode', initialMode);
    setWorkspaceMode(initialMode);
  };

  const checkAuth = async () => {
    const token = localStorage.getItem('ticktick_token');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const res = await api.get('/auth/profile');
      const userData = res.data;
      if (userData._id) {
        userData.id = userData._id;
      }
      mockDB.upsertSyncedUser(userData);
      syncDefaultModeForUser(userData);

      // Re-fetch with chosen header if default switched from team -> personal
      const activeMode = localStorage.getItem('ticktick_workspace_mode');
      if (activeMode === 'personal' && userData.workspaceMode !== 'personal') {
        const refreshed = await api.get('/auth/profile');
        if (refreshed.data._id) refreshed.data.id = refreshed.data._id;
        setUser(refreshed.data);
      } else {
        setUser(userData);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('ticktick_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'ticktick_token' || e.key === 'ticktick_users' || e.key === 'ticktick_workspace_mode') {
        checkAuth();
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const switchWorkspaceMode = async (mode: WorkspaceMode) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('ticktick_workspace_mode', mode);
    }
    setWorkspaceMode(mode);
    await checkAuth();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ticktick_workspace_changed', { detail: mode }));
    }
  };

  const login = (token: string, newUser: User) => {
    localStorage.setItem('ticktick_token', token);
    if (typeof window !== 'undefined') {
      const initialMode: WorkspaceMode = newUser?.hasExternalTeam ? 'personal' : 'team';
      localStorage.setItem('ticktick_workspace_mode', initialMode);
      setWorkspaceMode(initialMode);
    }
    setUser(newUser);
    if (newUser?.hasExternalTeam) {
      checkAuth();
    }
  };

  const logout = () => {
    localStorage.removeItem('ticktick_token');
    localStorage.removeItem('ticktick_workspace_mode');
    setUser(null);
  };

  const updateProfile = async (updates: Partial<User>) => {
    const res = await api.put('/auth/profile', updates);
    setUser(res.data);
  };

  const hasExternalTeam = Boolean(user?.hasExternalTeam);
  const sharedTeamName = user?.sharedTeamName || null;
  const sharedTeamRole = user?.sharedTeamRole || null;
  const effectiveMode: WorkspaceMode =
    user?.workspaceMode || workspaceMode || (hasExternalTeam ? 'personal' : 'team');
  const workspaceRole: 'Owner' | 'Admin' | 'Editor' | 'Viewer' =
    effectiveMode === 'personal' ? 'Owner' : user?.workspaceRole || 'Owner';
  const canEdit =
    effectiveMode === 'personal'
      ? true
      : user?.canEditWorkspace !== undefined
      ? Boolean(user.canEditWorkspace)
      : workspaceRole !== 'Viewer';
  const canManageTeam =
    user?.canManageTeam !== undefined
      ? Boolean(user.canManageTeam)
      : workspaceRole === 'Owner' || workspaceRole === 'Admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        workspaceMode: effectiveMode,
        workspaceRole,
        hasExternalTeam,
        sharedTeamName,
        sharedTeamRole,
        canEdit,
        canManageTeam,
        switchWorkspaceMode,
        login,
        logout,
        updateProfile,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
