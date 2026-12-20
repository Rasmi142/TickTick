'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Lock, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import styles from '../../login/Login.module.css';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        throw new Error('Please enter both administrator email and password.');
      }

      const { default: api } = await import('@/services/api');
      const res = await api.post('/auth/admin/login', { email: cleanEmail, password });
      const { token, user } = res.data;

      if (!user || user.role !== 'admin') {
        throw new Error('Access denied. Administrator credentials required.');
      }
      if (user._id) user.id = user._id;

      login(token, user);
      router.push('/admin');
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Administrator authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={styles.container}
      style={{
        background: 'radial-gradient(circle at top right, #1e1b4b, #0f172a 55%, #09090b 100%)',
        animation: 'none',
      }}
    >
      <div
        className={styles.card}
        style={{
          border: '1px solid rgba(168, 85, 247, 0.3)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
        }}
      >
        <div
          className={styles.header}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', marginBottom: '20px' }}
        >
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '16px',
              background: 'rgba(168, 85, 247, 0.16)',
              border: '1.5px solid rgba(168, 85, 247, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#c084fc',
            }}
          >
            <ShieldCheck size={28} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#ffffff', WebkitTextFillColor: '#ffffff', background: 'none', margin: '0 0 4px 0' }}>
              Admin Portal Sign In
            </h1>
            <p className={styles.subtitle} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', margin: 0 }}>
              <Lock size={13} /> Restricted Infrastructure Governance Access
            </p>
          </div>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <Input
            label="Administrator Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@ticktick.com"
            required
          />
          <Input
            label="Administrator Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />

          <Button
            type="submit"
            fullWidth
            isLoading={isLoading}
            style={{
              marginTop: '10px',
              background: 'linear-gradient(135deg, #a855f7, #3b82f6)',
              color: '#ffffff',
              fontWeight: 700,
              border: 'none',
            }}
          >
            Sign In to Admin Console
          </Button>
        </form>

        <div className={styles.footer} style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px', marginTop: '22px' }}>
          <p style={{ margin: '0 0 10px 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Administrator accounts are provisioned internally — public registration is disabled.
          </p>
          <Link
            href="/login"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--card-blue)', fontWeight: 600, fontSize: '0.88rem' }}
          >
            <ArrowLeft size={14} /> Standard User Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
