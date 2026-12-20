export interface OfflineQueueItem {
  id: string;
  method: 'POST' | 'PUT' | 'DELETE';
  url: string;
  data?: any;
  queuedAt: string;
}

const QUEUE_KEY = 'ticktick_offline_queue';

export const getOfflineQueue = (): OfflineQueueItem[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const enqueueOfflineAction = (
  method: 'POST' | 'PUT' | 'DELETE',
  url: string,
  data?: any
): OfflineQueueItem[] => {
  if (typeof window === 'undefined') return [];
  // Do not queue auth login/register or test notification pings
  if (url.startsWith('/auth/login') || url.startsWith('/auth/register') || url === '/notifications/test') {
    return getOfflineQueue();
  }
  const queue = getOfflineQueue();
  const item: OfflineQueueItem = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    method,
    url,
    data,
    queuedAt: new Date().toISOString(),
  };
  const updated = [...queue, item];
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('ticktick:offline-queue-updated', { detail: updated }));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
};

export const clearOfflineQueue = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(QUEUE_KEY);
  window.dispatchEvent(new CustomEvent('ticktick:offline-queue-updated', { detail: [] }));
};

export const setOfflineQueue = (items: OfflineQueueItem[]) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent('ticktick:offline-queue-updated', { detail: items }));
};
