import React, { useCallback, useEffect, useState } from 'react';
import api from '../api/axios.js';

const EMPTY = { type: '', severity: 'Medium', keywords: '', description: '' };
const SEVERITIES = ['Low', 'Medium', 'High', 'Critical', 'Unknown'];

export default function AdminTemplates() {
  const [templates, setTemplates] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data } = await api.get('/admin/templates');
    setTemplates(data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      if (editingId) await api.put(`/admin/templates/${editingId}`, form);
      else await api.post('/admin/templates', form);
      setForm(EMPTY);
      setEditingId(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save template');
    }
  }

  function startEdit(t) {
    setEditingId(t.id);
    setForm({
      type: t.type,
      severity: t.severity,
      keywords: t.keywords || '',
      description: t.description,
    });
  }

  async function remove(id) {
    if (!window.confirm('Delete this template? Existing incidents keep their result.')) return;
    await api.delete(`/admin/templates/${id}`);
    load();
  }

  return (
    <div className="glow-box mb-8 overflow-x-auto">
      <h3 className="text-xl font-bold mb-4">Incident Templates</h3>
      <table className="min-w-full text-sm mb-6">
        <thead>
          <tr className="text-left text-gray-400 border-b border-gray-700">
            <th className="py-2 pr-3">Type</th>
            <th className="pr-3">Severity</th>
            <th className="pr-3">Keywords</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {templates.map((t) => (
            <tr key={t.id} className="border-b border-gray-800 align-top">
              <td className="py-2 pr-3 font-semibold">{t.type}</td>
              <td className="pr-3">{t.severity}</td>
              <td className="pr-3 text-gray-400 max-w-xs break-words">{t.keywords || '-'}</td>
              <td className="whitespace-nowrap">
                <button onClick={() => startEdit(t)} className="text-cyan-400 mr-3">
                  Edit
                </button>
                <button onClick={() => remove(t.id)} className="text-red-400">
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input
          className="auth-input mb-0"
          placeholder="Type (e.g. Phishing)"
          required
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
        />
        <select
          className="auth-input mb-0"
          value={form.severity}
          onChange={(e) => setForm({ ...form, severity: e.target.value })}
        >
          {SEVERITIES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <input
          className="auth-input mb-0 md:col-span-2"
          placeholder="Keywords, comma separated (e.g. fake login,otp,email scam)"
          value={form.keywords}
          onChange={(e) => setForm({ ...form, keywords: e.target.value })}
        />
        <textarea
          className="auth-input mb-0 md:col-span-2"
          rows="2"
          placeholder="Guidance shown to the user"
          required
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        {error && <p className="text-red-400 text-sm md:col-span-2">{error}</p>}
        <div className="flex gap-3 md:col-span-2">
          <button type="submit" className="auth-btn w-auto px-6">
            {editingId ? 'Update template' : 'Add template'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY);
              }}
              className="px-6 rounded-lg bg-gray-700 hover:bg-gray-600"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
