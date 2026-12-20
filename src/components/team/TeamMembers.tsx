'use client';

import React, { useState, useEffect } from 'react';
import {
  Mail,
  Shield,
  User,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  Copy,
  Link as LinkIcon,
  Save,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/context/AuthContext';
import { getFrontendOrigin } from '@/config/env';
import api from '@/services/api';

export const TeamMembers = () => {
  const { user, canManageTeam, workspaceRole } = useAuth();
  const [teamId, setTeamId] = useState<string>('');
  const [teamName, setTeamName] = useState<string>('My Workspace');
  const [editingTeamName, setEditingTeamName] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Viewer');
  const [inviteBanner, setInviteBanner] = useState<{ message: string; link?: string } | null>(null);
  const [inviting, setInviting] = useState(false);

  const fetchTeamWorkspace = async () => {
    try {
      const res = await api.get('/team');
      if (res.data && Array.isArray(res.data.members)) {
        setTeamId(res.data.teamId || '');
        setTeamName(res.data.teamName || 'My Workspace');
        setMembers(res.data.members);
      } else if (Array.isArray(res.data)) {
        setMembers(res.data);
      }
    } catch (error) {
      console.error('Failed to fetch team members', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const checkInviteParamAndFetch = async () => {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const acceptTeamId = params.get('acceptInvite');
        if (acceptTeamId) {
          try {
            await api.post('/team/accept', { teamId: acceptTeamId });
            setInviteBanner({ message: 'You have joined the team workspace!' });
            window.history.replaceState({}, '', '/team');
          } catch { }
        }
      }
      await fetchTeamWorkspace();
    };

    checkInviteParamAndFetch();
  }, [user?.name, user?.email]);

  const handleSaveTeamName = async () => {
    if (!teamName.trim()) return;
    try {
      const res = await api.put('/team', { teamName: teamName.trim() });
      setTeamName(res.data?.teamName || teamName.trim());
      setEditingTeamName(false);
    } catch (err) {
      console.error('Failed to rename team', err);
    }
  };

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
      const targetId = selectedMember.id || selectedMember.userId || selectedMember._id;
      const res = await api.delete(`/team/members/${targetId}`);
      setMembers(Array.isArray(res.data) ? res.data : []);
      setIsDeleteModalOpen(false);
      setSelectedMember(null);
    } catch (error) {
      console.error('Failed to delete member', error);
    }
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const targetId = selectedMember.id || selectedMember.userId || selectedMember._id;
      const res = await api.put(`/team/members/${targetId}`, { role: selectedMember.role });
      setMembers(Array.isArray(res.data) ? res.data : []);
      setIsEditModalOpen(false);
      setSelectedMember(null);
    } catch (error) {
      console.error('Failed to edit member', error);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      const cleanEmail = inviteEmail.trim();
      const res = await api.post('/team/invite', { email: cleanEmail, role: inviteRole });
      setMembers(Array.isArray(res.data) ? res.data : []);

      const base = getFrontendOrigin();
      const accessLink = `${base}/team?acceptInvite=${teamId || 'workspace'}&email=${encodeURIComponent(cleanEmail)}`;

      setInviteBanner({
        message: `Invitation email dispatched to ${cleanEmail}!`,
        link: accessLink,
      });
      setIsInviteModalOpen(false);
      setInviteEmail('');
      setInviteRole('Viewer');
    } catch (error: any) {
      console.error('Failed to invite member', error);
      alert(error?.response?.data?.message || 'Failed to invite member');
    } finally {
      setInviting(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '24px' }}>Loading team members...</div>;
  }

  return (
    <div className="animate-fade-in" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
            {editingTeamName ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  style={{ fontSize: '1.35rem', fontWeight: 700, padding: '6px 12px', borderRadius: '10px', background: 'var(--border)', border: '1px solid var(--border-strong)', color: 'var(--foreground)' }}
                />
                <button
                  onClick={handleSaveTeamName}
                  style={{ padding: '8px 12px', borderRadius: '10px', background: 'var(--card-green)', color: '#111', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                >
                  <Save size={15} /> Save
                </button>
              </div>
            ) : (
              <>
                <h1 style={{ fontSize: '1.8rem', fontWeight: 700, margin: 0 }}>{teamName}</h1>
                {canManageTeam && (
                  <button
                    onClick={() => setEditingTeamName(true)}
                    style={{ color: 'var(--text-muted)', padding: '6px', borderRadius: '8px' }}
                    title="Rename Team Workspace"
                  >
                    <Edit2 size={16} />
                  </button>
                )}
              </>
            )}
          </div>
          <p className="text-muted">
            {canManageTeam
              ? 'Manage team members, roles, and send direct email invitations.'
              : `Your workspace role: ${workspaceRole} (read-only membership view)`}
          </p>
        </div>
        {canManageTeam && (
          <button
            onClick={() => setIsInviteModalOpen(true)}
            className="pill-button"
            style={{ padding: '10px 20px', color: '#111', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', border: 'none', background: 'var(--sidebar-yellow)' }}
          >
            <Mail size={16} /> Invite Member
          </button>
        )}
      </div>

      {inviteBanner && (
        <div style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.35)', color: '#10b981', padding: '14px 18px', borderRadius: '14px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
            <CheckCircle2 size={18} />
            <span>{inviteBanner.message}</span>
          </div>
          {inviteBanner.link && (
            <button
              onClick={() => {
                navigator.clipboard.writeText(inviteBanner.link!);
              }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(16, 185, 129, 0.2)', color: '#10b981', padding: '6px 12px', borderRadius: '999px', fontSize: '0.82rem', fontWeight: 700 }}
            >
              <LinkIcon size={13} /> Copy Direct Access Link <Copy size={12} />
            </button>
          )}
        </div>
      )}

      <div style={{ background: 'var(--panel-bg)', borderRadius: '16px', border: '1px solid var(--border)', overflowX: 'auto', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' }}>
        <table style={{ width: '100%', minWidth: '640px', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)' }}>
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
              members.map((member, idx) => {
                const displayName = member.name || (member.email ? member.email.split('@')[0] : 'Member');
                const rawAvatar = typeof member.avatar === 'string' && member.avatar.trim()
                  ? member.avatar.trim()
                  : displayName.charAt(0).toUpperCase();
                const isImageAvatar = rawAvatar.startsWith('http') || rawAvatar.startsWith('data:') || rawAvatar.startsWith('/');
                const memberKey = member.id || member.userId || member._id || `member-${idx}`;
                const isActiveStatus = member.status === 'Accepted' || member.status === 'Active';

                return (
                  <tr key={memberKey} style={{ borderBottom: idx === members.length - 1 ? 'none' : '1px solid var(--border)', transition: 'background 0.2s' }}>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--card-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#111', fontWeight: 700, fontSize: '1.1rem', overflow: 'hidden', flexShrink: 0 }}>
                          {isImageAvatar ? <img src={rawAvatar} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : rawAvatar}
                        </div>
                        <div>
                          <h4 style={{ fontWeight: 600, margin: 0 }}>{displayName}</h4>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{member.email}</span>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', background: 'var(--border)', borderRadius: '20px', fontSize: '0.85rem', border: '1px solid var(--border)' }}>
                        {(member.role === 'Admin' || member.role === 'Owner') ? <Shield size={14} className="text-yellow" /> : <User size={14} className="text-muted" />}
                        {member.role}
                      </div>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      {isActiveStatus ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#10b981', fontSize: '0.85rem' }}>
                          <CheckCircle2 size={14} /> {member.status || 'Active'}
                        </div>
                      ) : (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#f59e0b', fontSize: '0.85rem' }}>
                          <Clock size={14} /> {member.status || 'Pending'}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '16px 24px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                      {member.joinedAt ? (new Date(member.joinedAt).toLocaleDateString() === 'Invalid Date' ? String(member.joinedAt) : new Date(member.joinedAt).toLocaleDateString()) : '—'}
                    </td>
                    <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                      {canManageTeam && member.role !== 'Owner' && (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                          <button onClick={() => handleEdit(member)} style={{ padding: '8px', background: 'var(--border)', borderRadius: '8px', color: 'var(--card-blue)', border: '1px solid var(--border)', cursor: 'pointer' }}>
                            <Edit2 size={16} />
                          </button>
                          <button onClick={() => handleDeleteClick(member)} style={{ padding: '8px', background: 'var(--border)', borderRadius: '8px', color: '#ef4444', border: '1px solid var(--border)', cursor: 'pointer' }}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Invite Modal */}
      <Modal isOpen={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)} title="Invite Team Member">
        <form onSubmit={handleInvite} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>
            An invitation email containing a direct workspace access link will be sent immediately.
          </p>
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
          <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
            <Button type="button" onClick={() => setIsInviteModalOpen(false)} variant="ghost" style={{ flex: 1 }}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={inviting} style={{ flex: 1 }}>Send Invite Email</Button>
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
                onChange={(val) => setSelectedMember({ ...selectedMember, role: val })}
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
          Are you sure you want to remove <strong style={{ color: 'var(--foreground)' }}>{selectedMember?.name}</strong> from the team? This action cannot be undone.
        </p>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Button type="button" onClick={() => setIsDeleteModalOpen(false)} variant="ghost" style={{ flex: 1 }}>Cancel</Button>
          <button type="button" onClick={confirmDelete} style={{ flex: 1, padding: '12px', borderRadius: '8px', background: '#ef4444', color: 'white', fontWeight: 600, border: 'none', cursor: 'pointer' }}>Remove Member</button>
        </div>
      </Modal>
    </div>
  );
};
