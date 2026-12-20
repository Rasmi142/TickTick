'use client';
import React from 'react';
import { useTask } from '@/context/TaskContext';
import { useCategory } from '@/context/CategoryContext';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import styles from './TaskCharts.module.css';

export const TaskCharts = () => {
  const { tasks } = useTask();
  const { categories } = useCategory();

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const pendingTasks = totalTasks - completedTasks;
  const completionRate = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const statsData = [
    { name: 'Completed', value: completedTasks, color: '#4ade80' },
    { name: 'Unfulfilled', value: pendingTasks, color: '#f87171' },
  ];

  // Resolve real Category Name from task.categoryId (populated object OR CategoryContext lookup)
  const categoryStats = tasks.reduce((acc, t) => {
    let catName = 'General';
    if (t.categoryId && typeof t.categoryId === 'object' && t.categoryId.categoryName) {
      catName = t.categoryId.categoryName;
    } else if (t.categoryId) {
      const matched = categories.find(
        (c) => c.id === t.categoryId || c._id === t.categoryId
      );
      if (matched) catName = matched.categoryName;
    }
    acc[catName] = (acc[catName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const sortedCats = Object.entries(categoryStats).sort((a, b) => b[1] - a[1]);
  const topCat1 = sortedCats[0] || ['Work', 0];
  const topCat2 = sortedCats[1] || ['Personal', 0];
  const topCat3 = sortedCats[2] || ['Study', 0];

  const getPercentage = (val: number) => (totalTasks ? Math.round((val / totalTasks) * 100) : 0);

  // Real task activity distribution over the last 4 weeks
  const now = Date.now();
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const activityData = [
    {
      name: '3w ago',
      value: tasks.filter((t) => {
        const ts = new Date(t.deadline).getTime();
        return ts >= now - 3 * weekMs && ts < now - 2 * weekMs;
      }).length,
    },
    {
      name: 'Last Wk',
      value: tasks.filter((t) => {
        const ts = new Date(t.deadline).getTime();
        return ts >= now - weekMs && ts < now;
      }).length,
    },
    {
      name: 'This Wk',
      value: tasks.filter((t) => {
        const ts = new Date(t.deadline).getTime();
        return ts >= now && ts <= now + weekMs;
      }).length,
    },
    {
      name: 'Next Wk',
      value: tasks.filter((t) => {
        const ts = new Date(t.deadline).getTime();
        return ts > now + weekMs && ts <= now + 2 * weekMs;
      }).length,
    },
  ];

  return (
    <div className={styles.chartsContainer}>
      {/* Task Statistics */}
      <div className={styles.chartCard} style={{ background: 'var(--panel-bg)', border: '1px solid var(--border)', boxShadow: '0 8px 30px rgba(0,0,0,0.2)' }}>
        <div className={styles.cardHeader}>
          <h3>Task Statistics</h3>
          <span className="text-muted text-sm">All Time</span>
        </div>
        <div className={styles.gaugeContainer}>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie
                data={totalTasks > 0 ? statsData : [{ name: 'Empty', value: 1, color: 'rgba(255,255,255,0.1)' }]}
                cx="50%"
                cy="100%"
                startAngle={180}
                endAngle={0}
                innerRadius={60}
                outerRadius={80}
                paddingAngle={totalTasks > 0 ? 5 : 0}
                dataKey="value"
                stroke="none"
              >
                {(totalTasks > 0 ? statsData : [{ name: 'Empty', value: 1, color: 'rgba(255,255,255,0.1)' }]).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className={styles.gaugeLabel}>
            <h2>{completionRate}%</h2>
            <p className="text-muted text-sm">Grand Result</p>
          </div>
        </div>
        <div className={styles.statsFooter}>
          <div><span className={styles.dot} style={{ background: '#4ade80' }} /> {completedTasks} Completed</div>
          <div><span className={styles.dot} style={{ background: '#f87171' }} /> {pendingTasks} Unfulfilled</div>
        </div>
      </div>

      {/* Task Type */}
      <div className={styles.chartCard} style={{ background: 'var(--panel-bg)', border: '1px solid var(--border)', boxShadow: '0 8px 30px rgba(0,0,0,0.2)' }}>
        <div className={styles.cardHeader}>
          <h3>Task Type</h3>
          <span className="text-muted text-sm">By Category</span>
        </div>
        <div className={styles.bubbleContainer}>
          <div className={`${styles.bubble} ${styles.bubbleMain}`} style={{ background: '#ffe975', color: '#111' }}>
            <span className={styles.bubbleValue}>{getPercentage(topCat1[1])}%</span>
          </div>
          <div className={`${styles.bubble} ${styles.bubbleSec}`} style={{ background: '#a855f7', color: '#fff' }}>
            <span className={styles.bubbleValue}>{getPercentage(topCat2[1])}%</span>
          </div>
          <div className={`${styles.bubble} ${styles.bubbleTert}`} style={{ background: '#7bb5ff', color: '#111' }}>
            <span className={styles.bubbleValue}>{getPercentage(topCat3[1])}%</span>
          </div>
        </div>
        <div className={styles.statsFooter}>
          <div>{topCat3[1]} {topCat3[0]}</div>
          <div>{topCat1[1]} {topCat1[0]}</div>
          <div>{topCat2[1]} {topCat2[0]}</div>
        </div>
      </div>

      {/* Your Activity */}
      <div className={styles.chartCard} style={{ background: 'var(--panel-bg)', border: '1px solid var(--border)', boxShadow: '0 8px 30px rgba(0,0,0,0.2)' }}>
        <div className={styles.cardHeader}>
          <h3>Your Activity</h3>
          <span className="text-muted text-sm">4-Week Schedule</span>
        </div>
        <div className={styles.barContainer}>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={activityData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#888899', fontSize: 12 }} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ background: '#111', border: 'none', borderRadius: '8px', color: '#fff' }} />
              <Bar dataKey="value" fill="rgba(255,255,255,0.2)" radius={[6, 6, 0, 0]}>
                {activityData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={index === 2 ? '#ffe975' : 'rgba(136,136,153,0.35)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
