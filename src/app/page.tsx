'use client';
import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { TimelineWidget } from '@/components/dashboard/TimelineWidget';
import { UrgentTasks } from '@/components/dashboard/UrgentTasks';
import { TaskCharts } from '@/components/dashboard/TaskCharts';
import { QuickCaptureBar } from '@/components/smart/QuickCaptureBar';
import { FocusOverlay } from '@/components/smart/FocusOverlay';
import styles from './Dashboard.module.css';
import { PieChart, Activity, User as UserIcon, Users, Shield, Target, Sparkles, Play, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTask } from '@/context/TaskContext';
import api from '@/services/api';
import { Task } from '@/types';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const { user, workspaceMode, workspaceRole, hasExternalTeam, sharedTeamName, sharedTeamRole, switchWorkspaceMode } = useAuth();
  const { tasks } = useTask();
  const router = useRouter();
  const [smartSummary, setSmartSummary] = useState<any>(null);
  const [focusTask, setFocusTask] = useState<Task | null>(null);

  const loadSmartSummary = useCallback(async () => {
    try {
      const res = await api.get('/smart/hub');
      setSmartSummary(res.data);
    } catch {}
  }, []);

  React.useEffect(() => {
    if (user?.role === 'admin') {
      router.push('/admin');
    } else if (user) {
      loadSmartSummary();
    }
  }, [user, router, loadSmartSummary, tasks.length]);

  if (user?.role === 'admin') return null;

  const isPersonal = workspaceMode === 'personal';
  const roleLabel =
    sharedTeamRole === 'Admin'
      ? 'Full Access (Admin)'
      : sharedTeamRole === 'Editor'
      ? 'Edit Access (Editor)'
      : sharedTeamRole === 'Viewer'
      ? 'View Only (Viewer)'
      : workspaceRole;

  return (
    <div className={`${styles.container} animate-fade-in`}>
      {hasExternalTeam && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '12px 18px',
            borderRadius: '16px',
            background: isPersonal ? 'rgba(16, 185, 129, 0.1)' : 'rgba(195, 148, 255, 0.12)',
            border: `1px solid ${isPersonal ? 'rgba(16, 185, 129, 0.35)' : 'rgba(195, 148, 255, 0.35)'}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {isPersonal ? <UserIcon size={18} color="#10b981" /> : <Users size={18} color="var(--card-purple)" />}
            <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>
              {isPersonal
                ? 'My Private Account — Your own personal tasks, categories & notes'
                : `Shared Team Portal: ${sharedTeamName || 'Team Workspace'}`}
            </span>
            {!isPersonal && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.76rem', fontWeight: 700, padding: '3px 10px', borderRadius: '999px', background: 'var(--panel-bg)', border: '1px solid var(--border-strong)', color: 'var(--foreground)' }}>
                <Shield size={12} /> {roleLabel}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => switchWorkspaceMode('personal')}
              style={{
                padding: '7px 14px',
                borderRadius: '999px',
                fontSize: '0.8rem',
                fontWeight: 700,
                background: isPersonal ? 'var(--card-green)' : 'var(--panel-bg)',
                color: isPersonal ? '#111' : 'var(--foreground)',
                border: '1px solid var(--border-strong)',
              }}
            >
              My Private Account
            </button>
            <button
              onClick={() => switchWorkspaceMode('team')}
              style={{
                padding: '7px 14px',
                borderRadius: '999px',
                fontSize: '0.8rem',
                fontWeight: 700,
                background: !isPersonal ? 'var(--card-purple)' : 'var(--panel-bg)',
                color: !isPersonal ? '#111' : 'var(--foreground)',
                border: '1px solid var(--border-strong)',
              }}
            >
              Team Workspace ({sharedTeamRole || 'Member'})
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700 }}>
          {hasExternalTeam && isPersonal
            ? 'My Private Dashboard'
            : hasExternalTeam
            ? `${sharedTeamName || 'Team'} Dashboard`
            : 'Dashboard Overview'}
        </h2>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link href="/planner" className="pill-button">
            <Sparkles size={16} /> Smart Hub
          </Link>
          <Link href="/analytics" className="pill-button">
            <PieChart size={16} /> Analytics
          </Link>
          <Link href="/activity" className="pill-button">
            <Activity size={16} /> Activity Logs
          </Link>
        </div>
      </div>

      {/* Quick Smart Capture + Brain Dump + Voice */}
      <QuickCaptureBar onCaptured={loadSmartSummary} />

      {/* Compact Next Best Action + Workload Guardian Spotlight */}
      {smartSummary?.nextBestAction && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '14px',
            flexWrap: 'wrap',
            padding: '14px 18px',
            borderRadius: '18px',
            background: 'var(--panel-bg)',
            border: `1px solid ${smartSummary?.workloadGuardian?.isOverloaded ? '#f59e0b' : 'var(--border-strong)'}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 320px' }}>
            <span
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '12px',
                background: 'var(--card-yellow)',
                color: '#111111',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Target size={18} />
            </span>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--card-purple)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span>NEXT BEST ACTION • ~{smartSummary.nextBestAction.estimatedMinutes}m</span>
                {smartSummary?.workloadGuardian?.isOverloaded && (
                  <span style={{ color: '#f59e0b', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <AlertTriangle size={12} /> Workload Guardian: {smartSummary.workloadGuardian.overloadRatio}% booked today
                  </span>
                )}
              </div>
              <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--foreground)' }}>
                {smartSummary.nextBestAction.title}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {smartSummary.nextBestAction.whyImportant}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                const match = tasks.find((t) => t.id === smartSummary.nextBestAction.taskId);
                if (match) setFocusTask(match);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '999px',
                background: 'var(--card-yellow)',
                color: '#111111',
                fontWeight: 700,
                fontSize: '0.82rem',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <Play size={14} /> Focus Now
            </button>
            <Link
              href="/planner"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '999px',
                background: 'var(--input-bg)',
                color: 'var(--foreground)',
                border: '1px solid var(--border-strong)',
                fontWeight: 700,
                fontSize: '0.82rem',
              }}
            >
              Open Adaptive Planner →
            </Link>
          </div>
        </div>
      )}

      <div className={styles.topSection}>
        <TimelineWidget />
        <UrgentTasks />
      </div>

      <div className={styles.bottomSection}>
        <TaskCharts />
      </div>

      {focusTask && (
        <FocusOverlay
          task={focusTask}
          onClose={() => setFocusTask(null)}
          onSessionSaved={loadSmartSummary}
        />
      )}
    </div>
  );
}
