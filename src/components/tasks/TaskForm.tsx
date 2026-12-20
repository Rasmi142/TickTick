import React, { useState, useEffect } from 'react';
import { Task, TaskPriority, TaskStatus, Subtask } from '@/types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { useCategory } from '@/context/CategoryContext';
import { X, Plus, Upload } from 'lucide-react';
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
    assignees: [] as string[],
    tags: [] as string[],
    attachments: [] as string[],
    subtasks: [] as Subtask[],
    estimatedMinutes: 30,
    energyLevel: 'medium' as 'high' | 'medium' | 'low',
    dependencies: [] as string[],
  });

  const [newSubtask, setNewSubtask] = useState('');
  const [newTag, setNewTag] = useState('');
  const [assigneeInput, setAssigneeInput] = useState('');
  const [dependencyInput, setDependencyInput] = useState('');

  useEffect(() => {
    if (initialData) {
      const date = new Date(initialData.deadline);
      const tzOffset = date.getTimezoneOffset() * 60000;
      let localISOTime = '';
      if (!isNaN(date.getTime())) {
        localISOTime = (new Date(date.getTime() - tzOffset)).toISOString().slice(0, 16);
      }
      
      const catId = typeof initialData.categoryId === 'object'
        ? (initialData.categoryId?.id || initialData.categoryId?._id)
        : initialData.categoryId;

      setFormData({
        title: initialData.title || '',
        description: initialData.description || '',
        deadline: localISOTime,
        priority: initialData.priority || 'medium',
        categoryId: catId || '',
        status: initialData.status || 'pending',
        assignees: initialData.assignees || [],
        tags: initialData.tags || [],
        attachments: initialData.attachments || [],
        subtasks: initialData.subtasks || [],
        estimatedMinutes: Number(initialData.estimatedMinutes || 30),
        energyLevel: (initialData.energyLevel || 'medium') as 'high' | 'medium' | 'low',
        dependencies: initialData.dependencies || [],
      });
      setAssigneeInput((initialData.assignees || []).join(', '));
      setDependencyInput((initialData.dependencies || []).join(', '));
    } else if (categories.length > 0) {
      setFormData(prev => ({...prev, categoryId: categories[0].id}));
    }
  }, [initialData, categories]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: string, value: any) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let utcDate = '';
    if (formData.deadline) {
      utcDate = new Date(formData.deadline).toISOString();
    }
    
    // Parse assignees & dependencies from comma separated strings
    const assigneesArray = assigneeInput.split(',').map(s => s.trim()).filter(s => s);
    const dependenciesArray = dependencyInput.split(',').map(s => s.trim()).filter(s => s);

    onSubmit({
      ...formData,
      estimatedMinutes: Math.max(5, Number(formData.estimatedMinutes || 30)),
      energyLevel: formData.energyLevel || 'medium',
      assignees: assigneesArray,
      dependencies: dependenciesArray,
      deadline: utcDate
    });
  };

  const handleAddSubtask = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!newSubtask.trim()) return;
    setFormData(prev => ({
      ...prev,
      subtasks: [...prev.subtasks, { id: Math.random().toString(), title: newSubtask.trim(), isCompleted: false }]
    }));
    setNewSubtask('');
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const tag = newTag.trim();
      if (tag && !formData.tags.includes(tag)) {
        setFormData(prev => ({ ...prev, tags: [...prev.tags, tag] }));
      }
      setNewTag('');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, attachments: [...prev.attachments, reader.result as string] }));
      };
      reader.readAsDataURL(file);
    }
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
      
      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Description (Markdown Supported)</label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleChange as any}
          placeholder="Add more details about this task..."
          style={{ width: '100%', minHeight: '100px', padding: '12px', borderRadius: '8px', background: 'var(--input-bg)', border: '1px solid var(--border-strong)', color: 'var(--foreground)' }}
        />
      </div>
      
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
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Priority</label>
          <Select 
            value={formData.priority}
            onChange={(val) => handleSelectChange('priority', val)}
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
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Category</label>
          <Select 
            value={formData.categoryId}
            onChange={(val) => handleSelectChange('categoryId', val)}
            options={categoryOptions}
          />
        </div>
        {initialData && (
          <div className={styles.col}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Status</label>
            <Select 
              value={formData.status}
              onChange={(val) => handleSelectChange('status', val)}
              options={[
                { value: 'pending', label: 'Pending' },
                { value: 'in-progress', label: 'In Progress' },
                { value: 'completed', label: 'Completed' }
              ]}
            />
          </div>
        )}
      </div>

      <div style={{ marginBottom: '16px' }}>
        <Input
          label="Assignees (Comma separated)"
          value={assigneeInput}
          onChange={(e) => setAssigneeInput(e.target.value)}
          placeholder="e.g. John Doe, Jane Smith"
        />
      </div>

      <div className={styles.row}>
        <div className={styles.col}>
          <Input
            label="Estimated Duration (Minutes)"
            type="number"
            min={5}
            max={480}
            value={String(formData.estimatedMinutes)}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                estimatedMinutes: Math.max(5, parseInt(e.target.value || '30', 10) || 30),
              }))
            }
          />
        </div>
        <div className={styles.col}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Energy Required
          </label>
          <Select
            value={formData.energyLevel}
            onChange={(val) => handleSelectChange('energyLevel', val)}
            options={[
              { value: 'high', label: 'High Energy (Deep Focus)' },
              { value: 'medium', label: 'Medium Energy (Balanced)' },
              { value: 'low', label: 'Low Energy (Quick / Light)' },
            ]}
          />
        </div>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <Input
          label="Blocked By / Prerequisites (Optional, comma separated task titles)"
          value={dependencyInput}
          onChange={(e) => setDependencyInput(e.target.value)}
          placeholder="e.g. Complete Research Outline"
        />
      </div>

      <div style={{ marginBottom: '16px' }}>
        <Input
          label="Tags (Press Enter to add)"
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
          onKeyDown={handleAddTag}
          placeholder="e.g. frontend, bug"
        />
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
          {formData.tags.map(tag => (
            <span key={tag} style={{ background: 'var(--card-purple)', color: '#111', padding: '4px 12px', borderRadius: '16px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
              {tag} <X size={12} style={{cursor: 'pointer'}} onClick={() => setFormData(prev => ({...prev, tags: prev.tags.filter(t => t !== tag)}))} />
            </span>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Subtasks</label>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
          <div style={{ flex: 1 }}>
            <Input
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              placeholder="Add a subtask..."
            />
          </div>
          <Button onClick={handleAddSubtask} type="button" variant="ghost"><Plus size={20} /></Button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {formData.subtasks.map(st => (
            <div key={st.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '8px 12px', borderRadius: '8px' }}>
              <span style={{ fontSize: '0.9rem', textDecoration: st.isCompleted ? 'line-through' : 'none', opacity: st.isCompleted ? 0.5 : 1 }}>{st.title}</span>
              <X size={16} style={{cursor: 'pointer', color: '#ef4444'}} onClick={() => setFormData(prev => ({...prev, subtasks: prev.subtasks.filter(s => s.id !== st.id)}))} />
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Attachments (Images)</label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px', background: 'var(--input-bg)', border: '1px dashed var(--border-strong)', borderRadius: '8px', cursor: 'pointer', color: 'var(--foreground)', fontWeight: 600 }}>
          <Upload size={16} /> Upload Image
          <input type="file" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} />
        </label>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
          {formData.attachments.map((att, i) => (
            <div key={i} style={{ position: 'relative' }}>
              <img src={att} alt="Attachment" style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px' }} />
              <div 
                onClick={() => setFormData(prev => ({...prev, attachments: prev.attachments.filter((_, idx) => idx !== i)}))}
                style={{ position: 'absolute', top: -5, right: -5, background: '#ef4444', color: '#fff', borderRadius: '50%', padding: '2px', cursor: 'pointer' }}
              ><X size={12} /></div>
            </div>
          ))}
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
