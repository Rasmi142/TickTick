import React, { useState, useEffect } from 'react';
import { Task, TaskPriority, TaskStatus } from '@/types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useCategory } from '@/context/CategoryContext';
import styles from './TaskForm.module.css';

interface TaskFormProps {
  initialData?: Task;
  onSubmit: (data: any) => void;
  onCancel: () => void;
}

export const TaskForm: React.FC<TaskFormProps> = ({ initialData, onSubmit, onCancel }) => {
  const { categories } = useCategory();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    deadline: '',
    priority: 'medium' as TaskPriority,
    categoryId: '',
    status: 'pending' as TaskStatus,
    assignedMembers: ''
  });

  useEffect(() => {
    if (initialData) {
      // Format deadline for datetime-local input
      const date = new Date(initialData.deadline);
      const tzOffset = date.getTimezoneOffset() * 60000; // offset in milliseconds
      const localISOTime = (new Date(date.getTime() - tzOffset)).toISOString().slice(0, 16);
      
      const catId = typeof initialData.categoryId === 'object' ? initialData.categoryId?.id : initialData.categoryId;

      setFormData({
        title: initialData.title || '',
        description: initialData.description || '',
        deadline: localISOTime,
        priority: initialData.priority || 'medium',
        categoryId: catId || '',
        status: initialData.status || 'pending',
        assignedMembers: initialData.assignedMembers || ''
      });
    } else if (categories.length > 0) {
      setFormData(prev => ({...prev, categoryId: categories[0].id}));
    }
  }, [initialData, categories]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Convert back to UTC ISO string for storage
    const utcDate = new Date(formData.deadline).toISOString();
    
    onSubmit({
      ...formData,
      deadline: utcDate
    });
  };

  const categoryOptions = categories.map(c => ({ value: c.id, label: c.categoryName }));

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <Input
        label="Title"
        name="title"
        value={formData.title}
        onChange={handleChange}
        required
        placeholder="E.g., Complete project proposal"
        autoFocus
      />
      
      <Input
        label="Description"
        name="description"
        value={formData.description}
        onChange={handleChange}
        as="textarea"
        placeholder="Add more details about this task..."
      />
      
      <div className={styles.row}>
        <div className={styles.col}>
          <Input
            label="Deadline"
            name="deadline"
            type="datetime-local"
            value={formData.deadline}
            onChange={handleChange}
            required
          />
        </div>
        <div className={styles.col}>
          <Input
            label="Priority"
            name="priority"
            value={formData.priority}
            onChange={handleChange}
            as="select"
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' }
            ]}
          />
        </div>
      </div>
      
      <div className={styles.row}>
        <div className={styles.col}>
          <Input
            label="Category"
            name="categoryId"
            value={formData.categoryId}
            onChange={handleChange}
            as="select"
            options={categoryOptions}
            required
          />
        </div>
        {initialData && (
          <div className={styles.col}>
            <Input
              label="Status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              as="select"
              options={[
                { value: 'pending', label: 'Pending' },
                { value: 'in-progress', label: 'In Progress' },
                { value: 'completed', label: 'Completed' }
              ]}
            />
          </div>
        )}
      </div>

      <div className={styles.row}>
        <div className={styles.col}>
          <Input
            label="Assigned Team Members"
            name="assignedMembers"
            value={formData.assignedMembers}
            onChange={handleChange}
            placeholder="e.g. John Doe, Jane Smith"
          />
        </div>
      </div>

      <div className={styles.actions}>
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary">
          {initialData ? 'Save Changes' : 'Create Task'}
        </Button>
      </div>
    </form>
  );
};
