'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, CheckSquare, Settings, Kanban, Calendar, Users, HelpCircle, Bell, ListTodo, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';
import styles from './Sidebar.module.css';

export const Sidebar = () => {
  const pathname = usePathname();
  const { user } = useAuth();
  const { unreadCount } = useNotification();

  interface NavItem {
    name: string;
    shortName: string;
    href: string;
    icon: any;
    badge?: number;
  }

  const mainNavItems: NavItem[] = [
    { name: 'Dashboard', shortName: 'Home', href: '/', icon: LayoutDashboard },
    { name: 'Smart Hub', shortName: 'Smart', href: '/planner', icon: Sparkles },
    { name: 'Tasks', shortName: 'Tasks', href: '/tasks', icon: CheckSquare },
    { name: 'Kanban', shortName: 'Board', href: '/board', icon: Kanban },
    { name: 'Calendar', shortName: 'Calendar', href: '/calendar', icon: Calendar },
    { name: 'Keep Notes', shortName: 'Notes', href: '/notes', icon: ListTodo },
    { name: 'Team', shortName: 'Team', href: '/team', icon: Users },
    { name: 'Settings', shortName: 'Settings', href: '/settings', icon: Settings },
    { name: 'Support', shortName: 'Support', href: '/support', icon: HelpCircle },
  ];

  const adminNavItems: NavItem[] = [
    { name: 'Overview', shortName: 'Overview', href: '/admin', icon: LayoutDashboard },
    { name: 'System Alerts', shortName: 'Alerts', href: '/admin/notifications', icon: Bell, badge: unreadCount },
    { name: 'Support Inbox', shortName: 'Support', href: '/admin/support', icon: HelpCircle },
    { name: 'Settings', shortName: 'Settings', href: '/settings', icon: Settings },
  ];

  const navItems = user?.role === 'admin' ? adminNavItems : mainNavItems;

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logoContainer}>
        <Link href="/settings" className={styles.avatar} title="Account Settings">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="Avatar" />
          ) : (
            <span style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#111' }}>
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </span>
          )}
        </Link>
      </div>

      <nav className={styles.nav} aria-label="Main Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`${styles.navItem} ${isActive ? styles.active : ''}`}
              title={item.name}
            >
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={22} className={styles.icon} strokeWidth={isActive ? 2.5 : 2} />
                {item.badge && item.badge > 0 ? (
                  <span className={styles.badge}>{item.badge > 9 ? '9+' : item.badge}</span>
                ) : null}
              </div>
              <span className={styles.mobileLabel}>{item.shortName}</span>
            </Link>
          );
        })}
      </nav>

      <div className={styles.footer} />
    </aside>
  );
};
