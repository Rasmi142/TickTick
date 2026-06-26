'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, CheckSquare, Settings, LogOut, Kanban, Calendar, Users, HelpCircle, Shield, Activity, ArrowLeft, Folder, Bell, ListTodo } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';
import { useRouter } from 'next/navigation';
import styles from './Sidebar.module.css';

export const Sidebar = () => {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { unreadCount } = useNotification();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  interface NavItem {
    name: string;
    href: string;
    icon: any;
    badge?: number;
  }

  const mainNavItems: NavItem[] = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Tasks', href: '/tasks', icon: CheckSquare },
    { name: 'Kanban', href: '/board', icon: Kanban },
    { name: 'Calendar', href: '/calendar', icon: Calendar },
    { name: 'Keep Notes', href: '/notes', icon: ListTodo },
    { name: 'Team', href: '/team', icon: Users },
    { name: 'Support', href: '/support', icon: HelpCircle },
  ];

  const adminNavItems: NavItem[] = [
    { name: 'Overview', href: '/admin', icon: LayoutDashboard },
    { name: 'Activity Monitor', href: '/admin/activity', icon: Activity },
    { name: 'All Tasks', href: '/admin/tasks', icon: CheckSquare },
    { name: 'All Categories', href: '/admin/categories', icon: Folder },
    { name: 'System Alerts', href: '/admin/notifications', icon: Bell },
  ];

  const navItems = user?.role === 'admin' ? adminNavItems : mainNavItems;

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logoContainer} style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
        <div className={styles.avatar} style={{ overflow: 'hidden' }}>
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <span style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{user?.name?.charAt(0).toUpperCase() || 'U'}</span>
          )}
        </div>
      </div>
      
      <nav className={styles.nav}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          
          return (
            <Link 
              key={item.name} 
              href={item.href}
              className={`${styles.navItem} ${isActive ? styles.active : ''}`}
              title={item.name}
            >
              <div style={{position: 'relative'}}>
                <Icon size={24} className={styles.icon} strokeWidth={isActive ? 2.5 : 2} />
                {item.badge && item.badge > 0 ? (
                  <span className={styles.badge}>{item.badge > 9 ? '9+' : item.badge}</span>
                ) : null}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className={styles.footer}>
        <button className={styles.logoutBtn} onClick={handleLogout} title="Logout">
          <LogOut size={24} className={styles.icon} />
        </button>
      </div>
    </aside>
  );
};
