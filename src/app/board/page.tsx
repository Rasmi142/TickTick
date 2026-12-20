'use client';
import React, { useState } from 'react';
import { useTask } from '@/context/TaskContext';
import { useAuth } from '@/context/AuthContext';
import { Task } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { TaskForm } from '@/components/tasks/TaskForm';
import { AlertCircle, Calendar } from 'lucide-react';
import styles from '../tasks/Tasks.module.css'; // Reuse existing styles for container

export default function KanbanBoardPage() {
  const { tasks, loading, updateTask } = useTask();
  const { canEdit } = useAuth();
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  if (loading) {
    return <div className={styles.container}><p>Loading Kanban Board...</p></div>;
  }

  const columns = [
    { id: 'pending', title: 'To Do', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)' },
    { id: 'in-progress', title: 'In Progress', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.1)' },
    { id: 'completed', title: 'Completed', color: '#10b981', bg: 'rgba(16, 185, 129, 0.1)' }
  ];

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    if (!canEdit) return;
    e.dataTransfer.setData('taskId', taskId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!canEdit) return;
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, status: string) => {
    e.preventDefault();
    if (!canEdit) return;
    const taskId = e.dataTransfer.getData('taskId');
    const task = tasks.find(t => t.id === taskId);
    if (task && task.status !== status) {
      updateTask(taskId, { status: status as any });
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#ef4444';
      case 'medium': return '#f59e0b';
      case 'low': return '#10b981';
      default: return '#94a3b8';
    }
  };

  return (
    <div className={styles.container} style={{ minHeight: 'calc(100vh - 140px)', display: 'flex', flexDirection: 'column' }}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient">Kanban Board</h1>
          <p className={styles.subtitle}>
            {canEdit ? 'Drag and drop tasks to update their status.' : 'View-Only Board (Viewer Role)'}
          </p>
        </div>
      </header>

      <div style={{ display: 'flex', gap: '16px', flex: 1, overflowX: 'auto', paddingBottom: '20px', scrollSnapType: 'x proximity' }}>
        {columns.map(col => {
          const columnTasks = tasks.filter(t => t.status === col.id);
          return (
            <div 
              key={col.id} 
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
              style={{ 
                flex: '0 0 320px', 
                background: 'var(--panel-bg)', 
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                flexDirection: 'column',
                maxHeight: '100%',
                borderTop: `4px solid ${col.color}`
              }}
            >
              <div style={{ padding: '20px', borderBottom: '1px solid var(--border-strong)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ width: '14px', height: '14px', borderRadius: '50%', background: col.color, boxShadow: `0 0 10px ${col.color}` }}></span>
                  {col.title}
                </h2>
                <span style={{ background: col.color, color: '#111', padding: '4px 12px', borderRadius: '12px', fontSize: '0.9rem', fontWeight: 800 }}>
                  {columnTasks.length}
                </span>
              </div>
              
              <div style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {columnTasks.map(task => {
                  let cardBg = 'var(--card-yellow)';
                  if (col.id === 'in-progress') cardBg = 'var(--card-blue)';
                  if (col.id === 'completed') cardBg = 'var(--card-green)';

                  return (
                    <div
                      key={task.id}
                      draggable={canEdit}
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      style={{
                        background: cardBg,
                        color: '#111',
                        padding: '20px',
                        borderRadius: '16px',
                        cursor: canEdit ? 'grab' : 'default',
                        position: 'relative',
                        boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
                        transition: 'transform 0.2s ease',
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                      onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                        <span style={{ background: 'rgba(0,0,0,0.1)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <AlertCircle size={12} /> {task.priority.toUpperCase()}
                        </span>
                      </div>
                      <h4 style={{ fontWeight: 800, marginBottom: '12px', fontSize: '1.1rem', lineHeight: '1.4' }}>{task.title}</h4>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', opacity: 0.8 }}>
                          <Calendar size={14} /> {new Date(task.deadline).toLocaleDateString()}
                        </span>
                        {canEdit && (
                          <button 
                            onClick={() => setEditingTask(task)}
                            style={{ background: '#111', color: '#fff', padding: '6px 14px', borderRadius: '8px', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 700, border: 'none' }}
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {columnTasks.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '1rem', fontWeight: 500 }}>
                    Drop tasks here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {editingTask && (
        <Modal 
          isOpen={!!editingTask} 
          onClose={() => setEditingTask(null)}
          title="Edit Task"
        >
          <TaskForm 
            initialData={editingTask}
            onSubmit={(data) => {
              updateTask(editingTask.id, data);
              setEditingTask(null);
            }}
            onCancel={() => setEditingTask(null)}
          />
        </Modal>
      )}
    </div>
  );
}
