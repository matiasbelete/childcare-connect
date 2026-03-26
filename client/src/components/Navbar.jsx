import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Navbar() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef();

  useEffect(() => {
    const handler = (e) => { if (!dropdownRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    logout();
    toast.success('Logged out');
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <img src="/icons8-kids-50.png" alt="logo" style={{ width: 28, height: 28, objectFit: 'contain' }} />
        Children MS
      </div>
      <div className="navbar-links">
        <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Dashboard</NavLink>
        <NavLink to="/children" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Children</NavLink>
      </div>
      <div className="navbar-user" ref={dropdownRef}>
        <button className="navbar-avatar-btn" onClick={() => setOpen(o => !o)}>
          {admin?.avatar
            ? <img src={`http://localhost:5000${admin.avatar}`} alt="avatar" className="navbar-avatar navbar-avatar-img" />
            : <div className="navbar-avatar">{admin?.name?.[0]?.toUpperCase()}</div>
          }
          <span className="navbar-name">{admin?.name}</span>
          <span className="navbar-chevron">{open ? '▲' : '▼'}</span>
        </button>
        {open && (
          <div className="navbar-dropdown">
            <div className="navbar-dropdown-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                {admin?.avatar
                  ? <img src={`http://localhost:5000${admin.avatar}`} alt="avatar" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} />
                  : <div className="navbar-avatar" style={{ width: 36, height: 36, fontSize: 16 }}>{admin?.name?.[0]?.toUpperCase()}</div>
                }
                <div>
                  <p className="dropdown-name">{admin?.name}</p>
                  <p className="dropdown-email">{admin?.email}</p>
                </div>
              </div>
            </div>
            <button className="dropdown-item" onClick={() => { navigate('/profile'); setOpen(false); }}>👤 Profile Settings</button>
            <div className="dropdown-divider" />
            <button className="dropdown-item dropdown-item-danger" onClick={handleLogout}>🚪 Logout</button>
          </div>
        )}
      </div>
    </nav>
  );
}
