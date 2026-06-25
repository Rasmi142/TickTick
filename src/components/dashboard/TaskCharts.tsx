'use client';
import React from 'react';
import { useTask } from '@/context/TaskContext';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import styles from './TaskCharts.module.css';

export const TaskCharts = () => {
  const { tasks } = useTask();

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const pendingTasks = totalTasks - completedTasks;
  const completionRate = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  // Data for Task Statistics (Donut)
  const statsData = [
    { name: 'Completed', value: completedTasks, color: '#4ade80' },
    { name: 'Unfulfilled', value: pendingTasks, color: '#f87171' }
  ];

  // Dynamic Data for Task Type
  const categoryStats = tasks.reduce((acc, t) => {
    const catName = t.categoryId ? (t.categoryId.toString().slice(0, 8)) : 'Other'; // Mocking cat name if not populated
    acc[catName] = (acc[catName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const sortedCats = Object.entries(categoryStats).sort((a, b) => b[1] - a[1]);
  const topCat1 = sortedCats[0] || ['Design', 0];
  const topCat2 = sortedCats[1] || ['Business', 0];
  const topCat3 = sortedCats[2] || ['Learning', 0];

  const getPercentage = (val: number) => totalTasks ? Math.round((val / totalTasks) * 100) : 0;

  // Mock Data for Your Activity (Bar chart over 4 weeks)
  const activityData = [
    { name: '1w', value: 12 },
    { name: '2w', value: 19 },
    { name: '3w', value: totalTasks }, // Current week highlighted
    { name: '4w', value: 25 },
  ];

  return (
    <div className={styles.chartsContainer}>
      {/* Task Statistics */}
      <div className={`${styles.chartCard}`} style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-light)', boxShadow: '0 8px 30px rgba(0,0,0,0.2)' }}>
        <div className={styles.cardHeader}>
          <h3>Task Statistics</h3>
          <span className="text-muted text-sm">All Time </span>
        </div>
        <div className={styles.gaugeContainer}>
           <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie
                data={statsData}
                cx="50%"
                cy="100%"
                startAngle={180}
                endAngle={0}
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
                stroke="none"
              >
                {statsData.map((entry, index) => (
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
           <div><span className={styles.dot} style={{background: '#4ade80'}}></span> {completedTasks} Completed</div>
           <div><span className={styles.dot} style={{background: '#f87171'}}></span> {pendingTasks} Unfulfilled</div>
        </div>
      </div>

      {/* Task Type */}
      <div className={`${styles.chartCard}`} style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-light)', boxShadow: '0 8px 30px rgba(0,0,0,0.2)' }}>
        <div className={styles.cardHeader}>
          <h3>Task Type</h3>
          <span className="text-muted text-sm">All Time</span>
        </div>
        <div className={styles.bubbleContainer}>
           {/* Dynamic Bubble Chart UI */}
           <div className={`${styles.bubble} ${styles.bubbleMain}`} style={{background: '#ffe975', color: '#111'}}>
              <span className={styles.bubbleValue}>{getPercentage(topCat1[1])}%</span>
           </div>
           <div className={`${styles.bubble} ${styles.bubbleSec}`} style={{background: '#a855f7', color: '#fff'}}>
              <span className={styles.bubbleValue}>{getPercentage(topCat2[1])}%</span>
           </div>
           <div className={`${styles.bubble} ${styles.bubbleTert}`} style={{background: '#7bb5ff', color: '#111'}}>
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
      <div className={`${styles.chartCard}`} style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-light)', boxShadow: '0 8px 30px rgba(0,0,0,0.2)' }}>
        <div className={styles.cardHeader}>
          <h3>Your Activity</h3>
          <span className="text-muted text-sm">01.04.23 - 01.05.23</span>
        </div>
        <div className={styles.barContainer}>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={activityData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#888899', fontSize: 12}} />
              <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{background: '#111', border: 'none', borderRadius: '8px'}} />
              <Bar dataKey="value" fill="rgba(255,255,255,0.2)" radius={[4, 4, 0, 0]}>
                {activityData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={index === 2 ? '#c394ff' : 'rgba(255,255,255,0.2)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
