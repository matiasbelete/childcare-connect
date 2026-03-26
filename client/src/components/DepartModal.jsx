import { useState } from 'react';
import api from '../api';
import toast from 'react-hot-toast';

export default function DepartModal({ child, onClose, onSaved }) {
  const [form, setForm] = useState({ departure_date: '', departure_reason: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.patch(`/children/${child.id}/depart`, form);
      toast.success(`${child.name} marked as departed`);
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Mark as Departed</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <p className="modal-child-name">Child: <strong>{child.name}</strong></p>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label>Departure Date *</label>
            <input type="date" value={form.departure_date} onChange={e => setForm({ ...form, departure_date: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Reason for Departure</label>
            <textarea rows={3} value={form.departure_reason} onChange={e => setForm({ ...form, departure_reason: e.target.value })} placeholder="Reason..." />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-warning" disabled={loading}>
              {loading ? 'Saving...' : 'Confirm Departure'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
