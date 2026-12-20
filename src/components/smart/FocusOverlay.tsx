'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Task } from '@/types';
import api from '@/services/api';
import { useTask } from '@/context/TaskContext';
import { Play, Pause, RotateCcw, CheckCircle2, X, Sparkles, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface FocusOverlayProps {
  task: Task;
  onClose: () => void;
  onSessionSaved?: () => void;
}

export const FocusOverlay: React.FC<FocusOverlayProps> = ({ task, onClose, onSessionSaved }) => {
  const { updateTask, fetchTasks } = useTask();
  const initialMins = Math.min(90, Math.max(5, Number(task.estimatedMinutes || 25)));

  const [durationMins, setDurationMins] = useState(initialMins);
  const [secondsLeft, setSecondsLeft] = useState(initialMins * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localSubtasks, setLocalSubtasks] = useState(task.subtasks || []);
  const [completionBanner, setCompletionBanner] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setLocalSubtasks(task.subtasks || []);
  }, [task.subtasks]);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          playDoneSound();
          setCompletionBanner('Focus block finished! Confirm task completion or log focus minutes.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  const playDoneSound = () => {
    try {
      if (!audioRef.current) {
        audioRef.current = new Audio('/notification.mp3');
      }
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    } catch {}
  };

  const selectPreset = (mins: number) => {
    setIsRunning(false);
    setDurationMins(mins);
    setSecondsLeft(mins * 60);
    setCompletionBanner('');
  };

  const toggleSubtask = async (subId: string) => {
    const next = localSubtasks.map((s) =>
      s.id === subId ? { ...s, isCompleted: !s.isCompleted } : s
    );
    setLocalSubtasks(next);
    await updateTask(task.id, { subtasks: next });
  };

  const handleBreakdown = async () => {
    setIsSubmitting(true);
    try {
      const res = await api.post(`/smart/breakdown/${task.id}`);
      if (res.data?.subtasks) {
        setLocalSubtasks(res.data.subtasks);
      }
      await fetchTasks();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinishSession = async (completeTask: boolean) => {
    setIsSubmitting(true);
    try {
      const elapsedSeconds = Math.max(60, durationMins * 60 - secondsLeft);
      const loggedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
      await api.post(`/smart/focus/${task.id}`, {
        minutes: loggedMinutes,
        completeTask,
      });
      if (completeTask) playDoneSound();
      await fetchTasks();
      if (onSessionSaved) onSessionSaved();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');
  const progressPct = Math.round(((durationMins * 60 - secondsLeft) / Math.max(1, durationMins * 60)) * 100);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(8, 10, 18, 0.94)',
        backdropFilter: 'blur(14px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        overflowY: 'auto',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '640px',
          background: 'var(--panel-bg)',
          border: '1px solid var(--border-strong)',
          borderRadius: '24px',
          padding: '28px',
          color: 'var(--foreground)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              padding: '4px 12px',
              borderRadius: '999px',
              background: 'var(--card-purple)',
              color: '#111111',
            }}
          >
            Distraction-Free Focus Mode
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit Focus Mode"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: 'var(--input-bg)',
              border: '1px solid var(--border-strong)',
              color: 'var(--foreground)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div>
          <h2 style={{ fontSize: '1.55rem', fontWeight: 800, margin: '0 0 6px' }}>{task.title}</h2>
          <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Priority: <strong>{task.priority.toUpperCase()}</strong> • Est: {task.estimatedMinutes || 30}m •
            Already logged: {task.focusMinutesLogged || 0}m
          </div>
        </div>

        {/* Focus Timer Clock */}
        <div
          style={{
            background: 'var(--input-bg)',
            border: '1px solid var(--border-strong)',
            borderRadius: '20px',
            padding: '24px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: '3.6rem',
              fontWeight: 800,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '0.04em',
              color: 'var(--foreground)',
            }}
          >
            {minsDisplay}:{secsDisplay}
          </div>

          <div
            style={{
              height: '6px',
              background: 'rgba(148,163,184,0.2)',
              borderRadius: '999px',
              overflow: 'hidden',
              margin: '14px auto',
              maxWidth: '340px',
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: '100%',
                background: 'var(--card-yellow)',
                transition: 'width 0.35s ease',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
            {[15, 25, 45].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => selectPreset(m)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-strong)',
                  background: durationMins === m ? 'var(--card-blue)' : 'transparent',
                  color: durationMins === m ? '#111111' : 'var(--foreground)',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                {m}m
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <Button
              type="button"
              variant="primary"
              onClick={() => setIsRunning((r) => !r)}
            >
              {isRunning ? <Pause size={16} /> : <Play size={16} />}
              {isRunning ? 'Pause Timer' : 'Start Focus'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => selectPreset(durationMins)}
            >
              <RotateCcw size={16} /> Reset
            </Button>
          </div>
        </div>

        {completionBanner && (
          <div
            style={{
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              borderRadius: '12px',
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '0.88rem',
              fontWeight: 600,
            }}
          >
            <Volume2 size={16} /> {completionBanner}
          </div>
        )}

        {/* Subtasks Step Tracker */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>
              Action Steps ({localSubtasks.filter((s) => s.isCompleted).length}/{localSubtasks.length})
            </span>
            {localSubtasks.length === 0 && (
              <Button type="button" variant="ghost" onClick={handleBreakdown} isLoading={isSubmitting}>
                <Sparkles size={14} /> AI Break Down Task
              </Button>
            )}
          </div>

          {localSubtasks.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '190px', overflowY: 'auto' }}>
              {localSubtasks.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => toggleSubtask(st.id)}
                  style={{
                    textAlign: 'left',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-strong)',
                    background: 'var(--input-bg)',
                    color: 'var(--foreground)',
                    cursor: 'pointer',
                  }}
                >
                  <input type="checkbox" checked={st.isCompleted} readOnly />
                  <span
                    style={{
                      fontSize: '0.88rem',
                      textDecoration: st.isCompleted ? 'line-through' : 'none',
                      opacity: st.isCompleted ? 0.55 : 1,
                    }}
                  >
                    {st.title}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              No steps yet — click &quot;AI Break Down Task&quot; to split this work into bite-sized pieces.
            </div>
          )}
        </div>

        {/* Completion Confirmation */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            flexWrap: 'wrap',
            borderTop: '1px solid var(--border-strong)',
            paddingTop: '16px',
          }}
        >
          <Button
            type="button"
            variant="ghost"
            isLoading={isSubmitting}
            onClick={() => handleFinishSession(false)}
          >
            Log Progress &amp; Exit
          </Button>
          <Button
            type="button"
            variant="primary"
            isLoading={isSubmitting}
            onClick={() => handleFinishSession(true)}
          >
            <CheckCircle2 size={16} /> Complete Task &amp; Save Focus
          </Button>
        </div>
      </div>
    </div>
  );
};
