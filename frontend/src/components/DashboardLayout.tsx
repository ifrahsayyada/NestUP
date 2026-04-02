import { useAuth } from '../context/AuthContext';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ListTodo, GitBranch, Users, LogOut, Network } from 'lucide-react';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const adminNav = [
    { to: '/', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
    { to: '/work-items', icon: <ListTodo size={18} />, label: 'Work Items' },
    { to: '/dependencies', icon: <GitBranch size={18} />, label: 'Dependencies' },
    { to: '/flow', icon: <Network size={18} />, label: 'Process Flow' },
    { to: '/team', icon: <Users size={18} />, label: 'Team' },
  ];

  const memberNav = [
    { to: '/', icon: <LayoutDashboard size={18} />, label: 'My Tasks' },
    { to: '/work-items', icon: <ListTodo size={18} />, label: 'All Tasks' },
  ];

  const navItems = isAdmin ? adminNav : memberNav;

  return (
    <div style={{ display: 'flex' }}>
      <aside className="sidebar">
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>
            <span style={{ background: 'var(--gradient-teal)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              NestUp
            </span>
          </div>
          <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Work Process Tracker</p>
        </div>

        <nav style={{ flex: 1 }}>
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
            {user?.email}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <span className={`badge ${isAdmin ? 'badge-critical' : 'badge-medium'}`}>
              {user?.role}
            </span>
          </div>
          <button onClick={handleLogout} className="nav-item" style={{ width: '100%', color: 'var(--accent-red)' }}>
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
