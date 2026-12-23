'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  RotateCcw,
  BookOpen,
  Sparkles,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { catalogForLevel, suggestSubjectCode } from '@/lib/academic/subjectCatalog';
import type { SubjectLevel } from '@/types/subject';

interface Subject {
  _id: string;
  name: string;
  code: string;
  level: SubjectLevel;
  isActive: boolean;
}

interface PageError {
  title: string;
  message: string;
  hint?: string;
}

const CUSTOM_CHOICE = '__custom__';

const LEVEL_LABEL: Record<SubjectLevel, string> = {
  PRIMARY: 'Primary',
  SECONDARY: 'Secondary',
  BOTH: 'Both',
};

const CODE_PATTERN = /^[A-Za-z0-9-]+$/;

export default function SubjectsPage() {
  const { data: session, status } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<PageError | null>(null);
  const [levelFilter, setLevelFilter] = useState('');
  const [search, setSearch] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [newLevel, setNewLevel] = useState<SubjectLevel>('PRIMARY');
  const [newChoice, setNewChoice] = useState('');
  const [newCustomName, setNewCustomName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [codeEdited, setCodeEdited] = useState(false);
  const [createError, setCreateError] = useState<PageError | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editLevel, setEditLevel] = useState<SubjectLevel>('PRIMARY');
  const [saving, setSaving] = useState(false);

  const [confirmDeactivate, setConfirmDeactivate] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  const fetchSubjects = useCallback(async () => {
    setLoading(true);
    setPageError(null);
    try {
      const params = levelFilter ? `?level=${levelFilter}&limit=200` : '?limit=200';
      const res = await fetch(`/api/academic/subjects${params}`);
      const json = await res.json().catch(() => null);
      if (!json) {
        setPageError({
          title: 'Subjects could not load',
          message: `The server returned an unreadable response (HTTP ${res.status}).`,
          hint: 'Reload the page. If the problem stays, sign in again.',
        });
        return;
      }
      if (!json.success) {
        setPageError({
          title: 'Subjects could not load',
          message: json.error || `Failed to load subjects (HTTP ${res.status}).`,
          hint: res.status === 401 ? 'Your session expired. Sign in again.' : 'Reload the page to try again.',
        });
        return;
      }
      setSubjects(json.data.subjects);
    } catch (err) {
      setPageError({
        title: 'Subjects could not load',
        message: `Could not reach the server. ${err instanceof Error && err.message ? `Details: ${err.message}` : ''}`.trim(),
        hint: 'Check your internet connection, then reload the page.',
      });
    } finally {
      setLoading(false);
    }
  }, [levelFilter]);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  const existingCodes = useMemo(() => subjects.map((s) => s.code), [subjects]);
  const catalogOptions = useMemo(() => catalogForLevel(newLevel), [newLevel]);

  const newName = newChoice === CUSTOM_CHOICE ? newCustomName : newChoice;

  function applyName(name: string) {
    if (!codeEdited) setNewCode(suggestSubjectCode(name, existingCodes));
  }

  function handleCatalogChange(value: string) {
    setNewChoice(value);
    setFieldErrors((prev) => ({ ...prev, name: '' }));
    const name = value === CUSTOM_CHOICE ? newCustomName : value;
    applyName(name);
  }

  function handleCustomNameChange(value: string) {
    setNewCustomName(value);
    setFieldErrors((prev) => ({ ...prev, name: '' }));
    applyName(value);
  }

  function handleLevelChange(value: SubjectLevel) {
    setNewLevel(value);
    if (newChoice && newChoice !== CUSTOM_CHOICE) {
      const stillValid = catalogForLevel(value).some((s) => s.name === newChoice);
      if (!stillValid) setNewChoice(CUSTOM_CHOICE);
    }
  }

  function generateCode() {
    if (!newName.trim()) {
      setFieldErrors((prev) => ({ ...prev, code: 'Choose or type a subject name first, then generate the code.' }));
      return;
    }
    setNewCode(suggestSubjectCode(newName, existingCodes));
    setCodeEdited(false);
    setFieldErrors((prev) => ({ ...prev, code: '' }));
  }

  function resetCreateForm() {
    setNewLevel('PRIMARY');
    setNewChoice('');
    setNewCustomName('');
    setNewCode('');
    setCodeEdited(false);
    setCreateError(null);
    setFieldErrors({});
    setShowCreate(false);
  }

  async function handleCreate() {
    const errors: Record<string, string> = {};
    if (!newName.trim()) errors.name = 'Choose a subject from the list, or pick "Other" and type a custom name.';
    if (!newCode.trim()) errors.code = 'Catalog code is required. Click "Generate" to create one from the name.';
    else if (!CODE_PATTERN.test(newCode.trim())) {
      errors.code = 'Catalog code can only use letters, numbers and hyphens (for example MATH or FUR-MATH).';
    } else if (newCode.trim().length > 20) {
      errors.code = 'Catalog code must be 20 characters or fewer.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setCreateError({
        title: 'Subject was not added',
        message: Object.values(errors).join(' '),
        hint: 'Fix the highlighted fields, then click "Register subject" again.',
      });
      return;
    }

    setCreateError(null);
    setCreating(true);
    try {
      const res = await fetch('/api/academic/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim(),
          code: newCode.trim().toUpperCase(),
          level: newLevel,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!json) {
        setCreateError({
          title: 'Subject was not added',
          message: `The server returned an unreadable response (HTTP ${res.status}).`,
          hint: 'Check your connection, then try again.',
        });
        return;
      }
      if (!res.ok || !json.success) {
        setCreateError({
          title: 'Subject was not added',
          message: json.error || `Failed to create the subject (HTTP ${res.status}).`,
          hint:
            res.status === 401
              ? 'Your session expired. Sign in again.'
              : res.status === 403
                ? 'Only school admins can add subjects.'
                : res.status === 429
                  ? 'Too many requests. Wait one minute, then try again.'
                  : 'Pick a different catalog code, or edit the existing subject with the same code.',
        });
        return;
      }
      resetCreateForm();
      fetchSubjects();
    } catch (err) {
      setCreateError({
        title: 'Subject was not added',
        message: `Could not reach the server. ${err instanceof Error && err.message ? `Details: ${err.message}` : ''}`.trim(),
        hint: 'Check your internet connection, then try again.',
      });
    } finally {
      setCreating(false);
    }
  }

  function startEdit(s: Subject) {
    setEditingId(s._id);
    setEditName(s.name);
    setEditCode(s.code);
    setEditLevel(s.level);
    setPageError(null);
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function handleSaveEdit(id: string) {
    if (!editName.trim()) {
      setPageError({ title: 'Subject was not updated', message: 'Subject name is required.', hint: 'Type a name, then save again.' });
      return;
    }
    if (!editCode.trim() || !CODE_PATTERN.test(editCode.trim())) {
      setPageError({
        title: 'Subject was not updated',
        message: 'Catalog code must use only letters, numbers and hyphens (for example MATH or FUR-MATH).',
        hint: 'Fix the code and save again.',
      });
      return;
    }

    setPageError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/academic/subjects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          code: editCode.trim().toUpperCase(),
          level: editLevel,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!json || !res.ok || !json.success) {
        setPageError({
          title: 'Subject was not updated',
          message: json?.error || `Failed to update the subject (HTTP ${res.status}).`,
          hint: 'Check the name, code and stream, then try again.',
        });
        return;
      }
      setEditingId(null);
      fetchSubjects();
    } catch (err) {
      setPageError({
        title: 'Subject was not updated',
        message: `Could not reach the server. ${err instanceof Error && err.message ? `Details: ${err.message}` : ''}`.trim(),
        hint: 'Check your internet connection, then try again.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(id: string, currentActive: boolean) {
    setPageError(null);
    setDeactivating(true);
    try {
      const res = await fetch(`/api/academic/subjects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentActive }),
      });
      const json = await res.json().catch(() => null);
      if (!json || !res.ok || !json.success) {
        setPageError({
          title: currentActive ? 'Subject was not deactivated' : 'Subject was not reactivated',
          message: json?.error || `Failed to update the subject (HTTP ${res.status}).`,
          hint: 'Try again in a moment.',
        });
        return;
      }
      setConfirmDeactivate(null);
      fetchSubjects();
    } catch (err) {
      setPageError({
        title: currentActive ? 'Subject was not deactivated' : 'Subject was not reactivated',
        message: `Could not reach the server. ${err instanceof Error && err.message ? `Details: ${err.message}` : ''}`.trim(),
        hint: 'Check your internet connection, then try again.',
      });
    } finally {
      setDeactivating(false);
    }
  }

  if (status === 'loading') {
    return <LoadingSkeleton lines={6} />;
  }

  const searchTerm = search.trim().toLowerCase();
  const filteredSubjects = searchTerm
    ? subjects.filter(
        (s) =>
          s.name.toLowerCase().includes(searchTerm) ||
          s.code.toLowerCase().includes(searchTerm)
      )
    : subjects;

  const totalCount = subjects.length;
  const primaryCount = subjects.filter((s) => s.level === 'PRIMARY').length;
  const secondaryCount = subjects.filter((s) => s.level === 'SECONDARY').length;
  const bothCount = subjects.filter((s) => s.level === 'BOTH').length;

  function levelBadge(level: SubjectLevel) {
    if (level === 'PRIMARY') return <Badge variant="success">Primary</Badge>;
    if (level === 'SECONDARY') return <Badge variant="info">Secondary</Badge>;
    return <Badge variant="primary">Both streams</Badge>;
  }

  const catalogGroups = Array.from(new Set(catalogOptions.map((s) => s.category)));

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <BookOpen className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display text-3xl font-semibold leading-tight text-text-primary">
              Subjects
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-text-secondary">
              Pick a subject from the built-in catalog or add your own. Each subject gets a unique catalog code
              and can target Primary, Secondary or both streams.
            </p>
          </div>
        </div>
        {isAdmin && (
          <Button
            onClick={() => {
              if (showCreate) resetCreateForm();
              else setShowCreate(true);
            }}
            iconLeft={Plus}
            className="shrink-0"
          >
            {showCreate ? 'Close form' : 'Add subject'}
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'All subjects', value: totalCount },
          { label: 'Primary', value: primaryCount },
          { label: 'Secondary', value: secondaryCount },
          { label: 'Both streams', value: bothCount },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
              {item.label}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-text-primary">{item.value}</p>
          </div>
        ))}
      </div>

      {pageError && (
        <ErrorAlert
          title={pageError.title}
          message={pageError.message}
          hint={pageError.hint}
          onDismiss={() => setPageError(null)}
        />
      )}

      {/* Create form */}
      {showCreate && isAdmin && (
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h2 className="text-base font-bold text-text-primary">Register a new subject</h2>
              <p className="mt-0.5 text-xs text-text-secondary">
                Choose the target stream first, then pick a subject name. The catalog code is generated for you.
              </p>
            </div>
          </div>

          {createError && (
            <ErrorAlert
              title={createError.title}
              message={createError.message}
              hint={createError.hint}
              onDismiss={() => setCreateError(null)}
              className="mb-4"
            />
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <Select
                label="Target Stream"
                value={newLevel}
                onChange={(e) => handleLevelChange(e.target.value as SubjectLevel)}
                options={[
                  { value: 'PRIMARY', label: 'Primary' },
                  { value: 'SECONDARY', label: 'Secondary' },
                  { value: 'BOTH', label: 'Both (primary and secondary)' },
                ]}
                helperText="Choose Both when the same subject is taught in primary and secondary classes."
                className="font-medium"
              />
            </div>

            <div>
              <label
                htmlFor="subject-catalog-select"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-secondary"
              >
                Subject Name
              </label>
              <select
                id="subject-catalog-select"
                value={newChoice}
                onChange={(e) => handleCatalogChange(e.target.value)}
                aria-invalid={fieldErrors.name ? true : undefined}
                className={`block h-11 w-full rounded-xl border bg-surface px-3.5 text-sm text-text-primary shadow-xs transition-all duration-150 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 ${
                  fieldErrors.name ? 'border-danger' : 'border-border-strong/80'
                }`}
              >
                <option value="">Select a subject from the catalog...</option>
                {catalogGroups.map((category) => (
                  <optgroup key={category} label={category}>
                    {catalogOptions
                      .filter((s) => s.category === category)
                      .map((s) => (
                        <option key={s.name} value={s.name}>
                          {s.name}
                          {s.level === 'BOTH' ? ' (both streams)' : ''}
                        </option>
                      ))}
                  </optgroup>
                ))}
                <option value={CUSTOM_CHOICE}>Other - type a custom subject name</option>
              </select>
              {fieldErrors.name && (
                <p className="mt-1.5 text-xs font-medium text-danger">{fieldErrors.name}</p>
              )}
              {newChoice === CUSTOM_CHOICE && (
                <Input
                  label="Custom Subject Name"
                  value={newCustomName}
                  onChange={(e) => handleCustomNameChange(e.target.value)}
                  placeholder="e.g. Marine Science"
                  className="mt-3 font-medium"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="subject-code-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-secondary"
              >
                Catalog Code
              </label>
              <div className="flex gap-2">
                <input
                  id="subject-code-input"
                  type="text"
                  value={newCode}
                  maxLength={20}
                  onChange={(e) => {
                    setNewCode(e.target.value.toUpperCase());
                    setCodeEdited(true);
                    setFieldErrors((prev) => ({ ...prev, code: '' }));
                  }}
                  placeholder="MATH"
                  aria-invalid={fieldErrors.code ? true : undefined}
                  className={`block h-11 w-full rounded-xl border bg-surface px-3.5 font-mono text-sm font-semibold uppercase tracking-wide text-text-primary shadow-xs transition-all duration-150 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 ${
                    fieldErrors.code ? 'border-danger' : 'border-border-strong/80'
                  }`}
                />
                <Button
                  variant="secondary"
                  onClick={generateCode}
                  iconLeft={Sparkles}
                  className="h-11 shrink-0"
                >
                  Generate
                </Button>
              </div>
              {fieldErrors.code ? (
                <p className="mt-1.5 text-xs font-medium text-danger">{fieldErrors.code}</p>
              ) : (
                <p className="mt-1.5 text-xs text-text-muted">
                  Generated from the subject name. You can edit it. Codes must be unique in your school.
                </p>
              )}
            </div>

            <div className="flex items-end">
              <div className="w-full rounded-xl border border-border bg-background/60 p-3 text-xs text-text-secondary">
                <p className="font-semibold text-text-primary">{newName || 'No subject chosen yet'}</p>
                <p className="mt-1">
                  Code: <span className="font-mono font-bold text-text-primary">{newCode || '—'}</span>
                  {' · '}Stream: <span className="font-semibold text-text-primary">{LEVEL_LABEL[newLevel]}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3 border-t border-border pt-5">
            <Button onClick={handleCreate} loading={creating}>
              {creating ? 'Registering...' : 'Register subject'}
            </Button>
            <Button variant="secondary" onClick={resetCreateForm}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-xs sm:flex-row sm:items-end">
        <div className="relative flex-1">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
            Search
          </label>
          <Search className="pointer-events-none absolute left-3 top-[34px] h-4 w-4 text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by subject name or code..."
            className="block h-11 w-full rounded-xl border border-border-strong/80 bg-surface pl-9 pr-3.5 text-sm text-text-primary shadow-xs placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
          />
        </div>
        <div className="w-full sm:w-56">
          <Select
            label="Target stream filter"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            options={[
              { value: '', label: 'All streams' },
              { value: 'PRIMARY', label: 'Primary (includes Both)' },
              { value: 'SECONDARY', label: 'Secondary (includes Both)' },
              { value: 'BOTH', label: 'Both streams only' },
            ]}
            className="w-full font-medium"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
        {loading ? (
          <div className="p-6">
            <LoadingSkeleton lines={6} />
          </div>
        ) : filteredSubjects.length === 0 ? (
          <div className="py-12">
            <EmptyState
              icon={BookOpen}
              title={searchTerm || levelFilter ? 'No subjects match these filters' : 'No subjects yet'}
              description={
                searchTerm || levelFilter
                  ? 'Try a different search word or stream filter.'
                  : 'Add your first subject. Pick a name from the catalog and the code is generated for you.'
              }
              action={
                isAdmin && !levelFilter && !searchTerm
                  ? { label: 'Add subject', onClick: () => setShowCreate(true) }
                  : undefined
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-background">
                <tr>
                  <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-text-secondary">#</th>
                  <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-text-secondary">Subject Name</th>
                  <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-text-secondary">Catalog Code</th>
                  <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-text-secondary">Target Stream</th>
                  <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-text-secondary">Status</th>
                  {isAdmin && (
                    <th className="px-5 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-text-secondary">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredSubjects.map((subject, index) => (
                  <tr key={subject._id} className="transition-colors hover:bg-background/40">
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-text-muted">
                      {index + 1}
                    </td>
                    {editingId === subject._id ? (
                      <>
                        <td className="px-5 py-3.5">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            aria-label="Subject name"
                            className="h-9 w-48 rounded-xl border border-border-strong/80 bg-surface px-3 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
                          />
                        </td>
                        <td className="px-5 py-3.5">
                          <input
                            type="text"
                            value={editCode}
                            maxLength={20}
                            onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                            aria-label="Catalog code"
                            className="h-9 w-28 rounded-xl border border-border-strong/80 bg-surface px-3 text-center font-mono text-sm font-semibold text-text-primary focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
                          />
                        </td>
                        <td className="px-5 py-3.5">
                          <select
                            value={editLevel}
                            onChange={(e) => setEditLevel(e.target.value as SubjectLevel)}
                            aria-label="Target stream"
                            className="h-9 rounded-xl border border-border-strong/80 bg-surface px-3 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
                          >
                            <option value="PRIMARY">Primary</option>
                            <option value="SECONDARY">Secondary</option>
                            <option value="BOTH">Both</option>
                          </select>
                        </td>
                        <td className="px-5 py-3.5" />
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button size="sm" onClick={() => handleSaveEdit(subject._id)} loading={saving} iconLeft={Check}>
                              Save
                            </Button>
                            <Button variant="ghost" size="sm" onClick={cancelEdit}>
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="whitespace-nowrap px-5 py-3.5 text-sm font-bold text-text-primary">
                          {subject.name}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-text-secondary">
                          {subject.code}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">{levelBadge(subject.level)}</td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <Badge variant={subject.isActive ? 'success' : 'neutral'}>
                            {subject.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        {isAdmin && (
                          <td className="whitespace-nowrap px-5 py-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => startEdit(subject)}
                                aria-label={`Edit ${subject.name}`}
                                className="h-8 w-8 p-0"
                              >
                                <Pencil className="h-3.5 w-3.5 text-text-secondary" />
                              </Button>
                              {confirmDeactivate === subject._id ? (
                                <div className="flex items-center gap-1.5">
                                  <Button
                                    size="sm"
                                    variant="danger"
                                    onClick={() => handleToggleActive(subject._id, subject.isActive)}
                                    loading={deactivating}
                                    className="h-8 px-3 text-xs"
                                  >
                                    {subject.isActive ? 'Confirm deactivate' : 'Reactivate'}
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setConfirmDeactivate(null)}
                                    aria-label="Cancel"
                                    className="h-8 w-8 p-0"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setConfirmDeactivate(subject._id)}
                                  aria-label={subject.isActive ? `Deactivate ${subject.name}` : `Reactivate ${subject.name}`}
                                  className="h-8 w-8 p-0 hover:bg-danger/10"
                                >
                                  {subject.isActive ? (
                                    <Trash2 className="h-3.5 w-3.5 text-danger" />
                                  ) : (
                                    <RotateCcw className="h-3.5 w-3.5" />
                                  )}
                                </Button>
                              )}
                            </div>
                          </td>
                        )}
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
