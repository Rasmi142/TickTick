import axios, { AxiosInstance } from 'axios';
import { mockDB } from './mockDB';
import { enqueueOfflineAction, getOfflineQueue, setOfflineQueue } from './offlineSync';

import { getApiBaseUrl } from '@/config/env';
import {
  analyzeSmartWorkspace,
  generateTaskBreakdown,
  parseBrainDumpToTasks,
} from '@/utils/smartLocalEngine';

const API_BASE_URL = getApiBaseUrl();

export const axiosClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 4500, // Quick 4.5s fallback to local engine if Express is offline
});

// Attach Authorization & Workspace Mode headers if present
axiosClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('ticktick_token');
    config.headers = config.headers || {};
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const mode = localStorage.getItem('ticktick_workspace_mode');
    if (mode === 'personal' || mode === 'team') {
      config.headers['X-Workspace-Mode'] = mode;
    }
  }
  return config;
});

const getUserId = (): string => {
  if (typeof window === 'undefined') throw new Error('Not in browser');
  const token = localStorage.getItem('ticktick_token');
  if (!token) throw new Error('Unauthorized');
  if (token.startsWith('mock-token-')) {
    return token.replace('mock-token-', '');
  }
  try {
    const parts = token.split('.');
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1]));
      if (payload?.id) return payload.id;
    }
  } catch (e) {}
  return token;
};

// Fallback high-speed local engine
const handleMockRequest = async (method: string, fullUrl: string, data?: any) => {
  const [url, queryString] = fullUrl.split('?');
  const params = new URLSearchParams(queryString || '');

  try {
    // Auth routes
    if (url === '/auth/register' && method === 'POST') {
      return { data: mockDB.register(data) };
    }
    if (url === '/auth/login' && method === 'POST') {
      return { data: mockDB.login(data) };
    }
    if (url === '/auth/admin/login' && method === 'POST') {
      const res = mockDB.login(data);
      if (res.user?.role !== 'admin') {
        throw new Error('Access denied: Administrator privileges required.');
      }
      return { data: res };
    }
    if (url === '/auth/profile' && method === 'GET') {
      const token = localStorage.getItem('ticktick_token') || '';
      return { data: mockDB.getProfile(token) };
    }
    if (url === '/auth/profile' && method === 'PUT') {
      const token = localStorage.getItem('ticktick_token') || '';
      return { data: mockDB.updateProfile(token, data) };
    }

    // Require Auth for the rest
    const userId = getUserId();

    // Activity Logs
    if (url === '/activity' && method === 'GET') {
      return { data: mockDB.getActivityLogs(userId) };
    }

    // Admin (privacy-preserving: user governance, alerts & support only)
    if (url === '/admin/stats' && method === 'GET') {
      return { data: mockDB.getAdminStats() };
    }
    if (url === '/admin/users' && method === 'GET') {
      const page = params.get('page') ? parseInt(params.get('page')!) : 1;
      const limit = params.get('limit') ? parseInt(params.get('limit')!) : 10;
      const search = params.get('search') || '';
      const status = params.get('status') || 'all';
      const role = params.get('role') || 'all';
      return { data: mockDB.getAdminUsers(page, limit, search, status, role) };
    }
    if (url === '/admin/users' && method === 'POST') {
      return { data: mockDB.createAdminUser(data) };
    }
    if (url.startsWith('/admin/users/') && method === 'GET') {
      const id = url.split('/').pop();
      return { data: mockDB.getAdminUserById(id!) };
    }
    if (url === '/admin/notifications' && method === 'GET') {
      return { data: mockDB.getAdminAllNotifications() };
    }
    if (url === '/admin/notifications' && method === 'POST') {
      return { data: mockDB.adminSendNotification(data) };
    }
    if (url.startsWith('/admin/notifications/') && method === 'DELETE') {
      const id = url.split('/').pop();
      mockDB.adminDeleteNotification(id!);
      return { data: { success: true } };
    }
    if (url === '/admin/support' && method === 'GET') {
      return { data: [] };
    }
    if (url.startsWith('/admin/users/') && url.endsWith('/status') && method === 'PUT') {
      const id = url.split('/')[3];
      return { data: mockDB.toggleUserStatus(id) };
    }
    if (url.startsWith('/admin/users/') && method === 'PUT') {
      const id = url.split('/')[3];
      return { data: mockDB.updateAdminUser(id, data) };
    }
    if (url.startsWith('/admin/users/') && method === 'DELETE') {
      const id = url.split('/')[3];
      mockDB.deleteUser(id);
      return { data: { success: true } };
    }
    if (url === '/admin/users/bulk-delete' && method === 'POST') {
      return { data: mockDB.bulkDeleteUsers(data.userIds) };
    }
    if (url === '/admin/users/bulk-status' && method === 'POST') {
      return { data: mockDB.bulkToggleUserStatus(data.userIds, data.isActive) };
    }

    // Categories
    if (url === '/categories' && method === 'GET') {
      return { data: mockDB.getCategories(userId) };
    }
    if (url === '/categories' && method === 'POST') {
      return { data: mockDB.addCategory(userId, data) };
    }
    if (url.startsWith('/categories/') && method === 'PUT') {
      const id = url.split('/')[2];
      return { data: mockDB.updateCategory(userId, id, data) };
    }
    if (url.startsWith('/categories/') && method === 'DELETE') {
      const id = url.split('/')[2];
      mockDB.deleteCategory(userId, id);
      return { data: { success: true } };
    }

    // Notes
    if (url === '/notes' && method === 'GET') {
      return { data: mockDB.getNotes(userId) };
    }
    if (url.startsWith('/notes/') && method === 'GET') {
      const id = url.split('/')[2];
      return { data: mockDB.getNoteById(userId, id) };
    }
    if (url === '/notes' && method === 'POST') {
      return { data: mockDB.addNote(userId, data) };
    }
    if (url.startsWith('/notes/') && method === 'PUT') {
      const id = url.split('/')[2];
      return { data: mockDB.updateNote(userId, id, data) };
    }
    if (url.startsWith('/notes/') && method === 'DELETE') {
      const id = url.split('/')[2];
      mockDB.deleteNote(userId, id);
      return { data: { success: true } };
    }

    // Teams
    if (url === '/team' && method === 'GET') {
      return { data: { teamName: 'Personal Workspace', members: mockDB.getMyTeamMembers(userId) } };
    }
    if (url === '/team' && method === 'PUT') {
      return { data: { teamName: data?.teamName || 'My Team', members: mockDB.getMyTeamMembers(userId) } };
    }
    if (url === '/team/accept' && method === 'POST') {
      return { data: { accepted: true, members: mockDB.getMyTeamMembers(userId) } };
    }
    if (url === '/team/members' && method === 'GET') {
      return { data: mockDB.getMyTeamMembers(userId) };
    }
    if (url === '/team/invite' && method === 'POST') {
      return { data: mockDB.inviteTeamMember(userId, data.email, data.role) };
    }
    if (url.startsWith('/team/members/') && method === 'PUT') {
      const id = url.split('/')[3];
      return { data: mockDB.updateTeamMember(userId, id, data.role) };
    }
    if (url.startsWith('/team/members/') && method === 'DELETE') {
      const id = url.split('/')[3];
      return { data: mockDB.removeTeamMember(userId, id) };
    }

    // Tasks
    if (url === '/tasks' && method === 'GET') {
      return { data: mockDB.getTasks(userId) };
    }
    if (url === '/tasks' && method === 'POST') {
      return { data: mockDB.addTask(userId, data) };
    }
    if (url.startsWith('/tasks/') && method === 'PUT') {
      const id = url.split('/').pop()!;
      return { data: mockDB.updateTask(userId, id, data) };
    }
    if (url.startsWith('/tasks/') && method === 'DELETE') {
      const id = url.split('/').pop()!;
      mockDB.deleteTask(userId, id);
      return { data: { message: 'Deleted' } };
    }

    // Notifications
    if (url === '/notifications' && method === 'GET') {
      return { data: mockDB.getNotifications(userId) };
    }
    if (url === '/notifications' && method === 'POST') {
      return { data: mockDB.createNotification(userId, data?.message || 'New notification', data?.taskId) };
    }
    if (url === '/notifications/test' && method === 'POST') {
      return { data: mockDB.createNotification(userId, data?.message || 'Offline test notification & sound alert triggered!') };
    }
    if (url === '/notifications/read-all' && method === 'PUT') {
      return { data: mockDB.markAllNotificationsAsRead(userId) };
    }
    if (url.startsWith('/notifications/') && url.endsWith('/read') && method === 'PUT') {
      const id = url.split('/')[2]; // /notifications/:id/read
      return { data: mockDB.markNotificationAsRead(userId, id) };
    }
    if (url === '/notifications/clear-all' && method === 'DELETE') {
      return { data: mockDB.clearAllNotifications(userId) };
    }
    if (url.startsWith('/notifications/') && method === 'DELETE') {
      const id = url.split('/')[2];
      return { data: mockDB.deleteNotification(userId, id) };
    }

    // Support & Reminders (offline queue fallback)
    if (url === '/support' && method === 'POST') {
      return { data: { success: true, message: 'Queued offline — email will dispatch when reconnected.' } };
    }
    if (url.startsWith('/reminders')) {
      const defaultState = {
        remindersEnabled: true,
        emailNotifications: true,
        dueLeadMinutes: 60,
        quietHoursEnabled: false,
        quietHoursStart: '22:00',
        quietHoursEnd: '07:00',
        reminderTime: '09:00',
        reminderType: 'daily',
        reminders: [
          {
            id: 'default-morning',
            label: 'Morning Task Digest',
            time: '09:00',
            type: 'daily',
            channel: 'both',
            enabled: true,
          },
        ],
      };
      const readState = () => {
        if (typeof window === 'undefined') return defaultState;
        try {
          const saved = localStorage.getItem('offline_reminders_state');
          return saved ? { ...defaultState, ...JSON.parse(saved) } : defaultState;
        } catch {
          return defaultState;
        }
      };
      const writeState = (next: any) => {
        if (typeof window !== 'undefined') {
          localStorage.setItem('offline_reminders_state', JSON.stringify(next));
        }
        return next;
      };

      if (url === '/reminders' && method === 'GET') {
        return { data: readState() };
      }
      if (url === '/reminders/preferences' && method === 'PUT') {
        const next = writeState({ ...readState(), ...(data || {}) });
        mockDB.createNotification(userId, 'Reminder preferences updated offline.');
        return { data: next };
      }
      if (url === '/reminders' && method === 'POST') {
        const cur = readState();
        const newRule = {
          id: `offline-rem-${Date.now()}`,
          label: data?.label || 'Custom Reminder',
          time: data?.time || '09:00',
          type: data?.type || 'daily',
          channel: data?.channel || 'both',
          enabled: data?.enabled !== false,
        };
        const next = writeState({ ...cur, reminders: [...(cur.reminders || []), newRule] });
        return { data: next };
      }
      if (url.startsWith('/reminders/') && url !== '/reminders/preferences' && url !== '/reminders/send-now' && method === 'PUT') {
        const remId = url.split('/')[2];
        const cur = readState();
        const next = writeState({
          ...cur,
          reminders: (cur.reminders || []).map((r: any) => (r.id === remId ? { ...r, ...(data || {}) } : r)),
        });
        return { data: next };
      }
      if (url.startsWith('/reminders/') && method === 'DELETE') {
        const remId = url.split('/')[2];
        const cur = readState();
        const next = writeState({
          ...cur,
          reminders: (cur.reminders || []).filter((r: any) => r.id !== remId),
        });
        return { data: next };
      }
      if (url === '/reminders/send-now' && method === 'POST') {
        const n = mockDB.createNotification(userId, `Reminder (${data?.reminderLabel || 'Instant'}): alert queued offline.`);
        return { data: { success: true, notification: n } };
      }
    }

    // Smart Intelligent Systems offline routes
    if (url.startsWith('/smart')) {
      const tasks = mockDB.getTasks(userId);
      const cats = mockDB.getCategories(userId);

      if (url === '/smart/parse' && method === 'POST') {
        return { data: { parsedTasks: parseBrainDumpToTasks(data?.text || '', cats) } };
      }
      if (url === '/smart/capture' && method === 'POST') {
        const items = Array.isArray(data?.tasks) && data.tasks.length > 0
          ? data.tasks
          : parseBrainDumpToTasks(data?.text || '', cats);
        const created = items.map((item: any) =>
          mockDB.addTask(userId, {
            title: item.title,
            description: item.description || '',
            deadline: item.deadline,
            priority: item.priority || 'medium',
            categoryId: item.categoryId,
            tags: item.tags || [],
            subtasks: item.subtasks || [],
            estimatedMinutes: item.estimatedMinutes || 30,
            energyLevel: item.energyLevel || 'medium',
          })
        );
        return { data: { created, count: created.length } };
      }
      if (url === '/smart/hub' && method === 'GET') {
        let userSettings = {};
        try {
          const token = localStorage.getItem('ticktick_token') || '';
          userSettings = mockDB.getProfile(token) || {};
        } catch (e) {}
        return { data: analyzeSmartWorkspace(tasks, userSettings) };
      }
      if (url === '/smart/preferences' && method === 'PUT') {
        const token = localStorage.getItem('ticktick_token') || '';
        const updatedUser = mockDB.updateProfile(token, {
          dailyWorkloadLimitMinutes: Number(data?.dailyWorkloadLimitMinutes || 240),
          preferredEnergyPeak: data?.preferredEnergyPeak || 'morning',
        });
        return {
          data: {
            dailyWorkloadLimitMinutes: updatedUser.dailyWorkloadLimitMinutes || 240,
            preferredEnergyPeak: updatedUser.preferredEnergyPeak || 'morning',
          },
        };
      }
      if (url === '/smart/reschedule' && method === 'POST') {
        let userSettings = {};
        try {
          const token = localStorage.getItem('ticktick_token') || '';
          userSettings = mockDB.getProfile(token) || {};
        } catch (e) {}
        const analysis = analyzeSmartWorkspace(tasks, userSettings);
        const limit = analysis.adaptivePlanner.dailyLimitMinutes || 240;
        const todayIds = new Set(analysis.adaptivePlanner.todayPlan.map((p: any) => p.taskId));
        const now = new Date();
        let dayOffset = 1;
        let bucketMinutes = 0;
        const updatedTasks: any[] = [];

        for (const item of analysis.prioritizedTasks) {
          const isOverdue = new Date(item.deadline) < now;
          if (todayIds.has(item.taskId)) {
            const slotMatch = analysis.adaptivePlanner.todayPlan.find((p: any) => p.taskId === item.taskId);
            const targetDue = isOverdue ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), 18, 0, 0) : new Date(item.deadline);
            const upd = mockDB.updateTask(userId, item.taskId, {
              deadline: targetDue.toISOString(),
              scheduledDate: analysis.adaptivePlanner.date,
              scheduledSlot: slotMatch?.scheduledSlot || '09:00 - 10:30',
            });
            updatedTasks.push(upd);
          } else if (isOverdue || new Date(item.deadline).toDateString() === now.toDateString()) {
            if (bucketMinutes + item.estimatedMinutes > limit) {
              dayOffset++;
              bucketMinutes = 0;
            }
            const nextDate = new Date(now);
            nextDate.setDate(now.getDate() + dayOffset);
            nextDate.setHours(17, 0, 0, 0);
            bucketMinutes += item.estimatedMinutes;
            const upd = mockDB.updateTask(userId, item.taskId, {
              deadline: nextDate.toISOString(),
              scheduledDate: nextDate.toISOString().slice(0, 10),
              scheduledSlot: 'Adaptive Carry-Forward',
              postponeCount: (item.postponeCount || 0) + 1,
            });
            updatedTasks.push(upd);
          }
        }
        return {
          data: {
            rescheduledCount: updatedTasks.length,
            todayDate: analysis.adaptivePlanner.date,
            dailyLimitMinutes: limit,
            updatedTasks,
            message: `Smart Rescheduler balanced ${updatedTasks.length} task(s) cleanly.`,
          },
        };
      }
      if (url.startsWith('/smart/breakdown/') && method === 'POST') {
        const taskId = url.split('/')[3];
        const task = tasks.find((t: any) => t._id === taskId || t.id === taskId);
        if (!task) throw new Error('Task not found');
        const generated = generateTaskBreakdown(task.title, task.description || '', '');
        const merged = [...(task.subtasks || []), ...generated];
        const upd = mockDB.updateTask(userId, taskId, { subtasks: merged });
        return { data: upd };
      }
      if (url.startsWith('/smart/focus/') && method === 'POST') {
        const taskId = url.split('/')[3];
        const task = tasks.find((t: any) => t._id === taskId || t.id === taskId);
        if (!task) throw new Error('Task not found');
        const addMins = Math.max(1, Number(data?.minutes || 25));
        const completeTask = Boolean(data?.completeTask);
        const upd = mockDB.updateTask(userId, taskId, {
          focusMinutesLogged: Number(task.focusMinutesLogged || 0) + addMins,
          status: completeTask ? 'completed' : task.status === 'pending' ? 'in-progress' : task.status,
          completedAt: completeTask ? new Date().toISOString() : task.completedAt,
        });
        return { data: upd };
      }
    }

    throw new Error(`Route not found: ${method} ${url}`);
  } catch (error: any) {
    const msg = error?.message || 'Internal Server Error';
    const isExpectedAuthOrValidation =
      msg.includes('Invalid') ||
      msg.includes('already exists') ||
      msg.includes('Unauthorized') ||
      msg.includes('User not found');

    if (!isExpectedAuthOrValidation) {
      console.warn(`Offline Engine [${method} ${url}]:`, msg);
    }
    throw { response: { status: isExpectedAuthOrValidation ? 401 : 500, data: { message: msg } } };
  }
};

export const syncOfflineQueue = async (): Promise<{ synced: number; remaining: number }> => {
  if (typeof window === 'undefined' || !navigator.onLine) {
    return { synced: 0, remaining: getOfflineQueue().length };
  }
  const queue = getOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  const remaining = [];
  let synced = 0;

  for (const item of queue) {
    try {
      if (item.method === 'POST') await axiosClient.post(item.url, item.data);
      else if (item.method === 'PUT') await axiosClient.put(item.url, item.data);
      else if (item.method === 'DELETE') await axiosClient.delete(item.url);
      synced++;
    } catch (err: any) {
      const isNetworkErr = !err.response || err.code === 'ERR_NETWORK' || err.code === 'ECONNABORTED';
      if (isNetworkErr) {
        remaining.push(item);
      }
    }
  }

  setOfflineQueue(remaining);
  return { synced, remaining: remaining.length };
};

const execute = async (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, data?: any): Promise<{ data: any }> => {
  // Fast offline execution when browser detects offline state
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    if (method !== 'GET') {
      enqueueOfflineAction(method, url, data);
    }
    return await handleMockRequest(method, url, data);
  }

  try {
    let res: { data: any };
    if (method === 'GET') {
      res = await axiosClient.get(url);
    } else if (method === 'POST') {
      res = await axiosClient.post(url, data);
    } else if (method === 'PUT') {
      res = await axiosClient.put(url, data);
    } else {
      res = await axiosClient.delete(url);
    }

    // Mirror registered / logged-in / updated users locally so offline profile & login always work seamlessly
    if (method === 'POST' && (url === '/auth/register' || url === '/auth/login') && res?.data?.user) {
      mockDB.upsertSyncedUser(res.data.user, data?.password);
    }
    if ((url === '/auth/profile' && (method === 'GET' || method === 'PUT')) && res?.data?._id) {
      mockDB.upsertSyncedUser(res.data, method === 'PUT' ? data?.password : undefined);
    }

    return res;
  } catch (error: any) {
    // If backend restarted in volatile memory mode and lost a previously locally registered user, auto-resync seamlessly
    if (
      method === 'POST' &&
      url === '/auth/login' &&
      error?.response?.status === 400 &&
      data?.email &&
      data?.password
    ) {
      const localMatch = mockDB.hasMatchingUser(data.email, data.password);
      if (localMatch) {
        try {
          const reReg = await axiosClient.post('/auth/register', {
            name: localMatch.name || data.email.split('@')[0],
            email: data.email.trim().toLowerCase(),
            password: data.password,
          });
          if (reReg?.data?.token) {
            mockDB.upsertSyncedUser(reReg.data.user, data.password);
            return reReg;
          }
        } catch {
          return { data: mockDB.login(data) };
        }
      }
    }

    const isNetworkError =
      !error.response ||
      error.code === 'ERR_NETWORK' ||
      error.code === 'ECONNREFUSED' ||
      error.code === 'ECONNABORTED' ||
      [502, 503, 504].includes(error.response?.status);

    if (isNetworkError) {
      if (method !== 'GET') {
        enqueueOfflineAction(method, url, data);
      }
      return await handleMockRequest(method, url, data);
    }
    // Propagate backend errors (400, 401, 403, 404, 500)
    throw error;
  }
};

const api = {
  get: (url: string) => execute('GET', url),
  post: (url: string, data?: any) => execute('POST', url, data),
  put: (url: string, data?: any) => execute('PUT', url, data),
  delete: (url: string) => execute('DELETE', url),
  interceptors: {
    request: {
      use: (onFulfilled?: any, onRejected?: any) => axiosClient.interceptors.request.use(onFulfilled, onRejected),
    },
    response: {
      use: (onFulfilled?: any, onRejected?: any) => axiosClient.interceptors.response.use(onFulfilled, onRejected),
    },
  },
};

export default api;
