import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { TaskProvider } from '@/context/TaskContext';
import { CategoryProvider } from '@/context/CategoryContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { AppLayout } from '@/components/layout/AppLayout';

export const metadata: Metadata = {
  title: 'TICKTICK - Smart Task & Productivity Management System',
  description: 'Manage your work with intelligent precision using TICKTICK.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <AuthProvider>
          <CategoryProvider>
            <TaskProvider>
              <NotificationProvider>
                <AppLayout>
                  {children}
                </AppLayout>
              </NotificationProvider>
            </TaskProvider>
          </CategoryProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
