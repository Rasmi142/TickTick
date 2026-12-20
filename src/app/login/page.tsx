'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import styles from './Login.module.css';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [inviteTeamId, setInviteTeamId] = useState('');
  const [inviteBanner, setInviteBanner] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tid = params.get('acceptInvite') || '';
    const invitedEmail = params.get('email') || '';
    if (invitedEmail) setEmail(invitedEmail);
    if (tid) {
      setInviteTeamId(tid);
      setInviteBanner('Sign in to accept your Team Workspace invitation. New to TICKTICK? Use "Sign up" below to set your password.');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        throw new Error('Please enter both email and password');
      }
      
      const { default: api } = await import('@/services/api');
      const res = await api.post('/auth/login', { email: cleanEmail, password });
      
      const { token, user } = res.data;
      if (user._id) user.id = user._id;
      login(token, user);

      if (inviteTeamId) {
        try {
          await api.post('/team/accept', { teamId: inviteTeamId });
        } catch {}
        router.push(`/team?acceptInvite=${encodeURIComponent(inviteTeamId)}`);
      } else if (user.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'An error occurred during login');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      {/* Floating Animated Elements */}
      <div className={`${styles.floatingElement} ${styles.float1}`}>
         <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
      </div>
      <div className={`${styles.floatingElement} ${styles.float2}`}>
         <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
      </div>
      <div className={`${styles.floatingElement} ${styles.float3}`}>
         <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
      </div>
      <div className={`${styles.floatingElement} ${styles.float4}`}>
         <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
      </div>
      <div className={`${styles.floatingElement} ${styles.float5}`}>
         <svg width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
      </div>

      <div className={styles.card}>
        <div className={styles.header} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', marginBottom: '18px' }}>
          <img src="/TICKTICK-removebg-preview.png" alt="Logo" style={{ width: '160px', height: '56px', objectFit: 'contain' }} />
          <div>
            <h1 className="text-gradient" style={{ marginBottom: '4px' }}>Welcome Back</h1>
            <p className={styles.subtitle}>Sign in to continue to TICKTICK</p>
          </div>
        </div>

        {inviteBanner && (
          <div style={{ background: 'rgba(37, 99, 235, 0.14)', border: '1px solid rgba(59, 130, 246, 0.45)', color: '#93c5fd', padding: '12px 14px', borderRadius: '10px', marginBottom: '16px', fontSize: '0.88rem', lineHeight: 1.45 }}>
            {inviteBanner}
          </div>
        )}
        {error && <div className={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
          
          <Button 
            type="submit" 
            fullWidth 
            className={styles.submitBtn}
            isLoading={isLoading}
          >
            Sign In
          </Button>
        </form>

        <div className={styles.footer}>
          <p>
            Don&apos;t have an account?{' '}
            <Link
              href={inviteTeamId ? `/register?acceptInvite=${encodeURIComponent(inviteTeamId)}&email=${encodeURIComponent(email)}` : '/register'}
              className={styles.link}
            >
              Sign up
            </Link>
          </p>
          <p style={{ marginTop: '10px', fontSize: '0.82rem', opacity: 0.85 }}>
            Platform Administrator?{' '}
            <Link href="/admin/login" className={styles.link}>
              Admin Portal Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
