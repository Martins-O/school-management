'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Activity, Database, Server, RefreshCw } from 'lucide-react';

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

  const overallStatus = error ? 'error' : !health ? 'pending' : health.status === 'ok' ? 'operational' : 'degraded';

  const statusMeta = {
    operational: {
      label: 'All systems operational',
      text: 'Every core service is responding normally.',
      pill: 'bg-success-light text-success',
      dot: 'bg-success',
    },
    degraded: {
      label: 'Degraded performance',
      text: 'Some services are slow or partly unavailable.',
      pill: 'bg-warning-light text-warning',
      dot: 'bg-warning',
    },
    error: {
      label: 'System outage',
      text: 'We could not reach the health endpoint.',
      pill: 'bg-danger-light text-danger',
      dot: 'bg-danger',
    },
    pending: {
      label: 'Checking systems...',
      text: 'Waiting for the first health report.',
      pill: 'bg-info-light text-info',
      dot: 'bg-info animate-pulse',
    },
  }[overallStatus];

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 bg-grid-dark bg-grid [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      <div className="pointer-events-none absolute -right-24 top-16 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-6 sm:px-8">
        <span className="font-display text-[22px] font-semibold tracking-tight text-text-primary">
          EDU<span className="text-primary">Control</span> <span className="font-sans text-xs font-medium text-text-muted">Status</span>
        </span>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-text-secondary shadow-xs transition-colors hover:border-primary/30 hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to home
        </Link>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:px-8 sm:py-12">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary-light px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            <Activity className="h-3.5 w-3.5" /> Live service health
          </span>
          <h1 className="mt-5 text-balance font-display text-[40px] font-semibold leading-tight tracking-tight text-text-primary sm:text-[48px]">
            System status
          </h1>
          <p className="mt-3 text-base leading-relaxed text-text-secondary">
            Current health of the EDUControl application and database. This page refreshes automatically every 30 seconds.
          </p>
        </div>

        <section className={`mt-8 flex flex-col gap-4 rounded-2xl border p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between ${
          overallStatus === 'operational'
            ? 'border-success/20 bg-success-light/60'
            : overallStatus === 'error'
              ? 'border-danger/20 bg-danger-light/60'
              : 'border-warning/20 bg-warning-light/60'
        }`}>
          <div className="flex items-start gap-3.5">
            <span className={`mt-1 flex h-3 w-3 shrink-0 rounded-full ${statusMeta.dot}`} />
            <div>
              <h2 className="font-display text-[24px] font-semibold text-text-primary">{statusMeta.label}</h2>
              <p className="mt-1 text-sm text-text-secondary">{statusMeta.text}</p>
            </div>
          </div>
          <button
            onClick={checkHealth}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-xs font-semibold text-text-primary shadow-xs transition-colors hover:border-primary/30 hover:text-primary"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh now
          </button>
        </section>

        <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          <div className="border-b border-border px-6 py-4">
            <h2 className="font-display text-xl font-semibold text-text-primary">Components</h2>
          </div>
          <div className="divide-y divide-border">
            <StatusRow
              icon={Server}
              label="Application API"
              detail="Next.js route handlers"
              status={error ? 'error' : health ? (health.status === 'ok' ? 'ok' : 'degraded') : 'pending'}
            />
            <StatusRow
              icon={Database}
              label="Database"
              detail="MongoDB connection"
              status={health?.db === 'connected' ? 'ok' : health?.db ? 'error' : 'pending'}
            />
          </div>
        </section>

        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Version</p>
            <p className="mt-2 font-mono text-lg font-semibold text-text-primary">{health?.version ?? '—'}</p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Uptime</p>
            <p className="mt-2 font-mono text-lg font-semibold text-text-primary">{health ? formatUptime(health.uptime) : '—'}</p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">Last checked</p>
            <p className="mt-2 font-mono text-lg font-semibold text-text-primary">
              {lastChecked ? lastChecked.toLocaleTimeString() : '—'}
            </p>
          </div>
        </section>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-5xl px-5 py-6 text-[11px] text-text-muted sm:px-8">
        EDUControl status monitor · Auto-refreshes every {CHECK_INTERVAL / 1000}s
      </footer>
    </div>
  );
}

function StatusRow({
  icon: Icon,
  label,
  detail,
  status,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  detail: string;
  status: string;
}) {
  const meta = {
    ok: { text: 'Operational', classes: 'bg-success-light text-success', dot: 'bg-success' },
    degraded: { text: 'Degraded', classes: 'bg-warning-light text-warning', dot: 'bg-warning' },
    error: { text: 'Unavailable', classes: 'bg-danger-light text-danger', dot: 'bg-danger' },
    pending: { text: 'Checking...', classes: 'bg-info-light text-info', dot: 'bg-info animate-pulse' },
  }[status] ?? { text: 'Unknown', classes: 'bg-background text-text-muted', dot: 'bg-text-muted' };

  return (
    <div className="flex items-center justify-between gap-4 px-6 py-4">
      <div className="flex min-w-0 items-center gap-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-background text-text-secondary">
          <Icon className="h-4.5 w-4.5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-text-primary">{label}</p>
          <p className="mt-0.5 truncate text-xs text-text-muted">{detail}</p>
        </div>
      </div>
      <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${meta.classes}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
        {meta.text}
      </span>
    </div>
  );
}
