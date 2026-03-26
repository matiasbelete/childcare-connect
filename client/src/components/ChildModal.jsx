import { useState, useRef } from 'react';
import api from '../api';
import toast from 'react-hot-toast';

const empty = { name: '', age: '', sex: 'Male', date_registered: '', from_where: '', reason_for_admission: '', description: '' };

export default function ChildModal({ child, onClose, onSaved }) {
  const [form, setForm] = useState(child ? {
    name: child.name,
    age: child.age,
    sex: child.sex,
    date_registered: child.date_registered?.split('T')[0] || '',
    from_where: child.from_where || '',
    reason_for_admission: child.reason_for_admission || '',
    description: child.description || '',
  } : empty);
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(child?.photo ? `http://localhost:5000${child.photo}` : null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef();

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handlePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      if (photo) formData.append('photo', photo);

      if (child) {
        await api.put(`/children/${child.id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Updated successfully');
      } else {
        await api.post('/children', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Child registered');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{child ? 'Edit Child' : 'Register New Child'}</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">

          <div className="photo-upload-area" onClick={() => fileRef.current.click()}>
            {preview
              ? <img src={preview} alt="preview" className="photo-preview" />
              : <div className="photo-placeholder">📷<span>Click to upload photo</span></div>
            }
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} style={{ display: 'none' }} />
          </div>
          {preview && (
            <button type="button" className="btn btn-ghost btn-sm photo-remove" onClick={() => { setPhoto(null); setPreview(null); fileRef.current.value = ''; }}>
              Remove photo
            </button>
          )}

          <div className="form-row">
            <div className="form-group">
              <label>Full Name *</label>
              <input value={form.name} onChange={e => set('name', e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Age *</label>
              <input type="number" min="0" max="18" value={form.age} onChange={e => set('age', e.target.value)} required />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Sex *</label>
              <select value={form.sex} onChange={e => set('sex', e.target.value)}>
                <option>Male</option>
                <option>Female</option>
              </select>
            </div>
            <div className="form-group">
              <label>Date Registered *</label>
              <input type="date" value={form.date_registered} onChange={e => set('date_registered', e.target.value)} required />
            </div>
          </div>
          <div className="form-group">
            <label>From Where</label>
            <input value={form.from_where} onChange={e => set('from_where', e.target.value)} placeholder="City, region, or organization" />
          </div>
          <div className="form-group">
            <label>Reason for Admission</label>
            <textarea rows={2} value={form.reason_for_admission} onChange={e => set('reason_for_admission', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Additional Description</label>
            <textarea rows={2} value={form.description} onChange={e => set('description', e.target.value)} />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : child ? 'Update' : 'Register'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
