import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import toast from 'react-hot-toast';
import ChildModal from '../components/ChildModal';
import DepartModal from '../components/DepartModal';

const defaultFilters = { search: '', status: '', sex: '', from_where: '', year: '' };

const COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'age', label: 'Age' },
  { key: 'sex', label: 'Sex' },
  { key: 'date_registered', label: 'Registered' },
  { key: 'from_where', label: 'From' },
  { key: 'status', label: 'Status' },
];

export default function Children() {
  const navigate = useNavigate();
  const [children, setChildren] = useState([]);
  const [filters, setFilters] = useState(defaultFilters);
  const [appliedFilters, setAppliedFilters] = useState(defaultFilters);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [sort, setSort] = useState('created_at');
  const [order, setOrder] = useState('DESC');
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showDepart, setShowDepart] = useState(false);
  const [selected, setSelected] = useState(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const params = {
          ...Object.fromEntries(Object.entries(appliedFilters).filter(([, v]) => v)),
          page, limit, sort, order,
        };
        const { data } = await api.get('/children', { params });
        setChildren(data.data);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      } catch {
        toast.error('Failed to load children');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [appliedFilters, page, limit, sort, order]);

  // debounce search as-you-type
  const handleSearchChange = (val) => {
    const updated = { ...filters, search: val };
    setFilters(updated);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      setAppliedFilters(updated);
    }, 400);
  };

  // dropdowns apply instantly
  const handleDropdown = (key, val) => {
    const updated = { ...filters, [key]: val };
    setFilters(updated);
    setPage(1);
    setAppliedFilters(updated);
  };

  const handleReset = () => {
    clearTimeout(debounceRef.current);
    setFilters(defaultFilters);
    setAppliedFilters(defaultFilters);
    setPage(1);
  };

  const handleSort = (col) => {
    const newOrder = sort === col && order === 'ASC' ? 'DESC' : 'ASC';
    setSort(col);
    setOrder(newOrder);
    setPage(1);
  };

  const handleExport = () => {
    const params = new URLSearchParams(Object.fromEntries(Object.entries(appliedFilters).filter(([, v]) => v)));
    const token = localStorage.getItem('token');
    fetch(`http://localhost:5000/api/children/export/excel?${params}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'children_report.xlsx'; a.click(); });
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this child record?')) return;
    try {
      await api.delete(`/children/${id}`);
      toast.success('Deleted');
      setAppliedFilters(f => ({ ...f }));
    } catch { toast.error('Delete failed'); }
  };

  const refresh = () => setAppliedFilters(f => ({ ...f }));

  const SortIcon = ({ col }) => {
    if (sort !== col) return <span className="sort-icon">↕</span>;
    return <span className="sort-icon active">{order === 'ASC' ? '↑' : '↓'}</span>;
  };

  return (
    <div className="children-page">
      <div className="page-header">
        <h2 className="page-title">Children Records</h2>
        <button className="btn btn-primary" onClick={() => { setSelected(null); setShowModal(true); }}>+ Register Child</button>
      </div>

      <div className="filter-bar">
        <input
          className="search-input"
          placeholder="🔍 Search by name or origin..."
          value={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select value={filters.status} onChange={e => handleDropdown('status', e.target.value)}>
          <option value="">All Status</option>
          <option>Active</option>
          <option>Departed</option>
        </select>
        <select value={filters.sex} onChange={e => handleDropdown('sex', e.target.value)}>
          <option value="">All Gender</option>
          <option>Male</option>
          <option>Female</option>
        </select>
        <input
          placeholder="Origin..."
          value={filters.from_where}
          onChange={e => handleDropdown('from_where', e.target.value)}
        />
        <select value={filters.year} onChange={e => handleDropdown('year', e.target.value)}>
          <option value="">All Years</option>
          {Array.from({ length: new Date().getFullYear() - 2018 }, (_, i) => new Date().getFullYear() - i).map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        {Object.values(filters).some(v => v) && (
          <button className="btn btn-ghost" onClick={handleReset}>✕ Reset</button>
        )}
        <button className="btn btn-success" onClick={handleExport}>⬇ Export</button>
      </div>

      <div className="table-wrapper">
        <div className="table-meta">
          <span className="table-count">
            {loading ? 'Loading...' : total > 0 ? `Showing ${(page - 1) * limit + 1}–${Math.min(page * limit, total)} of ${total} records` : '0 records'}
          </span>
          <select className="limit-select" value={limit} onChange={e => { setLimit(Number(e.target.value)); setPage(1); }}>
            {[5, 10, 25, 50].map(n => <option key={n} value={n}>{n} per page</option>)}
          </select>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              {COLUMNS.map(col => (
                <th key={col.key} className="sortable" onClick={() => handleSort(col.key)}>
                  {col.label} <SortIcon col={col.key} />
                </th>
              ))}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="empty">Loading...</td></tr>
            ) : children.length === 0 ? (
              <tr><td colSpan={8} className="empty">No records found</td></tr>
            ) : children.map((c, i) => (
              <tr key={c.id}>
                <td className="row-num">{(page - 1) * limit + i + 1}</td>
                <td>
                  <div className="child-name-cell">
                    {c.photo
                      ? <img src={`http://localhost:5000${c.photo}`} alt={c.name} className="table-avatar" />
                      : <div className="table-avatar-placeholder">{c.name[0]}</div>
                    }
                    <strong>{c.name}</strong>
                  </div>
                </td>
                <td>{c.age}</td>
                <td><span className={`badge badge-${c.sex.toLowerCase()}`}>{c.sex}</span></td>
                <td>{new Date(c.date_registered).toLocaleDateString()}</td>
                <td>{c.from_where || '—'}</td>
                <td><span className={`badge badge-${c.status.toLowerCase()}`}>{c.status}</span></td>
                <td className="actions">
                  <button className="btn btn-xs btn-primary" onClick={() => navigate(`/children/${c.id}`)}>View</button>
                  <button className="btn btn-xs btn-secondary" onClick={() => { setSelected(c); setShowModal(true); }}>Edit</button>
                  {c.status === 'Active' && (
                    <button className="btn btn-xs btn-warning" onClick={() => { setSelected(c); setShowDepart(true); }}>Depart</button>
                  )}
                  <button className="btn btn-xs btn-danger" onClick={() => handleDelete(c.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-ghost btn-sm" onClick={() => setPage(1)} disabled={page === 1}>«</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => p - 1)} disabled={page === 1}>‹</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
              .reduce((acc, p, idx, arr) => {
                if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...');
                acc.push(p);
                return acc;
              }, [])
              .map((p, i) => p === '...'
                ? <span key={`ellipsis-${i}`} className="pagination-ellipsis">…</span>
                : <button key={p} className={`btn btn-sm ${page === p ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setPage(p)}>{p}</button>
              )}
            <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => p + 1)} disabled={page === totalPages}>›</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setPage(totalPages)} disabled={page === totalPages}>»</button>
          </div>
        )}
      </div>

      {showModal && (
        <ChildModal child={selected} onClose={() => setShowModal(false)} onSaved={() => { setShowModal(false); refresh(); }} />
      )}
      {showDepart && (
        <DepartModal child={selected} onClose={() => setShowDepart(false)} onSaved={() => { setShowDepart(false); refresh(); }} />
      )}
    </div>
  );
}
