import { mockDB } from './mockDB';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const getUserId = () => {
  if (typeof window === 'undefined') throw new Error('Not in browser');
  const token = localStorage.getItem('ticktick_token');
  if (!token) throw new Error('Unauthorized');
  return token.replace('mock-token-', '');
};

const handleRequest = async (method: string, fullUrl: string, data?: any) => {
  await delay(200); // Simulate network latency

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

    // Admin
    if (url === '/admin/stats' && method === 'GET') {
      return { data: mockDB.getAdminStats() };
    }
    if (url === '/admin/users' && method === 'GET') {
      const page = params.get('page') ? parseInt(params.get('page')!) : 1;
      const limit = params.get('limit') ? parseInt(params.get('limit')!) : 10;
      const search = params.get('search') || '';
      return { data: mockDB.getAdminUsers(page, limit, search) };
    }
    if (url.startsWith('/admin/users/') && method === 'GET') {
      const id = url.split('/').pop();
      return { data: mockDB.getAdminUserById(id!) };
    }
    if (url === '/admin/tasks' && method === 'GET') {
      return { data: mockDB.getAdminAllTasks() };
    }
    if (url === '/admin/categories' && method === 'GET') {
      return { data: mockDB.getAdminAllCategories() };
    }
    if (url === '/admin/activity' && method === 'GET') {
      const page = params.get('page') ? parseInt(params.get('page')!) : 1;
      const limit = params.get('limit') ? parseInt(params.get('limit')!) : 10;
      const search = params.get('search') || '';
      return { data: mockDB.getAdminAllActivityLogs(page, limit, search) };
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
    if (url.startsWith('/admin/users/') && method === 'PUT') {
      const id = url.split('/')[3];
      return { data: mockDB.toggleUserStatus(id) };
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
    if (url.startsWith('/notifications/') && url.endsWith('/read') && method === 'PUT') {
      const id = url.split('/')[2]; // /notifications/:id/read
      return { data: mockDB.markNotificationAsRead(userId, id) };
    }

    throw new Error(`Route not found: ${method} ${url}`);
  } catch (error: any) {
    console.error(`Mock API Error [${method} ${url}]:`, error);
    throw { response: { data: { message: error.message || 'Internal Server Error' } } };
  }
};

const api = {
  get: (url: string) => handleRequest('GET', url),
  post: (url: string, data?: any) => handleRequest('POST', url, data),
  put: (url: string, data?: any) => handleRequest('PUT', url, data),
  delete: (url: string) => handleRequest('DELETE', url),
  interceptors: {
    request: {
      use: () => {} // Mock interceptor since context uses it
    }
  }
};

export default api;
