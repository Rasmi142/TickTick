'use client';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { getOfflineQueue } from '@/services/offlineSync';
import { syncOfflineQueue } from '@/services/api';
import { Download, WifiOff, Share, PlusSquare, Smartphone, X, CheckCircle2, RefreshCw } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PWAContextType {
  isOnline: boolean;
  isStandalone: boolean;
  canInstall: boolean;
  isIOS: boolean;
  pendingSyncCount: number;
  isSyncing: boolean;
  offlineReady: boolean;
  installApp: () => Promise<void>;
  cacheForOffline: () => Promise<boolean>;
  syncNow: () => Promise<void>;
  showInstallModal: boolean;
  setShowInstallModal: (show: boolean) => void;
}

const PWAContext = createContext<PWAContextType | undefined>(undefined);

export const PWAProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOnline, setIsOnline] = useState(true);
  const [isStandalone, setIsStandalone] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const syncNow = async () => {
    if (!navigator.onLine || isSyncing) return;
    const queue = getOfflineQueue();
    if (queue.length === 0) return;

    setIsSyncing(true);
    try {
      const res = await syncOfflineQueue();
      setPendingSyncCount(res.remaining);
      if (res.synced > 0) {
        setBannerMessage(`Synced ${res.synced} offline change${res.synced > 1 ? 's' : ''} with server.`);
        setTimeout(() => setBannerMessage(null), 4000);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;

    setIsOnline(navigator.onLine);
    setPendingSyncCount(getOfflineQueue().length);

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent;
    setIsIOS(/iPhone|iPad|iPod/i.test(ua));

    // Register Service Worker for offline mode
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          setOfflineReady(true);
          reg.update().catch(() => {});
        })
        .catch((err) => {
          console.warn('Service worker registration skipped:', err);
        });
    }

    const handleOnline = () => {
      setIsOnline(true);
      syncNow();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setShowInstallModal(false);
      setBannerMessage('TICKTICK Mobile App installed successfully!');
      setTimeout(() => setBannerMessage(null), 4000);
    };
    const handleQueueUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      setPendingSyncCount(Array.isArray(detail) ? detail.length : getOfflineQueue().length);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('ticktick:offline-queue-updated', handleQueueUpdate);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('ticktick:offline-queue-updated', handleQueueUpdate);
    };
  }, []);

  const cacheForOffline = async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return false;
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg.active) {
        const channel = new MessageChannel();
        const done = new Promise<boolean>((resolve) => {
          channel.port1.onmessage = () => resolve(true);
          setTimeout(() => resolve(true), 2500);
        });
        reg.active.postMessage({ type: 'PRECACHE_APP' }, [channel.port2]);
        await done;
      }
      setOfflineReady(true);
      setBannerMessage('App downloaded for full offline use!');
      setTimeout(() => setBannerMessage(null), 4000);
      return true;
    } catch {
      return false;
    }
  };

  const installApp = async () => {
    // Always pre-cache offline routes first
    cacheForOffline();

    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      setShowInstallModal(true);
    }
  };

  return (
    <PWAContext.Provider
      value={{
        isOnline,
        isStandalone,
        canInstall: !!deferredPrompt || !isStandalone,
        isIOS,
        pendingSyncCount,
        isSyncing,
        offlineReady,
        installApp,
        cacheForOffline,
        syncNow,
        showInstallModal,
        setShowInstallModal,
      }}
    >
      {/* Live Offline Status Bar */}
      {!isOnline && (
        <div
          style={{
            background: 'linear-gradient(90deg, #f59e0b, #d97706)',
            color: '#111',
            padding: '6px 16px',
            fontSize: '0.82rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            zIndex: 1200,
            position: 'sticky',
            top: 0,
          }}
        >
          <WifiOff size={15} />
          <span>
            Offline Mode Active — Changes are saved locally
            {pendingSyncCount > 0 ? ` (${pendingSyncCount} pending sync)` : ''}
          </span>
        </div>
      )}

      {/* Sync / Install Toast Feedback */}
      {bannerMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '84px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'var(--card-green)',
            color: '#111',
            padding: '10px 18px',
            borderRadius: '999px',
            fontWeight: 700,
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
            zIndex: 1300,
            whiteSpace: 'nowrap',
          }}
        >
          <CheckCircle2 size={16} />
          <span>{bannerMessage}</span>
        </div>
      )}

      {children}

      {/* Mobile App Download / Install Sheet Modal */}
      {showInstallModal && (
        <div
          onClick={() => setShowInstallModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(6px)',
            zIndex: 1400,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--panel-bg)',
              border: '1px solid var(--border-strong)',
              borderRadius: '24px',
              maxWidth: '420px',
              width: '100%',
              padding: '24px',
              color: 'var(--foreground)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ background: 'var(--sidebar-yellow)', color: '#111', padding: '10px', borderRadius: '14px' }}>
                  <Smartphone size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Download TICKTICK App</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>Works offline like a native mobile app</p>
                </div>
              </div>
              <button onClick={() => setShowInstallModal(false)} style={{ color: 'var(--text-muted)', padding: '6px' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '12px', padding: '12px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: '#10b981' }}>
              <CheckCircle2 size={18} />
              <span>Offline workspace cache is downloaded & ready on this device!</span>
            </div>

            {isIOS ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                <p style={{ margin: 0, color: 'var(--foreground)', fontWeight: 600 }}>Install on iPhone / iPad (Safari):</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Share size={18} color="var(--card-blue)" />
                  <span>1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <PlusSquare size={18} color="var(--card-blue)" />
                  <span>2. Scroll down and tap <strong>Add to Home Screen</strong>.</span>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                <p style={{ margin: 0, color: 'var(--foreground)', fontWeight: 600 }}>Install App on Android / Chrome / Edge:</p>
                <p style={{ margin: 0 }}>1. Open your browser menu (<strong>⋮</strong>) and tap <strong>Install App</strong> or <strong>Add to Home Screen</strong>.</p>
                <p style={{ margin: 0 }}>2. Or click <strong>Refresh Offline Cache</strong> below to store all pages for offline access.</p>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={async () => { await cacheForOffline(); }}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '12px',
                  background: 'var(--sidebar-yellow)',
                  color: '#111',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                <Download size={16} /> Save Offline Cache
              </button>
              {pendingSyncCount > 0 && isOnline && (
                <button
                  onClick={syncNow}
                  style={{
                    padding: '12px 16px',
                    borderRadius: '12px',
                    background: 'var(--card-blue)',
                    color: '#111',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <RefreshCw size={16} /> Sync ({pendingSyncCount})
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </PWAContext.Provider>
  );
};

export const usePWA = () => {
  const ctx = useContext(PWAContext);
  if (!ctx) throw new Error('usePWA must be used within PWAProvider');
  return ctx;
};
