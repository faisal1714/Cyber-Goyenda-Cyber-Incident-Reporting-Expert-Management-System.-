import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import AdminAnalytics from '../components/AdminAnalytics.jsx';
import AdminTemplates from '../components/AdminTemplates.jsx';

export default function AdminDashboard() {
  const [incidents, setIncidents] = useState([]);
  const [experts, setExperts] = useState([]);
  const [requests, setRequests] = useState([]);

  const [selectedIncident, setSelectedIncident] = useState('');
  const [selectedExpert, setSelectedExpert] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [expertForm, setExpertForm] = useState({ name: '', specialization: '', email: '', password: '' });
  const [editingExpertId, setEditingExpertId] = useState(null);

  const navigate = useNavigate();
  const { logoutAdmin } = useAuth();

  const loadIncidents = useCallback(async () => {
    const { data } = await api.get('/admin/incidents');
    setIncidents(data);
    if (data.length > 0) setSelectedIncident((prev) => prev || String(data[0].id));
  }, []);

  const loadExperts = useCallback(async () => {
    const { data } = await api.get('/admin/experts');
    setExperts(data);
    if (data.length > 0) setSelectedExpert((prev) => prev || data[0].name);
  }, []);

  const loadRequests = useCallback(async () => {
    const { data } = await api.get('/admin/expert-requests');
    setRequests(data);
  }, []);

  useEffect(() => {
    loadIncidents();
    loadExperts();
    loadRequests();
  }, [loadIncidents, loadExperts, loadRequests]);

  const total = incidents.length;
  const completed = incidents.filter((i) => i.admin_status === 'completed').length;
  const pending = total - completed;

  const filteredIncidents = useMemo(() => {
    return incidents.filter((i) => {
      const matchesStatus = statusFilter === 'all' || i.admin_status === statusFilter;
      const term = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !term ||
        i.username?.toLowerCase().includes(term) ||
        i.type?.toLowerCase().includes(term) ||
        String(i.id).includes(term);
      return matchesStatus && matchesSearch;
    });
  }, [incidents, statusFilter, searchTerm]);

  const typeBreakdown = useMemo(() => {
    const counts = {};
    incidents.forEach((i) => {
      const key = i.type || 'Unknown';
      counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [incidents]);

  const severityBreakdown = useMemo(() => {
    const counts = {};
    incidents.forEach((i) => {
      const key = i.severity || 'Unknown';
      counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [incidents]);

  const maxTypeCount = Math.max(1, ...typeBreakdown.map(([, c]) => c));
  const maxSeverityCount = Math.max(1, ...severityBreakdown.map(([, c]) => c));

  const severityColor = {
    Critical: 'bg-red-500',
    High: 'bg-orange-500',
    Medium: 'bg-yellow-500',
    Low: 'bg-green-500',
    Unknown: 'bg-gray-500',
  };

  async function handleAssign(e) {
    e.preventDefault();
    if (!selectedIncident || !selectedExpert) return;
    await api.post(`/admin/incidents/${selectedIncident}/assign`, { expert: selectedExpert });
    loadIncidents();
  }

  async function markComplete(id) {
    await api.post(`/admin/incidents/${id}/complete`);
    loadIncidents();
  }

  async function deleteIncident(id) {
    if (!window.confirm('Are you sure?')) return;
    await api.delete(`/admin/incidents/${id}`);
    loadIncidents();
  }

  async function approveRequest(id) {
    await api.post(`/admin/expert-requests/${id}/approve`);
    loadRequests();
  }

  async function rejectRequest(id) {
    if (!window.confirm('Reject this request?')) return;
    await api.post(`/admin/expert-requests/${id}/reject`);
    loadRequests();
  }

  async function deleteRequest(id) {
    if (!window.confirm('Delete this expert request permanently?')) return;
    await api.delete(`/admin/expert-requests/${id}`);
    loadRequests();
  }

  function startEditExpert(expert) {
    setEditingExpertId(expert.id);
    setExpertForm({
      name: expert.name,
      specialization: expert.specialization || '',
      email: expert.email || '',
      password: '',
    });
  }

  function cancelEditExpert() {
    setEditingExpertId(null);
    setExpertForm({ name: '', specialization: '', email: '', password: '' });
  }

  async function handleExpertSubmit(e) {
    e.preventDefault();
    if (!expertForm.name.trim()) return;

    if (editingExpertId) {
      await api.put(`/admin/experts/${editingExpertId}`, expertForm);
    } else {
      await api.post('/admin/experts', expertForm);
    }
    cancelEditExpert();
    loadExperts();
  }

  async function deleteExpert(id) {
    if (!window.confirm('Delete this expert? This does not affect incidents already assigned to them.'))
      return;
    await api.delete(`/admin/experts/${id}`);
    loadExperts();
  }

  function handleLogout() {
    logoutAdmin();
    navigate('/');
  }

  return (
    <section className="section-box max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold text-cyan-400">Admin Dashboard</h2>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 rounded bg-gray-700 hover:bg-gray-600"
          >
            Home
          </button>
          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded bg-red-600 hover:bg-red-500"
          >
            Logout
          </button>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="glow-box text-center">
          <p className="text-gray-400">Total Incidents</p>
          <p className="text-3xl font-bold">{total}</p>
        </div>
        <div className="glow-box text-center">
          <p className="text-gray-400">Completed</p>
          <p className="text-3xl font-bold text-green-400">{completed}</p>
        </div>
        <div className="glow-box text-center">
          <p className="text-gray-400">Pending</p>
          <p className="text-3xl font-bold text-yellow-400">{pending}</p>
        </div>
      </div>

      {/* ANALYTICS / REPORTING */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <div className="glow-box">
          <h3 className="text-lg font-bold mb-4">Incidents by Type</h3>
          <div className="space-y-2">
            {typeBreakdown.map(([type, count]) => (
              <div key={type}>
                <div className="flex justify-between text-sm mb-1">
                  <span>{type}</span>
                  <span className="text-gray-400">{count}</span>
                </div>
                <div className="w-full bg-gray-800 rounded h-2">
                  <div
                    className="bg-cyan-500 h-2 rounded"
                    style={{ width: `${(count / maxTypeCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
            {typeBreakdown.length === 0 && (
              <p className="text-gray-400 text-sm">No data yet</p>
            )}
          </div>
        </div>

        <div className="glow-box">
          <h3 className="text-lg font-bold mb-4">Incidents by Severity</h3>
          <div className="space-y-2">
            {severityBreakdown.map(([severity, count]) => (
              <div key={severity}>
                <div className="flex justify-between text-sm mb-1">
                  <span>{severity}</span>
                  <span className="text-gray-400">{count}</span>
                </div>
                <div className="w-full bg-gray-800 rounded h-2">
                  <div
                    className={`${severityColor[severity] || 'bg-gray-500'} h-2 rounded`}
                    style={{ width: `${(count / maxSeverityCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
            {severityBreakdown.length === 0 && (
              <p className="text-gray-400 text-sm">No data yet</p>
            )}
          </div>
        </div>
      </div>

      <AdminAnalytics />

      {/* USER INCIDENT REPORTS */}
      <div className="glow-box mb-8 overflow-x-auto">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-4">
          <h3 className="text-xl font-bold">User Incident Reports</h3>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Search by ID, user, or type..."
              className="auth-input sm:w-64 mb-0"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <select
              className="auth-input sm:w-40 mb-0"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
        <table className="min-w-full text-sm">
          <thead>
            <tr>
              <th className="p-2 text-left bg-gray-800">ID</th>
              <th className="p-2 text-left bg-gray-800">User</th>
              <th className="p-2 text-left bg-gray-800">Type</th>
              <th className="p-2 text-left bg-gray-800">Severity</th>
              <th className="p-2 text-left bg-gray-800">Status</th>
              <th className="p-2 text-left bg-gray-800">Expert</th>
              <th className="p-2 text-left bg-gray-800">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredIncidents.map((i) => (
              <tr key={i.id} className="border-b border-gray-700">
                <td className="p-2">{i.id}</td>
                <td className="p-2">{i.username}</td>
                <td className="p-2">{i.type}</td>
                <td className="p-2">{i.severity}</td>
                <td className="p-2">{i.admin_status}</td>
                <td className="p-2">{i.expert_name ?? '-'}</td>
                <td className="p-2 space-x-3 whitespace-nowrap">
                  <button
                    onClick={() => markComplete(i.id)}
                    className="text-green-400 hover:underline"
                  >
                    Complete
                  </button>
                  <button
                    onClick={() => deleteIncident(i.id)}
                    className="text-red-400 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {filteredIncidents.length === 0 && (
              <tr>
                <td colSpan={7} className="p-4 text-center text-gray-400">
                  No incidents match your search/filter
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* ASSIGN EXPERT */}
        <form onSubmit={handleAssign} className="mt-6 flex flex-col sm:flex-row gap-3">
          <select
            className="auth-input sm:flex-1"
            value={selectedIncident}
            onChange={(e) => setSelectedIncident(e.target.value)}
          >
            {incidents.map((i) => (
              <option key={i.id} value={i.id}>
                #{i.id} - {i.type}
              </option>
            ))}
          </select>
          <select
            className="auth-input sm:flex-1"
            value={selectedExpert}
            onChange={(e) => setSelectedExpert(e.target.value)}
          >
            {experts.map((e) => (
              <option key={e.id} value={e.name}>
                {e.name}
              </option>
            ))}
          </select>
          <button type="submit" className="auth-btn green sm:w-40">
            Assign
          </button>
        </form>
      </div>

      {/* EXPERTS MANAGEMENT (full CRUD) */}
      <div className="glow-box mb-8 overflow-x-auto">
        <h3 className="text-xl font-bold mb-4">Experts Management</h3>
        <table className="min-w-full text-sm mb-6">
          <thead>
            <tr>
              <th className="p-2 text-left bg-gray-800">ID</th>
              <th className="p-2 text-left bg-gray-800">Name</th>
              <th className="p-2 text-left bg-gray-800">Specialization</th>
              <th className="p-2 text-left bg-gray-800">Email</th>
              <th className="p-2 text-left bg-gray-800">Actions</th>
            </tr>
          </thead>
          <tbody>
            {experts.map((e) => (
              <tr key={e.id} className="border-b border-gray-700">
                <td className="p-2">{e.id}</td>
                <td className="p-2">{e.name}</td>
                <td className="p-2">{e.specialization ?? '-'}</td>
                <td className="p-2">{e.email ?? '-'}</td>
                <td className="p-2 space-x-3 whitespace-nowrap">
                  <button
                    onClick={() => startEditExpert(e)}
                    className="text-cyan-400 hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => deleteExpert(e.id)}
                    className="text-red-400 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {experts.length === 0 && (
              <tr>
                <td colSpan={5} className="p-4 text-center text-gray-400">
                  No experts yet
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <form onSubmit={handleExpertSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Expert name"
            className="auth-input sm:flex-1 mb-0"
            required
            value={expertForm.name}
            onChange={(e) => setExpertForm({ ...expertForm, name: e.target.value })}
          />
          <input
            type="text"
            placeholder="Specialization"
            className="auth-input sm:flex-1 mb-0"
            value={expertForm.specialization}
            onChange={(e) => setExpertForm({ ...expertForm, specialization: e.target.value })}
          />
          <input
            type="email"
            placeholder="Email"
            className="auth-input sm:flex-1 mb-0"
            value={expertForm.email}
            onChange={(e) => setExpertForm({ ...expertForm, email: e.target.value })}
          />
          <input
            type="password"
            placeholder={editingExpertId ? 'New password (optional)' : 'Login password (optional)'}
            className="auth-input sm:flex-1 mb-0"
            value={expertForm.password}
            onChange={(e) => setExpertForm({ ...expertForm, password: e.target.value })}
          />
          <button type="submit" className="auth-btn sm:w-40">
            {editingExpertId ? 'Update' : 'Add Expert'}
          </button>
          {editingExpertId && (
            <button
              type="button"
              onClick={cancelEditExpert}
              className="px-4 py-2 rounded bg-gray-700 hover:bg-gray-600 sm:w-32"
            >
              Cancel
            </button>
          )}
        </form>
      </div>

      <AdminTemplates />

      {/* EXPERT REQUESTS */}
      <div className="glow-box overflow-x-auto">
        <h3 className="text-xl font-bold mb-4">Expert Requests</h3>
        <table className="min-w-full text-sm">
          <thead>
            <tr>
              <th className="p-2 text-left bg-gray-800">ID</th>
              <th className="p-2 text-left bg-gray-800">Name</th>
              <th className="p-2 text-left bg-gray-800">Email</th>
              <th className="p-2 text-left bg-gray-800">Reason</th>
              <th className="p-2 text-left bg-gray-800">Status</th>
              <th className="p-2 text-left bg-gray-800">Action</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id} className="border-b border-gray-700">
                <td className="p-2">{r.id}</td>
                <td className="p-2">{r.full_name}</td>
                <td className="p-2">{r.email}</td>
                <td className="p-2">{r.reason}</td>
                <td className="p-2 text-yellow-400">{r.status}</td>
                <td className="p-2 space-x-3 whitespace-nowrap">
                  <button
                    onClick={() => approveRequest(r.id)}
                    className="text-green-400 hover:underline"
                  >
                    ✔ Approve
                  </button>
                  <button
                    onClick={() => rejectRequest(r.id)}
                    className="text-red-400 hover:underline"
                  >
                    ✖ Reject
                  </button>
                  <button
                    onClick={() => deleteRequest(r.id)}
                    className="text-gray-400 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {requests.length === 0 && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-gray-400">
                  No expert requests found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
