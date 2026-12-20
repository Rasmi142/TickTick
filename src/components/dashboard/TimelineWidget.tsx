'use client';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useTask } from '@/context/TaskContext';
import styles from './TimelineWidget.module.css';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronUp,
  Search,
  X,
  Settings,
  Image as ImageIcon,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';

// Exact uniform row height (104px per hour -> 24 * 104 = 2496px total track)
const HOUR_HEIGHT = 104;

export const TimelineWidget = () => {
  const { tasks } = useTask();
  const [view, setView] = useState<'Card' | 'Block' | 'Table'>('Card');
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<number>(() => new Date().getDate());
  const [dayWindowStart, setDayWindowStart] = useState<number>(() => {
    const today = new Date().getDate();
    return Math.max(1, today - 1);
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [timelineColor, setTimelineColor] = useState('');
  const [nowTime, setNowTime] = useState(() => new Date());

  const [bgConfig, setBgConfig] = useState({
    image: '',
    brightness: 100,
    position: 'center',
    zoom: 100,
  });
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'image' | 'theme'>('theme');

  const scroll24hRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedColor = localStorage.getItem('timelineColor');
    const savedConfig = localStorage.getItem('timelineBgConfig');
    if (savedColor) setTimelineColor(savedColor);
    if (savedConfig) {
      try {
        setBgConfig(JSON.parse(savedConfig));
      } catch {}
    }
    const interval = setInterval(() => setNowTime(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  const totalDaysInMonth = useMemo(() => {
    return new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  }, [currentDate]);

  // Center date window on tasks in the month if today's window has none
  useEffect(() => {
    if (tasks.length === 0) return;
    const monthTasks = tasks.filter((t) => {
      const d = new Date(t.deadline);
      return d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
    });
    if (monthTasks.length > 0) {
      const hasTaskInWindow = monthTasks.some((t) => {
        const day = new Date(t.deadline).getDate();
        return day >= dayWindowStart && day <= dayWindowStart + 4;
      });
      if (!hasTaskInWindow) {
        const firstDay = Math.min(...monthTasks.map((t) => new Date(t.deadline).getDate()));
        setDayWindowStart(Math.max(1, firstDay));
        setSelectedDay(firstDay);
      }
    }
  }, [tasks, currentDate]);

  const visibleDays = useMemo(() => {
    const clampedStart = Math.max(1, Math.min(dayWindowStart, Math.max(1, totalDaysInMonth - 4)));
    return Array.from({ length: 5 }, (_, i) => {
      const dayNum = Math.min(totalDaysInMonth, clampedStart + i);
      const dateObj = new Date(currentDate.getFullYear(), currentDate.getMonth(), dayNum);
      return {
        dayNum,
        weekday: dateObj.toLocaleDateString('en-US', { weekday: 'short' }),
        isToday:
          dayNum === nowTime.getDate() &&
          currentDate.getMonth() === nowTime.getMonth() &&
          currentDate.getFullYear() === nowTime.getFullYear(),
      };
    });
  }, [dayWindowStart, totalDaysInMonth, currentDate, nowTime]);

  const hours = useMemo(() => Array.from({ length: 24 }, (_, h) => h), []);

  const scrollToHour = (targetHour: number, behavior: ScrollBehavior = 'smooth') => {
    if (!scroll24hRef.current) return;
    scroll24hRef.current.scrollTo({ top: Math.max(0, targetHour) * HOUR_HEIGHT, behavior });
  };

  // Auto-scroll to earliest scheduled task hour (e.g. 09:00) so cards are visible immediately
  useEffect(() => {
    if (view === 'Card') {
      const monthTasks = tasks.filter((t) => {
        const d = new Date(t.deadline);
        return d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
      });
      const targetHour =
        monthTasks.length > 0
          ? Math.max(0, Math.min(...monthTasks.map((t) => new Date(t.deadline).getHours())))
          : 9;
      const timer = setTimeout(() => scrollToHour(targetHour, 'auto'), 80);
      return () => clearTimeout(timer);
    }
  }, [view, currentDate, tasks.length]);

  const scrollHoursUp = () => {
    scroll24hRef.current?.scrollBy({ top: -(HOUR_HEIGHT * 3), behavior: 'smooth' });
  };

  const scrollHoursDown = () => {
    scroll24hRef.current?.scrollBy({ top: HOUR_HEIGHT * 3, behavior: 'smooth' });
  };

  const prevDays = () => {
    if (dayWindowStart <= 1) {
      const prevMonthDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
      const prevDaysCount = new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth() + 1, 0).getDate();
      setCurrentDate(prevMonthDate);
      setDayWindowStart(Math.max(1, prevDaysCount - 4));
    } else {
      setDayWindowStart(Math.max(1, dayWindowStart - 2));
    }
  };

  const nextDays = () => {
    if (dayWindowStart + 4 >= totalDaysInMonth) {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
      setDayWindowStart(1);
    } else {
      setDayWindowStart(Math.min(Math.max(1, totalDaysInMonth - 4), dayWindowStart + 2));
    }
  };

  const jumpToNow = () => {
    const today = new Date();
    setCurrentDate(today);
    setDayWindowStart(Math.max(1, today.getDate() - 1));
    setSelectedDay(today.getDate());
    scrollToHour(Math.max(0, today.getHours() - 1), 'smooth');
  };

  const saveBgConfig = (newConfig: any) => {
    setBgConfig(newConfig);
    localStorage.setItem('timelineBgConfig', JSON.stringify(newConfig));
  };

  const handleMonthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      const [year, month] = e.target.value.split('-');
      setCurrentDate(new Date(parseInt(year), parseInt(month) - 1, 1));
      setDayWindowStart(1);
      setSelectedDay(1);
    }
  };

  const currentMonthYear = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const taskDate = new Date(task.deadline);
      const sameMonth =
        taskDate.getMonth() === currentDate.getMonth() &&
        taskDate.getFullYear() === currentDate.getFullYear();
      const matchesQuery =
        !searchQuery.trim() ||
        task.title.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return sameMonth && matchesQuery;
    });
  }, [tasks, currentDate, searchQuery]);

  const colors = ['bg-yellow', 'bg-blue', 'bg-purple', 'bg-pink', 'bg-green'];

  const handleShare = async () => {
    try {
      const taskList = filteredTasks
        .map((t) => `- ${t.title} (${t.priority}): ${new Date(t.deadline).toLocaleDateString()}`)
        .join('\n');
      const textToShare = `Tasks for ${currentMonthYear}:\n\n${taskList}`;
      if (navigator.share) {
        await navigator.share({ title: `Tasks for ${currentMonthYear}`, text: textToShare });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(textToShare);
      }
    } catch (err) {
      console.log('Error sharing', err);
    }
  };

  const handleColorChange = (color: string) => {
    setTimelineColor(color);
    localStorage.setItem('timelineColor', color);
  };

  const handleResetTheme = () => {
    setTimelineColor('');
    localStorage.removeItem('timelineColor');
    const defaultConfig = { image: '', brightness: 100, position: 'center', zoom: 100 };
    setBgConfig(defaultConfig);
    localStorage.setItem('timelineBgConfig', JSON.stringify(defaultConfig));
  };

  const openSettings = (tab: 'theme' | 'image') => {
    setActiveTab(tab);
    setShowSettingsModal(true);
  };

  const currentHour = nowTime.getHours();
  const totalTrackHeight = 24 * HOUR_HEIGHT; // Strictly 2496px

  const miniBtnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '3px',
    padding: '4px 9px',
    borderRadius: '999px',
    background: 'rgba(0,0,0,0.07)',
    color: '#111',
    fontSize: '0.75rem',
    fontWeight: 700,
    cursor: 'pointer',
  };

  return (
    <div className={styles.timelineContainer} style={{ position: 'relative', padding: 0 }}>
      {/* Background Layer */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: timelineColor || 'white',
          backgroundImage: bgConfig.image ? `url(${bgConfig.image})` : 'none',
          backgroundSize: bgConfig.zoom === 100 ? 'cover' : `${bgConfig.zoom}%`,
          backgroundPosition: bgConfig.position,
          filter: `brightness(${bgConfig.brightness}%)`,
          borderRadius: 'inherit',
          zIndex: 0,
          transition: 'all 0.3s ease',
        }}
      />

      {/* Content wrapper */}
      <div style={{ position: 'relative', zIndex: 1, padding: '22px', display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Top Bar */}
        <div className={styles.topBar}>
          <div className={styles.monthSelector} style={{ position: 'relative' }}>
            <h2>{currentMonthYear}</h2>
            <ChevronDown size={20} />
            <input
              type="month"
              onChange={handleMonthChange}
              value={`${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
            />
          </div>

          <div className={styles.viewToggles}>
            <button className={`${styles.toggleBtn} ${view === 'Card' ? styles.active : ''}`} onClick={() => setView('Card')}>Card</button>
            <button className={`${styles.toggleBtn} ${view === 'Block' ? styles.active : ''}`} onClick={() => setView('Block')}>Block</button>
            <button className={`${styles.toggleBtn} ${view === 'Table' ? styles.active : ''}`} onClick={() => setView('Table')}>Table</button>
          </div>

          <div className={styles.actions}>
            <span className="text-muted text-sm">Share: 1 Weeks</span>
            <button className="pill-button bg-blue" style={{ color: '#111', border: 'none', fontWeight: 700 }} onClick={handleShare}>
              <LinkIcon size={14} /> Share
            </button>
          </div>
        </div>

        {/* Search + Time/Now Scroll Controls */}
        <div className={styles.searchBar}>
          <Search size={18} style={{ color: '#777' }} />
          <input
            type="text"
            placeholder="Search event, tasks, meeting..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.searchInput}
          />
          {view === 'Card' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
              <button onClick={scrollHoursUp} style={miniBtnStyle} title="Scroll Up (Earlier Hours)">
                <ChevronUp size={13} /> Earlier
              </button>
              <button onClick={scrollHoursDown} style={miniBtnStyle} title="Scroll Down (Later Hours)">
                <ChevronDown size={13} /> Later
              </button>
              <button
                onClick={jumpToNow}
                style={{ ...miniBtnStyle, background: 'var(--accent-blue)', color: '#fff' }}
                title="Jump to Current Date & Time"
              >
                <Clock size={12} /> Now
              </button>
            </div>
          )}
        </div>

        {view === 'Card' && (
          <div className={styles.calendarShell}>
            {/* Left & Right Floating Arrows Positioned on Day Column Edges */}
            <button
              onClick={prevDays}
              className={styles.sideArrowBtn}
              style={{ left: '54px' }}
              title="Previous Dates"
              aria-label="Previous Dates"
            >
              <ChevronLeft size={16} />
            </button>

            <button
              onClick={nextDays}
              className={styles.sideArrowBtn}
              style={{ right: '4px' }}
              title="Next Dates"
              aria-label="Next Dates"
            >
              <ChevronRight size={16} />
            </button>

            {/* 5-Day Horizontal Header Row */}
            <div className={styles.daysHeaderRow} style={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
              <div className={styles.timeSpacer} style={{ width: '64px', flexShrink: 0 }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#888' }}>24H</span>
              </div>
              <div
                className={styles.daysHeader}
                style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}
              >
                {visibleDays.map((day) => {
                  const isActive = day.dayNum === selectedDay || day.isToday;
                  return (
                    <button
                      type="button"
                      key={day.dayNum}
                      onClick={() => setSelectedDay(day.dayNum)}
                      className={`${styles.dayHeader} ${isActive ? styles.activeDay : ''}`}
                      style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        justifyContent: 'center',
                        gap: '4px',
                        padding: '6px 4px',
                      }}
                    >
                      <span className={styles.dayNum}>{day.dayNum}</span>
                      <span className={styles.dayName}>/ {day.weekday}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Inner Vertical Scrollable 24-Hour Body — Strict Synced Row Heights (00:00 - 23:00) */}
            <div
              className={styles.scrollArea24h}
              ref={scroll24hRef}
              style={{ display: 'block', height: '420px', overflowY: 'auto', overflowX: 'hidden', position: 'relative' }}
            >
              <div style={{ display: 'flex', flexDirection: 'row', height: `${totalTrackHeight}px`, minHeight: `${totalTrackHeight}px`, position: 'relative' }}>
                {/* Left Time Axis (Strictly 104px per row, never shrinks) */}
                <div
                  className={styles.timeColumn}
                  style={{ width: '64px', flexShrink: 0, height: `${totalTrackHeight}px`, display: 'flex', flexDirection: 'column' }}
                >
                  {hours.map((hour) => {
                    const isCurrent = hour === currentHour;
                    return (
                      <div
                        key={hour}
                        className={`${styles.hourCell} ${isCurrent ? styles.activeTime : ''}`}
                        style={{ height: `${HOUR_HEIGHT}px`, minHeight: `${HOUR_HEIGHT}px`, flexShrink: 0, boxSizing: 'border-box' }}
                      >
                        {String(hour).padStart(2, '0')}:00
                      </div>
                    );
                  })}
                </div>

                {/* Day Columns Aligned 1:1 with Left Hour Rows */}
                <div className={styles.daysContainer} style={{ flex: 1, minWidth: 0, height: `${totalTrackHeight}px` }}>
                  <div
                    className={styles.tracks}
                    style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', height: `${totalTrackHeight}px`, position: 'relative' }}
                  >
                    {visibleDays.map((day) => {
                      const dayTasks = filteredTasks.filter(
                        (t) => new Date(t.deadline).getDate() === day.dayNum
                      );

                      // Group tasks on this day by hour so multiple cards on the same hour don't overlap,
                      // while tasks at the same hour across different days sit strictly straight horizontally!
                      const hourBucketCount: Record<number, number> = {};

                      return (
                        <div key={day.dayNum} className={styles.track} style={{ height: `${totalTrackHeight}px`, position: 'relative' }}>
                          {hours.map((h) => (
                            <div
                              key={h}
                              className={styles.hourLine}
                              style={{ height: `${HOUR_HEIGHT}px`, minHeight: `${HOUR_HEIGHT}px`, boxSizing: 'border-box' }}
                            />
                          ))}

                          {day.isToday && (
                            <div
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                top: `${(currentHour + nowTime.getMinutes() / 60) * HOUR_HEIGHT}px`,
                                height: '2px',
                                background: 'var(--accent-blue)',
                                zIndex: 6,
                                pointerEvents: 'none',
                              }}
                            />
                          )}

                          {dayTasks.map((task, index) => {
                            const d = new Date(task.deadline);
                            const taskHour = d.getHours();
                            const slotIdx = hourBucketCount[taskHour] || 0;
                            hourBucketCount[taskHour] = slotIdx + 1;

                            // Strict straight horizontal alignment with the hour row (e.g., 09:00 aligns directly with 09:00)
                            const topPx = taskHour * HOUR_HEIGHT + 6 + slotIdx * 24;
                            const cardHeight = HOUR_HEIGHT - 12;

                            return (
                              <Link
                                key={task.id}
                                href={`/tasks/${task.id}`}
                                className={`${styles.eventCard} ${colors[(day.dayNum + index) % colors.length]}`}
                                style={{ top: `${topPx}px`, height: `${cardHeight}px` }}
                                title={`${task.title} (${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`}
                              >
                                <div className={styles.eventHeader}>
                                  <span style={{ fontWeight: 800 }}>{task.priority.toUpperCase()}</span>
                                  <span>{d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                                <h4 style={{ color: '#111' }}>{task.title}</h4>
                                <p style={{ color: '#111', opacity: 0.85 }}>Due: {d.toLocaleDateString()}</p>
                              </Link>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'Block' && (
          <div style={{ flex: 1, maxHeight: '420px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filteredTasks.length === 0 ? (
              <p style={{ textAlign: 'center', padding: '40px', color: '#777' }}>No tasks scheduled for {currentMonthYear}.</p>
            ) : (
              filteredTasks.map((task) => (
                <Link
                  key={task.id}
                  href={`/tasks/${task.id}`}
                  style={{ padding: '16px', background: 'var(--panel-bg)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--foreground)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: task.status === 'completed' ? '#10b981' : '#f59e0b' }} />
                    <h4 style={{ fontWeight: 700, margin: 0 }}>{task.title}</h4>
                  </div>
                  <span className="text-muted">{new Date(task.deadline).toLocaleDateString()}</span>
                </Link>
              ))
            )}
          </div>
        )}

        {view === 'Table' && (
          <div style={{ flex: 1, maxHeight: '420px', overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', color: '#111' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(0,0,0,0.1)' }}>
                  <th style={{ padding: '12px', color: '#666' }}>Task Name</th>
                  <th style={{ padding: '12px', color: '#666' }}>Priority</th>
                  <th style={{ padding: '12px', color: '#666' }}>Status</th>
                  <th style={{ padding: '12px', color: '#666' }}>Deadline</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((task) => (
                  <tr key={task.id} style={{ borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                    <td style={{ padding: '12px', fontWeight: 600 }}>
                      <Link href={`/tasks/${task.id}`}>{task.title}</Link>
                    </td>
                    <td style={{ padding: '12px' }}>{task.priority}</td>
                    <td style={{ padding: '12px' }}>{task.status}</td>
                    <td style={{ padding: '12px' }}>{new Date(task.deadline).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Bottom Timeline Controls */}
        <div className={styles.bottomControls}>
          <div className={styles.controlGroup}>
            <span>Theme:</span>
            <div className={styles.colorDots}>
              {['#ffffff', '#fffbeb', '#eff6ff', '#f3e8ff'].map((c) => (
                <button
                  key={c}
                  onClick={() => handleColorChange(c)}
                  style={{ width: '12px', height: '12px', borderRadius: '50%', background: c, border: '1px solid rgba(255,255,255,0.4)' }}
                  title={`Theme ${c}`}
                />
              ))}
            </div>
            <button onClick={() => openSettings('theme')} style={{ color: 'var(--sidebar-yellow)', fontSize: '0.78rem', fontWeight: 700 }}>
              Customize
            </button>
          </div>
          <button className={styles.imageBtn} onClick={() => openSettings('image')}>+ Add Image</button>
        </div>
      </div>

      {/* Settings Modal */}
      {showSettingsModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="hide-scrollbar" style={{ background: '#262635', padding: '24px', borderRadius: '16px', width: '90%', maxWidth: '450px', maxHeight: '85vh', overflowY: 'auto', border: '1px solid rgba(255, 255, 255, 0.1)', color: 'white' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Settings size={20} /> Timeline Customization
              </h3>
              <button onClick={() => setShowSettingsModal(false)} style={{ color: 'var(--text-muted)' }}><X size={20} /></button>
            </div>

            <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', borderBottom: '1px solid var(--border-light)', paddingBottom: '12px' }}>
              <button onClick={() => setActiveTab('theme')} style={{ fontWeight: 600, color: activeTab === 'theme' ? 'var(--card-blue)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: 'var(--card-purple)' }}></div> Theme
              </button>
              <button onClick={() => setActiveTab('image')} style={{ fontWeight: 600, color: activeTab === 'image' ? 'var(--card-blue)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ImageIcon size={16} /> Background Image
              </button>
            </div>

            {activeTab === 'theme' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Custom Background Color (HEX/RGB)</label>
                  <input
                    type="text"
                    value={timelineColor}
                    onChange={(e) => handleColorChange(e.target.value)}
                    placeholder="e.g. #111114 or white"
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'rgba(255,255,255,0.05)', color: 'white' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                  <button onClick={handleResetTheme} style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'rgba(255,255,255,0.1)', color: 'white', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <RotateCcw size={16} /> Default System Theme
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'image' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Image URL or Upload</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      value={bgConfig.image.startsWith('data:') ? 'Uploaded Image' : bgConfig.image}
                      onChange={(e) => saveBgConfig({ ...bgConfig, image: e.target.value })}
                      placeholder="https://example.com/image.jpg"
                      style={{ flex: 1, padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'rgba(255,255,255,0.05)', color: 'white' }}
                    />
                    <label style={{ cursor: 'pointer', background: 'var(--card-blue)', color: '#111', padding: '10px 14px', borderRadius: '8px', fontWeight: 600, display: 'flex', alignItems: 'center' }}>
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => saveBgConfig({ ...bgConfig, image: reader.result as string });
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    <span>Brightness</span>
                    <span>{bgConfig.brightness}%</span>
                  </label>
                  <input
                    type="range" min="20" max="150"
                    value={bgConfig.brightness}
                    onChange={(e) => saveBgConfig({ ...bgConfig, brightness: parseInt(e.target.value) })}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    <span>Zoom Level</span>
                    <span>{bgConfig.zoom}%</span>
                  </label>
                  <input
                    type="range" min="50" max="200"
                    value={bgConfig.zoom}
                    onChange={(e) => saveBgConfig({ ...bgConfig, zoom: parseInt(e.target.value) })}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Position</label>
                  <select
                    value={bgConfig.position}
                    onChange={(e) => saveBgConfig({ ...bgConfig, position: e.target.value })}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'rgba(255,255,255,0.05)', color: 'white' }}
                  >
                    <option value="center" style={{ color: 'black' }}>Center</option>
                    <option value="top" style={{ color: 'black' }}>Top</option>
                    <option value="bottom" style={{ color: 'black' }}>Bottom</option>
                    <option value="left" style={{ color: 'black' }}>Left</option>
                    <option value="right" style={{ color: 'black' }}>Right</option>
                  </select>
                </div>

                <div style={{ marginTop: '16px' }}>
                  <button onClick={handleResetTheme} style={{ width: '100%', padding: '12px', borderRadius: '8px', background: 'var(--card-pink)', color: '#111', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <RotateCcw size={16} /> Reset Image Settings
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

function LinkIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
    </svg>
  );
}
