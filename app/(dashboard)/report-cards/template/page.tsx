'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Eye, Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Card } from '@/components/ui/Card';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

interface ColumnLabels {
  subject: string;
  score: string;
  grade: string;
  remarks: string;
}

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

  // Preview state
  const [previewData, setPreviewData] = useState<ReportCardData | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Debounced preview fields
  const [debouncedLogoUrl, setDebouncedLogoUrl] = useState(logoUrl);
  const [debouncedHeaderText, setDebouncedHeaderText] = useState(headerText);
  const [debouncedFooterText, setDebouncedFooterText] = useState(footerText);
  const [debouncedShowAttendance, setDebouncedShowAttendance] = useState(showAttendanceSummary);

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function scheduleDebounce() {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedLogoUrl(logoUrl);
      setDebouncedHeaderText(headerText);
      setDebouncedFooterText(footerText);
      setDebouncedShowAttendance(showAttendanceSummary);
    }, 300);
  }

  // Trigger debounce whenever fields change
  useEffect(() => {
    scheduleDebounce();
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [logoUrl, headerText, footerText, showAttendanceSummary]);

  // Fetch template on mount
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

  // Fetch preview data when debounced fields change
  useEffect(() => {
    async function loadPreview() {
      // Try to find a sample student
      setPreviewLoading(true);
      try {
        const classRes = await fetch('/api/classes?limit=1');
        const classJson = await classRes.json();
        const firstClass = classJson.success ? classJson.data.classes?.[0] : null;
        if (!firstClass) {
          setPreviewLoading(false);
          return;
        }

        const studentRes = await fetch(`/api/classes/${firstClass._id}/students`);
        const studentJson = await studentRes.json();
        const activeStudents = (studentJson.success ? studentJson.data.students || [] : []).filter(
          (s: { status: string }) => s.status !== 'WITHDRAWN'
        );
        const firstStudent = activeStudents[0];
        if (!firstStudent) {
          setPreviewLoading(false);
          return;
        }

        const reportRes = await fetch(
          `/api/report-cards/${firstStudent._id}?term=Term%201&academicYear=2025%2F2026`
        );
        const reportJson = await reportRes.json();
        if (reportJson.success) {
          setPreviewData(reportJson.data.reportCard);
        }
      } catch {
        // non-critical
      } finally {
        setPreviewLoading(false);
      }
    }
    loadPreview();
  }, [debouncedLogoUrl]); // re-fetch when debounce settles (or on mount)

  async function handleSave() {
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
      setTimeout(() => setSuccess(''), 3000);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <LoadingSkeleton lines={6} />;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-text-primary">Report Card Template</h1>
          <p className="text-sm text-text-muted mt-1">Customize the report card layout and content.</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}
      {success && (
        <div className="mb-4 rounded-md bg-success-light p-3 text-sm text-success">{success}</div>
      )}

      <div className="flex gap-6 items-start">
        {/* Left Panel — Form */}
        <div className="w-full max-w-md shrink-0">
          <div className="space-y-5">
            <Input
              label="Logo URL"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://example.com/logo.png"
            />

            <Input
              label="Header Text"
              value={headerText}
              onChange={(e) => setHeaderText(e.target.value)}
              placeholder="School Report Card"
            />

            <Textarea
              label="Footer Text"
              value={footerText}
              onChange={(e) => setFooterText(e.target.value)}
              rows={2}
              placeholder="Optional footer text..."
            />

            <fieldset>
              <legend className="mb-2 text-sm font-medium text-text-primary">Column Labels</legend>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Subject"
                  value={columnLabels.subject}
                  onChange={(e) => setColumnLabels({ ...columnLabels, subject: e.target.value })}
                />
                <Input
                  label="Score"
                  value={columnLabels.score}
                  onChange={(e) => setColumnLabels({ ...columnLabels, score: e.target.value })}
                />
                <Input
                  label="Grade"
                  value={columnLabels.grade}
                  onChange={(e) => setColumnLabels({ ...columnLabels, grade: e.target.value })}
                />
                <Input
                  label="Remarks"
                  value={columnLabels.remarks}
                  onChange={(e) => setColumnLabels({ ...columnLabels, remarks: e.target.value })}
                />
              </div>
            </fieldset>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showAttendanceSummary}
                onChange={(e) => setShowAttendanceSummary(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary"
              />
              <span className="text-sm text-text-primary">Show attendance summary on report cards</span>
            </label>
          </div>

          {/* Sticky Save */}
          <div className="sticky bottom-0 pt-4 pb-2 bg-background mt-6 border-t border-border">
            <Button onClick={handleSave} loading={saving} className="w-full">
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Template'}
            </Button>
          </div>
        </div>

        {/* Right Panel — Live Preview */}
        <div className="flex-1 min-w-0">
          <div className="sticky top-[76px]">
            <div className="flex items-center gap-2 mb-3">
              <Eye className="h-4 w-4 text-text-secondary" />
              <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider">Live Preview</h3>
              {previewLoading && <span className="text-xs text-text-muted">Updating...</span>}
            </div>

            <div className="bg-white border border-border rounded-lg shadow-sm overflow-hidden">
              <div className="p-6" style={{ minHeight: '400px' }}>
                {previewLoading ? (
                  <LoadingSkeleton lines={10} />
                ) : previewData ? (
                  <div className="text-xs">
                    {/* Header */}
                    <div className="text-center border-b-2 border-primary pb-3 mb-4">
                      {debouncedLogoUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={debouncedLogoUrl} alt="" className="max-h-10 mx-auto mb-2" />
                      )}
                      <h4 className="text-sm font-bold text-primary">{debouncedHeaderText}</h4>
                      <p className="text-[10px] text-text-muted">{previewData.school.name}</p>
                      <p className="text-[10px] text-text-secondary mt-0.5">
                        {previewData.term} — {previewData.academicYear}
                      </p>
                    </div>

                    {/* Student Info */}
                    <div className="flex justify-between bg-background rounded p-2 mb-4 text-[10px]">
                      <div className="space-y-0.5">
                        <p><span className="font-semibold">Student:</span> {previewData.student.firstName} {previewData.student.lastName}</p>
                        <p><span className="font-semibold">Class:</span> {previewData.className}</p>
                      </div>
                      <div className="space-y-0.5 text-right">
                        <p><span className="font-semibold">Gender:</span> {previewData.student.gender.toLowerCase()}</p>
                        <p><span className="font-semibold">Teacher:</span> {previewData.classTeacher || 'N/A'}</p>
                      </div>
                    </div>

                    {/* Grades Table */}
                    <h5 className="font-semibold border-b border-border pb-0.5 mb-1">
                      {columnLabels.subject}&nbsp;/&nbsp;{columnLabels.score}&nbsp;/&nbsp;{columnLabels.grade}
                    </h5>
                    <table className="w-full border-collapse mb-4">
                      <thead>
                        <tr className="bg-primary text-white text-[10px]">
                          <th className="p-1.5 text-left font-medium">{columnLabels.subject}</th>
                          <th className="p-1.5 text-center font-medium">{columnLabels.score}</th>
                          <th className="p-1.5 text-center font-medium">{columnLabels.grade}</th>
                          <th className="p-1.5 text-left font-medium">{columnLabels.remarks}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {previewData.grades.slice(0, 5).map((g, i) => (
                          <tr key={i} className="border-b border-border text-[10px]">
                            <td className="p-1.5">{g.subjectName}</td>
                            <td className="p-1.5 text-center">{g.score}/{g.maxScore}</td>
                            <td className="p-1.5 text-center font-bold">{g.letterGrade}</td>
                            <td className="p-1.5" />
                          </tr>
                        ))}
                        {previewData.grades.length > 5 && (
                          <tr>
                            <td colSpan={4} className="p-1.5 text-center text-text-muted text-[10px]">
                              +{previewData.grades.length - 5} more subjects
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>

                    {/* Attendance */}
                    {debouncedShowAttendance && previewData.attendance && (
                      <div className="mb-2">
                        <p className="font-semibold text-[10px] border-b border-border pb-0.5 mb-1">Attendance</p>
                        <div className="grid grid-cols-5 gap-1 text-center text-[10px]">
                          <div className="bg-background rounded p-1">
                            <span className="font-semibold">P</span> {previewData.attendance.present}
                          </div>
                          <div className="bg-background rounded p-1">
                            <span className="font-semibold">A</span> {previewData.attendance.absent}
                          </div>
                          <div className="bg-background rounded p-1">
                            <span className="font-semibold">L</span> {previewData.attendance.late}
                          </div>
                          <div className="bg-background rounded p-1">
                            <span className="font-semibold">E</span> {previewData.attendance.excused}
                          </div>
                          <div className="bg-background rounded p-1">
                            <span className="font-semibold">T</span> {previewData.attendance.total}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Footer */}
                    {debouncedFooterText && (
                      <div className="mt-4 pt-2 border-t border-border text-center text-[10px] text-text-muted">
                        {debouncedFooterText}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Eye className="h-8 w-8 text-text-muted mb-2" />
                    <p className="text-xs text-text-muted">No student data available for preview.</p>
                    <p className="text-[10px] text-text-muted mt-1">Enrol a student and add grades to see a preview.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
