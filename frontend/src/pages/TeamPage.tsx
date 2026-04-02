import { useState, useEffect } from 'react';
import api from '../lib/api';

interface MemberWorkload {
  id: string;
  email: string;
  skills: string[];
  totalTasks: number;
  blocked: number;
  inProgress: number;
  done: number;
}

export default function TeamPage() {
  const [members, setMembers] = useState<MemberWorkload[]>([]);

  useEffect(() => {
    api.get('/users/workload').then((r) => setMembers(r.data)).catch(() => {});
  }, []);

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Team Overview</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>Member workload and skill distribution</p>
      </div>

      <div style={{ display: 'grid', gap: '1rem' }}>
        {members.map((m) => {
          const overloaded = m.totalTasks > 5;
          return (
            <div key={m.id} className="card" style={{ borderColor: overloaded ? 'rgba(231, 76, 60, 0.5)' : undefined }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>{m.email}</div>
                  <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap', marginTop: '0.375rem' }}>
                    {m.skills.map((s) => (
                      <span key={s} style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 6, padding: '0.1rem 0.5rem', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{s}</span>
                    ))}
                  </div>
                </div>
                {overloaded && (
                  <span className="badge badge-critical" style={{ animation: 'pulse 2s infinite' }}>OVERLOADED</span>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{m.totalTasks}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Total</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-red)' }}>{m.blocked}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Blocked</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-orange)' }}>{m.inProgress}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Active</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-teal)' }}>{m.done}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Done</div>
                </div>
              </div>
            </div>
          );
        })}
        {members.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>No team members registered yet.</div>
        )}
      </div>
    </div>
  );
}
