'use client';

import React, { useState, useEffect } from 'react';
import { Mail, Shield, User, Edit2, Trash2, CheckCircle2, Clock } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import api from '@/services/api';

export const TeamMembers = () => {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Viewer');

  const fetchTeamMembers = async () => {
    try {
      const res = await api.get('/team/members');
      setMembers(res.data);
    } catch (error) {
      console.error('Failed to fetch team members', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamMembers();
  }, []);

  const handleEdit = (member: any) => {
    setSelectedMember({ ...member });
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (member: any) => {
    setSelectedMember(member);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    try {
      const res = await api.delete(`/team/members/${selectedMember.id}`);
      setMembers(res.data);
      setIsDeleteModalOpen(false);
      setSelectedMember(null);
    } catch (error) {
      console.error('Failed to delete member', error);
    }
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.put(`/team/members/${selectedMember.id}`, { role: selectedMember.role });
      setMembers(res.data);
      setIsEditModalOpen(false);
      setSelectedMember(null);
    } catch (error) {
      console.error('Failed to edit member', error);
    }
  };
  
  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    try {
      const res = await api.post('/team/invite', { email: inviteEmail, role: inviteRole });
      setMembers(res.data);
      setIsInviteModalOpen(false);
      setInviteEmail('');
      setInviteRole('Viewer');
    } catch (error) {
      console.error('Failed to invite member', error);
      alert('Failed to invite member');
    }
  };

  if (loading) {
    return <div style={{ padding: '24px' }}>Loading team members...</div>;
  }

  return (
    <div className="animate-fade-in" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '8px' }}>Team Management</h1>
          <p className="text-muted">Manage your team members, roles, and pending invitations.</p>
        </div>
        <button onClick={() => setIsInviteModalOpen(true)} className="pill-button bg-blue" style={{ padding: '10px 20px', color: '#111', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Mail size={16} /> Invite Member
        </button>
      </div>

      <div style={{ background: 'var(--panel-bg)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.05)', overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
            <tr>
              <th style={{ padding: '16px 24px', color: 'var(--text-muted)', fontWeight: 500 }}>Member</th>
              <th style={{ padding: '16px 24px', color: 'var(--text-muted)', fontWeight: 500 }}>Role</th>
              <th style={{ padding: '16px 24px', color: 'var(--text-muted)', fontWeight: 500 }}>Status</th>
              <th style={{ padding: '16px 24px', color: 'var(--text-muted)', fontWeight: 500 }}>Joined</th>
              <th style={{ padding: '16px 24px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>No team members found</td></tr>
            ) : (
              members.map((member, idx) => (
                <tr key={member.id} style={{ borderBottom: idx === members.length - 1 ? 'none' : '1px solid rgba(255,255,255,0.03)', transition: 'background 0.2s' }}>
                  <td style={{ padding: '16px 24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--card-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#111', fontWeight: 700, fontSize: '1.2rem', overflow: 'hidden' }}>
                        {member.avatar.length > 2 ? <img src={member.avatar} alt="Avatar" style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : member.avatar}
                      </div>
                      <div>
                        <h4 style={{ fontWeight: 600, margin: 0 }}>{member.name}</h4>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{member.email}</span>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '16px 24px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', background: 'rgba(255,255,255,0.05)', borderRadius: '20px', fontSize: '0.85rem', border: '1px solid rgba(255,255,255,0.05)' }}>
                      {(member.role === 'Admin' || member.role === 'Owner') ? <Shield size={14} className="text-yellow" /> : <User size={14} className="text-muted" />}
                      {member.role}
                    </div>
                  </td>
                  <td style={{ padding: '16px 24px' }}>
                    {member.status === 'Accepted' ? (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#10b981', fontSize: '0.85rem' }}>
                        <CheckCircle2 size={14} /> Accepted
                      </div>
                    ) : (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#f59e0b', fontSize: '0.85rem' }}>
                        <Clock size={14} /> Pending
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '16px 24px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    {member.joinedAt}
                  </td>
                  <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                    {member.role !== 'Owner' && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <button onClick={() => handleEdit(member)} style={{ padding: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', color: 'var(--card-blue)', border: '1px solid rgba(255,255,255,0.05)', cursor: 'pointer' }}>
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => handleDeleteClick(member)} style={{ padding: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', color: '#ef4444', border: '1px solid rgba(255,255,255,0.05)', cursor: 'pointer' }}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Invite Modal */}
      <Modal isOpen={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)} title="Invite Team Member">
        <form onSubmit={handleInvite} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Email Address</label>
            <Input 
              type="email" 
              value={inviteEmail} 
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="colleague@example.com"
              required
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Role</label>
            <Select 
              value={inviteRole}
              onChange={(val) => setInviteRole(val)}
              options={[
                { value: 'Admin', label: 'Admin (Full Access)' },
                { value: 'Editor', label: 'Editor (Can manage tasks)' },
                { value: 'Viewer', label: 'Viewer (Read-only)' }
              ]}
            />
          </div>
          <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
            <Button type="button" onClick={() => setIsInviteModalOpen(false)} variant="ghost" style={{ flex: 1 }}>Cancel</Button>
            <Button type="submit" variant="primary" style={{ flex: 1 }}>Send Invite</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Team Member Role">
        {selectedMember && (
          <form onSubmit={saveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Role for {selectedMember.name}</label>
              <Select 
                value={selectedMember.role}
                onChange={(val) => setSelectedMember({...selectedMember, role: val})}
                options={[
                  { value: 'Admin', label: 'Admin (Full Access)' },
                  { value: 'Editor', label: 'Editor (Can manage tasks)' },
                  { value: 'Viewer', label: 'Viewer (Read-only)' }
                ]}
              />
            </div>
            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
              <Button type="button" onClick={() => setIsEditModalOpen(false)} variant="ghost" style={{ flex: 1 }}>Cancel</Button>
              <Button type="submit" variant="primary" style={{ flex: 1 }}>Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title="Remove Member">
        <p style={{ color: 'var(--text-muted)', marginBottom: '24px', lineHeight: 1.6 }}>
          Are you sure you want to remove <strong style={{ color: 'white' }}>{selectedMember?.name}</strong> from the team? This action cannot be undone and they will lose access to all projects.
        </p>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Button type="button" onClick={() => setIsDeleteModalOpen(false)} variant="ghost" style={{ flex: 1 }}>Cancel</Button>
          <button type="button" onClick={confirmDelete} style={{ flex: 1, padding: '12px', borderRadius: '8px', background: '#ef4444', color: 'white', fontWeight: 600, border: 'none', cursor: 'pointer' }}>Remove Member</button>
        </div>
      </Modal>
    </div>
  );
};
