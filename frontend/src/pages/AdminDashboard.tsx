import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { AlertTriangle, CheckCircle, Clock, Users, ListTodo, TrendingUp } from 'lucide-react';

interface WorkItem {
  id: string;
  title: string;
  priority: string;
  progress: number;
  status: string;
  assignee: { id: string; email: string };
  blocking: { successor: { title: string; status: string } }[];
}

interface WorkloadMember {
  id: string;
  email: string;
  totalTasks: number;
  blocked: number;
  inProgress: number;
  done: number;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [items, setItems] = useState<WorkItem[]>([]);
  const [workload, setWorkload] = useState<WorkloadMember[]>([]);

  useEffect(() => {
    api.get('/work-items').then((r) => setItems(r.data));
    api.get('/users/workload').then((r) => setWorkload(r.data)).catch(() => {});
  }, []);

  const total = items.length;
  const blocked = items.filter((i) => i.status === 'blocked').length;
  const inProgress = items.filter((i) => i.status === 'in-progress').length;
  const done = items.filter((i) => i.status === 'done').length;
  const bottlenecks = items.filter((i) => i.blocking.length > 0 && i.status !== 'done');
  const avgProgress = total > 0 ? Math.round(items.reduce((a, b) => a + b.progress, 0) / total) : 0;

  const chartData = workload.map((m) => ({
    name: m.email.split('@')[0],
    tasks: m.totalTasks,
    blocked: m.blocked,
    done: m.done,
  }));

  const colors = ['#00d4aa', '#f39c12', '#3498db', '#e74c3c'];

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Dashboard</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>Welcome, {user?.email}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="stat-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
            <ListTodo size={16} /> Total Items
          </div>
          <div className="stat-number">{total}</div>
        </div>
        <div className="stat-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
            <AlertTriangle size={16} /> Blocked
          </div>
          <div className="stat-number" style={{ background: 'linear-gradient(135deg, #e74c3c, #c0392b)', WebkitBackgroundClip: 'text' }}>{blocked}</div>
        </div>
        <div className="stat-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
            <Clock size={16} /> In Progress
          </div>
          <div className="stat-number" style={{ background: 'linear-gradient(135deg, #f39c12, #e67e22)', WebkitBackgroundClip: 'text' }}>{inProgress}</div>
        </div>
        <div className="stat-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
            <CheckCircle size={16} /> Done
          </div>
          <div className="stat-number">{done}</div>
        </div>
        <div className="stat-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
            <TrendingUp size={16} /> Avg Progress
          </div>
          <div className="stat-number">{avgProgress}%</div>
        </div>
        <div className="stat-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
            <Users size={16} /> Team
          </div>
          <div className="stat-number">{workload.length}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Team Workload</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fill: '#9090b0', fontSize: 12 }} axisLine={{ stroke: '#2a2a44' }} />
                <YAxis tick={{ fill: '#9090b0', fontSize: 12 }} axisLine={{ stroke: '#2a2a44' }} />
                <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #2a2a44', borderRadius: 8, color: '#e8e8f0' }} />
                <Bar dataKey="tasks" radius={[4, 4, 0, 0]}>
                  {chartData.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No members yet</div>
          )}
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--accent-orange)' }}>
            ⚠️ Bottlenecks ({bottlenecks.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {bottlenecks.map((b) => (
              <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem', background: 'var(--bg-secondary)', borderRadius: 8, fontSize: '0.85rem' }}>
                <div>
                  <span style={{ fontWeight: 600 }}>{b.title}</span>
                  <span style={{ color: 'var(--text-muted)', marginLeft: '0.5rem' }}>({b.progress}%)</span>
                </div>
                <span style={{ color: 'var(--accent-orange)', fontSize: '0.75rem' }}>
                  blocking {b.blocking.length} task(s)
                </span>
              </div>
            ))}
            {bottlenecks.length === 0 && (
              <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No bottlenecks 🎉</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
