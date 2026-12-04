import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function ExpertLogin() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { loginExpert } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/expert-login', form);
      loginExpert(data.token, data.expert);
      navigate('/expert/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid Expert Login');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="section-box flex justify-center">
      <div className="glow-box w-full max-w-sm">
        <h2 className="text-2xl font-bold text-cyan-400 mb-6 text-center">Expert Login</h2>

        {error && <p className="text-red-400 mb-3 text-sm text-center">{error}</p>}

        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Expert email"
            className="auth-input"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <input
            type="password"
            placeholder="Password"
            className="auth-input"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </div>
    </section>
  );
}
