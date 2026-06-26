'use client';
import React, { useState, useEffect, useRef } from 'react';
import { useTask } from '@/context/TaskContext';
import styles from './TimelineWidget.module.css';
import { ChevronDown, Search, Plus, Calendar as CalendarIcon, FileText, X, Settings, Image as ImageIcon, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';

export const TimelineWidget = () => {
  const { tasks } = useTask();
  const [view, setView] = useState('Card'); // Card, Block, Table
  const [currentDate, setCurrentDate] = useState(new Date());
  const [timelineColor, setTimelineColor] = useState('');

  const [bgConfig, setBgConfig] = useState({
    image: '',
    brightness: 100,
    position: 'center',
    zoom: 100,
  });
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'image' | 'theme'>('theme');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -300, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 300, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const savedColor = localStorage.getItem('timelineColor');
    const savedConfig = localStorage.getItem('timelineBgConfig');
    if (savedColor) setTimelineColor(savedColor);
    if (savedConfig) {
      try {
        setBgConfig(JSON.parse(savedConfig));
      } catch (e) { }
    }
  }, []);

  const saveBgConfig = (newConfig: any) => {
    setBgConfig(newConfig);
    localStorage.setItem('timelineBgConfig', JSON.stringify(newConfig));
  };

  const handleMonthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      const [year, month] = e.target.value.split('-');
      setCurrentDate(new Date(parseInt(year), parseInt(month) - 1, 1));
    }
  };

  const currentMonthYear = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  // Filter tasks by current month
  const filteredTasks = tasks.filter(task => {
    const taskDate = new Date(task.deadline);
    return taskDate.getMonth() === currentDate.getMonth() && taskDate.getFullYear() === currentDate.getFullYear();
  });

  // Get 5 recent tasks to display in the timeline
  const recentTasks = filteredTasks.slice(0, 5);

  const colors = ['bg-yellow', 'bg-blue', 'bg-purple', 'bg-pink', 'bg-green'];

  const handleShare = async () => {
    try {
      const taskList = filteredTasks.map(t => `- ${t.title} (${t.priority}): ${new Date(t.deadline).toLocaleDateString()}`).join('\n');
      const textToShare = `Tasks for ${currentMonthYear}:\n\n${taskList}`;

      if (navigator.share) {
        await navigator.share({
          title: `Tasks for ${currentMonthYear}`,
          text: textToShare,
        });
      } else {
        alert('Share feature not supported on this browser. Link copied instead!');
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

  return (
    <div className={styles.timelineContainer} style={{ position: 'relative', padding: 0 }}>
      {/* Absolute Background Layer to handle filters without affecting content */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: timelineColor || 'white',
        backgroundImage: bgConfig.image ? `url(${bgConfig.image})` : 'none',
        backgroundSize: bgConfig.zoom === 100 ? 'cover' : `${bgConfig.zoom}%`,
        backgroundPosition: bgConfig.position,
        filter: `brightness(${bgConfig.brightness}%)`,
        borderRadius: 'inherit',
        zIndex: 0,
        transition: 'all 0.3s ease'
      }} />

      {/* Content wrapper with relative positioning to sit above the background */}
      <div style={{ position: 'relative', zIndex: 1, padding: '24px', display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Top Bar */}
        <div className={styles.topBar}>
          <div className={styles.monthSelector} style={{ position: 'relative' }}>
            <h2>{currentMonthYear}</h2>
            <ChevronDown size={20} />
            <input
              type="month"
              onChange={handleMonthChange}
              value={`${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`}
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
            />
          </div>

          <div className={styles.viewToggles}>
            <button className={`${styles.toggleBtn} ${view === 'Card' ? styles.active : ''}`} onClick={() => setView('Card')}>Card</button>
            <button className={`${styles.toggleBtn} ${view === 'Block' ? styles.active : ''}`} onClick={() => setView('Block')}>Block</button>
            <button className={`${styles.toggleBtn} ${view === 'Table' ? styles.active : ''}`} onClick={() => setView('Table')}>Table</button>
          </div>

          <div className={styles.actions}>
            <span className="text-muted text-sm">Share: 1 Weeks</span>
            <button className="pill-button bg-blue" style={{ color: '#111' }} onClick={handleShare}>
              <LinkIcon size={14} /> Share
            </button>
          </div>
        </div>

        <div className={styles.searchBar}>
          <Search size={18} className="text-muted" />
          <input type="text" placeholder="Search event, tasks, meeting..." className={styles.searchInput} />
        </div>

        {view === 'Card' && (
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: 1, width: '100%' }}>
            <button 
              onClick={scrollLeft} 
              style={{ position: 'absolute', left: '-12px', zIndex: 10, background: 'var(--panel-bg)', color: 'white', border: '1px solid var(--border-light)', borderRadius: '50%', padding: '4px', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}
            >
              <ChevronLeft size={20} />
            </button>

            <div className={`${styles.calendarGrid} hide-scrollbar`} style={{ overflowX: 'auto', scrollBehavior: 'smooth' }} ref={scrollContainerRef}>
              <div className={styles.timeColumn}>
              <span>9:00</span>
              <span>10:00</span>
              <span className={styles.activeTime}>11:00</span>
              <span>12:00</span>
            </div>

            <div className={styles.daysContainer}>
              <div className={styles.daysHeader}>
                {[1, 2, 3, 4, 5].map((num, i) => (
                  <div key={num} className={`${styles.dayHeader} ${i === 1 ? styles.activeDay : ''}`}>
                    <span className={styles.dayNum}>{num + 16}</span>
                    <span className={styles.dayName}>/ Day</span>
                  </div>
                ))}
              </div>

              <div className={styles.tracks}>
                {recentTasks.map((task, index) => (
                  <div key={task.id} className={styles.track}>
                    <div className={`${styles.eventCard} ${colors[index % colors.length]}`} style={{ top: `${40 + (index * 20)}px`, minHeight: `${100 + (index * 20)}px`, height: 'auto' }}>
                      <div className={styles.eventHeader}>
                        <span style={{ fontWeight: 800 }}>{task.priority.toUpperCase()}</span>
                        <span>...</span>
                      </div>
                      <h4 style={{ color: '#111' }}>{task.title}</h4>
                      <p style={{ color: '#111', opacity: 0.8 }}>Due: {new Date(task.deadline).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
                {/* Fill remaining tracks if less than 5 tasks */}
                {Array.from({ length: Math.max(0, 5 - recentTasks.length) }).map((_, i) => (
                  <div key={`empty-${i}`} className={styles.track}></div>
                ))}
              </div>
            </div>
          </div>

            <button 
              onClick={scrollRight} 
              style={{ position: 'absolute', right: '-12px', zIndex: 10, background: 'var(--panel-bg)', color: 'white', border: '1px solid var(--border-light)', borderRadius: '50%', padding: '4px', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}

        {view === 'Block' && (
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {filteredTasks.slice(0, 8).map((task, i) => (
              <div key={task.id} style={{ padding: '16px', background: 'var(--panel-bg)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--foreground)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: task.status === 'completed' ? '#10b981' : '#f59e0b' }}></div>
                  <h4 style={{ fontWeight: 700 }}>{task.title}</h4>
                </div>
                <span className="text-muted">{new Date(task.deadline).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}

        {view === 'Table' && (
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                  <th style={{ padding: '12px', color: 'var(--text-muted)' }}>Task Name</th>
                  <th style={{ padding: '12px', color: 'var(--text-muted)' }}>Priority</th>
                  <th style={{ padding: '12px', color: 'var(--text-muted)' }}>Status</th>
                  <th style={{ padding: '12px', color: 'var(--text-muted)' }}>Deadline</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.slice(0, 8).map((task) => (
                  <tr key={task.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '12px', fontWeight: 600 }}>{task.title}</td>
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


          </div>
          <button className={styles.imageBtn} onClick={() => openSettings('image')}>+ Add Image</button>
        </div>
      </div> {/* End of content wrapper */}

      {/* Settings Modal */}
      {showSettingsModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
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
