'use client';
import React, { useEffect, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { clearNoteViewSession } from '@/services/biometrics';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';
import styles from './AppLayout.module.css';

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isMounted, setIsMounted] = useState(false);
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted) {
      const prev = prevPathnameRef.current;
      const wasInNoteDetail = prev.startsWith('/notes/') && prev !== '/notes';
      const isStillInNoteDetail = pathname.startsWith('/notes/') && pathname !== '/notes';

      // Auto re-lock ONLY when actually navigating away from a note detail view
      if (wasInNoteDetail && !isStillInNoteDetail) {
        clearNoteViewSession();
      }
      prevPathnameRef.current = pathname;

      const publicPaths = ['/login', '/register', '/admin/login'];
      const search = typeof window !== 'undefined' ? window.location.search : '';
      const hasInvite = search.includes('acceptInvite=');

      if (!user && !publicPaths.includes(pathname)) {
        if (pathname.startsWith('/admin')) {
          router.push('/admin/login');
        } else if (hasInvite) {
          router.push(`/register${search}`);
        } else {
          router.push('/login');
        }
      } else if (user && publicPaths.includes(pathname)) {
        if (hasInvite) {
          router.push(`/team${search}`);
        } else if (user.role === 'admin') {
          router.push('/admin');
        } else {
          router.push('/');
        }
      }
    }
  }, [user, pathname, router, isMounted]);

  if (!isMounted) {
    return null;
  }

  const isPublicPage = ['/login', '/register', '/admin/login'].includes(pathname);

  if (isPublicPage) {
    return <main className={styles.publicMain}>{children}</main>;
  }

  if (!user) {
    return null;
  }

  return (
    <div className={styles.layout}>
      <Sidebar />
      <div className={styles.mainContent}>
        <TopNav />
        <main className={styles.pageContent}>
          <div className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
