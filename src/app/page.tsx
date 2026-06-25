'use client';
import React from 'react';
import Link from 'next/link';
import { TimelineWidget } from '@/components/dashboard/TimelineWidget';
import { UrgentTasks } from '@/components/dashboard/UrgentTasks';
import { TaskCharts } from '@/components/dashboard/TaskCharts';
import styles from './Dashboard.module.css';
import { PieChart, Activity } from 'lucide-react';

import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const { user } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (user?.role === 'admin') {
      router.push('/admin');
    }
  }, [user, router]);

  if (user?.role === 'admin') return null;

  return (
    <div className={`${styles.container} scroll-area animate-fade-in`}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2>Dashboard Overview</h2>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Link href="/analytics" className="pill-button">
            <PieChart size={16} /> Analytics
          </Link>
          <Link href="/activity" className="pill-button">
            <Activity size={16} /> Activity Logs
          </Link>
        </div>
      </div>
      <div className={styles.topSection}>
        <TimelineWidget />
        <UrgentTasks />
      </div>
      <div className={styles.bottomSection}>
        <TaskCharts />
      </div>
    </div>
  );
}
