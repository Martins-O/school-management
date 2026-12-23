'use client';

import { useState, useEffect } from 'react';
import { X, Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface IdCardPreviewModalProps {
  studentId: string;
  studentNumber: string;
  studentName: string;
  onClose: () => void;
}

interface CardData {
  studentNumber: string;
  firstName: string;
  lastName: string;
  className: string;
  level: string;
  enrollmentYear: string;
  photoData?: string;
  schoolName: string;
  schoolAddress: string;
}

const levelLabel = (level: string) =>
  level === 'PRIMARY' ? 'Primary' : level === 'SECONDARY' ? 'Secondary' : level;

export function IdCardPreviewModal({ studentId, studentNumber, studentName, onClose }: IdCardPreviewModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [card, setCard] = useState<CardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [studRes, schoolRes, classesRes] = await Promise.all([
          fetch(`/api/students/${studentId}`),
          fetch('/api/school'),
          fetch('/api/classes?limit=200'),
        ]);
        const studJson = await studRes.json().catch(() => null);
        const schoolJson = await schoolRes.json().catch(() => null);
        const classesJson = await classesRes.json().catch(() => null);

        const student = studJson?.data?.student ?? studJson?.student;
        const school = schoolJson?.data?.school ?? schoolJson?.school;
        const classes = classesJson?.data?.classes ?? classesJson?.classes ?? [];
        const cls = Array.isArray(classes) ? classes.find((c: { _id: string }) => c._id === student?.classId) : null;

        if (!cancelled && student) {
          setCard({
            studentNumber,
            firstName: student.firstName,
            lastName: student.lastName,
            className: cls?.name ?? 'N/A',
            level: student.level,
            enrollmentYear: new Date(student.enrollmentDate).getFullYear().toString(),
            photoData: student.photoData,
            schoolName: school?.name ?? '',
            schoolAddress: school?.address ?? '',
          });
        }
      } catch {
        // Preview falls back to the minimal data we already have.
        if (!cancelled) {
          const [first, ...rest] = studentName.split(' ');
          setCard({
            studentNumber,
            firstName: first,
            lastName: rest.join(' '),
            className: 'N/A',
            level: '',
            enrollmentYear: '',
            schoolName: '',
            schoolAddress: '',
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [studentId, studentNumber, studentName]);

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

  const initials = card ? `${card.firstName.charAt(0)}${card.lastName.charAt(0)}`.toUpperCase() : '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-surface rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-text-primary">ID Card Preview</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex justify-center mb-4">
            <div
              className="relative overflow-hidden rounded-[12px] border border-slate-300 shadow-md"
              style={{ width: 320, height: 202, background: '#ffffff' }}
            >
              {loading || !card ? (
                <div className="flex h-full w-full items-center justify-center text-sm text-text-muted">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              ) : (
                <>
                  {/* Header */}
                  <div
                    className="relative text-center text-white px-3 py-2"
                    style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)' }}
                  >
                    <div className="absolute top-1.5 right-2.5 text-[8px] font-bold uppercase tracking-wider text-white/85">
                      Student ID
                    </div>
                    <div className="text-[11px] font-bold uppercase tracking-wide leading-tight">
                      {card.schoolName || 'School'}
                    </div>
                    {card.schoolAddress && (
                      <div className="text-[7px] opacity-85 mt-0.5 leading-tight">{card.schoolAddress}</div>
                    )}
                    <div
                      className="absolute left-0 right-0 bottom-0"
                      style={{ height: 2, background: 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)' }}
                    />
                  </div>

                  {/* Body */}
                  <div className="flex items-center gap-2.5 px-3 py-2" style={{ height: 128 }}>
                    {card.photoData ? (
                      <img
                        src={card.photoData}
                        alt={`${card.firstName} ${card.lastName}`}
                        className="object-cover rounded-[6px] border border-slate-300"
                        style={{ width: 56, height: 70 }}
                      />
                    ) : (
                      <div
                        className="flex items-center justify-center rounded-[6px] border border-slate-300 text-[14px] font-bold text-[#1e3a8a]"
                        style={{ width: 56, height: 70, background: 'linear-gradient(135deg, #e0e7ff 0%, #dbeafe 100%)' }}
                      >
                        {initials}
                      </div>
                    )}
                    <div className="flex-1 flex flex-col gap-1">
                      <div className="text-[13px] font-bold text-slate-900 leading-tight">
                        {card.firstName} {card.lastName}
                      </div>
                      {[
                        ['Student No.', card.studentNumber],
                        ['Class', card.className],
                        ['Level', levelLabel(card.level)],
                        ['Enrolled', card.enrollmentYear],
                      ].map(([label, value]) => (
                        <div key={label} className="flex gap-1.5 items-baseline">
                          <span className="text-[8px] font-bold uppercase tracking-wide text-slate-500 min-w-[56px]">
                            {label}
                          </span>
                          <span className="text-[9px] font-semibold text-slate-800">{value || '-'}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="absolute left-0 right-0 bottom-0 flex items-center gap-2 px-3 py-1.5 bg-slate-50 border-t border-slate-200">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[6px] font-bold uppercase tracking-wider text-slate-500">ID Number</span>
                      <span className="text-[10px] font-bold text-[#1e3a8a] font-mono tracking-wider">
                        {card.studentNumber}
                      </span>
                    </div>
                    <div
                      className="flex-1 h-5 rounded-sm opacity-75"
                      style={{
                        background:
                          'repeating-linear-gradient(90deg, #0f172a 0px, #0f172a 1px, transparent 1px, transparent 2px, #0f172a 2px, #0f172a 3px, transparent 3px, transparent 5px)',
                      }}
                    />
                    <div className="text-[6px] text-slate-400 text-right leading-tight">
                      Valid for current
                      <br />
                      academic year
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-md bg-danger-light p-3 text-sm text-danger mb-4">{error}</div>
          )}

          <Button onClick={handleDownload} disabled={downloading} className="w-full">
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
