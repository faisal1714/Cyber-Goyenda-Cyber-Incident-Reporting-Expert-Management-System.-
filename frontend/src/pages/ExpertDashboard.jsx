import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import ChatPanel from '../components/ChatPanel.jsx';
import StatusTracker from '../components/StatusTracker.jsx';

const STATUS_BADGE = {
  assigned: 'bg-yellow-500/20 text-yellow-300',
  in_progress: 'bg-blue-500/20 text-blue-300',
  completed: 'bg-green-500/20 text-green-300',
};

export default function ExpertDashboard() {
  const [cases, setCases] = useState([]);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { expert, logoutExpert } = useAuth();

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/expert/incidents');
      setCases(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load your cases');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(id, status) {
    await api.post(`/expert/incidents/${id}/status`, { status });
    await load();
  }

  function handleLogout() {
    logoutExpert();
    navigate('/');
  }

  const selectedCase = cases.find((c) => c.id === selected);
  const open = cases.filter((c) => c.admin_status !== 'completed').length;

  return (
    <section className="section-box max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8 gap-3 flex-wrap">
        <div>
          <h2 className="text-3xl font-bold text-cyan-400">Expert Dashboard</h2>
          {expert && <p className="text-gray-400 text-sm">Signed in as {expert.name}</p>}
        </div>
        <button onClick={handleLogout} className="px-4 py-2 rounded bg-red-600 hover:bg-red-500">
          Logout
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="glow-box text-center">
          <p className="text-gray-400">Assigned cases</p>
          <p className="text-3xl font-bold">{cases.length}</p>
        </div>
        <div className="glow-box text-center">
          <p className="text-gray-400">Open</p>
          <p className="text-3xl font-bold text-yellow-400">{open}</p>
        </div>
      </div>

      {error && <p className="text-red-400 mb-4">{error}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glow-box overflow-x-auto">
          <h3 className="text-xl font-bold mb-4">My Cases</h3>
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-gray-400 border-b border-gray-700">
                <th className="py-2 pr-3">ID</th>
                <th className="pr-3">User</th>
                <th className="pr-3">Type</th>
                <th className="pr-3">Severity</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => setSelected(c.id)}
                  className={`cursor-pointer border-b border-gray-800 hover:bg-gray-800 ${
                    selected === c.id ? 'bg-gray-800' : ''
                  }`}
                >
                  <td className="py-2 pr-3">#{c.id}</td>
                  <td className="pr-3">{c.username}</td>
                  <td className="pr-3">{c.type || 'Unknown'}</td>
                  <td className="pr-3">{c.severity || 'Unknown'}</td>
                  <td>
                    <span className={`px-2 py-0.5 rounded text-xs ${STATUS_BADGE[c.admin_status]}`}>
                      {c.admin_status.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
              {cases.length === 0 && (
                <tr>
                  <td colSpan="5" className="py-4 text-gray-400">
                    No cases assigned to you yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="glow-box">
          {!selectedCase && <p className="text-gray-400">Select a case to see details and chat.</p>}
          {selectedCase && (
            <>
              <h3 className="text-xl font-bold mb-3">
                Case #{selectedCase.id} - {selectedCase.type || 'Unknown'}
              </h3>
              <div className="mb-4">
                <StatusTracker adminStatus={selectedCase.admin_status} />
              </div>
              <p className="text-gray-400 text-sm mb-1">Reported by {selectedCase.username} ({selectedCase.email})</p>
              <div className="bg-gray-800 p-3 rounded text-sm mb-4 break-words">
                {selectedCase.description}
              </div>
              <div className="flex gap-3 mb-5 flex-wrap">
                {selectedCase.admin_status === 'assigned' && (
                  <button
                    onClick={() => updateStatus(selectedCase.id, 'in_progress')}
                    className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-500"
                  >
                    Start work
                  </button>
                )}
                {selectedCase.admin_status !== 'completed' && (
                  <button
                    onClick={() => updateStatus(selectedCase.id, 'completed')}
                    className="px-4 py-2 rounded bg-green-600 hover:bg-green-500"
                  >
                    Mark completed
                  </button>
                )}
              </div>
              <h4 className="font-bold mb-2">Chat with {selectedCase.username}</h4>
              <ChatPanel key={selectedCase.id} incidentId={selectedCase.id} role="expert" />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
