import { User, Task, Category, Team, TeamMember, Notification, Note } from '@/types';

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substring(2, 9);

// Helper to get/set local storage
const getStorage = <T>(key: string, defaultVal: T): T => {
  if (typeof window === 'undefined') return defaultVal;
  const item = localStorage.getItem(`ticktick_mock_${key}`);
  if (item) {
    try {
      return JSON.parse(item);
    } catch (e) {
      return defaultVal;
    }
  }
  return defaultVal;
};

const setStorage = <T>(key: string, value: T) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(`ticktick_mock_${key}`, JSON.stringify(value));
  }
};

class MockDB {
  get users(): User[] { return getStorage('users', []); }
  set users(val: User[]) { setStorage('users', val); }

  get tasks(): Task[] { return getStorage('tasks', []); }
  set tasks(val: Task[]) { setStorage('tasks', val); }

  get categories(): Category[] { return getStorage('categories', []); }
  set categories(val: Category[]) { setStorage('categories', val); }

  get notifications(): Notification[] { return getStorage('notifications', []); }
  set notifications(val: Notification[]) { setStorage('notifications', val); }

  get teams(): Team[] { return getStorage('teams', []); }
  set teams(val: Team[]) { setStorage('teams', val); }

  get notes(): Note[] { return getStorage('notes', []); }
  set notes(val: Note[]) { setStorage('notes', val); }

  // Teams
  createTeam(ownerId: string, name: string) {
    const newTeam = {
      _id: generateId(),
      id: generateId(),
      name,
      ownerId,
      members: [{ userId: ownerId, role: 'owner' }]
    };
    this.teams = [...this.teams, newTeam];
    this.users = this.users.map(u => u._id === ownerId ? { ...u, teamId: newTeam._id } : u);
    return newTeam;
  }

  getTeam(id: string) {
    return this.teams.find(t => t._id === id);
  }

  updateTeam(id: string, updates: any) {
    let updated: any = null;
    this.teams = this.teams.map(t => {
      if (t._id === id) {
        updated = { ...t, ...updates };
        return updated;
      }
      return t;
    });
    return updated;
  }

  getMyTeamMembers(userId: string): any[] {
    const user = this.users.find(u => u._id === userId);
    if (!user) return [];
    
    if (!user.teamId) {
      this.createTeam(userId, `${user.name}'s Team`);
      return this.getMyTeamMembers(userId);
    }
    
    const team = this.teams.find(t => t._id === user.teamId);
    if (!team) return [];

    return team.members.map((member: any) => {
      const u = this.users.find((u: any) => u._id === member.userId);
      if (!u) return null;
      return {
        id: u._id,
        name: u.name,
        email: u.email,
        role: member.role,
        status: member.status || 'Accepted',
        avatar: u.avatarUrl || u.name.charAt(0).toUpperCase(),
        joinedAt: new Date().toLocaleDateString()
      };
    }).filter(Boolean);
  }

  inviteTeamMember(userId: string, email: string, role: string) {
    const user = this.users.find(u => u._id === userId);
    if (!user || !user.teamId) throw new Error("No team found");
    const team = this.teams.find(t => t._id === user.teamId);
    if (!team) throw new Error("Team not found");

    let invitee = this.users.find(u => u.email === email);
    if (!invitee) {
      invitee = this.register({ name: email.split('@')[0], email, password: 'password123', role: 'user' });
    }

    if (!team.members.find((m: any) => m.userId === invitee?._id)) {
      team.members.push({ userId: invitee!._id!, role, status: 'Pending' });
      invitee!.teamId = team._id;
      this.users = [...this.users.filter(u => u._id !== invitee?._id), invitee!];
      
      const updatedTeam = { ...team };
      this.teams = this.teams.map(t => t._id === team._id ? updatedTeam : t);
    }
    return this.getMyTeamMembers(userId);
  }

  updateTeamMember(userId: string, memberId: string, role: string) {
    const user = this.users.find(u => u._id === userId);
    if (!user || !user.teamId) throw new Error("No team found");
    const team = this.teams.find(t => t._id === user.teamId);
    if (!team) throw new Error("Team not found");

    const member = team.members.find((m: any) => m.userId === memberId);
    if (member) member.role = role;
    
    const updatedTeam = { ...team };
    this.teams = this.teams.map(t => t._id === team._id ? updatedTeam : t);
    
    return this.getMyTeamMembers(userId);
  }

  removeTeamMember(userId: string, memberId: string) {
    const user = this.users.find(u => u._id === userId);
    if (!user || !user.teamId) throw new Error("No team found");
    const team = this.teams.find(t => t._id === user.teamId);
    if (!team) throw new Error("Team not found");

    team.members = team.members.filter((m: any) => m.userId !== memberId);
    const memberUser = this.users.find(u => u._id === memberId);
    if (memberUser) {
      memberUser.teamId = undefined;
      this.users = [...this.users.filter(u => u._id !== memberId), memberUser];
    }
    
    const updatedTeam = { ...team };
    this.teams = this.teams.map(t => t._id === team._id ? updatedTeam : t);
    
    return this.getMyTeamMembers(userId);
  }

  // Auth
  register(data: any) {
    const existing = this.users.find(u => u.email === data.email);
    if (existing) throw new Error('User already exists');
    
    const newUser: any = {
      _id: generateId(), // Backend used _id, Context maps it to id
      name: data.name,
      email: data.email,
      password: data.password, // Stored plain text for mock
      role: data.role || 'user',
    };
    this.users = [...this.users, newUser];
    
    // Auto-seed mock data for newly registered users so pages aren't empty
    this.seedDataForUser(newUser._id);

    return newUser;
  }

  login(data: any) {
    const user = this.users.find(u => u.email === data.email && u.password === data.password);
    if (!user) throw new Error('Invalid credentials');
    
    // Create a mock token
    const token = `mock-token-${user._id}`;
    return { token, user };
  }

  getProfile(token: string) {
    const userId = token.replace('mock-token-', '');
    const user = this.users.find(u => u._id === userId);
    if (!user) throw new Error('User not found');
    return user;
  }

  updateProfile(token: string, updates: any) {
    const userId = token.replace('mock-token-', '');
    let updatedUser: any = null;
    this.users = this.users.map(u => {
      if (u._id === userId) {
        updatedUser = { ...u, ...updates };
        return updatedUser;
      }
      return u;
    });
    if (!updatedUser) throw new Error('User not found');
    return updatedUser;
  }

  // Categories
  getCategories(userId: string) {
    return this.categories.filter(c => c.userId === userId);
  }

  addCategory(userId: string, data: any) {
    const newCategory: any = {
      _id: generateId(),
      categoryName: data.categoryName,
      userId,
    };
    this.categories = [...this.categories, newCategory];
    return newCategory;
  }

  updateCategory(userId: string, id: string, data: any) {
    let updated: any = null;
    this.categories = this.categories.map(c => {
      if (c._id === id && c.userId === userId) {
        updated = { ...c, categoryName: data.categoryName };
        return updated;
      }
      return c;
    });
    if (!updated) throw new Error('Category not found');
    return updated;
  }

  deleteCategory(userId: string, id: string) {
    this.categories = this.categories.filter(c => !(c._id === id && c.userId === userId));
  }

  // Notes
  getNotes(userId: string) {
    return this.notes.filter(n => n.userId === userId);
  }

  getNoteById(userId: string, id: string) {
    const note = this.notes.find(n => n._id === id && n.userId === userId);
    if (!note) throw new Error('Note not found');
    return note;
  }

  addNote(userId: string, data: any) {
    const newNote = {
      _id: generateId(),
      ...data,
      userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.notes = [newNote, ...this.notes];
    this.logActivity(userId, 'Note Created', `Created note: ${data.title}`);
    return newNote;
  }

  updateNote(userId: string, id: string, data: any) {
    let updated: any = null;
    this.notes = this.notes.map(n => {
      if (n._id === id && n.userId === userId) {
        updated = { ...n, ...data, updatedAt: new Date().toISOString() };
        return updated;
      }
      return n;
    });
    if (!updated) throw new Error('Note not found');
    this.logActivity(userId, 'Note Updated', `Updated note: ${updated.title}`);
    return updated;
  }

  deleteNote(userId: string, id: string) {
    const note = this.notes.find(n => n._id === id && n.userId === userId);
    if (note) {
      this.notes = this.notes.filter(n => n._id !== id);
      this.logActivity(userId, 'Note Deleted', `Deleted note: ${note.title}`);
    }
  }

  get activityLogs(): any[] { return getStorage('activityLogs', []); }
  set activityLogs(val: any[]) { setStorage('activityLogs', val); }

  logActivity(userId: string, action: string, details: string) {
    const newLog = {
      _id: generateId(),
      userId,
      action,
      details,
      createdAt: new Date().toISOString()
    };
    this.activityLogs = [newLog, ...this.activityLogs];
  }

  getActivityLogs(userId: string) {
    return this.activityLogs.filter(log => log.userId === userId);
  }

  getTasks(userId: string) {
    // If user has absolutely no categories, they are probably an unseeded old account
    const userCats = this.categories.filter(c => c.userId === userId);
    if (userCats.length === 0) {
      this.seedDataForUser(userId);
    }
    return this.tasks.filter(t => t.userId === userId);
  }

  // --- Overriding task methods to log activity ---
  addTask(userId: string, data: any) {
    const newTask: any = {
      _id: generateId(),
      ...data,
      userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.tasks = [...this.tasks, newTask];
    this.logActivity(userId, 'Task Created', `Created task: ${data.title}`);
    return newTask;
  }

  updateTask(userId: string, id: string, updates: any) {
    let updated: any = null;
    this.tasks = this.tasks.map(t => {
      if (t._id === id && t.userId === userId) {
        updated = { ...t, ...updates, updatedAt: new Date().toISOString() };
        return updated;
      }
      return t;
    });
    if (!updated) throw new Error('Task not found');
    this.logActivity(userId, 'Task Updated', `Updated task: ${updated.title}`);
    return updated;
  }

  deleteTask(userId: string, id: string) {
    const task = this.tasks.find(t => t._id === id && t.userId === userId);
    if (task) {
      this.tasks = this.tasks.filter(t => t._id !== id);
      this.logActivity(userId, 'Task Deleted', `Deleted task: ${task.title}`);
    }
  }

  // Notifications
  getNotifications(userId: string) {
    this.generateAutomaticNotifications(userId);
    return this.notifications.filter(n => n.userId === userId);
  }

  generateAutomaticNotifications(userId: string) {
    const userTasks = this.getTasks(userId);
    const existingNotifs = this.notifications.filter(n => n.userId === userId);
    let newNotifs: any[] = [];

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    for (const task of userTasks) {
      if (task.status === 'completed' || !task.deadline) continue;

      const taskDate = new Date(task.deadline);
      const taskDay = new Date(taskDate.getFullYear(), taskDate.getMonth(), taskDate.getDate()).getTime();

      let message = '';
      if (taskDay < today) {
        message = `Task "${task.title}" is overdue.`;
      } else if (taskDay === today) {
        message = `Task "${task.title}" is due today.`;
      }

      if (message) {
        // Check if this specific message already exists for this task
        const exists = existingNotifs.some(n => n.taskId === task._id && n.message === message);
        if (!exists) {
          newNotifs.push({
            _id: generateId(),
            userId,
            taskId: task._id,
            message,
            isRead: false,
            createdAt: new Date().toISOString()
          });
        }
      }
    }

    if (newNotifs.length > 0) {
      this.notifications = [...this.notifications, ...newNotifs];
    }
  }

  markNotificationAsRead(userId: string, id: string) {
    let updated: any = null;
    this.notifications = this.notifications.map(n => {
      if (n._id === id && n.userId === userId) {
        updated = { ...n, isRead: true };
        return updated;
      }
      return n;
    });
    return updated || {};
  }

  // Admin
  getAdminStats() {
    return {
      totalUsers: this.users.length,
      totalTasks: this.tasks.length,
      totalCategories: this.categories.length,
      totalNotifications: this.notifications.length
    };
  }

  getAdminUsers(page = 1, limit = 10, search = '') {
    let usersList = this.users.map(u => ({ ...u, password: undefined }));
    if (search) {
      usersList = usersList.filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()));
    }
    const total = usersList.length;
    const start = (page - 1) * limit;
    const paginated = usersList.slice(start, start + limit);
    return { data: paginated, total, page, limit };
  }

  getAdminUserById(id: string) {
    const user = this.users.find(u => u._id === id);
    if (!user) throw new Error('User not found');
    const userTasks = this.tasks.filter(t => t.userId === id);
    const userActivity = this.activityLogs.filter(l => l.userId === id);
    return { ...user, password: undefined, tasks: userTasks, activity: userActivity };
  }

  getAdminAllTasks() {
    return this.tasks;
  }

  getAdminAllCategories() {
    return this.categories;
  }

  getAdminAllNotifications() {
    return this.notifications;
  }

  getAdminAllActivityLogs(page = 1, limit = 10, search = '') {
    let logs = this.activityLogs.map(log => {
      const user = this.users.find(u => u._id === log.userId);
      return { ...log, userName: user?.name || 'Unknown User' };
    });
    
    if (search) {
      logs = logs.filter(l => l.action.toLowerCase().includes(search.toLowerCase()) || l.details.toLowerCase().includes(search.toLowerCase()));
    }
    
    const total = logs.length;
    const start = (page - 1) * limit;
    const paginated = logs.slice(start, start + limit);
    return { data: paginated, total, page, limit };
  }

  bulkDeleteUsers(userIds: string[]) {
    this.users = this.users.filter(u => !userIds.includes(u._id!));
    this.tasks = this.tasks.filter(t => !userIds.includes(t.userId));
    this.categories = this.categories.filter(c => !userIds.includes(c.userId!));
    this.notifications = this.notifications.filter(n => !userIds.includes(n.userId));
    this.activityLogs = this.activityLogs.filter(l => !userIds.includes(l.userId));
    return { success: true };
  }

  bulkToggleUserStatus(userIds: string[], isActive: boolean) {
    this.users = this.users.map(u => userIds.includes(u._id!) ? { ...u, isActive } : u);
    return { success: true };
  }

  adminSendNotification(data: any) {
    if (data.userId === 'all') {
      const newNotifs = this.users.map(u => {
        const notifId = generateId();
        return {
          id: notifId,
          _id: notifId,
          userId: u._id || '',
          taskId: data.taskId || null,
          message: data.message,
          isRead: false,
          createdAt: new Date().toISOString()
        };
      });
      this.notifications = [...this.notifications, ...newNotifs];
      return newNotifs;
    } else {
      const notifId = generateId();
      const newNotif: any = {
        id: notifId,
        _id: notifId,
        userId: data.userId,
        taskId: data.taskId || null,
        message: data.message,
        isRead: false,
        createdAt: new Date().toISOString()
      };
      this.notifications = [...this.notifications, newNotif];
      return newNotif;
    }
  }

  adminDeleteNotification(id: string) {
    this.notifications = this.notifications.filter(n => n._id !== id);
  }

  toggleUserStatus(id: string) {
    let updated: any = null;
    this.users = this.users.map(u => {
      if (u._id === id) {
        const currentActive = u.isActive !== undefined ? u.isActive : true;
        updated = { ...u, isActive: !currentActive };
        return updated;
      }
      return u;
    });
    if (!updated) throw new Error('User not found');
    return updated;
  }

  deleteUser(id: string) {
    this.users = this.users.filter(u => u._id !== id);
    this.tasks = this.tasks.filter(t => t.userId !== id);
    this.categories = this.categories.filter(c => c.userId !== id);
    this.notifications = this.notifications.filter(n => n.userId !== id);
    this.activityLogs = this.activityLogs.filter(l => l.userId !== id);
  }

  seedDataForUser(userId: string) {
    // Categories
    const workCat = this.addCategory(userId, { categoryName: 'Work' });
    const personalCat = this.addCategory(userId, { categoryName: 'Personal' });
    const studyCat = this.addCategory(userId, { categoryName: 'Study' });

    // Dates
    const now = new Date();
    const dates = Array.from({length: 15}, (_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() + (i - 7)); // -7 to +7 days
      return d.toISOString();
    });

    // Extensive Mock Tasks
    this.addTask(userId, { title: 'Calling Customer', description: 'Follow up on leads', categoryId: workCat._id, priority: 'high', status: 'pending', deadline: dates[7] }); // Today
    this.addTask(userId, { title: 'Design Review', description: 'Review new UI screens', categoryId: workCat._id, priority: 'medium', status: 'in-progress', deadline: dates[7] }); // Today
    this.addTask(userId, { title: 'Design Meet', description: 'Sync with the design team', categoryId: workCat._id, priority: 'high', status: 'pending', deadline: dates[8] }); // Tomorrow
    this.addTask(userId, { title: 'Sprint Review', description: 'Agile ceremonies', categoryId: workCat._id, priority: 'low', status: 'completed', deadline: dates[6] }); // Yesterday
    this.addTask(userId, { title: 'Business Dinner', description: 'Dinner with stakeholders', categoryId: personalCat._id, priority: 'medium', status: 'pending', deadline: dates[9] });
    this.addTask(userId, { title: 'Study React Patterns', description: 'Read up on context and hooks', categoryId: studyCat._id, priority: 'medium', status: 'completed', deadline: dates[4] });
    this.addTask(userId, { title: 'Schedule Meeting with Advisor', description: 'Discuss final presentation', categoryId: workCat._id, priority: 'high', status: 'pending', deadline: dates[12] });
    this.addTask(userId, { title: 'Fix CSS Bug', description: 'Sidebar looks weird on mobile', categoryId: workCat._id, priority: 'high', status: 'pending', deadline: dates[5] }); 
    this.addTask(userId, { title: 'Grocery Shopping', description: 'Buy essentials', categoryId: personalCat._id, priority: 'low', status: 'pending', deadline: dates[10] });
    this.addTask(userId, { title: 'Project Presentation', description: 'Present to the board', categoryId: workCat._id, priority: 'high', status: 'in-progress', deadline: dates[14] });
    this.addTask(userId, { title: 'Gym Workout', description: 'Leg day', categoryId: personalCat._id, priority: 'low', status: 'completed', deadline: dates[3] });
    this.addTask(userId, { title: 'Read Documentation', description: 'Next.js 14 features', categoryId: studyCat._id, priority: 'medium', status: 'pending', deadline: dates[8] });
  }

  initializeMockData() {
    const adminExists = this.users.find(u => u.email === 'admin@ticktick.com');
    if (!adminExists) {
      console.log('Initializing Admin User...');
      this.register({ name: 'Admin User', email: 'admin@ticktick.com', password: 'password123', role: 'admin' });
    }

    const demoExists = this.users.find(u => u.email === 'demo@ticktick.com');
    if (!demoExists) {
      this.register({ name: 'Demo User', email: 'demo@ticktick.com', password: 'password123', role: 'user' });
    }
  }
}

export const mockDB = new MockDB();
mockDB.initializeMockData();
