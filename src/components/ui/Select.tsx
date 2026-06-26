'use client';
import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import styles from './Select.module.css';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  options: SelectOption[];
  value: string | string[];
  onChange: (value: any) => void;
  multiple?: boolean;
  placeholder?: string;
  className?: string;
}

export const Select: React.FC<SelectProps> = ({ options, value, onChange, multiple = false, placeholder = 'Select...', className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (val: string) => {
    if (multiple) {
      const current = Array.isArray(value) ? value : [];
      if (current.includes(val)) {
        onChange(current.filter(v => v !== val));
      } else {
        onChange([...current, val]);
      }
    } else {
      onChange(val);
      setIsOpen(false);
    }
  };

  const displayValue = () => {
    if (multiple) {
      const current = Array.isArray(value) ? value : [];
      if (current.length === 0) return placeholder;
      return current.map(v => options.find(o => o.value === v)?.label).join(', ');
    }
    const selected = options.find(o => o.value === value);
    return selected ? selected.label : placeholder;
  };

  return (
    <div className={`${styles.container} ${className}`} ref={ref}>
      <div className={styles.trigger} onClick={() => setIsOpen(!isOpen)}>
        <span className={styles.value}>{displayValue()}</span>
        <ChevronDown size={16} />
      </div>
      {isOpen && (
        <div className={styles.dropdown}>
          {options.map(opt => {
            const isSelected = multiple ? (Array.isArray(value) ? value.includes(opt.value) : false) : value === opt.value;
            return (
              <div 
                key={opt.value} 
                className={`${styles.option} ${isSelected ? styles.selected : ''}`}
                onClick={() => handleSelect(opt.value)}
              >
                {opt.label}
                {isSelected && <Check size={16} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
