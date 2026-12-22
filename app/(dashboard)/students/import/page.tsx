'use client';

import { useState, useRef, ChangeEvent } from 'react';
import { Upload, FileText, AlertCircle, CheckCircle, Download, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import Link from 'next/link';

interface ImportError {
  row: number;
  errors: string[];
}

export default function ImportStudentsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    created: number;
    skipped: number;
    errors: ImportError[];
    totalRows: number;
  } | null>(null);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) {
      if (!f.name.endsWith('.csv')) {
        setError('Please select a CSV file');
        return;
      }
      setFile(f);
      setError('');
      setResult(null);
    }
  }

  async function handleUpload() {
    if (!file) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/students/import', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!data.success) {
        setError(data.error || 'Import failed');
        return;
      }

      setResult(data.data);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-6">
      <div>
        <Link href="/students" className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 mb-3">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Students
        </Link>
        <h1 className="text-2xl font-black text-text-primary">Import Students</h1>
        <p className="text-sm text-text-secondary mt-1">Upload a CSV file to bulk-create student records.</p>
      </div>

      <div className="bg-surface rounded-3xl border border-border shadow-xs p-7 sm:p-8 space-y-6">
        {error && (
          <div className="rounded-2xl bg-danger/5 border border-danger/25 p-3.5 text-xs font-medium text-danger flex items-start gap-2.5">
            <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {result ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-success">
              <CheckCircle className="h-8 w-8" />
              <div>
                <p className="font-bold text-text-primary">Import Complete</p>
                <p className="text-sm text-text-secondary">
                  {result.created} created, {result.skipped} skipped{result.errors.length > 0 ? `, ${result.errors.length} rows with errors` : ''}
                </p>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div className="bg-danger/5 border border-danger/25 rounded-2xl p-4 max-h-48 overflow-y-auto space-y-2">
                <p className="text-xs font-bold text-danger uppercase tracking-wider">Row Errors</p>
                {result.errors.map((e, i) => (
                  <p key={i} className="text-xs text-text-secondary">
                    Row {e.row}: {e.errors.join('; ')}
                  </p>
                ))}
              </div>
            )}

            <Button onClick={() => { setFile(null); setResult(null); if (fileRef.current) fileRef.current.value = ''; }} variant="outline" className="w-full">
              Import Another File
            </Button>
          </div>
        ) : (
          <>
            <div
              className="border-2 border-dashed border-border rounded-2xl p-10 text-center cursor-pointer hover:border-primary transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              {file ? (
                <div className="space-y-2">
                  <FileText className="h-10 w-10 text-primary mx-auto" />
                  <p className="font-bold text-text-primary">{file.name}</p>
                  <p className="text-xs text-text-secondary">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="h-10 w-10 text-text-muted mx-auto" />
                  <p className="font-bold text-text-primary">Drop CSV file here or click to browse</p>
                  <p className="text-xs text-text-secondary">Maximum 500 students per import</p>
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <Button onClick={handleUpload} loading={loading} disabled={!file} className="w-full">
              <Upload className="h-4 w-4 mr-2" />
              {loading ? 'Importing...' : 'Upload and Import'}
            </Button>

            <div className="bg-background rounded-2xl p-4 text-xs text-text-secondary space-y-1">
              <p className="font-bold text-text-primary uppercase tracking-wider mb-2">CSV Format</p>
              <p>Required columns: <code className="bg-border/50 px-1 rounded">firstname</code>, <code className="bg-border/50 px-1 rounded">lastname</code>, <code className="bg-border/50 px-1 rounded">dateofbirth</code>, <code className="bg-border/50 px-1 rounded">gender</code>, <code className="bg-border/50 px-1 rounded">level</code>, <code className="bg-border/50 px-1 rounded">classid</code></p>
              <p>Optional: <code className="bg-border/50 px-1 rounded">status</code>, <code className="bg-border/50 px-1 rounded">enrollmentdate</code>, <code className="bg-border/50 px-1 rounded">guardianname</code>, <code className="bg-border/50 px-1 rounded">guardianrelationship</code>, <code className="bg-border/50 px-1 rounded">guardianphone</code>, <code className="bg-border/50 px-1 rounded">guardianemail</code></p>
              <p className="mt-2">Export students first to get the correct format:</p>
              <Link href="/api/students/export" className="text-primary font-bold hover:underline inline-flex items-center gap-1 mt-1">
                <Download className="h-3.5 w-3.5" /> Download sample CSV
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
