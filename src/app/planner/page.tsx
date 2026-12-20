'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useTask } from '@/context/TaskContext';
import { QuickCaptureBar } from '@/components/smart/QuickCaptureBar';
import { FocusOverlay } from '@/components/smart/FocusOverlay';
import { Button } from '@/components/ui/Button';
import { Task } from '@/types';
import {
  Sparkles,
  Target,
  ShieldAlert,
  Clock,
  Zap,
  RefreshCw,
  TrendingUp,
  Play,
  ListChecks,
  AlertTriangle,
  CalendarClock,
  Brain,
  CheckCircle2,
  Lock,
} from 'lucide-react';

interface SmartHubData {
  generatedAt: string;
  settings: {
    dailyWorkloadLimitMinutes: number;
    preferredEnergyPeak: 'morning' | 'afternoon' | 'evening';
    currentPeriod: string;
  };
  nextBestAction: any | null;
  prioritizedTasks: any[];
  atRiskTasks: any[];
  procrastinatedTasks: any[];
  adaptivePlanner: {
    date: string;
    plannedMinutesToday: number;
    dailyLimitMinutes: number;
    todayPlan: any[];
    deferredCount: number;
  };
  workloadGuardian: {
    isOverloaded: boolean;
    totalDueMinutesToday: number;
    dailyLimitMinutes: number;
    overloadRatio: number;
    warning: string;
  };
  weeklyInsights: {
    completedLast7Count: number;
    totalActiveCount: number;
    overdueCount: number;
    completionRate: number;
    weeklyFocusMinutes: number;
    avgDailyCompletedMinutes: number;
    recommendedLimitMinutes: number;
    recoveryModeActive: boolean;
    restartMessage: string;
    patternNotes: string[];
  };
}

export default function SmartPlannerHubPage() {
  const { canEdit } = useAuth();
  const { tasks, fetchTasks } = useTask();

  const [hub, setHub] = useState<SmartHubData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dailyLimit, setDailyLimit] = useState(240);
  const [energyPeak, setEnergyPeak] = useState<'morning' | 'afternoon' | 'evening'>('morning');
  const [actionMsg, setActionMsg] = useState('');
  const [isWorking, setIsWorking] = useState(false);
  const [focusTask, setFocusTask] = useState<Task | null>(null);

  const loadHub = useCallback(async () => {
    try {
      const res = await api.get('/smart/hub');
      const data: SmartHubData = res.data;
      setHub(data);
      if (data?.settings) {
        setDailyLimit(data.settings.dailyWorkloadLimitMinutes || 240);
        setEnergyPeak(data.settings.preferredEnergyPeak || 'morning');
      }
    } catch (err) {
      console.error('Failed to load smart hub:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHub();
  }, [loadHub, tasks.length]);

  const handleSavePreferences = async () => {
    if (!canEdit) return;
    setIsWorking(true);
    setActionMsg('');
    try {
      await api.put('/smart/preferences', {
        dailyWorkloadLimitMinutes: dailyLimit,
        preferredEnergyPeak: energyPeak,
      });
      await loadHub();
      setActionMsg(`Saved adaptive planner limits: ${dailyLimit}m/day, ${energyPeak} peak energy.`);
    } finally {
      setIsWorking(false);
    }
  };

  const handleSmartReschedule = async () => {
    if (!canEdit) return;
    setIsWorking(true);
    setActionMsg('');
    try {
      const res = await api.post('/smart/reschedule');
      await Promise.all([fetchTasks(), loadHub()]);
      setActionMsg(res.data?.message || 'Daily recovery plan balanced!');
    } finally {
      setIsWorking(false);
    }
  };

  const handleBreakdown = async (taskId: string) => {
    if (!canEdit) return;
    setIsWorking(true);
    setActionMsg('');
    try {
      await api.post(`/smart/breakdown/${taskId}`);
      await Promise.all([fetchTasks(), loadHub()]);
      setActionMsg('Generated concrete step-by-step subtasks to make execution effortless.');
    } finally {
      setIsWorking(false);
    }
  };

  const openFocusById = (taskId: string) => {
    const matched = tasks.find((t) => t.id === taskId || (t as any)._id === taskId);
    if (matched) {
      setFocusTask(matched);
    } else if (hub?.nextBestAction) {
      setFocusTask({
        id: hub.nextBestAction.taskId,
        title: hub.nextBestAction.title,
        priority: hub.nextBestAction.priority || 'medium',
        status: hub.nextBestAction.status || 'pending',
        deadline: hub.nextBestAction.deadline,
        estimatedMinutes: hub.nextBestAction.estimatedMinutes || 25,
        focusMinutesLogged: hub.nextBestAction.focusMinutesLogged || 0,
        categoryId: '',
        userId: '',
        createdAt: new Date().toISOString(),
      } as Task);
    }
  };

  const applyRecommendedCap = async () => {
    if (!canEdit || !hub?.weeklyInsights) return;
    const rec = hub.weeklyInsights.recommendedLimitMinutes;
    setDailyLimit(rec);
    setIsWorking(true);
    try {
      await api.put('/smart/preferences', {
        dailyWorkloadLimitMinutes: rec,
        preferredEnergyPeak: energyPeak,
      });
      await loadHub();
      setActionMsg(`Applied Weekly Learning recommendation: ${rec} minutes daily workload cap.`);
    } finally {
      setIsWorking(false);
    }
  };

  const riskBadgeStyle = (risk: string) => {
    if (risk === 'overdue' || risk === 'critical') return { bg: 'rgba(239, 68, 68, 0.16)', color: '#ef4444', label: risk.toUpperCase() };
    if (risk === 'at_risk') return { bg: 'rgba(245, 158, 11, 0.18)', color: '#f59e0b', label: 'AT RISK' };
    if (risk === 'blocked') return { bg: 'rgba(148, 163, 184, 0.18)', color: '#94a3b8', label: 'BLOCKED' };
    return { bg: 'rgba(16, 185, 129, 0.16)', color: '#10b981', label: 'ON TRACK' };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', paddingBottom: '44px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Sparkles size={24} color="var(--card-purple)" />
            Intelligent Productivity Hub
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Smart Task Capture • Intelligent Prioritization • Adaptive Daily Planner • Focus System • Recovery &amp; Insights
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Button type="button" variant="ghost" onClick={loadHub} isLoading={loading}>
            <RefreshCw size={15} /> Refresh Insights
          </Button>
          {canEdit && (
            <Button type="button" variant="primary" onClick={handleSmartReschedule} isLoading={isWorking}>
              <CalendarClock size={16} /> Smart Reschedule / Recovery
            </Button>
          )}
        </div>
      </div>

      {actionMsg && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '14px',
            background: 'rgba(16, 185, 129, 0.14)',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            fontSize: '0.9rem',
            fontWeight: 600,
            color: 'var(--foreground)',
          }}
        >
          {actionMsg}
        </div>
      )}

      {/* A. Smart Task Capture + Brain Dump + Voice */}
      <QuickCaptureBar onCaptured={loadHub} />

      {loading || !hub ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
          Analyzing deadlines, energy alignment, and weekly focus patterns...
        </div>
      ) : (
        <>
          {/* B. Next Best Action + Workload Guardian */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
            {/* Next Best Action Spotlight */}
            <div
              style={{
                background: 'var(--panel-bg)',
                border: '1px solid var(--border-strong)',
                borderRadius: '20px',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '14px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: '999px',
                    background: 'var(--card-yellow)',
                    color: '#111111',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                  }}
                >
                  <Target size={14} /> NEXT BEST ACTION
                </span>
                {hub.nextBestAction && (
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--card-purple)' }}>
                    Intelligence Score: {hub.nextBestAction.score}
                  </span>
                )}
              </div>

              {hub.nextBestAction ? (
                <>
                  <div>
                    <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: '0 0 8px' }}>
                      {hub.nextBestAction.title}
                    </h2>
                    <p style={{ margin: '0 0 10px', fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      <strong style={{ color: 'var(--foreground)' }}>Why right now:</strong> {hub.nextBestAction.whyImportant}
                    </p>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.76rem', fontWeight: 700, padding: '4px 10px', borderRadius: '999px', background: 'var(--card-blue)', color: '#111111' }}>
                        {hub.nextBestAction.quadrant}
                      </span>
                      <span style={{ fontSize: '0.76rem', fontWeight: 700, padding: '4px 10px', borderRadius: '999px', background: 'var(--input-bg)', border: '1px solid var(--border-strong)' }}>
                        ~{hub.nextBestAction.estimatedMinutes}m • {hub.nextBestAction.energyLevel} energy
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => openFocusById(hub.nextBestAction.taskId)}
                    >
                      <Play size={15} /> Start Focus Mode
                    </Button>
                    {canEdit && hub.nextBestAction.subtasksCount === 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        isLoading={isWorking}
                        onClick={() => handleBreakdown(hub.nextBestAction.taskId)}
                      >
                        <ListChecks size={15} /> Break Into Steps
                      </Button>
                    )}
                    <Link
                      href={`/tasks/${hub.nextBestAction.taskId}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '8px 14px',
                        borderRadius: '12px',
                        border: '1px solid var(--border-strong)',
                        fontSize: '0.84rem',
                        fontWeight: 600,
                        color: 'var(--foreground)',
                      }}
                    >
                      Open Details →
                    </Link>
                  </div>
                </>
              ) : (
                <div style={{ padding: '16px 0', color: 'var(--text-muted)' }}>
                  <CheckCircle2 size={28} color="#10b981" style={{ marginBottom: '6px' }} />
                  <div>All active tasks are clear! Add a new thought above whenever you are ready.</div>
                </div>
              )}
            </div>

            {/* C. Workload Guardian & Capacity Controls */}
            <div
              style={{
                background: 'var(--panel-bg)',
                border: `1px solid ${hub.workloadGuardian.isOverloaded ? '#ef4444' : 'var(--border-strong)'}`,
                borderRadius: '20px',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '14px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: '999px',
                    background: hub.workloadGuardian.isOverloaded ? '#ef4444' : 'var(--card-green)',
                    color: hub.workloadGuardian.isOverloaded ? '#ffffff' : '#111111',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                  }}
                >
                  <ShieldAlert size={14} /> WORKLOAD GUARDIAN
                </span>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: hub.workloadGuardian.isOverloaded ? '#ef4444' : '#10b981' }}>
                  {hub.workloadGuardian.overloadRatio}% of daily limit
                </span>
              </div>

              <div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '6px' }}>
                  {hub.workloadGuardian.totalDueMinutesToday}m due / overdue vs {hub.workloadGuardian.dailyLimitMinutes}m cap
                </div>
                <div
                  style={{
                    height: '10px',
                    borderRadius: '999px',
                    background: 'rgba(148,163,184,0.2)',
                    overflow: 'hidden',
                    marginBottom: '8px',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(100, hub.workloadGuardian.overloadRatio)}%`,
                      height: '100%',
                      background: hub.workloadGuardian.isOverloaded ? '#ef4444' : '#10b981',
                    }}
                  />
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {hub.workloadGuardian.warning}
                </p>
              </div>

              {canEdit && (
                <div
                  style={{
                    display: 'flex',
                    gap: '10px',
                    alignItems: 'flex-end',
                    flexWrap: 'wrap',
                    paddingTop: '8px',
                    borderTop: '1px solid var(--border-strong)',
                  }}
                >
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Daily Cap (mins)
                    <input
                      type="number"
                      min={60}
                      max={600}
                      step={30}
                      value={dailyLimit}
                      onChange={(e) => setDailyLimit(Math.max(60, Number(e.target.value) || 240))}
                      style={{
                        width: '105px',
                        padding: '7px 10px',
                        borderRadius: '10px',
                        background: 'var(--input-bg)',
                        color: 'var(--foreground)',
                        border: '1px solid var(--border-strong)',
                      }}
                    />
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Energy Peak
                    <select
                      value={energyPeak}
                      onChange={(e) => setEnergyPeak(e.target.value as any)}
                      style={{
                        padding: '7px 10px',
                        borderRadius: '10px',
                        background: 'var(--input-bg)',
                        color: 'var(--foreground)',
                        border: '1px solid var(--border-strong)',
                      }}
                    >
                      <option value="morning">Morning Peak</option>
                      <option value="afternoon">Afternoon Peak</option>
                      <option value="evening">Evening Peak</option>
                    </select>
                  </label>

                  <Button type="button" variant="ghost" onClick={handleSavePreferences} isLoading={isWorking}>
                    Save Limits
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* C2. Adaptive Daily Time-Blocking Schedule */}
          <div
            style={{
              background: 'var(--panel-bg)',
              border: '1px solid var(--border-strong)',
              borderRadius: '20px',
              padding: '22px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '1.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Clock size={18} color="var(--card-blue)" /> Adaptive Daily Planner ({hub.adaptivePlanner.date})
                </h2>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Realistic schedule packing {hub.adaptivePlanner.plannedMinutesToday}m of {hub.adaptivePlanner.dailyLimitMinutes}m •{' '}
                  {hub.adaptivePlanner.deferredCount} lower-priority item(s) safely deferred so your day stays achievable
                </div>
              </div>
              {canEdit && hub.workloadGuardian.isOverloaded && (
                <Button type="button" variant="primary" onClick={handleSmartReschedule} isLoading={isWorking}>
                  <RefreshCw size={14} /> Auto-Balance Unfinished Work
                </Button>
              )}
            </div>

            {hub.adaptivePlanner.todayPlan.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', padding: '12px 0' }}>
                No unblocked tasks scheduled for today. Use Quick Capture above to add work.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {hub.adaptivePlanner.todayPlan.map((slotItem) => (
                  <div
                    key={slotItem.taskId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                      padding: '12px 14px',
                      borderRadius: '14px',
                      background: 'var(--input-bg)',
                      border: '1px solid var(--border-strong)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          padding: '5px 11px',
                          borderRadius: '10px',
                          background: 'var(--card-blue)',
                          color: '#111111',
                          fontWeight: 800,
                          fontSize: '0.8rem',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {slotItem.scheduledSlot}
                      </span>
                      <div>
                        <Link
                          href={`/tasks/${slotItem.taskId}`}
                          style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--foreground)' }}
                        >
                          {slotItem.title}
                        </Link>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {slotItem.estimatedMinutes}m • {slotItem.quadrant}
                          {slotItem.energyMatch ? ' • Optimal Energy Match' : ''}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <Button type="button" variant="ghost" onClick={() => openFocusById(slotItem.taskId)}>
                        <Play size={14} /> Focus
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* B2 & E. Prioritized Queue + Procrastination & Recovery Insights */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: '18px' }}>
            {/* Priority & Risk Intelligence List */}
            <div
              style={{
                background: 'var(--panel-bg)',
                border: '1px solid var(--border-strong)',
                borderRadius: '20px',
                padding: '22px',
              }}
            >
              <h2 style={{ margin: '0 0 12px', fontSize: '1.15rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Zap size={18} color="var(--card-yellow)" /> Prioritization &amp; Deadline Risks ({hub.prioritizedTasks.length})
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '360px', overflowY: 'auto' }}>
                {hub.prioritizedTasks.map((item) => {
                  const badge = riskBadgeStyle(item.riskLevel);
                  return (
                    <div
                      key={item.taskId}
                      style={{
                        padding: '11px 13px',
                        borderRadius: '12px',
                        background: 'var(--input-bg)',
                        border: '1px solid var(--border-strong)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <Link href={`/tasks/${item.taskId}`} style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--foreground)' }}>
                          {item.isBlocked && <Lock size={13} style={{ marginRight: '5px', verticalAlign: 'middle' }} />}
                          {item.title}
                        </Link>
                        <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '3px 8px', borderRadius: '999px', background: badge.bg, color: badge.color }}>
                          {badge.label}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{item.whyImportant}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--card-purple)', fontWeight: 600 }}>
                          {item.quadrant} • {item.subtasksCount} steps
                        </span>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {canEdit && item.subtasksCount === 0 && (
                            <button
                              type="button"
                              onClick={() => handleBreakdown(item.taskId)}
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                padding: '4px 9px',
                                borderRadius: '8px',
                                background: 'var(--card-purple)',
                                color: '#111111',
                                border: 'none',
                                cursor: 'pointer',
                              }}
                            >
                              Break Down
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openFocusById(item.taskId)}
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              padding: '4px 9px',
                              borderRadius: '8px',
                              background: 'var(--card-yellow)',
                              color: '#111111',
                              border: 'none',
                              cursor: 'pointer',
                            }}
                          >
                            Focus
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* E. Recovery & Weekly Learning Engine */}
            <div
              style={{
                background: 'var(--panel-bg)',
                border: '1px solid var(--border-strong)',
                borderRadius: '20px',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Brain size={18} color="var(--card-green)" /> Recovery &amp; Weekly Learning Engine
              </h2>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
                <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--input-bg)', border: '1px solid var(--border-strong)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Weekly Completion Rate</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#10b981' }}>{hub.weeklyInsights.completionRate}%</div>
                </div>
                <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--input-bg)', border: '1px solid var(--border-strong)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Focus Logged</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--card-blue)' }}>{hub.weeklyInsights.weeklyFocusMinutes}m</div>
                </div>
                <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--input-bg)', border: '1px solid var(--border-strong)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Avg Daily Done</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{hub.weeklyInsights.avgDailyCompletedMinutes}m</div>
                </div>
                <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--input-bg)', border: '1px solid var(--border-strong)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Recommended Limit</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--card-yellow)' }}>{hub.weeklyInsights.recommendedLimitMinutes}m</div>
                </div>
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: hub.weeklyInsights.recoveryModeActive ? 'rgba(245, 158, 11, 0.14)' : 'rgba(16, 185, 129, 0.12)',
                  border: `1px solid ${hub.weeklyInsights.recoveryModeActive ? 'rgba(245, 158, 11, 0.4)' : 'rgba(16, 185, 129, 0.35)'}`,
                  fontSize: '0.86rem',
                  lineHeight: 1.5,
                }}
              >
                <div style={{ fontWeight: 800, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {hub.weeklyInsights.recoveryModeActive ? <AlertTriangle size={15} color="#f59e0b" /> : <TrendingUp size={15} color="#10b981" />}
                  {hub.weeklyInsights.recoveryModeActive ? 'Daily Recovery Mode' : 'Momentum On Track'}
                </div>
                {hub.weeklyInsights.restartMessage}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {hub.weeklyInsights.patternNotes.map((note, idx) => (
                  <div key={idx} style={{ fontSize: '0.83rem', color: 'var(--text-muted)', padding: '6px 10px', borderLeft: '3px solid var(--card-purple)' }}>
                    {note}
                  </div>
                ))}
              </div>

              {hub.procrastinatedTasks.length > 0 && (
                <div style={{ borderTop: '1px solid var(--border-strong)', paddingTop: '10px' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#f59e0b', marginBottom: '6px' }}>
                    Procrastination Detector ({hub.procrastinatedTasks.length} stalled task(s))
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {hub.procrastinatedTasks.slice(0, 3).map((pt) => (
                      <div key={pt.taskId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                        <span>{pt.title} ({pt.postponeCount}x postponed)</span>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleBreakdown(pt.taskId)}
                            style={{
                              padding: '4px 9px',
                              borderRadius: '8px',
                              background: 'var(--card-green)',
                              color: '#111111',
                              fontWeight: 700,
                              border: 'none',
                              cursor: 'pointer',
                            }}
                          >
                            Tiny First Step
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {canEdit && hub.weeklyInsights.recommendedLimitMinutes !== dailyLimit && (
                <Button type="button" variant="ghost" onClick={applyRecommendedCap} isLoading={isWorking}>
                  Apply Recommended {hub.weeklyInsights.recommendedLimitMinutes}m Daily Cap
                </Button>
              )}
            </div>
          </div>
        </>
      )}

      {focusTask && (
        <FocusOverlay
          task={focusTask}
          onClose={() => setFocusTask(null)}
          onSessionSaved={loadHub}
        />
      )}
    </div>
  );
}
