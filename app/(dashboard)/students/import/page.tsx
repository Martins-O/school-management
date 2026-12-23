'use client';

import { useState, useRef, ChangeEvent, DragEvent } from 'react';
import Link from 'next/link';
import {
  Upload,
  Download,
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  Info,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';

interface ImportError {
  row: number;
  errors: string[];
}

interface ImportResult {
  created: number;
  skipped: number;
  errors: ImportError[];
  totalRows: number;
}

const IMPORT_COLUMNS: { name: string; required: string; example: string; notes: string }[] = [
  { name: 'firstname', required: 'Yes', example: 'Ada', notes: 'Student first name.' },
  { name: 'lastname', required: 'Yes', example: 'Okafor', notes: 'Student last name.' },
  { name: 'dateofbirth', required: 'Yes', example: '2012-04-18', notes: 'Format YYYY-MM-DD.' },
  { name: 'gender', required: 'Yes', example: 'FEMALE', notes: 'MALE, FEMALE or OTHER.' },
  { name: 'level', required: 'Yes', example: 'PRIMARY', notes: 'PRIMARY or SECONDARY. Must match the class level.' },
  { name: 'classid', required: 'One of the two', example: '65f1c2...', notes: 'Class ID from an export file. Use classname instead if you do not know the ID.' },
  { name: 'classname', required: 'One of the two', example: 'Primary 1A', notes: 'Exact class name as shown on the Classes page.' },
  { name: 'status', required: 'No', example: 'ACTIVE', notes: 'ACTIVE, WITHDRAWN or GRADUATED. Default: ACTIVE.' },
  { name: 'enrollmentdate', required: 'No', example: '2025-09-01', notes: 'Format YYYY-MM-DD. Default: today.' },
  { name: 'guardianname', required: 'No', example: 'Chidi Okafor', notes: 'First guardian name.' },
  { name: 'guardianrelationship', required: 'No', example: 'Father', notes: 'Default: Guardian.' },
  { name: 'guardianphone', required: 'No', example: '+2348012345678', notes: 'Guardian phone number.' },
  { name: 'guardianemail', required: 'No', example: 'chidi@example.com', notes: 'Optional. Leave empty if the guardian has no email.' },
];

export default function ImportStudentsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState('');
  const [errorHint, setErrorHint] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  function acceptFile(f: File) {
    const lower = f.name.toLowerCase();
    if (!lower.endsWith('.csv')) {
      setFile(null);
      setResult(null);
      setError(`"${f.name}" is not a supported file. Upload a .csv file.`);
      setErrorHint('Open the student list in a spreadsheet app, then use "Save as" or "Export" and choose CSV UTF-8.');
      return;
    }
    if (f.size === 0) {
      setFile(null);
      setResult(null);
      setError(`"${f.name}" is empty (0 bytes). Add student rows and choose the file again.`);
      setErrorHint('');
      return;
    }
    setFile(f);
    setError('');
    setErrorHint('');
    setResult(null);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) acceptFile(f);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) acceptFile(f);
  }

  function resetFile() {
    setFile(null);
    setResult(null);
    setError('');
    setErrorHint('');
    if (fileRef.current) fileRef.current.value = '';
  }

  async function handleUpload() {
    if (!file) return;

    setLoading(true);
    setError('');
    setErrorHint('');
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/students/import', {
        method: 'POST',
        body: formData,
      });

      let data: { success?: boolean; error?: string; data?: ImportResult } | null = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!data) {
        setError(
          `The server returned an unreadable response (HTTP ${res.status}). The file may be too large, or the session may have expired.`
        );
        setErrorHint('Sign in again, then upload the file. If the problem stays, split the file into smaller parts.');
        return;
      }

      if (!res.ok || !data.success) {
        setError(data.error || `Import failed with HTTP ${res.status}.`);
        if (res.status === 401) setErrorHint('Your session expired. Sign in again and retry the upload.');
        else if (res.status === 403) setErrorHint('Only school admins can import students.');
        else if (res.status === 429) setErrorHint('Too many uploads in a short time. Wait one minute, then try again.');
        else if (res.status >= 500) setErrorHint('This is a server problem. Try again in a moment.');
        else setErrorHint('Check the file against the column list below, fix the issue, then upload it again.');
        return;
      }

      setResult(data.data ?? null);
    } catch (err) {
      setError(
        `Could not reach the server. The upload did not finish. ${err instanceof Error && err.message ? `Details: ${err.message}` : ''}`.trim()
      );
      setErrorHint('Check your internet connection, then try the upload again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="border-b border-border pb-5">
        <Link
          href="/students"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Students
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Upload className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-3xl font-semibold leading-tight text-text-primary">
                Import Students
              </h1>
              <p className="mt-1 text-sm text-text-secondary">
                Add many students at once from a CSV file. Up to 500 students per file.
              </p>
            </div>
          </div>
          <a
            href="/api/students/import/template"
            download
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 text-sm font-semibold text-text-primary transition-colors hover:border-primary/40 hover:bg-primary-light/40"
          >
            <Download className="h-4 w-4" />
            Download CSV template
          </a>
        </div>
      </div>

      {error && (
        <ErrorAlert
          title="Import did not run"
          message={error}
          hint={errorHint}
          onDismiss={() => setError('')}
        />
      )}

      {/* Upload card */}
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs sm:p-7">
        {result ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-success/10 text-success">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-text-primary">Import finished</h2>
                <p className="text-sm text-text-secondary">
                  {result.created} student{result.created === 1 ? '' : 's'} added, {result.skipped} empty row
                  {result.skipped === 1 ? '' : 's'} skipped, {result.errors.length} row
                  {result.errors.length === 1 ? '' : 's'} with errors. File had {result.totalRows} data row
                  {result.totalRows === 1 ? '' : 's'}.
                </p>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div className="rounded-2xl border border-danger/25 bg-danger/5 p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-danger">
                  Rows that were not imported
                </p>
                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {result.errors.map((e, i) => (
                    <div key={i} className="rounded-xl border border-danger/15 bg-surface px-3 py-2">
                      <p className="text-xs font-bold text-danger">Row {e.row}</p>
                      <ul className="mt-1 list-disc pl-4 text-xs text-text-secondary">
                        {e.errors.map((msg, j) => (
                          <li key={j}>{msg}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-text-secondary">
                  Fix these rows in your file, then upload the file again. Rows that were already added will be
                  reported as duplicates instead of being created twice.
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3 border-t border-border pt-5">
              <Button onClick={() => setResult(null)} iconLeft={RotateCcw}>
                Import another file
              </Button>
              <Button variant="secondary" onClick={() => { setResult(null); resetFile(); }}>
                Choose a different file
              </Button>
              <Link
                href="/students"
                className="inline-flex h-10 items-center justify-center rounded-xl px-4 text-sm font-semibold text-text-secondary transition-colors hover:bg-primary-light/50 hover:text-primary"
              >
                Go to Students
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click();
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 ${
                dragging
                  ? 'border-primary bg-primary-light/40'
                  : 'border-border hover:border-primary/60 hover:bg-background/60'
              }`}
            >
                              {file ? (
                <div className="space-y-2">
                  <FileSpreadsheet className="mx-auto h-10 w-10 text-primary" />
                  <p className="font-bold text-text-primary">{file.name}</p>
                  <p className="text-xs text-text-secondary">
                    {(file.size / 1024).toFixed(1)} KB &middot; click to choose another file
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Upload className="h-6 w-6" />
                  </span>
                  <p className="font-bold text-text-primary">
                    Drop a CSV file here, or click to browse
                  </p>
                  <p className="text-xs text-text-secondary">
                    Accepted: .csv &middot; maximum 5 MB &middot; maximum 500 students
                  </p>
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="sr-only"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button onClick={handleUpload} loading={loading} disabled={!file}>
                <Upload className="h-4 w-4" />
                {loading ? 'Uploading and checking rows...' : 'Upload and import'}
              </Button>
              {file && !loading && (
                <Button variant="secondary" onClick={resetFile}>
                  Remove file
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Format notes */}
      <div className="grid grid-cols-1 gap-4">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-2 flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-text-primary">CSV files</h2>
          </div>
          <ul className="list-disc space-y-1.5 pl-4 text-xs text-text-secondary">
            <li>The first row must be a header with the column names shown below.</li>
            <li>One student per row. Quote values that contain a comma, for example <code className="rounded bg-background px-1">&quot;Ada, Jr&quot;</code>.</li>
            <li>In Excel or Google Sheets: use <strong>File (or Save as) &rarr; CSV UTF-8</strong>.</li>
            <li>You can delete optional columns you do not need. Keep all required columns.</li>
            <li>Dates must use <code className="rounded bg-background px-1">YYYY-MM-DD</code>, for example <code className="rounded bg-background px-1">2012-04-18</code>.</li>
          </ul>
        </div>
      </div>

      {/* Column reference */}
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-text-primary">
              What the system looks for
            </h2>
          </div>
          <p className="text-xs text-text-secondary">Column names are not case sensitive.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border text-left text-sm">
            <thead className="bg-background">
              <tr>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-text-secondary">Column</th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-text-secondary">Required</th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-text-secondary">Example</th>
                <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-text-secondary">What you can edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {IMPORT_COLUMNS.map((col) => (
                <tr key={col.name}>
                  <td className="whitespace-nowrap px-5 py-3 font-mono text-xs font-bold text-text-primary">
                    {col.name}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-xs text-text-secondary">{col.required}</td>
                  <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-text-secondary">{col.example}</td>
                  <td className="px-5 py-3 text-xs text-text-secondary">{col.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border bg-background/60 px-5 py-3 text-xs text-text-secondary">
          Student numbers are created by the system. The system does not accept a student number column from the
          file. Duplicate students (same first name, last name and date of birth in your school) are skipped with
          an error message on that row.
        </div>
      </div>
    </div>
  );
}
