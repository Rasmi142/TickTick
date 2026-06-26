'use client';
import React, { useState } from 'react';
import { HelpCircle, Mail, MessageSquare, ChevronDown, ChevronUp, Send } from 'lucide-react';

export default function SupportPage() {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [isSubmitted, setIsSubmitted] = useState(false);

  const faqs = [
    {
      question: "How do I invite team members?",
      answer: "Navigate to the 'Team' page from the sidebar and use the 'Invite Member' button. You can also invite members to specific tasks from the Task Details view."
    },
    {
      question: "How do I create a new category?",
      answer: "Go to the Categories page using the sidebar link (or URL /categories). Click 'Create Category' to add a new grouping for your tasks."
    },
    {
      question: "Why aren't my tasks showing up on the Calendar?",
      answer: "Ensure your tasks have a 'deadline' set. Only tasks with deadlines will appear on the Timeline and Calendar views."
    },
    {
      question: "How do I change a task's priority?",
      answer: "You can click 'Edit' on any task card, or open the Task Details view, to adjust its priority, deadline, and category."
    }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.subject && formData.message) {
      setIsSubmitted(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
      setTimeout(() => setIsSubmitted(false), 5000);
    }
  };

  return (
    <div className="scroll-area animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: '24px', paddingBottom: '32px' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <h1 className="text-gradient" style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '2.5rem', fontWeight: 800 }}>
          <HelpCircle size={36} color="var(--card-blue)" /> Help & Support
        </h1>
      </header>
      <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: '600px' }}>
        Need assistance with TICKTICK? Check our frequently asked questions below or send a direct message to our support team.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', marginTop: '16px' }}>
        {/* FAQ Section */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MessageSquare size={24} color="var(--card-yellow)" /> Frequently Asked Questions
          </h2>
          {faqs.map((faq, index) => (
            <div 
              key={index} 
              style={{ 
                background: 'var(--panel-bg)', 
                borderRadius: '12px', 
                border: '1px solid rgba(255,255,255,0.05)',
                overflow: 'hidden'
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
                  color: 'white',
                  fontWeight: 600,
                  fontSize: '1rem',
                  textAlign: 'left'
                }}
              >
                {faq.question}
                {activeFaq === index ? <ChevronUp size={20} color="var(--text-muted)" /> : <ChevronDown size={20} color="var(--text-muted)" />}
              </button>
              {activeFaq === index && (
                <div style={{ padding: '0 20px 20px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Contact Form Section */}
        <div style={{ background: 'var(--panel-bg)', borderRadius: 'var(--radius-lg)', padding: '32px', border: '1px solid rgba(255,255,255,0.05)' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Mail size={24} color="var(--card-pink)" /> Contact Us
          </h2>
          
          {isSubmitted ? (
            <div className="animate-scale-in" style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid #10b981', borderRadius: '12px', padding: '24px', textAlign: 'center' }}>
              <h3 style={{ color: '#10b981', fontSize: '1.2rem', marginBottom: '8px' }}>Message Sent Successfully!</h3>
              <p style={{ color: 'var(--text-muted)' }}>Our support team will get back to you within 24 hours.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', gap: '20px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Your Name</label>
                  <input 
                    type="text" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white' }}
                    required
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Your Email</label>
                  <input 
                    type="email" 
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white' }}
                    required
                  />
                </div>
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Subject</label>
                <select 
                  value={formData.subject}
                  onChange={(e) => setFormData({...formData, subject: e.target.value})}
                  style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', cursor: 'pointer' }}
                  required
                >
                  <option value="" disabled>Select a topic...</option>
                  <option value="bug">Report a Bug</option>
                  <option value="feature">Feature Request</option>
                  <option value="billing">Billing Inquiry</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Message</label>
                <textarea 
                  value={formData.message}
                  onChange={(e) => setFormData({...formData, message: e.target.value})}
                  style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', minHeight: '120px', resize: 'vertical' }}
                  placeholder="How can we help you?"
                  required
                />
              </div>

              <button type="submit" style={{ padding: '14px', background: 'var(--card-blue)', color: '#111', fontWeight: 600, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '8px' }}>
                <Send size={18} /> Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
