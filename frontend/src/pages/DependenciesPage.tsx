import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Plus, Trash2, AlertCircle } from 'lucide-react';

interface WorkItemRef {
  id: string;
  title: string;
  progress: number;
  status: string;
}

interface Dependency {
  id: string;
  type: string;
  threshold: number;
  predecessor: WorkItemRef;
  successor: WorkItemRef;
}

export default function DependenciesPage() {
  const [deps, setDeps] = useState<Dependency[]>([]);
  const [items, setItems] = useState<WorkItemRef[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ predecessorId: '', successorId: '', type: 'full', threshold: 100 });
  const [error, setError] = useState('');

  const fetchDeps = async () => {
    const { data } = await api.get('/dependencies');
    setDeps(data);
  };

  const fetchItems = async () => {
    const { data } = await api.get('/work-items');
    setItems(data);
  };

  useEffect(() => { fetchDeps(); fetchItems(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/dependencies', form);
      setShowModal(false);
      setForm({ predecessorId: '', successorId: '', type: 'full', threshold: 100 });
      fetchDeps();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed');
    }
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/dependencies/${id}`);
    fetchDeps();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Dependencies</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>Manage task dependency links</p>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={18} /> Add Dependency
        </button>
      </div>

      <div style={{ display: 'grid', gap: '0.75rem' }}>
        {deps.map((dep) => {
          const met = dep.type === 'full'
            ? dep.predecessor.progress >= 100
            : dep.predecessor.progress >= dep.threshold;
          return (
            <div key={dep.id} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{dep.predecessor.title}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Progress: {dep.predecessor.progress}%</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem' }}>
                  <span style={{ fontSize: '1.2rem' }}>→</span>
                  <span className={`badge ${dep.type === 'full' ? 'badge-critical' : 'badge-medium'}`}>
                    {dep.type === 'full' ? 'FULL' : `≥${dep.threshold}%`}
                  </span>
                  <span style={{ fontSize: '0.7rem', fontWeight: 600, color: met ? 'var(--accent-teal)' : 'var(--accent-red)' }}>
                    {met ? '✓ MET' : '✗ UNMET'}
                  </span>
                </div>
                <div style={{ flex: 1, textAlign: 'right' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{dep.successor.title}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status: {dep.successor.status}</div>
                </div>
              </div>
              <button onClick={() => handleDelete(dep.id)} style={{ background: 'none', color: 'var(--text-muted)', padding: 8, marginLeft: '1rem' }}>
                <Trash2 size={16} />
              </button>
            </div>
          );
        })}
        {deps.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>No dependencies defined yet.</div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem' }}>Add Dependency</h2>
            {error && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(231, 76, 60, 0.1)', border: '1px solid rgba(231, 76, 60, 0.3)', borderRadius: 8, padding: '0.75rem', marginBottom: '1rem', color: 'var(--accent-red)', fontSize: '0.85rem' }}>
                <AlertCircle size={16} /> {error}
              </div>
            )}
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.375rem' }}>Predecessor (blocks)</label>
                <select value={form.predecessorId} onChange={(e) => setForm({ ...form, predecessorId: e.target.value })} required style={{ width: '100%' }}>
                  <option value="">Select task...</option>
                  {items.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.375rem' }}>Successor (is blocked)</label>
                <select value={form.successorId} onChange={(e) => setForm({ ...form, successorId: e.target.value })} required style={{ width: '100%' }}>
                  <option value="">Select task...</option>
                  {items.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.375rem' }}>Type</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, threshold: e.target.value === 'full' ? 100 : form.threshold })} style={{ width: '100%' }}>
                  <option value="full">Full (predecessor must be 100%)</option>
                  <option value="partial">Partial (predecessor must reach threshold)</option>
                </select>
              </div>
              {form.type === 'partial' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.375rem' }}>Threshold: {form.threshold}%</label>
                  <input type="range" min={0} max={100} value={form.threshold} onChange={(e) => setForm({ ...form, threshold: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: 'var(--accent-teal)' }} />
                </div>
              )}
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
