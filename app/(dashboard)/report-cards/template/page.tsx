'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';

interface ColumnLabels {
  subject: string;
  score: string;
  grade: string;
  remarks: string;
}

export default function TemplateEditorPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const isAdmin = session?.user?.role === 'ADMIN';

  const [logoUrl, setLogoUrl] = useState('');
  const [headerText, setHeaderText] = useState('School Report Card');
  const [footerText, setFooterText] = useState('');
  const [columnLabels, setColumnLabels] = useState<ColumnLabels>({
    subject: 'Subject',
    score: 'Score',
    grade: 'Grade',
    remarks: 'Remarks',
  });
  const [showAttendanceSummary, setShowAttendanceSummary] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!isAdmin) {
      router.push('/report-cards');
      return;
    }

    async function loadTemplate() {
      try {
        const res = await fetch('/api/report-cards/template');
        const json = await res.json();
        if (json.success && json.data.template) {
          const t = json.data.template;
          setLogoUrl(t.logoUrl || '');
          setHeaderText(t.headerText || 'School Report Card');
          setFooterText(t.footerText || '');
          setColumnLabels(t.columnLabels || {
            subject: 'Subject',
            score: 'Score',
            grade: 'Grade',
            remarks: 'Remarks',
          });
          setShowAttendanceSummary(t.showAttendanceSummary !== false);
        }
      } catch {
        setError('Failed to load template');
      } finally {
        setLoading(false);
      }
    }
    loadTemplate();
  }, [isAdmin, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const res = await fetch('/api/report-cards/template', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          logoUrl: logoUrl || null,
          headerText,
          footerText: footerText || null,
          columnLabels,
          showAttendanceSummary,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to save template');
        return;
      }
      setSuccess('Template saved successfully');
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-text-muted">Loading template...</p>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Report Card Template</h1>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}
      {success && (
        <div className="mb-4 rounded-md bg-success-light p-3 text-sm text-success">{success}</div>
      )}

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Logo URL</label>
          <input
            type="text"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://example.com/logo.png"
            className="block w-full rounded-md border border-border px-3 py-2 text-sm"
          />
          <p className="mt-1 text-xs text-text-muted">Optional. URL to your school logo image.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Header Text</label>
          <input
            type="text"
            required
            value={headerText}
            onChange={(e) => setHeaderText(e.target.value)}
            className="block w-full rounded-md border border-border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Footer Text</label>
          <textarea
            value={footerText}
            onChange={(e) => setFooterText(e.target.value)}
            rows={2}
            className="block w-full rounded-md border border-border px-3 py-2 text-sm"
          />
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-text-secondary mb-2">Column Labels</legend>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Subject</label>
              <input
                type="text"
                required
                value={columnLabels.subject}
                onChange={(e) => setColumnLabels({ ...columnLabels, subject: e.target.value })}
                className="block w-full rounded-md border border-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Score</label>
              <input
                type="text"
                required
                value={columnLabels.score}
                onChange={(e) => setColumnLabels({ ...columnLabels, score: e.target.value })}
                className="block w-full rounded-md border border-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Grade</label>
              <input
                type="text"
                required
                value={columnLabels.grade}
                onChange={(e) => setColumnLabels({ ...columnLabels, grade: e.target.value })}
                className="block w-full rounded-md border border-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Remarks</label>
              <input
                type="text"
                required
                value={columnLabels.remarks}
                onChange={(e) => setColumnLabels({ ...columnLabels, remarks: e.target.value })}
                className="block w-full rounded-md border border-border px-3 py-2 text-sm"
              />
            </div>
          </div>
        </fieldset>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="showAttendance"
            checked={showAttendanceSummary}
            onChange={(e) => setShowAttendanceSummary(e.target.checked)}
            className="rounded border-border"
          />
          <label htmlFor="showAttendance" className="text-sm text-text-secondary">
            Show attendance summary on report cards
          </label>
        </div>

        <div className="flex gap-3">
          <Button
            type="submit"
            loading={saving}
          >
            {saving ? 'Saving...' : 'Save Template'}
          </Button>
          <Button
            variant="secondary"
            type="button"
            onClick={() => router.push('/report-cards')}
          >
            Back
          </Button>
        </div>
      </form>
    </div>
  );
}
