'use client';

import { useState } from 'react';
import { X, Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface IdCardPreviewModalProps {
  studentId: string;
  studentNumber: string;
  studentName: string;
  onClose: () => void;
}

export function IdCardPreviewModal({ studentId, studentNumber, studentName, onClose }: IdCardPreviewModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  async function handleDownload() {
    setDownloading(true);
    setError('');

    try {
      const res = await fetch(`/api/students/${studentId}/id-card`);
      if (!res.ok) {
        setError('Failed to generate ID card');
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `id-card-${studentNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download ID card');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-surface rounded-2xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-text-primary">ID Card Preview</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="bg-border/30 rounded-xl p-4 mb-4">
            <div className="text-center">
              <p className="text-xs text-text-muted uppercase tracking-wider mb-2">Student ID Card</p>
              <p className="text-lg font-bold text-text-primary">{studentName}</p>
              <p className="text-sm font-mono text-primary mt-1">{studentNumber}</p>
            </div>
          </div>

          {error && (
            <div className="rounded-md bg-danger-light p-3 text-sm text-danger mb-4">{error}</div>
          )}

          <Button
            onClick={handleDownload}
            disabled={downloading}
            className="w-full"
          >
            {downloading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Generating PDF...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Download ID Card (PDF)
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
