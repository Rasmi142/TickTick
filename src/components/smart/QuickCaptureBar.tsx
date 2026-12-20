'use client';

import React, { useState, useRef } from 'react';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useTask } from '@/context/TaskContext';
import { useCategory } from '@/context/CategoryContext';
import { Sparkles, Mic, MicOff, Layers, Plus, CheckCircle2, X, Clock, Zap } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ParsedPreview {
  title: string;
  description: string;
  deadline: string;
  priority: 'low' | 'medium' | 'high';
  estimatedMinutes: number;
  energyLevel: 'high' | 'medium' | 'low';
  suggestedCategory: string;
  categoryId?: string;
  tags: string[];
  subtasks: { id: string; title: string; isCompleted: boolean }[];
  reason: string;
}

interface QuickCaptureBarProps {
  defaultBrainDump?: boolean;
  onCaptured?: () => void;
}

export const QuickCaptureBar: React.FC<QuickCaptureBarProps> = ({
  defaultBrainDump = false,
  onCaptured,
}) => {
  const { canEdit } = useAuth();
  const { fetchTasks } = useTask();
  const { fetchCategories } = useCategory();

  const [inputText, setInputText] = useState('');
  const [brainDumpMode, setBrainDumpMode] = useState(defaultBrainDump);
  const [previews, setPreviews] = useState<ParsedPreview[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const recognitionRef = useRef<any>(null);

  if (!canEdit) {
    return null;
  }

  const handleVoiceToggle = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      typeof window !== 'undefined' &&
      ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

    if (!SpeechRecognition) {
      setStatusMessage(
        'Voice input requires Chrome or Edge Web Speech support. Type or paste notes directly above.'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setStatusMessage('Listening... speak task title, deadline, duration, and priority.');
      };
      recognition.onresult = (event: any) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInputText((prev) => (prev ? `${prev}\n${transcript}` : transcript));
          setStatusMessage(`Captured voice: "${transcript}"`);
        }
      };
      recognition.onerror = (event: any) => {
        setStatusMessage(`Voice recognition stopped (${event?.error || 'unavailable'}).`);
        setIsListening(false);
      };
      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setStatusMessage('Could not access microphone.');
      setIsListening(false);
    }
  };

  const handleAnalyze = async () => {
    if (!inputText.trim()) return;
    setIsParsing(true);
    setStatusMessage('');
    try {
      const res = await api.post('/smart/parse', { text: inputText });
      const parsed = res.data?.parsedTasks || [];
      setPreviews(parsed);
      if (parsed.length === 0) {
        setStatusMessage('Could not detect any tasks. Try adding a clearer line.');
      }
    } catch (err: any) {
      setStatusMessage(err?.message || 'Failed to parse smart input.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleSaveAll = async (customList?: ParsedPreview[]) => {
    const payload = customList || previews;
    setIsSaving(true);
    setStatusMessage('');
    try {
      const res = await api.post(
        '/smart/capture',
        payload.length > 0 ? { tasks: payload } : { text: inputText }
      );
      const createdCount = res.data?.count || 0;
      setInputText('');
      setPreviews([]);
      setStatusMessage(`Added ${createdCount} intelligent task(s) to your workspace.`);
      await Promise.all([fetchTasks(), fetchCategories()]);
      if (onCaptured) onCaptured();
    } catch (err: any) {
      setStatusMessage(err?.message || 'Could not save captured tasks.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      style={{
        background: 'var(--panel-bg)',
        border: '1px solid var(--border-strong)',
        borderRadius: '18px',
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '10px',
              background: 'var(--card-purple)',
              color: '#111111',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Sparkles size={16} />
          </span>
          <div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--foreground)' }}>
              Smart Task Capture &amp; Brain Dump AI
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Try: &quot;Submit capstone report tomorrow 5pm urgent 90m #academic&quot; or dump multiple lines
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setBrainDumpMode((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '999px',
              border: '1px solid var(--border-strong)',
              background: brainDumpMode ? 'var(--card-blue)' : 'var(--input-bg)',
              color: brainDumpMode ? '#111111' : 'var(--foreground)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Layers size={14} />
            {brainDumpMode ? 'Brain Dump ON' : 'Brain Dump Mode'}
          </button>

          <button
            type="button"
            onClick={handleVoiceToggle}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '999px',
              border: '1px solid var(--border-strong)',
              background: isListening ? '#ef4444' : 'var(--card-yellow)',
              color: isListening ? '#ffffff' : '#111111',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {isListening ? <MicOff size={14} /> : <Mic size={14} />}
            {isListening ? 'Stop Mic' : 'Voice to Task'}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {brainDumpMode ? (
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              'Dump unorganized thoughts (one per line or separated by ";"):\n- Prepare presentation slides tomorrow 2pm 60m high priority\n- Call supplier today 15m #client\n- Revise database schema Friday 2h'
            }
            rows={3}
            style={{
              flex: '1 1 320px',
              background: 'var(--input-bg)',
              color: 'var(--foreground)',
              border: '1px solid var(--border-strong)',
              borderRadius: '12px',
              padding: '10px 14px',
              fontSize: '0.9rem',
              fontFamily: 'inherit',
              resize: 'vertical',
            }}
          />
        ) : (
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSaveAll([]);
              }
            }}
            placeholder="Quick-add in plain English: e.g. Review sprint PR today 4pm urgent 45m"
            style={{
              flex: '1 1 320px',
              background: 'var(--input-bg)',
              color: 'var(--foreground)',
              border: '1px solid var(--border-strong)',
              borderRadius: '12px',
              padding: '11px 14px',
              fontSize: '0.92rem',
            }}
          />
        )}

        <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
          <Button
            type="button"
            variant="ghost"
            onClick={handleAnalyze}
            isLoading={isParsing}
            disabled={!inputText.trim()}
          >
            <Sparkles size={15} /> Preview AI Parse
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => handleSaveAll()}
            isLoading={isSaving}
            disabled={!inputText.trim() && previews.length === 0}
          >
            <Plus size={16} /> {previews.length > 1 ? `Add ${previews.length} Tasks` : 'Smart Add'}
          </Button>
        </div>
      </div>

      {statusMessage && (
        <div
          style={{
            fontSize: '0.82rem',
            color: 'var(--foreground)',
            background: 'rgba(139, 92, 246, 0.14)',
            border: '1px solid rgba(139, 92, 246, 0.35)',
            borderRadius: '10px',
            padding: '8px 12px',
          }}
        >
          {statusMessage}
        </div>
      )}

      {previews.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            borderTop: '1px solid var(--border-strong)',
            paddingTop: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              Extracted Tasks Preview ({previews.length})
            </span>
            <button
              type="button"
              onClick={() => setPreviews([])}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '0.8rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <X size={13} /> Clear
            </button>
          </div>
          {previews.map((p, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
                padding: '10px 12px',
                borderRadius: '12px',
                background: 'var(--input-bg)',
                border: '1px solid var(--border-strong)',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--foreground)' }}>
                  {p.title}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {p.reason}
                  {p.subtasks.length > 0 ? ` • +${p.subtasks.length} auto-steps` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: '999px',
                    background:
                      p.priority === 'high'
                        ? 'var(--card-pink)'
                        : p.priority === 'medium'
                        ? 'var(--card-yellow)'
                        : 'var(--card-green)',
                    color: '#111111',
                  }}
                >
                  {p.priority.toUpperCase()}
                </span>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '3px 9px',
                    borderRadius: '999px',
                    background: 'var(--card-blue)',
                    color: '#111111',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Clock size={12} /> {p.estimatedMinutes}m
                </span>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '3px 9px',
                    borderRadius: '999px',
                    background: 'var(--card-purple)',
                    color: '#111111',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Zap size={12} /> {p.energyLevel}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviews((prev) => prev.filter((_, i) => i !== idx))}
                  title="Remove from batch"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#ef4444',
                    cursor: 'pointer',
                    padding: '4px',
                  }}
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
            <Button type="button" variant="primary" onClick={() => handleSaveAll(previews)} isLoading={isSaving}>
              <CheckCircle2 size={16} /> Confirm &amp; Save {previews.length} Task(s)
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
