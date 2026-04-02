import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { Plus, AlertTriangle, CheckCircle, Clock, Trash2 } from 'lucide-react';

interface WorkItem {
  id: string;
  title: string;
  description: string;
  priority: string;
  progress: number;
  status: string;
  blockedReason: string | null;
  assigneeId: string;
  assignee: { id: string; email: string; role: string };
  skills: { id: string; skill: string }[];
  blocking: { id: string; successor: { id: string; title: string; status: string } }[];
  blockedBy: { id: string; predecessor: { id: string; title: string; status: string; progress: number } }[];
}

interface Member {
  id: string;
  email: string;
  role: string;
  skills: string[];
}

export default function WorkItemsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [items, setItems] = useState<WorkItem[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', assigneeId: '', skills: '' });
  const [error, setError] = useState('');

  const fetchItems = async () => {
    const { data } = await api.get('/work-items');
    setItems(data);
  };

  const fetchMembers = async () => {
    if (!isAdmin) return;
    try {
      const { data } = await api.get('/users');
      setMembers(data.filter((u: Member) => u.role !== 'admin'));
    } catch { /* ignored */ }
  };

  useEffect(() => { fetchItems(); fetchMembers(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/work-items', {
        title: form.title,
        description: form.description,
        priority: form.priority,
        assigneeId: form.assigneeId,
        skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setShowModal(false);
      setForm({ title: '', description: '', priority: 'medium', assigneeId: '', skills: '' });
      fetchItems();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to create');
    }
  };

  const handleUpdateProgress = async (id: string, progress: number) => {
    await api.patch(`/work-items/${id}`, { progress });
    fetchItems();
  };

  const handleMarkBlocked = async (id: string) => {
    const reason = prompt('Why is this task blocked?');
    if (reason === null) return;
    await api.patch(`/work-items/${id}`, { status: 'blocked', blockedReason: reason });
    fetchItems();
  };

  const handleUnblock = async (id: string) => {
    await api.patch(`/work-items/${id}`, { status: 'in-progress', blockedReason: null });
    fetchItems();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this work item?')) return;
    await api.delete(`/work-items/${id}`);
    fetchItems();
  };

  const statusIcon = (status: string) => {
    if (status === 'blocked') return <AlertTriangle size={14} style={{ color: 'var(--accent-red)' }} />;
    if (status === 'done') return <CheckCircle size={14} style={{ color: 'var(--accent-teal)' }} />;
    return <Clock size={14} style={{ color: 'var(--accent-orange)' }} />;
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Work Items</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            {isAdmin ? 'Manage all tasks and assignments' : 'Your assigned tasks'}
          </p>
        </div>
        {isAdmin && (
          <button className="btn-primary" onClick={() => setShowModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Plus size={18} /> New Work Item
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gap: '1rem' }}>
        {items.map((item) => (
          <div key={item.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {statusIcon(item.status)}
                <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{item.title}</h3>
                <span className={`badge badge-${item.priority}`}>{item.priority}</span>
                <span className={`badge badge-${item.status}`}>{item.status}</span>
              </div>
              {isAdmin && (
                <button onClick={() => handleDelete(item.id)} style={{ background: 'none', color: 'var(--text-muted)', padding: 4 }}>
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>{item.description}</p>

            {item.blockedReason && (
              <div style={{ background: 'rgba(231, 76, 60, 0.1)', border: '1px solid rgba(231, 76, 60, 0.2)', borderRadius: 8, padding: '0.5rem 0.75rem', marginBottom: '0.75rem', fontSize: '0.8rem', color: 'var(--accent-red)' }}>
                Blocked: {item.blockedReason}
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Progress</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-teal)' }}>{item.progress}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-bar-fill" style={{ width: `${item.progress}%` }} />
                </div>
              </div>
              {(isAdmin || item.assigneeId === user?.id) && item.status !== 'done' && (
                <input type="range" min={0} max={100} value={item.progress}
                  onChange={(e) => handleUpdateProgress(item.id, Number(e.target.value))}
                  style={{ width: 100, accentColor: 'var(--accent-teal)' }} />
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '0.5rem' }}>
              {item.skills.map((s) => (
                <span key={s.id} style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 6, padding: '0.15rem 0.5rem', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                  {s.skill}
                </span>
              ))}
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                → {item.assignee.email}
              </span>
            </div>

            {item.blocking.length > 0 && (
              <div style={{ fontSize: '0.75rem', color: 'var(--accent-orange)', marginTop: '0.5rem' }}>
                ⚠️ Blocking: {item.blocking.map((b) => b.successor.title).join(', ')}
              </div>
            )}

            {(item.assigneeId === user?.id || isAdmin) && item.status !== 'done' && (
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                {item.status !== 'blocked' && (
                  <button className="btn-danger" onClick={() => handleMarkBlocked(item.id)} style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}>
                    Mark Blocked
                  </button>
                )}
                {item.status === 'blocked' && (
                  <button className="btn-secondary" onClick={() => handleUnblock(item.id)} style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}>
                    Unblock
                  </button>
                )}
              </div>
            )}
          </div>
        ))}

        {items.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            No work items yet.
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem' }}>New Work Item</h2>
            {error && <div style={{ color: 'var(--accent-red)', fontSize: '0.85rem', marginBottom: '1rem' }}>{error}</div>}
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required style={{ width: '100%' }} />
              <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required style={{ width: '100%', minHeight: 80 }} />
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} style={{ width: '100%' }}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
              <select value={form.assigneeId} onChange={(e) => setForm({ ...form, assigneeId: e.target.value })} required style={{ width: '100%' }}>
                <option value="">Assign to...</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.email}</option>)}
              </select>
              <input placeholder="Required skills (comma-separated)" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} style={{ width: '100%' }} />
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
