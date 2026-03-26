import { useEffect, useState } from 'react';
import api from '../api';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid
} from 'recharts';

const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export default function Dashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get('/children/stats').then(r => setStats(r.data)).catch(console.error);
  }, []);

  if (!stats) return <div className="loading">Loading dashboard...</div>;

  const genderData = [
    { name: 'Male', value: stats.males },
    { name: 'Female', value: stats.females },
  ];

  const ageData = Object.entries(stats.ageGroups).map(([k, v]) => ({ name: k, count: Number(v) }));
  const monthlyData = [...stats.monthlyReg].reverse();

  return (
    <div className="dashboard">
      <h2 className="page-title">Dashboard</h2>

      <div className="kpi-grid">
        <div className="kpi-card kpi-blue">
          <span className="kpi-icon">👶</span>
          <div>
            <p className="kpi-label">Total Children</p>
            <p className="kpi-value">{stats.total}</p>
          </div>
        </div>
        <div className="kpi-card kpi-green">
          <span className="kpi-icon">✅</span>
          <div>
            <p className="kpi-label">Currently Active</p>
            <p className="kpi-value">{stats.active}</p>
          </div>
        </div>
        <div className="kpi-card kpi-red">
          <span className="kpi-icon">🚪</span>
          <div>
            <p className="kpi-label">Departed</p>
            <p className="kpi-value">{stats.departed}</p>
          </div>
        </div>
        <div className="kpi-card kpi-purple">
          <span className="kpi-icon">📊</span>
          <div>
            <p className="kpi-label">Retention Rate</p>
            <p className="kpi-value">{stats.total ? Math.round((stats.active / stats.total) * 100) : 0}%</p>
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Gender Distribution (Active)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={genderData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}`}>
                {genderData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Age Groups (Active)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={ageData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card chart-wide">
          <h3>Monthly Registrations</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#2563EB" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card chart-wide">
          <h3>Top Origins</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.byOrigin} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="from_where" width={120} />
              <Tooltip />
              <Bar dataKey="count" fill="#10B981" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
