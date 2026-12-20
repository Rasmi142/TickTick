'use client';
import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { Notification } from '@/types';
import api from '@/services/api';
import { useAuth } from './AuthContext';
import { Bell, Volume2, X, Check, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getNotificationTarget } from '@/utils/notificationTarget';

interface NotificationContextType {
  notifications: Notification[];
  loading: boolean;
  unreadCount: number;
  socketConnected: boolean;
  soundEnabled: boolean;
  toggleSound: () => void;
  playNotificationSound: () => void;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  triggerTestNotification: (customMessage?: string) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

import { getSocketBaseUrl } from '@/config/env';

const getSocketUrl = () => getSocketBaseUrl();

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [socketConnected, setSocketConnected] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeToast, setActiveToast] = useState<Notification | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const soundEnabledRef = useRef(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem('ticktick_sound_enabled');
    const enabled = saved === null ? true : saved === 'true';
    setSoundEnabled(enabled);
    soundEnabledRef.current = enabled;

    // Preload notification.mp3
    const audio = new Audio('/notification.mp3');
    audio.preload = 'auto';
    audio.volume = 0.85;
    audioRef.current = audio;

    // Unlock audio cleanly on first user interaction to satisfy mobile browser autoplay policy
    const unlockAudio = () => {
      if (audioRef.current) {
        audioRef.current.muted = true;
        audioRef.current.play().then(() => {
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            audioRef.current.muted = false;
          }
        }).catch(() => {});
      }
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };

    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  const playNotificationSound = useCallback(() => {
    if (!soundEnabledRef.current || typeof window === 'undefined') return;
    try {
      const audio = audioRef.current || new Audio('/notification.mp3');
      audio.currentTime = 0;
      audio.volume = 0.85;
      audio.play().catch((err) => {
        console.warn('Notification sound playback blocked until user interacts:', err?.message);
      });
    } catch {
      // Ignore audio errors in unsupported browsers
    }
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEnabledRef.current = next;
      localStorage.setItem('ticktick_sound_enabled', String(next));
      if (next) {
        const audio = new Audio('/notification.mp3');
        audio.volume = 0.7;
        audio.play().catch(() => {});
      }
      return next;
    });
  }, []);

  const showToast = useCallback((notif: Notification) => {
    setActiveToast(notif);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setActiveToast(null);
    }, 5500);
  }, []);

  const pushIncomingNotification = useCallback((rawNotif: any) => {
    const formatted: Notification = {
      ...rawNotif,
      id: rawNotif._id || rawNotif.id,
      _id: rawNotif._id || rawNotif.id,
      createdAt: rawNotif.createdAt || new Date().toISOString(),
    };

    setNotifications((prev) => {
      if (prev.some((n) => n.id === formatted.id)) return prev;
      return [formatted, ...prev];
    });

    playNotificationSound();
    showToast(formatted);

    // Trigger system/mobile browser Notification if permitted
    if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
      try {
        const sysNotif = new window.Notification('TICKTICK Alert', {
          body: formatted.message,
          icon: '/TICKTICK.png',
        });
        sysNotif.onclick = () => {
          window.focus();
          const target = getNotificationTarget(formatted, user?.role);
          router.push(target.href);
        };
      } catch {}
    }
  }, [playNotificationSound, showToast, router, user?.role]);

  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const res = await api.get('/notifications');
      const mapped = (res.data || []).map((n: any) => ({
        ...n,
        id: n._id || n.id,
        _id: n._id || n.id,
      }));
      setNotifications(mapped);
    } catch (error) {
      console.error('Failed to fetch notifications', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'ticktick_notifications' || e.key === 'ticktick_mock_notifications') {
        fetchNotifications();
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [fetchNotifications]);

  // Automatic Alarm & Notification Fallback Poller (every 15s)
  // Ensures scheduled alarms play chime & appear immediately even if Socket.IO missed a beat or in offline mode
  const knownNotifIdsRef = useRef<Set<string>>(new Set());
  const initialSyncedRef = useRef(false);

  useEffect(() => {
    if (notifications.length > 0 && !initialSyncedRef.current) {
      notifications.forEach((n) => knownNotifIdsRef.current.add(n.id));
      initialSyncedRef.current = true;
    }
  }, [notifications]);

  useEffect(() => {
    if (!user || typeof window === 'undefined') {
      initialSyncedRef.current = false;
      knownNotifIdsRef.current.clear();
      return;
    }

    const pollAndCheckOfflineAlarms = async () => {
      try {
        if (!navigator.onLine) {
          // Offline client-side alarm trigger against local cached reminders
          const raw = localStorage.getItem('offline_reminders_state');
          if (raw) {
            const state = JSON.parse(raw);
            if (state.remindersEnabled !== false && Array.isArray(state.reminders)) {
              const now = new Date();
              const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
              const ymd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
              const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][now.getDay()];
              const firedKey = 'ticktick_offline_fired_slots';
              const fired = JSON.parse(localStorage.getItem(firedKey) || '{}');

              for (const r of state.reminders) {
                if (!r.enabled || r.time !== hhmm) continue;
                const dateOk = r.specificDate ? r.specificDate === ymd : (!r.days?.length || r.days.includes(dayName));
                const slotKey = `${r.id}@${ymd}T${hhmm}`;
                if (dateOk && !fired[slotKey]) {
                  fired[slotKey] = true;
                  localStorage.setItem(firedKey, JSON.stringify(fired));
                  pushIncomingNotification({
                    _id: `offline-alarm-${Date.now()}`,
                    message: `Alarm "${r.label}" (${hhmm}) triggered!`,
                    isRead: false,
                    createdAt: new Date().toISOString(),
                  });
                }
              }
            }
          }
          return;
        }

        const res = await api.get('/notifications');
        const list = (res.data || []).map((n: any) => ({ ...n, id: n._id || n.id, _id: n._id || n.id }));
        if (!initialSyncedRef.current) {
          list.forEach((n: any) => knownNotifIdsRef.current.add(n.id));
          initialSyncedRef.current = true;
          setNotifications(list);
          return;
        }

        const unseenNew = list.filter((n: any) => !knownNotifIdsRef.current.has(n.id));
        if (unseenNew.length > 0) {
          unseenNew.forEach((n: any) => {
            knownNotifIdsRef.current.add(n.id);
            pushIncomingNotification(n);
          });
        }
      } catch {}
    };

    const interval = setInterval(pollAndCheckOfflineAlarms, 15000);
    return () => clearInterval(interval);
  }, [user, pushIncomingNotification]);

  // Socket.IO Real-Time Connection
  useEffect(() => {
    if (!user || typeof window === 'undefined') {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocketConnected(false);
      }
      return;
    }

    if (!navigator.onLine) {
      setSocketConnected(false);
      return;
    }

    const token = localStorage.getItem('ticktick_token') || '';
    const socket = io(getSocketUrl(), {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      timeout: 5000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      const uid = user.id || user._id;
      if (uid) socket.emit('join', uid);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('connect_error', () => {
      setSocketConnected(false);
    });

    socket.on('notification:new', (notif: any) => {
      pushIncomingNotification(notif);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setSocketConnected(false);
    };
  }, [user, pushIncomingNotification]);

  const markAsRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id || n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (error) {
      console.error('Failed to mark notification as read', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (error) {
      console.error('Failed to mark all notifications as read', error);
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n.id !== id && n._id !== id));
    } catch (error) {
      console.error('Failed to delete notification', error);
    }
  };

  const clearAllNotifications = async () => {
    try {
      await api.delete('/notifications/clear-all');
      setNotifications([]);
    } catch (error) {
      console.error('Failed to clear all notifications', error);
    }
  };

  const triggerTestNotification = async (customMessage?: string) => {
    try {
      if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'default') {
        window.Notification.requestPermission().catch(() => {});
      }
      const res = await api.post('/notifications/test', {
        message: customMessage || 'Real-time Notification & Sound Alert working properly!',
      });
      // If Socket.IO isn't connected (offline fallback), trigger UI & sound directly
      if (!socketConnected && res?.data) {
        pushIncomingNotification(res.data);
      }
    } catch (error) {
      console.error('Failed to trigger test notification', error);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        loading,
        unreadCount,
        socketConnected,
        soundEnabled,
        toggleSound,
        playNotificationSound,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAllNotifications,
        triggerTestNotification,
      }}
    >
      {children}

      {/* Live Socket.IO Floating Notification Toast */}
      {activeToast && (
        <div
          style={{
            position: 'fixed',
            top: '68px',
            right: '16px',
            maxWidth: '360px',
            width: 'calc(100vw - 32px)',
            background: 'var(--panel-bg)',
            border: '2px solid var(--sidebar-yellow)',
            borderRadius: '16px',
            padding: '14px 16px',
            boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
            zIndex: 1500,
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
            color: 'var(--foreground)',
            animation: 'fadeIn 0.25s ease',
          }}
        >
          <div
            style={{
              background: 'var(--sidebar-yellow)',
              color: '#111',
              borderRadius: '12px',
              padding: '8px',
              flexShrink: 0,
            }}
          >
            {soundEnabled ? <Volume2 size={18} /> : <Bell size={18} />}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--sidebar-yellow)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
              Live Alert
            </div>
            <p style={{ margin: '4px 0 8px', fontSize: '0.88rem', lineHeight: 1.4, wordBreak: 'break-word' }}>
              {activeToast.message}
            </p>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={() => {
                  markAsRead(activeToast.id);
                  setActiveToast(null);
                }}
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: '#10b981',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Check size={14} /> Mark Read
              </button>
              <button
                onClick={() => {
                  const target = getNotificationTarget(activeToast, user?.role);
                  markAsRead(activeToast.id);
                  setActiveToast(null);
                  router.push(target.href);
                }}
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: 'var(--card-blue)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                }}
              >
                {getNotificationTarget(activeToast, user?.role).label} <ArrowUpRight size={13} />
              </button>
              <Link
                href="/notifications"
                onClick={() => setActiveToast(null)}
                style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-muted)' }}
              >
                All Alerts
              </Link>
            </div>
          </div>
          <button
            onClick={() => setActiveToast(null)}
            style={{ color: 'var(--text-muted)', padding: '2px', flexShrink: 0 }}
            aria-label="Close alert"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};
