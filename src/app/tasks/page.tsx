'use client';
import React, { useState, useMemo } from 'react';
import { useTask } from '@/context/TaskContext';
import { useCategory } from '@/context/CategoryContext';
import { Task } from '@/types';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { TaskCard } from '@/components/tasks/TaskCard';
import { TaskForm } from '@/components/tasks/TaskForm';
import { Plus, Search, Filter, SortDesc, Folder, Clock } from 'lucide-react';
import styles from './Tasks.module.css';

export default function TasksPage() {
  const { tasks, addTask, updateTask, deleteTask } = useTask();
  const { categories } = useCategory();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>(undefined);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  
  // Filtering and Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('deadline'); // 'deadline' or 'created'

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
      const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;
      const matchesCategory = categoryFilter === 'all' || task.categoryId === categoryFilter;
      
      return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
    }).sort((a, b) => {
      if (sortBy === 'deadline') {
         if (!a.deadline) return 1;
         if (!b.deadline) return -1;
         return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      } else {
         return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
  }, [tasks, searchQuery, statusFilter, priorityFilter, categoryFilter, sortBy]);

  const handleOpenModal = (task?: Task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setEditingTask(undefined);
    setIsModalOpen(false);
  };

  const handleSubmit = (taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'userId'>) => {
    if (editingTask) {
      updateTask(editingTask.id, taskData);
    } else {
      addTask(taskData);
    }
    handleCloseModal();
  };

  const confirmDelete = () => {
    if (taskToDelete) {
      deleteTask(taskToDelete.id);
      setTaskToDelete(null);
    }
  };

  const handleToggleStatus = (task: Task) => {
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    updateTask(task.id, { status: newStatus });
  };

  return (
    <div className={`${styles.container} scroll-area animate-fade-in`}>
      <header className={styles.header}>
        <div>
          <h1 className="text-gradient">My Tasks</h1>
          <p className={styles.subtitle}>Manage and organize your workload.</p>
        </div>
        <div style={{ display: 'flex', gap: '16px' }}>
          <Link href="/categories" className="pill-button" style={{padding: '10px 24px', fontSize: '1rem', border: '1px solid var(--border-strong)'}}>
            <Folder size={20} style={{marginRight: '8px'}} /> Categories
          </Link>
          <Link href="/reminders" className="pill-button" style={{padding: '10px 24px', fontSize: '1rem', border: '1px solid var(--border-strong)'}}>
            <Clock size={20} style={{marginRight: '8px'}} /> Reminders
          </Link>
          <button 
            className="pill-button bg-pink" 
            onClick={async () => {
              const html2canvas = (await import('html2canvas')).default;
              const { jsPDF } = await import('jspdf');
              
              const element = document.getElementById('taskGridExport');
              if (!element) return;
              
              const canvas = await html2canvas(element, { scale: 2 });
              const imgData = canvas.toDataURL('image/png');
              const pdf = new jsPDF('p', 'mm', 'a4');
              
              const pdfWidth = pdf.internal.pageSize.getWidth();
              const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
              
              pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
              pdf.save('STPMS_Tasks_Export.pdf');
            }}
            style={{padding: '10px 24px', fontSize: '1rem', background: 'var(--card-pink)', color: '#111', fontWeight: 700}}
          >
            Export PDF
          </button>
          <button className="pill-button bg-yellow" onClick={() => handleOpenModal()} style={{padding: '10px 24px', fontSize: '1rem'}}>
            <Plus size={20} />
            New Task
          </button>
        </div>
      </header>

      <div className={styles.filters}>
        <div className={styles.searchBar}>
          <Search size={20} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search by title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        
        <div className={styles.filterGroup}>
          <div className={styles.filterSelect}>
            <Filter size={16} />
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="all">All Categories</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name || c.categoryName}</option>
              ))}
            </select>
          </div>

          <div className={styles.filterSelect}>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          
          <div className={styles.filterSelect}>
            <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
              <option value="all">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
          </div>

          <div className={styles.filterSelect}>
            <SortDesc size={16} />
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="deadline">Sort by Deadline</option>
              <option value="created">Sort by Created Date</option>
            </select>
          </div>
        </div>
      </div>

      <div id="taskGridExport" className={styles.taskGrid}>
        {filteredTasks.length === 0 ? (
          <div className={styles.emptyState}>
            <p>No tasks found. Try adjusting your filters or create a new task.</p>
          </div>
        ) : (
          filteredTasks.map((task, index) => (
            <TaskCard 
              key={task.id}
              task={task}
              index={index}
              onEdit={() => handleOpenModal(task)}
              onDelete={() => setTaskToDelete(task)}
              onToggleStatus={handleToggleStatus}
            />
          ))
        )}
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={handleCloseModal}
        title={editingTask ? "Edit Task" : "Create New Task"}
      >
        <TaskForm 
          initialData={editingTask}
          onSubmit={handleSubmit}
          onCancel={handleCloseModal}
        />
      </Modal>

      <Modal isOpen={!!taskToDelete} onClose={() => setTaskToDelete(null)} title="Delete Task">
        {taskToDelete && (
          <div>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px', lineHeight: 1.6 }}>
              Are you sure you want to delete the task <strong>{taskToDelete.title}</strong>? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setTaskToDelete(null)} style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'rgba(255,255,255,0.1)', color: 'white', fontWeight: 600 }}>Cancel</button>
              <button onClick={confirmDelete} style={{ flex: 1, padding: '12px', borderRadius: '8px', background: '#ef4444', color: 'white', fontWeight: 600 }}>Delete Task</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
