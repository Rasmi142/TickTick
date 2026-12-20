'use client';
import React, { useState, useEffect } from 'react';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';
import { HelpCircle, Mail, MessageSquare, ChevronDown, ChevronUp, Send, ExternalLink } from 'lucide-react';

export default function SupportPage() {
  const { user } = useAuth();
  const { fetchNotifications } = useNotification();
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        name: prev.name || user.name || '',
        email: prev.email || user.email || '',
      }));
    }
  }, [user]);

  const faqs = [
    {
      question: 'How do I invite team members?',
      answer: "Navigate to the 'Team' page from the sidebar and use the 'Invite Member' button. You can assign Admin, Editor, or Viewer roles.",
    },
    {
      question: 'How do I create a new category?',
      answer: "Go to the Categories page (/categories) or create categories directly from Tasks. Each category stays private to your account.",
    },
    {
      question: "Why aren't my tasks showing up on the Calendar?",
      answer: "Ensure your tasks have a 'deadline' set. Tasks appear aligned with their exact deadline hour on the 24-hour Dashboard Calendar.",
    },
    {
      question: 'How do automated reminders and email notifications work?',
      answer: 'Express runs a scheduled Reminder Service every 60 seconds and you can configure or dispatch immediate reminder emails at /reminders.',
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!formData.subject || !formData.message) return;

    setSubmitting(true);
    try {
      const res = await api.post('/support', formData);
      setIsSubmitted(true);
      setPreviewUrl(res.data?.previewUrl || null);
      setFormData({ name: user?.name || '', email: user?.email || '', subject: '', message: '' });
      fetchNotifications();
      setTimeout(() => setIsSubmitted(false), 8000);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to send support message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="scroll-area animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: '24px', paddingBottom: '32px' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <h1 className="text-gradient" style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '2.2rem', fontWeight: 800 }}>
          <HelpCircle size={32} color="var(--card-blue)" /> Help &amp; Support
        </h1>
      </header>
      <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', maxWidth: '600px' }}>
        Need assistance with TICKTICK? Browse FAQs below or submit a live support ticket (dispatched directly via email).
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '28px', marginTop: '8px' }}>
        {/* FAQ Section */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MessageSquare size={22} color="var(--card-yellow)" /> Frequently Asked Questions
          </h2>
          {faqs.map((faq, index) => (
            <div
              key={index}
              style={{
                background: 'var(--panel-bg)',
                borderRadius: '14px',
                border: '1px solid var(--border)',
                overflow: 'hidden',
              }}
            >
              <button
                onClick={() => setActiveFaq(activeFaq === index ? null : index)}
                style={{
                  width: '100%',
                  padding: '16px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'transparent',
                  color: 'var(--foreground)',
                  fontWeight: 600,
                  fontSize: '0.98rem',
                  textAlign: 'left',
                }}
              >
                {faq.question}
                {activeFaq === index ? <ChevronUp size={20} color="var(--text-muted)" /> : <ChevronDown size={20} color="var(--text-muted)" />}
              </button>
              {activeFaq === index && (
                <div style={{ padding: '0 20px 18px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Contact Form Section */}
        <div style={{ background: 'var(--panel-bg)', borderRadius: 'var(--radius-lg)', padding: '28px', border: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Mail size={22} color="var(--card-pink)" /> Contact Us
          </h2>

          {errorMsg && (
            <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid #ef4444', color: '#f87171', padding: '12px', borderRadius: '10px', marginBottom: '16px', fontSize: '0.88rem' }}>
              {errorMsg}
            </div>
          )}

          {isSubmitted ? (
            <div className="animate-scale-in" style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid #10b981', borderRadius: '12px', padding: '24px', textAlign: 'center' }}>
              <h3 style={{ color: '#10b981', fontSize: '1.2rem', marginBottom: '8px' }}>Message Sent Successfully!</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: previewUrl ? '12px' : 0 }}>
                Your support message has been submitted and delivered to our support team (rasmioff@gmail.com).
              </p>
              {previewUrl && (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--card-blue)', fontWeight: 700, fontSize: '0.88rem' }}
                >
                  <ExternalLink size={15} /> View Email Copy
                </a>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>Your Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={{ width: '100%', padding: '12px', background: 'var(--border)', border: '1px solid var(--border-strong)', borderRadius: '8px', color: 'var(--foreground)' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>Your Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    style={{ width: '100%', padding: '12px', background: 'var(--border)', border: '1px solid var(--border-strong)', borderRadius: '8px', color: 'var(--foreground)' }}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>Subject</label>
                <select
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  style={{ width: '100%', padding: '12px', background: 'var(--border)', border: '1px solid var(--border-strong)', borderRadius: '8px', color: 'var(--foreground)', cursor: 'pointer' }}
                  required
                >
                  <option value="" disabled>Select a topic...</option>
                  <option value="Report a Bug">Report a Bug</option>
                  <option value="Feature Request">Feature Request</option>
                  <option value="Account Support">Account Support</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>Message</label>
                <textarea
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  style={{ width: '100%', padding: '12px', background: 'var(--border)', border: '1px solid var(--border-strong)', borderRadius: '8px', color: 'var(--foreground)', minHeight: '120px', resize: 'vertical' }}
                  placeholder="How can we help you?"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{ padding: '14px', background: 'var(--card-blue)', color: '#111', fontWeight: 700, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '4px' }}
              >
                <Send size={18} /> {submitting ? 'Sending Email...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
