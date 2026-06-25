import React from 'react';
import { useRouter } from 'next/navigation';
import { Task } from '@/types';
import { Calendar, Tag, AlertCircle, CheckCircle2 } from 'lucide-react';
import styles from './TaskCard.module.css';

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (task: Task) => void;
  index?: number;
}

export const TaskCard: React.FC<TaskCardProps> = ({ 
  task, 
  onEdit, 
  onDelete, 
  onToggleStatus,
  index = 0
}) => {
  const router = useRouter();
  const isCompleted = task.status === 'completed';

  const getPriorityColor = () => {
    switch (task.priority) {
      case 'high': return '#f87171'; // Red text for high priority on bright cards
      case 'medium': return '#d97706'; // Orange text for medium
      case 'low': return '#15803d'; // Green text for low
      default: return '#111111';
    }
  };

  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = { 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  // Pastel colors to match theme
  const cardColors = ['bg-yellow', 'bg-purple', 'bg-pink', 'bg-green', 'bg-blue'];
  const colorClass = cardColors[index % cardColors.length];

  return (
    <div className={`${styles.card} ${colorClass} ${isCompleted ? styles.completed : ''} animate-scale-in`}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <button 
            className={`${styles.checkBtn} ${isCompleted ? styles.checked : ''}`}
            onClick={() => onToggleStatus(task)}
            title={isCompleted ? "Mark as pending" : "Mark as completed"}
          >
            <CheckCircle2 size={24} />
          </button>
          <h3 className={styles.title}>{task.title}</h3>
        </div>
        <div className={styles.actions}>
          <button className={styles.actionBtn} onClick={() => router.push(`/tasks/${task.id}`)}>View</button>
          <button className={styles.actionBtn} onClick={() => onEdit(task)}>Edit</button>
          <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={() => onDelete(task.id)}>Delete</button>
        </div>
      </div>

      <p className={styles.description}>{task.description}</p>

      <div className={styles.footer}>
        <div className={styles.meta}>
          <span className={styles.badge} style={{ color: getPriorityColor() }}>
            <AlertCircle size={14} />
            {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
          </span>
          <span className={styles.badge}>
            <Tag size={14} />
            {typeof task.categoryId === 'object' ? (task.categoryId as any).categoryName : 'Uncategorized'}
          </span>
          <span className={`${styles.badge} ${new Date(task.deadline) < new Date() && !isCompleted ? styles.overdue : ''}`}>
            <Calendar size={14} />
            {formatDate(task.deadline)}
          </span>
        </div>
        
        {task.assignedMembers && (
          <div style={{ marginTop: '12px', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontWeight: 600 }}>Team:</span> {task.assignedMembers}
          </div>
        )}
      </div>
    </div>
  );
};
