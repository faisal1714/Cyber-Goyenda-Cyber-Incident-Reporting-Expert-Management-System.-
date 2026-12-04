import React, { useEffect, useState } from 'react';
import api from '../api/axios.js';

function Bars({ rows, valueKey = 'count', color = 'bg-cyan-500', suffix = '' }) {
  const max = Math.max(1, ...rows.map((r) => Number(r[valueKey]) || 0));
  if (rows.length === 0) return <p className="text-gray-400 text-sm">No data yet</p>;
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="flex justify-between text-sm mb-1">
            <span>{r.label}</span>
            <span className="text-gray-400">
              {r[valueKey] ?? 0}
              {suffix}
            </span>
          </div>
          <div className="w-full bg-gray-800 rounded h-2">
            <div
              className={`${color} h-2 rounded`}
              style={{ width: `${((Number(r[valueKey]) || 0) / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AdminAnalytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/analytics')
      .then((res) => setData(res.data))
      .catch(() => setError('Could not load analytics'));
  }, []);

  if (error) return <p className="text-red-400 mb-8">{error}</p>;
  if (!data) return null;

  const daily = data.daily.map((d) => ({
    label: new Date(d.day).toLocaleDateString([], { month: 'short', day: 'numeric' }),
    count: d.count,
  }));
  const workload = data.workload.map((w) => ({
    label: w.label,
    open_cases: Number(w.open_cases) || 0,
  }));

  return (
    <div className="mb-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div className="glow-box text-center">
          <p className="text-gray-400">Average resolution time</p>
          <p className="text-3xl font-bold text-cyan-400">
            {data.avgResolutionHours != null ? `${data.avgResolutionHours} h` : '-'}
          </p>
        </div>
        <div className="glow-box text-center">
          <p className="text-gray-400">Resolved cases</p>
          <p className="text-3xl font-bold text-green-400">{data.resolvedCount}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glow-box">
          <h3 className="text-lg font-bold mb-4">Resolution time by type (hours)</h3>
          <Bars rows={data.resolutionByType} valueKey="avg_hours" color="bg-green-500" suffix=" h" />
        </div>
        <div className="glow-box">
          <h3 className="text-lg font-bold mb-4">Open cases per expert</h3>
          <Bars rows={workload} valueKey="open_cases" color="bg-yellow-500" />
        </div>
        <div className="glow-box">
          <h3 className="text-lg font-bold mb-4">Incidents, last 14 days</h3>
          <Bars rows={daily} />
        </div>
      </div>
    </div>
  );
}
