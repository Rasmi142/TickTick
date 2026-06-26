'use client';
import React, { useState } from 'react';
import { useTask } from '@/context/TaskContext';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { Select } from '@/components/ui/Select';
import styles from '../tasks/Tasks.module.css';

export default function CalendarPage() {
  const { tasks, loading } = useTask();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');

  if (loading) return <div className={styles.container}><p>Loading Calendar...</p></div>;

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const renderMonthView = () => {
    const blanks = Array(firstDayOfMonth).fill(null);
    const daysArray = Array.from({length: daysInMonth}, (_, i) => i + 1);
    const totalSlots = [...blanks, ...daysArray];

    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '1px', background: 'var(--border-strong)', border: '1px solid var(--border-strong)', borderRadius: '0 0 var(--radius-lg) var(--radius-lg)', overflow: 'hidden' }}>
        {totalSlots.map((day, index) => {
          if (!day) return <div key={`blank-${index}`} style={{ background: 'var(--panel-bg)', minHeight: '120px' }}></div>;
          
          const dateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toDateString();
          const dayTasks = tasks.filter(t => new Date(t.deadline).toDateString() === dateStr);
          
          const isToday = new Date().toDateString() === dateStr;

          return (
            <div key={`day-${day}`} style={{ background: 'var(--panel-bg)', minHeight: '120px', padding: '8px' }}>
              <div style={{ fontWeight: 600, marginBottom: '8px', color: isToday ? '#fff' : 'inherit', background: isToday ? 'var(--card-purple)' : 'transparent', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                {day}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {dayTasks.map((t, i) => {
                  const colors = [
                    { bg: '#fef08a', color: '#111' }, // yellow
                    { bg: '#bfdbfe', color: '#111' }, // blue
                    { bg: '#d8b4fe', color: '#111' }, // purple
                    { bg: '#fbcfe8', color: '#111' }, // pink
                    { bg: '#86efac', color: '#111' }  // green
                  ];
                  const scheme = colors[(t.id ? t.id.charCodeAt(0) : i) % colors.length];

                  return (
                    <div 
                      key={t.id} 
                      onClick={() => window.location.href = `/tasks/${t.id}`}
                      style={{ 
                        background: scheme.bg, 
                        color: scheme.color, 
                        padding: '12px', 
                        borderRadius: '12px', 
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
                        opacity: t.status === 'completed' ? 0.6 : 1
                      }}
                      title={t.title}
                    >
                      <span style={{ fontWeight: 800, fontSize: '0.85rem', lineHeight: 1.2 }}>{t.title}</span>
                      <span style={{ fontSize: '0.75rem', opacity: 0.8, fontWeight: 600 }}>
                        {new Date(t.deadline).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderWeekView = () => {
    // Current week (Sunday to Saturday) containing currentDate
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());

    const weekDays = Array.from({length: 7}, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      return d;
    });

    return (
      <div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', padding: '16px 0', fontWeight: 700, color: 'var(--text-muted)' }}>
          {days.map(d => <div key={d}>{d}</div>)}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '1px', background: 'var(--border-strong)', border: '1px solid var(--border-strong)', borderRadius: '0 0 var(--radius-lg) var(--radius-lg)', overflow: 'hidden' }}>
          {weekDays.map((date, index) => {
            const dateStr = date.toDateString();
            const dayTasks = tasks.filter(t => new Date(t.deadline).toDateString() === dateStr);
            const isToday = new Date().toDateString() === dateStr;

            return (
              <div key={`wday-${index}`} style={{ background: 'var(--panel-bg)', minHeight: '300px', padding: '8px' }}>
                <div style={{ fontWeight: 600, marginBottom: '8px', color: isToday ? '#fff' : 'inherit', background: isToday ? 'var(--card-purple)' : 'transparent', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                  {date.getDate()}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {dayTasks.map((t, i) => {
                    const colors = [
                      { bg: '#fef08a', color: '#111' }, { bg: '#bfdbfe', color: '#111' }, { bg: '#d8b4fe', color: '#111' }, { bg: '#fbcfe8', color: '#111' }, { bg: '#86efac', color: '#111' }
                    ];
                    const scheme = colors[(t.id ? t.id.charCodeAt(0) : i) % colors.length];

                    return (
                      <div 
                        key={t.id} 
                        onClick={() => window.location.href = `/tasks/${t.id}`}
                        style={{ background: scheme.bg, color: scheme.color, padding: '12px', borderRadius: '12px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '4px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', opacity: t.status === 'completed' ? 0.6 : 1 }}
                        title={t.title}
                      >
                        <span style={{ fontWeight: 800, fontSize: '0.85rem', lineHeight: 1.2 }}>{t.title}</span>
                        <span style={{ fontSize: '0.75rem', opacity: 0.8, fontWeight: 600 }}>{new Date(t.deadline).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderDayView = () => {
    const dateStr = currentDate.toDateString();
    const dayTasks = tasks.filter(t => new Date(t.deadline).toDateString() === dateStr)
                          .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

    return (
      <div style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.5rem', marginBottom: '24px', color: 'var(--text-main)' }}>
          {currentDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        </h3>
        
        {dayTasks.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <CalendarIcon size={48} style={{ opacity: 0.2, margin: '0 auto 16px' }} />
            <p>No tasks scheduled for this day.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {dayTasks.map((t, i) => {
              const colors = [
                { bg: '#fef08a', color: '#111' }, { bg: '#bfdbfe', color: '#111' }, { bg: '#d8b4fe', color: '#111' }, { bg: '#fbcfe8', color: '#111' }, { bg: '#86efac', color: '#111' }
              ];
              const scheme = colors[(t.id ? t.id.charCodeAt(0) : i) % colors.length];

              return (
                <div 
                  key={t.id} 
                  onClick={() => window.location.href = `/tasks/${t.id}`}
                  style={{ background: scheme.bg, color: scheme.color, padding: '24px', borderRadius: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', opacity: t.status === 'completed' ? 0.6 : 1 }}
                >
                  <div>
                    <h4 style={{ fontWeight: 800, fontSize: '1.2rem', marginBottom: '8px' }}>{t.title}</h4>
                    <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>{t.description || 'No description'}</p>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '1.2rem', background: 'rgba(0,0,0,0.1)', padding: '8px 16px', borderRadius: '12px' }}>
                    {new Date(t.deadline).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient">Calendar</h1>
          <p className={styles.subtitle}>Track your deadlines across time.</p>
        </div>
      </header>

      <div style={{ background: 'var(--panel-bg)', borderRadius: 'var(--radius-lg)', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
        <div style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-strong)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {view === 'month' ? (
              <div style={{ display: 'flex', gap: '8px' }}>
                <Select 
                  value={currentDate.getMonth().toString()} 
                  onChange={(val) => {
                    const newDate = new Date(currentDate);
                    newDate.setMonth(parseInt(val));
                    setCurrentDate(newDate);
                  }} 
                  options={monthNames.map((m, i) => ({ value: i.toString(), label: m }))} 
                />
                <Select 
                  value={currentDate.getFullYear().toString()} 
                  onChange={(val) => {
                    const newDate = new Date(currentDate);
                    newDate.setFullYear(parseInt(val));
                    setCurrentDate(newDate);
                  }} 
                  options={Array.from({length: 10}, (_, i) => {
                    const y = new Date().getFullYear() - 5 + i;
                    return { value: y.toString(), label: y.toString() };
                  })} 
                />
              </div>
            ) : (
              <>
                <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() - (view === 'week' ? 7 : 1)))} style={{ background: 'transparent', border: '1px solid var(--border-strong)', padding: '8px', borderRadius: '8px', cursor: 'pointer', color: 'var(--text-main)' }}><ChevronLeft /></button>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700, minWidth: '200px', textAlign: 'center' }}>
                  {view === 'day' 
                    ? currentDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                    : `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`}
                </h2>
                <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() + (view === 'week' ? 7 : 1)))} style={{ background: 'transparent', border: '1px solid var(--border-strong)', padding: '8px', borderRadius: '8px', cursor: 'pointer', color: 'var(--text-main)' }}><ChevronRight /></button>
              </>
            )}
          </div>
          <div style={{ display: 'flex', background: 'rgba(0,0,0,0.05)', padding: '4px', borderRadius: '8px' }}>
            {['month', 'week', 'day'].map((v) => (
              <button 
                key={v}
                onClick={() => setView(v as any)}
                style={{
                  background: view === v ? '#111' : 'transparent',
                  color: view === v ? 'var(--card-yellow)' : 'var(--text-muted)',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  textTransform: 'capitalize',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
        
        {view === 'month' && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', padding: '16px 0', fontWeight: 700, color: 'var(--text-muted)' }}>
              {days.map(d => <div key={d}>{d}</div>)}
            </div>
            {renderMonthView()}
          </div>
        )}
        
        {view === 'week' && renderWeekView()}
        {view === 'day' && renderDayView()}
      </div>
    </div>
  );
}
