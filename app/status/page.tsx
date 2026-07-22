'use client';

import { useEffect, useState } from 'react';

interface HealthStatus {
  status: 'ok' | 'degraded' | 'error';
  db: string;
  uptime: number;
  version: string;
  timestamp: string;
}

const CHECK_INTERVAL = 30_000;

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export default function StatusPage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  async function checkHealth() {
    try {
      const res = await fetch('/api/health?probe=db');
      const data = await res.json();
      setHealth({
        status: data.data.status,
        db: data.data.db,
        uptime: data.data.uptime,
        version: data.data.version,
        timestamp: data.data.timestamp,
      });
      setError(null);
    } catch {
      setError('Unable to reach health endpoint');
      setHealth(null);
    }
    setLastChecked(new Date());
  }

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, CHECK_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  const overallStatus = error ? 'error' : health?.status === 'ok' ? 'operational' : 'degraded';
  const statusColor = overallStatus === 'operational' ? '#22c55e' : overallStatus === 'degraded' ? '#f59e0b' : '#ef4444';

  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui, sans-serif', maxWidth: '600px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>System Status</h1>
      <p style={{ color: '#666', marginBottom: '2rem' }}>School Management System</p>

      <div style={{
        padding: '1rem 1.5rem',
        borderRadius: '8px',
        border: `1px solid ${statusColor}33`,
        backgroundColor: `${statusColor}0a`,
        marginBottom: '1.5rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: statusColor }} />
          <span style={{ fontWeight: 600, fontSize: '1.1rem' }}>
            {overallStatus === 'operational' ? 'All Systems Operational' :
             overallStatus === 'degraded' ? 'Degraded Performance' : 'System Outage'}
          </span>
        </div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <tbody>
          <StatusRow label="API" status={error ? 'error' : health ? 'ok' : 'pending'} />
          <StatusRow label="Database" status={health?.db === 'connected' ? 'ok' : health?.db ? 'error' : 'pending'} />
        </tbody>
      </table>

      <div style={{ marginTop: '2rem', fontSize: '0.85rem', color: '#999' }}>
        {health && (
          <>
            <p>Version: {health.version} | Uptime: {formatUptime(health.uptime)}</p>
          </>
        )}
        {lastChecked && (
          <p>Last checked: {lastChecked.toLocaleTimeString()}</p>
        )}
        <p>Auto-refreshes every {CHECK_INTERVAL / 1000}s</p>
      </div>
    </div>
  );
}

function StatusRow({ label, status }: { label: string; status: string }) {
  const color = status === 'ok' ? '#22c55e' : status === 'error' ? '#ef4444' : '#999';
  const text = status === 'ok' ? 'Operational' : status === 'error' ? 'Down' : 'Checking...';

  return (
    <tr style={{ borderTop: '1px solid #eee' }}>
      <td style={{ padding: '0.75rem 0', fontWeight: 500 }}>{label}</td>
      <td style={{ padding: '0.75rem 0', textAlign: 'right', color }}>
        {text}
      </td>
    </tr>
  );
}
