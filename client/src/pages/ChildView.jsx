import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';
import DepartModal from '../components/DepartModal';

export default function ChildView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [child, setChild] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [lightbox, setLightbox] = useState(null);
  const [showDepart, setShowDepart] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();

  const fetchChild = async () => {
    try {
      const { data } = await api.get(`/children/${id}`);
      setChild(data);
    } catch { toast.error('Failed to load child'); }
  };

  const fetchPhotos = async () => {
    try {
      const { data } = await api.get(`/children/${id}/photos`);
      setPhotos(data);
    } catch { toast.error('Failed to load photos'); }
  };

  useEffect(() => { fetchChild(); fetchPhotos(); }, [id]);

  const handleUpload = async (e) => {
    const files = e.target.files;
    if (!files.length) return;
    setUploading(true);
    const formData = new FormData();
    Array.from(files).forEach(f => formData.append('photos', f));
    try {
      await api.post(`/children/${id}/photos`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success(`${files.length} photo(s) uploaded`);
      fetchPhotos();
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); fileRef.current.value = ''; }
  };

  const handleDeletePhoto = async (photoId) => {
    if (!confirm('Delete this photo?')) return;
    try {
      await api.delete(`/children/photos/${photoId}`);
      toast.success('Photo deleted');
      setPhotos(p => p.filter(x => x.id !== photoId));
    } catch { toast.error('Failed to delete photo'); }
  };

  if (!child) return <div className="loading">Loading...</div>;

  const allPhotos = [
    ...(child.photo ? [{ id: 'main', path: child.photo, isMain: true }] : []),
    ...photos,
  ];

  return (
    <div className="child-view">
      <div className="child-view-header">
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/children')}>← Back</button>
        <div className="child-view-actions">
          {child.status === 'Active' && (
            <button className="btn btn-warning btn-sm" onClick={() => setShowDepart(true)}>Mark as Departed</button>
          )}
        </div>
      </div>

      <div className="child-view-body">
        {/* Left: Profile + Details */}
        <div className="child-profile-card">
          <div className="child-profile-photo">
            {child.photo
              ? <img src={`http://localhost:5000${child.photo}`} alt={child.name} />
              : <div className="profile-avatar-placeholder">{child.name[0]}</div>
            }
            <span className={`profile-status badge badge-${child.status.toLowerCase()}`}>{child.status}</span>
          </div>

          <h2 className="child-profile-name">{child.name}</h2>
          <p className="child-profile-sub">{child.sex} · {child.age} years old</p>

          <div className="child-details-grid">
            <div className="detail-item">
              <span className="detail-label">Date Registered</span>
              <span className="detail-value">{new Date(child.date_registered).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">From Where</span>
              <span className="detail-value">{child.from_where || '—'}</span>
            </div>
            <div className="detail-item full">
              <span className="detail-label">Reason for Admission</span>
              <span className="detail-value">{child.reason_for_admission || '—'}</span>
            </div>
            <div className="detail-item full">
              <span className="detail-label">Description</span>
              <span className="detail-value">{child.description || '—'}</span>
            </div>
            {child.status === 'Departed' && (
              <>
                <div className="detail-item">
                  <span className="detail-label">Departure Date</span>
                  <span className="detail-value">{new Date(child.departure_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                </div>
                <div className="detail-item full">
                  <span className="detail-label">Departure Reason</span>
                  <span className="detail-value">{child.departure_reason || '—'}</span>
                </div>
              </>
            )}
            <div className="detail-item">
              <span className="detail-label">Record Created</span>
              <span className="detail-value">{new Date(child.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            </div>
          </div>
        </div>

        {/* Right: Photo Gallery */}
        <div className="child-gallery-card">
          <div className="gallery-header">
            <h3>Photo Gallery <span className="gallery-count">{allPhotos.length}</span></h3>
            <button className="btn btn-primary btn-sm" onClick={() => fileRef.current.click()} disabled={uploading}>
              {uploading ? 'Uploading...' : '+ Add Photos'}
            </button>
            <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleUpload} style={{ display: 'none' }} />
          </div>

          {allPhotos.length === 0 ? (
            <div className="gallery-empty" onClick={() => fileRef.current.click()}>
              <span>📷</span>
              <p>No photos yet. Click to upload.</p>
            </div>
          ) : (
            <div className="gallery-grid">
              {allPhotos.map((p, i) => (
                <div key={p.id} className="gallery-item" onClick={() => setLightbox(i)}>
                  <img src={`http://localhost:5000${p.path}`} alt={`photo-${i}`} />
                  {p.isMain && <span className="gallery-main-badge">Main</span>}
                  {!p.isMain && (
                    <button className="gallery-delete-btn" onClick={e => { e.stopPropagation(); handleDeletePhoto(p.id); }}>✕</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div className="lightbox" onClick={() => setLightbox(null)}>
          <button className="lightbox-close">✕</button>
          <button className="lightbox-nav lightbox-prev" onClick={e => { e.stopPropagation(); setLightbox(i => (i - 1 + allPhotos.length) % allPhotos.length); }}>‹</button>
          <img src={`http://localhost:5000${allPhotos[lightbox].path}`} alt="lightbox" onClick={e => e.stopPropagation()} />
          <button className="lightbox-nav lightbox-next" onClick={e => { e.stopPropagation(); setLightbox(i => (i + 1) % allPhotos.length); }}>›</button>
          <p className="lightbox-counter">{lightbox + 1} / {allPhotos.length}</p>
        </div>
      )}

      {showDepart && (
        <DepartModal child={child} onClose={() => setShowDepart(false)} onSaved={() => { setShowDepart(false); fetchChild(); }} />
      )}
    </div>
  );
}
