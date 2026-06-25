import React from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopNav } from '@/components/layout/TopNav';
import { TeamMembers } from '@/components/team/TeamMembers';

export default function TeamPage() {
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <TeamMembers />
    </div>
  );
}
