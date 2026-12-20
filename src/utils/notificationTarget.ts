import { Notification } from '@/types';

export interface NotificationTarget {
  href: string;
  label: string;
}

/**
 * Resolves the exact in-app route a notification should redirect to when clicked.
 */
export function getNotificationTarget(
  notif: Pick<Notification, 'message' | 'taskId' | 'link'>,
  userRole?: string
): NotificationTarget {
  if (notif.link) {
    return { href: notif.link, label: 'Open' };
  }

  if (notif.taskId) {
    return { href: `/tasks/${notif.taskId}`, label: 'View Task' };
  }

  const msg = (notif.message || '').toLowerCase();

  if (userRole === 'admin') {
    if (msg.includes('support') || msg.includes('ticket') || msg.includes('contact') || msg.includes('message')) {
      return { href: '/admin/support', label: 'Support Inbox' };
    }
    if (msg.includes('broadcast') || msg.includes('alert')) {
      return { href: '/admin/notifications', label: 'System Alerts' };
    }
    return { href: '/admin', label: 'Admin Dashboard' };
  }

  if (msg.includes('smart hub') || msg.includes('planner') || msg.includes('reschedul') || msg.includes('workload') || msg.includes('next best')) {
    return { href: '/planner', label: 'Open Smart Hub' };
  }
  if (msg.includes('focus') || msg.includes('breakdown') || msg.includes('subtask')) {
    return { href: '/planner', label: 'Open Smart Hub' };
  }
  if (msg.includes('team') || msg.includes('invit') || msg.includes('member') || msg.includes('workspace')) {
    return { href: '/team', label: 'Open Team' };
  }
  if (msg.includes('note') || msg.includes('pin lock') || msg.includes('biometric')) {
    return { href: '/notes', label: 'Open Notes' };
  }
  if (msg.includes('reminder') || msg.includes('alarm') || msg.includes('schedule')) {
    return { href: '/reminders', label: 'Open Reminders' };
  }
  if (msg.includes('due') || msg.includes('task') || msg.includes('deadline') || msg.includes('kanban')) {
    return { href: '/tasks', label: 'Open Tasks' };
  }
  if (msg.includes('categor')) {
    return { href: '/categories', label: 'Open Categories' };
  }
  if (msg.includes('support') || msg.includes('ticket') || msg.includes('contact')) {
    return { href: '/support', label: 'Open Support' };
  }
  if (msg.includes('setting') || msg.includes('profile') || msg.includes('password')) {
    return { href: '/settings', label: 'Open Settings' };
  }

  return { href: '/', label: 'Go to Dashboard' };
}
