'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import {
  Flag,
  Plus,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Pencil,
  AlertCircle,
  Percent,
  Shield,
  ShieldOff,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { SlidePanel } from '@/components/ui/SlidePanel';
import { PageHeader } from '@/components/ui/PageHeader';
import { ConfirmModal } from '@/components/ui/ConfirmModal';

interface FeatureFlag {
  _id: string;
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  rolloutPercentage: number;
  allowedSchoolIds: string[];
  deniedSchoolIds: string[];
  createdAt: string;
  updatedAt: string;
}

export default function FeatureFlagsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [editFlag, setEditFlag] = useState<FeatureFlag | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FeatureFlag | null>(null);
  const [saving, setSaving] = useState(false);

  const [newKey, setNewKey] = useState('');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const [editRollout, setEditRollout] = useState(0);
  const [editEnabled, setEditEnabled] = useState(false);
  const [editAllowList, setEditAllowList] = useState('');
  const [editDenyList, setEditDenyList] = useState('');

  const fetchFlags = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/feature-flags');
      const data = await res.json();
      if (data.success) setFlags(data.data.flags);
      else setError(data.error || 'Failed to load flags');
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session?.user?.role !== 'SUPER_ADMIN') {
      router.push('/dashboard');
      return;
    }
    fetchFlags();
  }, [session, router, fetchFlags]);

  async function handleCreate() {
    if (!newKey || !newName) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/feature-flags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: newKey, name: newName, description: newDesc }),
      });
      const data = await res.json();
      if (data.success) {
        setShowCreate(false);
        setNewKey('');
        setNewName('');
        setNewDesc('');
        fetchFlags();
      } else {
        setError(data.error || 'Failed to create flag');
      }
    } catch {
      setError('Network error');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(flag: FeatureFlag) {
    try {
      const res = await fetch(`/api/admin/feature-flags/${flag._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !flag.enabled }),
      });
      const data = await res.json();
      if (data.success) {
        setFlags((prev) =>
          prev.map((f) => (f._id === flag._id ? { ...f, enabled: !f.enabled } : f))
        );
      }
    } catch {
      // ignore
    }
  }

  async function handleUpdate() {
    if (!editFlag) return;
    setSaving(true);
    try {
      const allowIds = editAllowList
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const denyIds = editDenyList
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch(`/api/admin/feature-flags/${editFlag._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled: editEnabled,
          rolloutPercentage: editRollout,
          allowedSchoolIds: allowIds,
          deniedSchoolIds: denyIds,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setEditFlag(null);
        fetchFlags();
      } else {
        setError(data.error || 'Failed to update flag');
      }
    } catch {
      setError('Network error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/feature-flags/${deleteTarget._id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setDeleteTarget(null);
        fetchFlags();
      } else {
        setError(data.error || 'Failed to delete flag');
      }
    } catch {
      setError('Network error');
    } finally {
      setSaving(false);
    }
  }

  function openEdit(flag: FeatureFlag) {
    setEditFlag(flag);
    setEditRollout(flag.rolloutPercentage);
    setEditEnabled(flag.enabled);
    setEditAllowList(flag.allowedSchoolIds.join(', '));
    setEditDenyList(flag.deniedSchoolIds.join(', '));
  }

  const filtered = flags.filter(
    (f) =>
      f.key.toLowerCase().includes(search.toLowerCase()) ||
      f.name.toLowerCase().includes(search.toLowerCase())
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
        title="Feature Flags"
        subtitle={`${flags.length} flags configured`}
        actions={
          <Button iconLeft={Plus} onClick={() => setShowCreate(true)}>
            New Flag
          </Button>
        }
      />

      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-3.5 text-xs font-medium text-danger flex items-start gap-2.5">
          <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <Input
        variant="search"
        placeholder="Search flags..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="space-y-3">
        {filtered.map((flag) => (
          <div
            key={flag._id}
            className={`bg-surface rounded-3xl border p-5 shadow-xs transition-all ${
              flag.enabled ? 'border-border' : 'border-border opacity-70'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Flag className="h-4 w-4 text-text-muted shrink-0" />
                  <h3 className="font-bold text-text-primary truncate">{flag.name}</h3>
                  <code className="text-xs text-text-muted bg-background px-1.5 py-0.5 rounded font-mono">
                    {flag.key}
                  </code>
                  <Badge variant={flag.enabled ? 'success' : 'neutral'} size="sm">
                    {flag.enabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                </div>
                {flag.description && (
                  <p className="text-xs text-text-secondary ml-6">{flag.description}</p>
                )}
                <div className="flex items-center gap-4 text-xs text-text-muted ml-6">
                  <span className="flex items-center gap-1">
                    <Percent className="h-3 w-3" /> {flag.rolloutPercentage}% rollout
                  </span>
                  {flag.allowedSchoolIds.length > 0 && (
                    <span className="flex items-center gap-1">
                      <Shield className="h-3 w-3" /> {flag.allowedSchoolIds.length} allowed
                    </span>
                  )}
                  {flag.deniedSchoolIds.length > 0 && (
                    <span className="flex items-center gap-1">
                      <ShieldOff className="h-3 w-3" /> {flag.deniedSchoolIds.length} denied
                    </span>
                  )}
                  <span>
                    Updated {new Date(flag.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 ml-4">
                <Button
                  onClick={() => handleToggle(flag)}
                  variant={flag.enabled ? 'outline' : 'secondary'}
                  size="sm"
                  className="gap-1"
                >
                  {flag.enabled ? (
                    <><ToggleRight className="h-4 w-4" /> On</>
                  ) : (
                    <><ToggleLeft className="h-4 w-4" /> Off</>
                  )}
                </Button>
                <Button onClick={() => openEdit(flag)} variant="ghost" size="sm">
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  onClick={() => setDeleteTarget(flag)}
                  variant="ghost"
                  size="sm"
                  className="text-danger hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-12 text-sm text-text-muted">
            No feature flags found.
          </div>
        )}
      </div>

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create Feature Flag"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowCreate(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleCreate} loading={saving} disabled={!newKey || !newName}>
              Create Flag
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Flag Key"
            placeholder="e.g. enable-report-cards"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '-'))}
          />
          <Input
            label="Name"
            placeholder="e.g. Enable Report Cards"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <Input
            label="Description"
            placeholder="What does this flag control?"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
          />
        </div>
      </Modal>

      <SlidePanel
        open={!!editFlag}
        onClose={() => setEditFlag(null)}
        title={`Edit: ${editFlag?.name ?? ''}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditFlag(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleUpdate} loading={saving}>
              Save Changes
            </Button>
          </>
        }
      >
        {editFlag && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-text-primary">Enabled</span>
              <button
                onClick={() => setEditEnabled(!editEnabled)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  editEnabled ? 'bg-primary' : 'bg-border'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-surface transition-transform ${
                    editEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-text-primary">
                Rollout Percentage: {editRollout}%
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={editRollout}
                onChange={(e) => setEditRollout(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-text-muted mt-1">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>

            <Input
              label="Allowed School IDs (comma-separated)"
              placeholder="e.g. 507f1f77bcf86cd799439011"
              value={editAllowList}
              onChange={(e) => setEditAllowList(e.target.value)}
              helperText="Schools in this list always see the flag enabled"
            />

            <Input
              label="Denied School IDs (comma-separated)"
              placeholder="e.g. 507f1f77bcf86cd799439011"
              value={editDenyList}
              onChange={(e) => setEditDenyList(e.target.value)}
              helperText="Schools in this list always see the flag disabled"
            />
          </div>
        )}
      </SlidePanel>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Feature Flag"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        variant="danger"
        loading={saving}
      />
    </div>
  );
}
