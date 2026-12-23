'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Gauge,
  Pencil,
  AlertCircle,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { SlidePanel } from '@/components/ui/SlidePanel';
import { PageHeader } from '@/components/ui/PageHeader';

interface SchoolRateLimit {
  _id: string;
  name: string;
  slug: string;
  rateLimitConfig?: {
    requestsPerMinute: number;
    burstLimit: number;
  };
}

export default function RateLimitsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [schools, setSchools] = useState<SchoolRateLimit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [editSchool, setEditSchool] = useState<SchoolRateLimit | null>(null);
  const [rpm, setRpm] = useState(120);
  const [burst, setBurst] = useState(20);
  const [saving, setSaving] = useState(false);

  const isSuperAdmin = session?.user?.role === 'SUPER_ADMIN';

  const fetchSchools = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/rate-limits');
      const data = await res.json();
      if (data.success) {
        if (data.data.schools) setSchools(data.data.schools);
        else if (data.data.school) setSchools([data.data.school]);
      } else {
        setError(data.error || 'Failed to load schools');
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!session) return;
    if (!isSuperAdmin) {
      router.push('/dashboard');
      return;
    }
    fetchSchools();
  }, [session, router, isSuperAdmin, fetchSchools]);

  async function handleUpdate() {
    if (!editSchool) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/rate-limits', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId: editSchool._id,
          requestsPerMinute: rpm,
          burstLimit: burst,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setEditSchool(null);
        fetchSchools();
      } else {
        setError(data.error || 'Failed to update rate limits');
      }
    } catch {
      setError('Network error');
    } finally {
      setSaving(false);
    }
  }

  function openEdit(school: SchoolRateLimit) {
    setEditSchool(school);
    setRpm(school.rateLimitConfig?.requestsPerMinute ?? 120);
    setBurst(school.rateLimitConfig?.burstLimit ?? 20);
  }

  const filtered = schools.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.slug.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="space-y-4 p-6">
        <div className="h-8 w-48 bg-border rounded animate-pulse" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 bg-border rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-6">
      <PageHeader
        title="Tenant Rate Limits"
        subtitle="Configure per-school API rate limits"
      />

      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-3.5 text-xs font-medium text-danger flex items-start gap-2.5">
          <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-info/5 border border-info/25 rounded-2xl p-3.5 text-xs text-info">
        Rate limits are per-school, enforced via in-memory and DB-backed counters. Default: 120 requests/minute, 20 burst.
      </div>

      <Input
        variant="search"
        placeholder="Search schools..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="space-y-3">
        {filtered.map((school) => (
          <div
            key={school._id}
            className="bg-surface rounded-3xl border border-border p-5 shadow-xs transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-text-muted shrink-0" />
                  <h3 className="font-bold text-text-primary truncate">{school.name}</h3>
                  <code className="text-xs text-text-muted bg-background px-1.5 py-0.5 rounded font-mono">
                    {school.slug}
                  </code>
                </div>
                <div className="flex items-center gap-4 text-xs text-text-muted ml-6">
                  <span className="flex items-center gap-1">
                    <Gauge className="h-3 w-3" />
                    {school.rateLimitConfig?.requestsPerMinute ?? 120} req/min
                  </span>
                  <span className="flex items-center gap-1">
                    <Zap className="h-3 w-3" />
                    {school.rateLimitConfig?.burstLimit ?? 20} burst
                  </span>
                  <Badge
                    variant={
                      (school.rateLimitConfig?.requestsPerMinute ?? 120) >= 200
                        ? 'success'
                        : (school.rateLimitConfig?.requestsPerMinute ?? 120) >= 60
                        ? 'warning'
                        : 'danger'
                    }
                    size="sm"
                  >
                    {(school.rateLimitConfig?.requestsPerMinute ?? 120) >= 200
                      ? 'High'
                      : (school.rateLimitConfig?.requestsPerMinute ?? 120) >= 60
                      ? 'Standard'
                      : 'Low'}
                  </Badge>
                </div>
              </div>

              <Button
                onClick={() => openEdit(school)}
                variant="outline"
                size="sm"
                className="gap-1 shrink-0"
              >
                <Pencil className="h-4 w-4" /> Edit Limits
              </Button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-12 text-sm text-text-muted">
            No schools found.
          </div>
        )}
      </div>

      <SlidePanel
        open={!!editSchool}
        onClose={() => setEditSchool(null)}
        title={`Rate Limits: ${editSchool?.name ?? ''}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditSchool(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleUpdate} loading={saving}>
              Save Limits
            </Button>
          </>
        }
      >
        {editSchool && (
          <div className="space-y-6">
            <div className="bg-background rounded-xl p-4 text-sm text-text-secondary">
              <p className="font-medium text-text-primary mb-1">{editSchool.name}</p>
              <p className="text-xs">Slug: {editSchool.slug}</p>
            </div>

            <Input
              label="Requests per Minute"
              type="number"
              min={10}
              max={10000}
              value={String(rpm)}
              onChange={(e) => setRpm(Math.max(10, Math.min(10000, Number(e.target.value))))}
              helperText="Maximum requests per school per minute window (10–10,000)"
            />

            <Input
              label="Burst Limit"
              type="number"
              min={1}
              max={500}
              value={String(burst)}
              onChange={(e) => setBurst(Math.max(1, Math.min(500, Number(e.target.value))))}
              helperText="Maximum burst requests in a single window (1–500)"
            />

            <div className="bg-background rounded-xl p-4">
              <p className="text-xs font-medium text-text-primary mb-2">Preview</p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-surface rounded-lg p-3">
                  <p className="text-text-muted mb-1">Per Minute</p>
                  <p className="text-lg font-bold text-text-primary">{rpm}</p>
                </div>
                <div className="bg-surface rounded-lg p-3">
                  <p className="text-text-muted mb-1">Burst</p>
                  <p className="text-lg font-bold text-text-primary">{burst}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </SlidePanel>
    </div>
  );
}
