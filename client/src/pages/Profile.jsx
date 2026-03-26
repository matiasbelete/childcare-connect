import { useState, useEffect, useRef } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { admin, updateAdmin } = useAuth();
  const [info, setInfo] = useState({ name: '', email: '', created_at: '' });
  const [pwd, setPwd] = useState({ current_password: '', new_password: '', confirm: '' });
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [loadingPwd, setLoadingPwd] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileRef = useRef();

  useEffect(() => {
    api.get('/auth/me').then(r => setInfo({ name: r.data.name, email: r.data.email, created_at: r.data.created_at }));
  }, []);

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingAvatar(true);
    const formData = new FormData();
    formData.append('avatar', file);
    try {
      const { data } = await api.put('/auth/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      updateAdmin(data.token, data.admin);
      toast.success('Profile picture updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingAvatar(false);
      fileRef.current.value = '';
    }
  };

  const handleInfoSubmit = async (e) => {
    e.preventDefault();
    setLoadingInfo(true);
    try {
      const { data } = await api.put('/auth/profile', { name: info.name, email: info.email });
      updateAdmin(data.token, data.admin);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally { setLoadingInfo(false); }
  };

  const handlePwdSubmit = async (e) => {
    e.preventDefault();
    if (pwd.new_password !== pwd.confirm) return toast.error('Passwords do not match');
    setLoadingPwd(true);
    try {
      await api.put('/auth/password', { current_password: pwd.current_password, new_password: pwd.new_password });
      toast.success('Password changed successfully');
      setPwd({ current_password: '', new_password: '', confirm: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally { setLoadingPwd(false); }
  };

  return (
    <div className="profile-page">
      <h2 className="page-title">Profile Management</h2>

      <div className="profile-grid">
        <div className="profile-card">
          <div className="profile-avatar-wrap" onClick={() => fileRef.current.click()}>
            {admin?.avatar
              ? <img src={`http://localhost:5000${admin.avatar}`} alt="avatar" className="profile-avatar-img" />
              : <div className="profile-avatar-big">{admin?.name?.[0]?.toUpperCase()}</div>
            }
            <div className="profile-avatar-overlay">
              {uploadingAvatar ? '...' : '📷'}
            </div>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatarChange} style={{ display: 'none' }} />
          </div>
          <p className="profile-avatar-hint">Click to change photo</p>
          <h3 className="profile-name">{admin?.name}</h3>
          <p className="profile-email">{admin?.email}</p>
          {info.created_at && (
            <p className="profile-since">Member since {new Date(info.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          )}
        </div>

        <div className="profile-forms">
          <div className="profile-section">
            <h3 className="profile-section-title">Personal Information</h3>
            <form onSubmit={handleInfoSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>Full Name</label>
                  <input value={info.name} onChange={e => setInfo({ ...info, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Email Address</label>
                  <input type="email" value={info.email} onChange={e => setInfo({ ...info, email: e.target.value })} required />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loadingInfo}>
                {loadingInfo ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>

          <div className="profile-section">
            <h3 className="profile-section-title">Change Password</h3>
            <form onSubmit={handlePwdSubmit}>
              <div className="form-group">
                <label>Current Password</label>
                <input type="password" value={pwd.current_password} onChange={e => setPwd({ ...pwd, current_password: e.target.value })} required placeholder="••••••••" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>New Password</label>
                  <input type="password" value={pwd.new_password} onChange={e => setPwd({ ...pwd, new_password: e.target.value })} required placeholder="••••••••" />
                </div>
                <div className="form-group">
                  <label>Confirm New Password</label>
                  <input type="password" value={pwd.confirm} onChange={e => setPwd({ ...pwd, confirm: e.target.value })} required placeholder="••••••••" />
                </div>
              </div>
              <button type="submit" className="btn btn-warning" disabled={loadingPwd}>
                {loadingPwd ? 'Updating...' : 'Change Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
