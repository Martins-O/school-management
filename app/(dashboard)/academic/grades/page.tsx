'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { deriveLetterGrade, getScorePercentage, getGradeColor } from '@/utils/grading';
import { useClasses } from '@/hooks/useClasses';
import { useApi } from '@/hooks/useApi';
import type { IGradeBoundary as GradeBoundary } from '@/types/school';

interface SubjectOption {
  _id: string;
  name: string;
  code: string;
}

interface StudentItem {
  _id: string;
  firstName: string;
  lastName: string;
}

interface GradeRecord {
  studentId: string;
  firstName: string;
  lastName: string;
  score: string;
  maxScore: string;
  remarks: string;
}

interface GradingConfig {
  mode: 'PERCENTAGE' | 'LETTER';
  boundaries?: GradeBoundary[];
}

interface AcademicYearConfig {
  currentYear: string;
  terms: { name: string }[];
}

interface SchoolResponse {
  school: {
    gradingConfig: GradingConfig;
    academicYearConfig?: AcademicYearConfig;
  };
}

interface SubjectsResponse {
  subjects: SubjectOption[];
}

interface StaffProfileResponse {
  staff: {
    assignedSubjectIds: string[];
  };
}

export default function GradesPage() {
  const { data: session, status } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const userId = session?.user?.id;

  const { classes } = useClasses();
  const { data: subjectsData } = useApi<SubjectsResponse>('/api/academic/subjects?limit=200');
  const { data: schoolData } = useApi<SchoolResponse>('/api/school');
  const { data: staffProfile } = useApi<StaffProfileResponse>(
    !isAdmin && userId ? `/api/staff/${userId}` : null
  );

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [term, setTerm] = useState('');
  const [academicYear, setAcademicYear] = useState('');

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [existingSet, setExistingSet] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const scoreRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  const school = schoolData?.school;
  const gradingConfig = school?.gradingConfig ?? null;
  const academicYearConfig = school?.academicYearConfig as AcademicYearConfig | undefined;

  const rawSubjects = subjectsData?.subjects ?? [];
  const assignedIds = new Set(
    (staffProfile?.staff?.assignedSubjectIds ?? []).map((id: string) => id.toString())
  );
  const subjects: SubjectOption[] = !isAdmin && userId
    ? rawSubjects.filter((s) => assignedIds.has(s._id))
    : rawSubjects;

  useEffect(() => {
    if (academicYearConfig) {
      setAcademicYear(academicYearConfig.currentYear || '');
      if (academicYearConfig.terms?.length > 0) {
        setTerm(academicYearConfig.terms[0].name);
      }
    }
  }, [academicYearConfig]);

  const loadStudents = useCallback(async () => {
    if (!selectedClass || !selectedSubject || !term || !academicYear) return;
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const studentRes = await fetch(`/api/classes/${selectedClass}/students`);
      const studentJson = await studentRes.json();

      if (!studentJson.success) {
        setError(studentJson.error || 'Failed to load students');
        return;
      }

      const activeStudents: StudentItem[] = (studentJson.data.students || []).filter(
        (s: StudentItem & { status?: string }) => s.status !== 'WITHDRAWN'
      );
      setStudents(activeStudents);

      const gradeRes = await fetch(
        `/api/academic/grades?classId=${selectedClass}&subjectId=${selectedSubject}&term=${encodeURIComponent(term)}&academicYear=${encodeURIComponent(academicYear)}&limit=200`
      );
      const gradeJson = await gradeRes.json();

      const existing = new Set<string>();
      const gradeMap = new Map<string, { score: number; maxScore: number; remarks: string }>();

      interface PopulatedGrade {
        studentId: { _id: string } | string;
        score: number;
        maxScore: number;
        remarks?: string;
      }

      if (gradeJson.success) {
        for (const g of gradeJson.data.grades as PopulatedGrade[]) {
          const sid = typeof g.studentId === 'object' ? g.studentId._id : g.studentId;
          existing.add(sid);
          gradeMap.set(sid, { score: g.score, maxScore: g.maxScore, remarks: g.remarks ?? '' });
        }
      }
      setExistingSet(existing);

      setGrades(
        activeStudents.map((s) => {
          const existing = gradeMap.get(s._id);
          return {
            studentId: s._id,
            firstName: s.firstName,
            lastName: s.lastName,
            score: existing ? existing.score.toString() : '',
            maxScore: existing ? existing.maxScore.toString() : '100',
            remarks: existing?.remarks ?? '',
          };
        })
      );
    } catch {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [selectedClass, selectedSubject, term, academicYear]);

  function updateGrade(studentId: string, field: 'score' | 'maxScore' | 'remarks', value: string) {
    setGrades((prev) =>
      prev.map((g) => (g.studentId === studentId ? { ...g, [field]: value } : g))
    );
  }

  function isScoreInvalid(score: string, maxScore: string): boolean {
    const s = parseFloat(score);
    const m = parseFloat(maxScore);
    if (isNaN(s) || isNaN(m)) return false;
    return s > m;
  }

  function handleScoreKeyDown(
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number
  ) {
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const nextIndex = index + 1;
      if (nextIndex < grades.length) {
        const nextInput = scoreRefs.current.get(grades[nextIndex].studentId);
        nextInput?.focus();
      }
    }
    if (e.key === 'Tab' && e.shiftKey) {
      e.preventDefault();
      const prevIndex = index - 1;
      if (prevIndex >= 0) {
        const prevInput = scoreRefs.current.get(grades[prevIndex].studentId);
        prevInput?.focus();
      }
    }
  }

  async function handleSubmit() {
    setError('');
    setSuccess('');
    setSubmitting(true);

    const records = grades
      .filter((g) => g.score !== '')
      .map((g) => ({
        studentId: g.studentId,
        score: parseFloat(g.score),
        maxScore: parseFloat(g.maxScore) || 100,
        remarks: g.remarks ?? '',
      }))
      .filter((r) => !isNaN(r.score));

    if (records.length === 0) {
      setError('Enter at least one grade');
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/academic/grades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId: selectedSubject,
          classId: selectedClass,
          term,
          academicYear,
          records,
        }),
      });
      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to save grades');
        return;
      }

      setSuccess('Grades saved successfully');
      setExistingSet(new Set(records.map((r) => r.studentId)));
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSubmitting(false);
    }
  }

  const showGrid = Boolean(selectedClass && selectedSubject && term && academicYear);

  if (status === 'loading') {
    return <LoadingSkeleton lines={8} />;
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Header */}
      <div className="pb-6 border-b border-border/80">
        <h1
          className="text-3xl font-extrabold text-text-primary tracking-tight"
          style={{ fontFamily: 'var(--font-dm-serif-display)' }}
        >
          Continuous Assessment Grade Book
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Access bulk score sheets, calculate percentage boundaries, and enter term marks.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-4 text-sm font-medium text-danger">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-2xl bg-success/5 border border-success/25 p-4 text-sm font-medium text-success">
          {success}
        </div>
      )}

      {subjects.length === 0 && !isAdmin && (
        <div className="rounded-2xl bg-warning/5 border border-warning/25 p-4 text-sm font-medium text-warning">
          You are not assigned to any subjects. Contact an administrator to map your subjects.
        </div>
      )}

      {/* Filter Deck Card */}
      <div className="bg-surface border border-border/80 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="w-full sm:w-48">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">Class</label>
            <Select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              options={[
                { value: '', label: 'Select class' },
                ...classes.map((c) => ({
                  value: c._id,
                  label: `${c.name} (${c.level === 'PRIMARY' ? 'Primary' : 'Secondary'})`,
                })),
              ]}
              className="w-full"
            />
          </div>
          <div className="w-full sm:w-48">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">Subject</label>
            <Select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              options={[
                { value: '', label: 'Select subject' },
                ...subjects.map((s) => ({
                  value: s._id,
                  label: `${s.name} (${s.code})`,
                })),
              ]}
              className="w-full"
            />
          </div>
          <div className="w-full sm:w-40">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">Term</label>
            {academicYearConfig?.terms?.length ? (
              <Select
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                options={[
                  { value: '', label: 'Select term' },
                  ...academicYearConfig.terms.map((t) => ({
                    value: t.name,
                    label: t.name,
                  })),
                ]}
                className="w-full"
              />
            ) : (
              <input
                type="text"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Term 1"
                className="block w-full rounded-xl border border-border px-3.5 py-2 text-sm text-text-primary placeholder-text-muted text-center"
                style={{ height: '40px' }}
              />
            )}
          </div>
          <div className="w-full sm:w-32">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">Academic Year</label>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="2025/2026"
              className="block w-full rounded-xl border border-border px-3.5 py-2 text-sm text-text-primary placeholder-text-muted text-center"
              style={{ height: '40px' }}
            />
          </div>
          <Button 
            onClick={loadStudents} 
            disabled={!showGrid || loading}
            className="w-full sm:w-auto h-10 px-6 rounded-xl font-bold text-xs shadow-sm shadow-primary/10 shrink-0"
          >
            {loading ? 'Syncing...' : 'Load Sheet'}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="bg-surface border border-border/80 rounded-2xl p-6 shadow-xs">
          <LoadingSkeleton lines={6} />
        </div>
      ) : !showGrid ? (
        <EmptyState
          icon={FileText}
          title="Grade Sheet Pending"
          description="Select a class, subject, term, and academic year to populate the ledger."
        />
      ) : students.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No active students in this class"
          description="Add students to this class to begin recording grades."
        />
      ) : (
        /* Ledger sheet card */
        <div className="bg-surface border border-border/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-background">
                <tr>
                  <th className="px-6 py-3.5 text-left text-xs font-extrabold text-text-secondary uppercase tracking-wider">#</th>
                  <th className="px-6 py-3.5 text-left text-xs font-extrabold text-text-secondary uppercase tracking-wider">Student Profile</th>
                  <th className="px-6 py-3.5 text-center text-xs font-extrabold text-text-secondary uppercase tracking-wider">Score</th>
                  <th className="px-6 py-3.5 text-center text-xs font-extrabold text-text-secondary uppercase tracking-wider">Max Value</th>
                  <th className="px-6 py-3.5 text-center text-xs font-extrabold text-text-secondary tracking-wider">
                    {gradingConfig?.mode === 'LETTER' ? 'Derived Grade' : '% Score'}
                  </th>
                  <th className="px-6 py-3.5 text-center text-xs font-extrabold text-text-secondary uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3.5 text-left text-xs font-extrabold text-text-secondary tracking-wider">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {grades.map((g, index) => {
                  const scoreNum = parseFloat(g.score);
                  const maxNum = parseFloat(g.maxScore);
                  const invalid = isScoreInvalid(g.score, g.maxScore);
                  const pct = !isNaN(scoreNum) && !isNaN(maxNum) && maxNum > 0
                    ? getScorePercentage(scoreNum, maxNum)
                    : null;
                  const letterGrade = pct !== null && gradingConfig?.mode === 'LETTER' && gradingConfig.boundaries
                    ? deriveLetterGrade(scoreNum, maxNum, gradingConfig.boundaries)
                    : null;
                  const displayGrade = gradingConfig?.mode === 'LETTER' ? letterGrade : pct !== null ? `${pct}%` : '-';

                  return (
                    <tr key={g.studentId} className="hover:bg-background/40 transition-colors">
                      <td className="px-6 py-3.5 whitespace-nowrap text-sm font-bold text-text-muted font-mono">{index + 1}</td>
                      <td className="px-6 py-3.5 whitespace-nowrap text-sm font-bold text-text-primary">
                        {g.firstName} {g.lastName}
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <input
                          ref={(el) => {
                            if (el) scoreRefs.current.set(g.studentId, el);
                            else scoreRefs.current.delete(g.studentId);
                          }}
                          type="number"
                          min="0"
                          step="0.5"
                          value={g.score}
                          onChange={(e) => updateGrade(g.studentId, 'score', e.target.value)}
                          onKeyDown={(e) => handleScoreKeyDown(e, index)}
                          className={`w-24 rounded-xl border px-3 py-1.5 text-sm text-center text-text-primary transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                            invalid ? 'border-danger bg-danger/10 text-danger focus:ring-danger/20' : 'border-border'
                          }`}
                          style={{ height: '36px' }}
                        />
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={g.maxScore}
                          onChange={(e) => updateGrade(g.studentId, 'maxScore', e.target.value)}
                          className="w-20 rounded-xl border border-border px-3 py-1.5 text-sm text-center text-text-muted bg-background cursor-not-allowed"
                          disabled
                          style={{ height: '36px' }}
                        />
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        {pct !== null ? (
                          <span className={`text-sm font-black ${getGradeColor(pct, gradingConfig?.boundaries)} font-mono`}>
                            {displayGrade}
                          </span>
                        ) : (
                          <span className="text-xs text-text-muted italic">—</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        {existingSet.has(g.studentId) && g.score ? (
                          <Badge variant="success">Saved</Badge>
                        ) : g.score ? (
                          <Badge variant="neutral">Pending</Badge>
                        ) : (
                          <span className="text-xs text-text-muted italic">—</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5">
                        <input
                          type="text"
                          value={g.remarks}
                          onChange={(e) => updateGrade(g.studentId, 'remarks', e.target.value)}
                          placeholder="Optional remark"
                          className="w-full rounded-xl border border-border px-3 py-1.5 text-xs text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20"
                          style={{ height: '36px' }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showGrid && students.length > 0 && (
        <div className="flex gap-3">
          <Button 
            onClick={handleSubmit} 
            loading={submitting}
            className="rounded-xl font-bold text-xs h-10 px-6 shadow-md shadow-primary/10"
          >
            {submitting ? 'Saving Ledger...' : 'Save Continuous assessment'}
          </Button>
        </div>
      )}
    </div>
  );
}
