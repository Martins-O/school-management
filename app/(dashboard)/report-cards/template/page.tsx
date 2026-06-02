'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Eye, Save, Sparkles, FileText, Check, AlertTriangle } from 'lucide-react';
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
  }, [debouncedLogoUrl]); // re-fetch when logo url debouncer settles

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
    return (
      <div className="flex h-72 items-center justify-center">
        <div className="space-y-4 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-medium text-text-secondary">Retrieving template framework...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-heading text-3xl font-black text-text-primary tracking-tight">Report Card Template</h1>
            <p className="text-xs text-text-secondary">Customize visual print parameters, metadata fields, and layout labels.</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-danger/10 bg-danger/5 px-4 py-3 text-sm font-medium text-danger animate-in fade-in duration-200">
          <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
          {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-success/10 bg-success/5 px-4 py-3 text-sm font-medium text-success animate-in fade-in duration-200">
          <Check className="h-4.5 w-4.5 shrink-0" />
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Panel — Form Editor */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="rounded-3xl p-6 md:p-8 hover:shadow-md transition-shadow duration-300 space-y-5">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-text-primary mb-1">Layout Variables</h2>
              <p className="text-xs text-text-secondary">Configure branding identities and custom table column headers.</p>
            </div>

            <div className="space-y-4">
              <Input
                label="Branding Logo URL"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://example.com/logo.png"
                className="font-medium"
              />

              <Input
                label="Header Branding Text"
                value={headerText}
                onChange={(e) => setHeaderText(e.target.value)}
                placeholder="School Report Card"
                className="font-medium"
              />

              <Textarea
                label="Footer Note Text"
                value={footerText}
                onChange={(e) => setFooterText(e.target.value)}
                rows={2}
                placeholder="Optional footer disclaimer or remarks..."
                className="font-medium rounded-xl"
              />

              {/* Column labels fieldset */}
              <div className="space-y-3 pt-3 border-t border-border/60">
                <label className="block text-xs uppercase font-extrabold tracking-wider text-text-secondary">
                  Custom Column Labels
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Subject Title"
                    value={columnLabels.subject}
                    onChange={(e) => setColumnLabels({ ...columnLabels, subject: e.target.value })}
                    className="font-medium"
                  />
                  <Input
                    label="Score Title"
                    value={columnLabels.score}
                    onChange={(e) => setColumnLabels({ ...columnLabels, score: e.target.value })}
                    className="font-medium"
                  />
                  <Input
                    label="Grade Title"
                    value={columnLabels.grade}
                    onChange={(e) => setColumnLabels({ ...columnLabels, grade: e.target.value })}
                    className="font-medium"
                  />
                  <Input
                    label="Remarks Title"
                    value={columnLabels.remarks}
                    onChange={(e) => setColumnLabels({ ...columnLabels, remarks: e.target.value })}
                    className="font-medium"
                  />
                </div>
              </div>

              {/* Attendance Checkbox Card */}
              <label className="flex items-center gap-3 p-3 bg-background border border-border/80 rounded-2xl cursor-pointer hover:bg-background/80 transition-colors select-none">
                <input
                  type="checkbox"
                  checked={showAttendanceSummary}
                  onChange={(e) => setShowAttendanceSummary(e.target.checked)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary focus:ring-offset-0"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-text-primary block">Embed Attendance Summary</span>
                  <span className="text-[10px] text-text-secondary block">Display cumulative term attendance stats on prints.</span>
                </div>
              </label>
            </div>

            <div className="pt-4 border-t border-border/60">
              <Button onClick={handleSave} loading={saving} className="w-full rounded-xl font-bold shadow-md shadow-primary/10 py-2.5">
                <Save className="mr-1.5 h-4 w-4" /> {saving ? 'Saving changes...' : 'Save Template Config'}
              </Button>
            </div>
          </Card>
        </div>

        {/* Right Panel — Live PDF Preview */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center gap-2 px-1">
            <Eye className="h-4 w-4 text-text-secondary" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">Live Document Preview</span>
            {previewLoading && (
              <span className="text-[10px] font-bold text-primary animate-pulse ml-2">Debounce updating...</span>
            )}
          </div>

          <div className="bg-white border border-border/80 rounded-3xl overflow-hidden shadow-xs hover:shadow-md transition-shadow duration-300 relative">
            <div className="p-6 md:p-8 min-h-[460px] flex flex-col justify-between">
              
              {previewData ? (
                <div className="space-y-6">
                  
                  {/* Document Header Mockup */}
                  <div className="text-center border-b border-primary/20 pb-4 relative">
                    <div className="absolute top-0 left-0 bg-primary/5 text-primary text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-primary/10">
                      Print Mock
                    </div>
                    {debouncedLogoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={debouncedLogoUrl} alt="School Logo Preview" className="max-h-12 mx-auto mb-3 object-contain rounded-lg" />
                    ) : (
                      <div className="h-10 w-10 mx-auto bg-primary/5 rounded-xl border border-primary/10 flex items-center justify-center text-primary mb-3">
                        <Sparkles className="h-5 w-5" />
                      </div>
                    )}
                    <h4 className="text-lg font-black text-primary tracking-tight">{debouncedHeaderText}</h4>
                    <p className="text-xs font-bold text-text-primary mt-0.5">{previewData.school.name}</p>
                    <p className="text-[10px] text-text-secondary font-semibold mt-1">
                      {previewData.term} &bull; {previewData.academicYear} Calendar Term
                    </p>
                  </div>

                  {/* Student Details Grid */}
                  <div className="grid grid-cols-2 gap-4 bg-background/50 rounded-2xl p-4 border border-border/40 text-[11px]">
                    <div className="space-y-1">
                      <p><span className="text-text-secondary font-medium">Student Name:</span> <strong className="text-text-primary">{previewData.student.firstName} {previewData.student.lastName}</strong></p>
                      <p><span className="text-text-secondary font-medium">Assigned Class:</span> <strong className="text-text-primary">{previewData.className}</strong></p>
                    </div>
                    <div className="space-y-1 text-right">
                      <p><span className="text-text-secondary font-medium">Gender:</span> <strong className="text-text-primary capitalize">{previewData.student.gender.toLowerCase()}</strong></p>
                      <p><span className="text-text-secondary font-medium">Form Teacher:</span> <strong className="text-text-primary">{previewData.classTeacher || 'Not assigned'}</strong></p>
                    </div>
                  </div>

                  {/* Grades Mockup Table */}
                  <div className="space-y-2">
                    <div className="overflow-x-auto border border-border/80 rounded-2xl">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="bg-primary text-white text-[10px] font-bold uppercase tracking-wider">
                            <th className="p-2.5 text-left">{columnLabels.subject}</th>
                            <th className="p-2.5 text-center w-24">{columnLabels.score}</th>
                            <th className="p-2.5 text-center w-20">{columnLabels.grade}</th>
                            <th className="p-2.5 text-left">{columnLabels.remarks}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60 text-[11px]">
                          {previewData.grades.slice(0, 4).map((g, i) => (
                            <tr key={i} className="hover:bg-background/20 transition-colors">
                              <td className="p-2.5 font-bold text-text-primary">{g.subjectName}</td>
                              <td className="p-2.5 text-center font-mono text-text-secondary">{g.score} / {g.maxScore}</td>
                              <td className="p-2.5 text-center">
                                <span className="inline-flex px-2 py-0.5 rounded bg-primary/5 text-primary border border-primary/10 font-bold font-mono">
                                  {g.letterGrade}
                                </span>
                              </td>
                              <td className="p-2.5 text-text-muted italic">Credit Frame</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {previewData.grades.length > 4 && (
                      <p className="text-[10px] text-text-muted text-center font-semibold">
                        &bull; and {previewData.grades.length - 4} other registered subject modules &bull;
                      </p>
                    )}
                  </div>

                  {/* Attendance Section */}
                  {debouncedShowAttendance && previewData.attendance && (
                    <div className="space-y-2 border-t border-border/40 pt-4">
                      <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Embedded Attendance Frame</span>
                      <div className="grid grid-cols-5 gap-2 text-center">
                        {[
                          { val: previewData.attendance.present, lbl: 'Present', color: 'bg-success/5 text-success border-success/15' },
                          { val: previewData.attendance.absent, lbl: 'Absent', color: 'bg-danger/5 text-danger border-danger/15' },
                          { val: previewData.attendance.late, lbl: 'Late', color: 'bg-warning/5 text-warning border-warning/15' },
                          { val: previewData.attendance.excused, lbl: 'Excused', color: 'bg-info/5 text-info border-info/15' },
                          { val: previewData.attendance.total, lbl: 'Total', color: 'bg-background text-text-secondary border-border' }
                        ].map((item, idx) => (
                          <div key={idx} className={`p-2 rounded-xl border flex flex-col items-center ${item.color}`}>
                            <span className="text-base font-black font-mono leading-none">{item.val}</span>
                            <span className="text-[9px] uppercase font-bold tracking-tight mt-1">{item.lbl}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Document Footer Preview */}
                  {debouncedFooterText && (
                    <div className="mt-6 pt-3 border-t border-border/60 text-center text-[10px] text-text-muted leading-normal max-w-md mx-auto">
                      {debouncedFooterText}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 my-auto">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-background border border-border text-text-muted">
                    <Eye className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-text-primary">No student preview payload</p>
                    <p className="text-xs text-text-secondary max-w-xs mx-auto">Enrol a student and add class scores to activate live document template rendering.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
