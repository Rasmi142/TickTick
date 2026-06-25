'use client';

import React, { useState } from 'react';
import { Mail, Shield, User, MoreVertical, Edit2, Trash2, CheckCircle2, Clock } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';

const initialMembers = [
  { id: 1, name: 'Suhail Ahamed', email: 'suhail@example.com', role: 'Admin', status: 'Accepted', avatar: 'S', joinedAt: '2023-10-12' },
  { id: 2, name: 'Alex Johnson', email: 'alex@example.com', role: 'Editor', status: 'Accepted', avatar: 'A', joinedAt: '2023-11-05' },
  { id: 3, name: 'Maria Garcia', email: 'maria@example.com', role: 'Viewer', status: 'Pending', avatar: 'M', joinedAt: '-' },
  { id: 4, name: 'John Doe', email: 'john.d@example.com', role: 'Editor', status: 'Pending', avatar: 'J', joinedAt: '-' },
];

export const TeamMembers = () => {
  const [members, setMembers] = useState(initialMembers);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<any>(null);

  const handleEdit = (member: any) => {
    setSelectedMember(member);
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (member: any) => {
    setSelectedMember(member);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    setMembers(members.filter(m => m.id !== selectedMember.id));
    setIsDeleteModalOpen(false);
    setSelectedMember(null);
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    setMembers(members.map(m => m.id === selectedMember.id ? selectedMember : m));
    setIsEditModalOpen(false);
    setSelectedMember(null);
  };

  return (
    <div className="animate-fade-in" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '8px' }}>Team Management</h1>
          <p className="text-muted">Manage your team members, roles, and pending invitations.</p>
        </div>
        <button className="pill-button bg-blue" style={{ padding: '10px 20px', color: '#111' }}>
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
            {members.map((member, idx) => (
              <tr key={member.id} style={{ borderBottom: idx === members.length - 1 ? 'none' : '1px solid rgba(255,255,255,0.03)', transition: 'background 0.2s' }}>
                <td style={{ padding: '16px 24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--card-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#111', fontWeight: 700, fontSize: '1.2rem' }}>
                      {member.avatar}
                    </div>
                    <div>
                      <h4 style={{ fontWeight: 600, margin: 0 }}>{member.name}</h4>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{member.email}</span>
                    </div>
                  </div>
                </td>
                <td style={{ padding: '16px 24px' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', background: 'rgba(255,255,255,0.05)', borderRadius: '20px', fontSize: '0.85rem', border: '1px solid rgba(255,255,255,0.05)' }}>
                    {member.role === 'Admin' ? <Shield size={14} className="text-yellow" /> : <User size={14} className="text-muted" />}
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
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                    <button onClick={() => handleEdit(member)} style={{ padding: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', color: 'var(--card-blue)', border: '1px solid rgba(255,255,255,0.05)' }}>
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => handleDeleteClick(member)} style={{ padding: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', color: '#ef4444', border: '1px solid rgba(255,255,255,0.05)' }}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Team Member">
        {selectedMember && (
          <form onSubmit={saveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Name</label>
              <input 
                type="text" 
                value={selectedMember.name} 
                onChange={(e) => setSelectedMember({...selectedMember, name: e.target.value})}
                style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white' }}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Email</label>
              <input 
                type="email" 
                value={selectedMember.email} 
                onChange={(e) => setSelectedMember({...selectedMember, email: e.target.value})}
                style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white' }}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Role</label>
              <select 
                value={selectedMember.role}
                onChange={(e) => setSelectedMember({...selectedMember, role: e.target.value})}
                style={{ width: '100%', padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white' }}
              >
                <option value="Admin" style={{color: 'black'}}>Admin</option>
                <option value="Editor" style={{color: 'black'}}>Editor</option>
                <option value="Viewer" style={{color: 'black'}}>Viewer</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
              <button type="button" onClick={() => setIsEditModalOpen(false)} style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'rgba(255,255,255,0.1)', color: 'white', fontWeight: 600 }}>Cancel</button>
              <button type="submit" style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'var(--card-blue)', color: '#111', fontWeight: 600 }}>Save Changes</button>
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
          <button onClick={() => setIsDeleteModalOpen(false)} style={{ flex: 1, padding: '12px', borderRadius: '8px', background: 'rgba(255,255,255,0.1)', color: 'white', fontWeight: 600 }}>Cancel</button>
          <button onClick={confirmDelete} style={{ flex: 1, padding: '12px', borderRadius: '8px', background: '#ef4444', color: 'white', fontWeight: 600 }}>Remove Member</button>
        </div>
      </Modal>
    </div>
  );
};
