'use client';
import React from 'react';
import { useTask } from '@/context/TaskContext';
import { useCategory } from '@/context/CategoryContext';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import styles from '../tasks/Tasks.module.css';

const COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#ef4444', '#8b5cf6'];

export default function AnalyticsPage() {
  const { tasks, loading } = useTask();
  const { categories } = useCategory();

  if (loading) return <div className={styles.container}><p>Loading Analytics...</p></div>;

  // 1. Tasks by Category
  const categoryData = categories.map(cat => ({
    name: cat.categoryName,
    value: tasks.filter(t => t.categoryId === cat.id || (typeof t.categoryId === 'object' && (t.categoryId as any)._id === cat.id)).length
  })).filter(d => d.value > 0);

  // 2. Tasks by Priority
  const priorityData = [
    { name: 'High', value: tasks.filter(t => t.priority === 'high').length },
    { name: 'Medium', value: tasks.filter(t => t.priority === 'medium').length },
    { name: 'Low', value: tasks.filter(t => t.priority === 'low').length }
  ].filter(d => d.value > 0);

  // 2.5 Tasks by Status
  const statusData = [
    { name: 'Pending', value: tasks.filter(t => t.status === 'pending').length },
    { name: 'In Progress', value: tasks.filter(t => t.status === 'in-progress').length },
    { name: 'Completed', value: tasks.filter(t => t.status === 'completed').length }
  ].filter(d => d.value > 0);

  // 3. Completion Rate
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const completionRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  const completionData = [
    { name: 'Completed', value: completedTasks },
    { name: 'Pending', value: totalTasks - completedTasks }
  ];

  // 4. Weekly Productivity (Mock last 7 days)
  const last7Days = Array.from({length: 7}, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const weeklyData = last7Days.map(date => {
    const dateStr = date.toDateString();
    const created = tasks.filter(t => new Date(t.createdAt).toDateString() === dateStr).length;
    // For mock purposes, using updated time for completed
    const completed = tasks.filter(t => t.status === 'completed' && new Date(t.updatedAt || t.createdAt).toDateString() === dateStr).length;
    return {
      name: date.toLocaleDateString([], { weekday: 'short' }),
      Created: created,
      Completed: completed
    };
  });

  return (
    <div className={`${styles.container} scroll-area animate-fade-in`}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient" style={{ fontSize: '2.5rem' }}>Analytics Overview</h1>
          <p className={styles.subtitle}>Deep insights into your productivity patterns.</p>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '24px', paddingBottom: '40px' }}>
        
        {/* Completion Rate KPI - Colorful Variant */}
        <div style={{ background: 'linear-gradient(135deg, var(--card-purple) 0%, var(--card-pink) 100%)', padding: '32px', borderRadius: 'var(--radius-lg)', gridColumn: '1 / -1', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#111', boxShadow: '0 10px 30px rgba(195, 148, 255, 0.3)' }}>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 600, opacity: 0.9, marginBottom: '8px' }}>Overall Completion Rate</h2>
            <p style={{ fontSize: '4rem', fontWeight: 900, letterSpacing: '-2px' }}>{completionRate}%</p>
            <p style={{ fontSize: '1rem', fontWeight: 500, opacity: 0.8 }}>Out of {totalTasks} total tasks</p>
          </div>
          <div style={{ width: '250px', height: '120px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={completionData} innerRadius={40} outerRadius={60} dataKey="value" startAngle={180} endAngle={0} stroke="none">
                  <Cell fill="#111" />
                  <Cell fill="rgba(255,255,255,0.4)" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tasks by Category */}
        <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)', borderTop: '4px solid var(--card-yellow)' }}>
          <h3 style={{ marginBottom: '24px', fontWeight: 700, fontSize: '1.4rem' }}>Category Distribution</h3>
          <div style={{ height: '280px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" innerRadius={70} outerRadius={90} paddingAngle={5} dataKey="value" stroke="none">
                  {categoryData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{background: '#111', border: 'none', borderRadius: '8px'}} />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tasks by Priority */}
        <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)', borderTop: '4px solid var(--card-blue)' }}>
          <h3 style={{ marginBottom: '24px', fontWeight: 700, fontSize: '1.4rem' }}>Priority Levels</h3>
          <div style={{ height: '280px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#888899', fontSize: 14}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#888899'}} />
                <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{background: '#111', border: 'none', borderRadius: '8px'}} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.name === 'High' ? '#ff8ab4' : entry.name === 'Medium' ? '#ffe975' : '#7bf8a5'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tasks by Status */}
        <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)', borderTop: '4px solid var(--card-pink)' }}>
          <h3 style={{ marginBottom: '24px', fontWeight: 700, fontSize: '1.4rem' }}>Task Status</h3>
          <div style={{ height: '280px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} layout="vertical" margin={{ top: 0, right: 20, left: 10, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#888899', fontSize: 14}} />
                <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{background: '#111', border: 'none', borderRadius: '8px'}} />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={30}>
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.name === 'Completed' ? '#86efac' : entry.name === 'In Progress' ? '#93c5fd' : '#fca5a5'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly Productivity */}
        <div style={{ background: 'var(--panel-bg)', padding: '32px', borderRadius: 'var(--radius-lg)', gridColumn: '1 / -1', borderTop: '4px solid var(--card-green)' }}>
          <h3 style={{ marginBottom: '24px', fontWeight: 700, fontSize: '1.4rem' }}>Productivity Trend (Last 7 Days)</h3>
          <div style={{ height: '350px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyData} margin={{ top: 20, right: 20, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#888899', fontSize: 14}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#888899'}} />
                <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{background: '#111', border: 'none', borderRadius: '8px'}} />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                <Line type="monotone" dataKey="Created" stroke="var(--card-blue)" strokeWidth={4} dot={{ r: 6, fill: 'var(--card-blue)', strokeWidth: 0 }} activeDot={{ r: 8 }} />
                <Line type="monotone" dataKey="Completed" stroke="var(--card-green)" strokeWidth={4} dot={{ r: 6, fill: 'var(--card-green)', strokeWidth: 0 }} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}
