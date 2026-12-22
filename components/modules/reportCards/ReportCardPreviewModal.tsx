'use client';

import { useState, useEffect } from 'react';
import { X, Printer, FileDown } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

interface GradeEntry {
  subjectName: string;
  subjectCode: string;
  score: number;
  maxScore: number;
  percentage: number;
  letterGrade: string;
}

interface AttendanceSummary {
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

interface ReportCardData {
  school: { name: string; address: string };
  student: {
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    gender: string;
    level: string;
    status: string;
  };
  className: string;
  classTeacher: string;
  term: string;
  academicYear: string;
  grades: GradeEntry[];
  attendance: AttendanceSummary | null;
}

interface Props {
  studentId: string;
  studentName: string;
  term: string;
  academicYear: string;
  onClose: () => void;
}

export function ReportCardPreviewModal({
  studentId,
  studentName,
  term,
  academicYear: acYear,
  onClose,
}: Props) {
  const [data, setData] = useState<ReportCardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(
          `/api/report-cards/${studentId}?term=${encodeURIComponent(term)}&academicYear=${encodeURIComponent(acYear)}`
        );
        const json = await res.json();
        if (!json.success) {
          setError(json.error || 'Failed to load report card');
          return;
        }
        setData(json.data.reportCard);
      } catch {
        setError('Failed to load report card');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [studentId, term, acYear]);

  async function handleExport() {
    if (!data) return;
    setExporting(true);
    try {
      const res = await fetch(
        `/api/report-cards/${studentId}/export?term=${encodeURIComponent(term)}&academicYear=${encodeURIComponent(acYear)}`,
        { method: 'POST' }
      );
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-card-${data.student.firstName.toLowerCase()}-${data.student.lastName.toLowerCase()}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // silent
    } finally {
      setExporting(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/60 print:bg-surface">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-3 bg-surface border-b border-border print:hidden">
        <h2 className="text-sm font-semibold text-text-primary">
          Report Card — {studentName}
        </h2>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handlePrint}>
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button size="sm" onClick={handleExport} loading={exporting}>
            <FileDown className="h-4 w-4" /> Download PDF
          </Button>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Scrollable content area */}
      <div className="flex-1 overflow-y-auto bg-background print:overflow-visible">
        {loading ? (
          <div className="mx-auto max-w-[210mm] my-8 px-8">
            <LoadingSkeleton lines={12} />
          </div>
        ) : error ? (
          <div className="mx-auto max-w-lg my-12 p-6 text-center text-sm text-danger bg-danger-light rounded-md">
            {error}
          </div>
        ) : data ? (
          <div className="mx-auto my-8 w-full max-w-[210mm] print:my-0 print:max-w-none">
            <div className="bg-surface shadow-lg print:shadow-none p-8 print:p-0">
              {/* Header */}
              <div className="text-center border-b-2 border-primary pb-4 mb-6">
                <h1 className="text-xl font-bold text-primary">{data.school.name}</h1>
                <p className="text-xs text-text-muted">{data.school.address}</p>
                <h2 className="mt-1 text-sm font-semibold text-text-secondary">
                  {data.term} — {data.academicYear}
                </h2>
              </div>

              {/* Student Info */}
              <div className="flex justify-between bg-background rounded p-4 mb-6 text-xs">
                <div className="space-y-1">
                  <p><span className="font-semibold">Student:</span> {data.student.firstName} {data.student.lastName}</p>
                  <p><span className="font-semibold">Class:</span> {data.className}</p>
                  <p><span className="font-semibold">Level:</span> {data.student.level === 'PRIMARY' ? 'Primary' : 'Secondary'}</p>
                </div>
                <div className="space-y-1 text-right">
                  <p><span className="font-semibold">Date of Birth:</span> {data.student.dateOfBirth}</p>
                  <p><span className="font-semibold">Gender:</span> {data.student.gender.toLowerCase()}</p>
                  <p><span className="font-semibold">Class Teacher:</span> {data.classTeacher || 'N/A'}</p>
                </div>
              </div>

              {/* Grades Table */}
              <h3 className="text-sm font-semibold border-b-2 border-border pb-1 mb-2">Academic Performance</h3>
              <table className="w-full border-collapse text-xs mb-6">
                <thead>
                  <tr className="bg-primary text-on-primary">
                    <th className="p-2 text-left font-medium">Subject</th>
                    <th className="p-2 text-center font-medium">Score</th>
                    <th className="p-2 text-center font-medium">Grade</th>
                    <th className="p-2 text-left font-medium">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {data.grades.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-text-muted">No grades recorded for this term.</td>
                    </tr>
                  ) : (
                    data.grades.map((g, i) => (
                      <tr key={i} className="border-b border-border">
                        <td className="p-2">{g.subjectName} ({g.subjectCode})</td>
                        <td className="p-2 text-center">{g.score} / {g.maxScore} ({g.percentage}%)</td>
                        <td className="p-2 text-center font-bold">{g.letterGrade}</td>
                        <td className="p-2" />
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {/* Attendance Summary */}
              {data.attendance && (
                <div className="mb-6">
                  <h3 className="text-sm font-semibold border-b-2 border-border pb-1 mb-2">Attendance Summary</h3>
                  <table className="w-full border-collapse text-xs">
                    <tbody>
                      <tr>
                        <td className="p-2 border border-border bg-background font-semibold">Present</td>
                        <td className="p-2 border border-border text-center">{data.attendance.present}</td>
                        <td className="p-2 border border-border bg-background font-semibold">Absent</td>
                        <td className="p-2 border border-border text-center">{data.attendance.absent}</td>
                        <td className="p-2 border border-border bg-background font-semibold">Late</td>
                        <td className="p-2 border border-border text-center">{data.attendance.late}</td>
                        <td className="p-2 border border-border bg-background font-semibold">Excused</td>
                        <td className="p-2 border border-border text-center">{data.attendance.excused}</td>
                        <td className="p-2 border border-border bg-background font-semibold">Total</td>
                        <td className="p-2 border border-border text-center">{data.attendance.total}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {/* Footer */}
              {data && (
                <div className="mt-8 pt-3 border-t border-border text-center text-[10px] text-text-muted">
                  Generated by School Management System
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
