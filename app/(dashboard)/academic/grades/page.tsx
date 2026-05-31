'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { deriveLetterGrade, getScorePercentage, getGradeColor } from '@/utils/grading';
import type { IGradeBoundary as GradeBoundary } from '@/types/school';

interface ClassOption {
  _id: string;
  name: string;
  level: string;
}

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
}

interface GradingConfig {
  mode: 'PERCENTAGE' | 'LETTER';
  boundaries?: GradeBoundary[];
}

export default function GradesPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const userId = session?.user?.id;

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [gradingConfig, setGradingConfig] = useState<GradingConfig | null>(null);

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [term, setTerm] = useState('Term 1');
  const [academicYear, setAcademicYear] = useState('2025/2026');

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [existingSet, setExistingSet] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const scoreRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  useEffect(() => {
    async function init() {
      try {
        const [classRes, subjectRes, schoolRes] = await Promise.all([
          fetch('/api/classes?limit=100'),
          fetch('/api/academic/subjects?limit=200'),
          fetch('/api/school'),
        ]);

        const classJson = await classRes.json();
        const subjectJson = await subjectRes.json();
        const schoolJson = await schoolRes.json();

        if (classJson.success) setClasses(classJson.data.classes);

        let subjectList: SubjectOption[] = [];
        if (subjectJson.success) {
          subjectList = subjectJson.data.subjects;
        }

        if (schoolJson.success && schoolJson.data.school) {
          setGradingConfig(schoolJson.data.school.gradingConfig ?? { mode: 'PERCENTAGE' });
        }

        // Teacher filtering of subjects
        if (!isAdmin && userId) {
          try {
            const staffRes = await fetch(`/api/staff/${userId}`);
            const staffJson = await staffRes.json();
            if (staffJson.success && staffJson.data) {
              const assignedIds = new Set(
                (staffJson.data.assignedSubjectIds || []).map(
                  (id: { toString: () => string }) => id.toString()
                )
              );
              subjectList = subjectList.filter((s) => assignedIds.has(s._id));
            }
          } catch {
            // non-critical
          }
        }

        setSubjects(subjectList);
      } catch {
        // non-critical
      }
    }
    init();
  }, [isAdmin, userId]);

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
      const gradeMap = new Map<string, { score: number; maxScore: number }>();

      interface PopulatedGrade {
        studentId: { _id: string } | string;
        score: number;
        maxScore: number;
      }

      if (gradeJson.success) {
        for (const g of gradeJson.data.grades as PopulatedGrade[]) {
          const sid = typeof g.studentId === 'object' ? g.studentId._id : g.studentId;
          existing.add(sid);
          gradeMap.set(sid, { score: g.score, maxScore: g.maxScore });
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
          };
        })
      );
    } catch {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [selectedClass, selectedSubject, term, academicYear]);

  function updateGrade(studentId: string, field: 'score' | 'maxScore', value: string) {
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

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-text-primary mb-6">Grade Entry</h1>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}
      {success && (
        <div className="mb-4 rounded-md bg-success-light p-3 text-sm text-success">{success}</div>
      )}

      {subjects.length === 0 && !isAdmin && (
        <div className="mb-4 rounded-md bg-warning-light p-3 text-sm text-warning">
          You are not assigned to any subjects. Contact an admin to be assigned.
        </div>
      )}

      <Card className="mb-6">
        <div className="flex flex-wrap gap-4 items-end">
          <Select
            label="Class"
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            options={[
              { value: '', label: 'Select class' },
              ...classes.map((c) => ({
                value: c._id,
                label: `${c.name} (${c.level === 'PRIMARY' ? 'Primary' : 'Secondary'})`,
              })),
            ]}
            className="w-48"
          />
          <Select
            label="Subject"
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            options={[
              { value: '', label: 'Select subject' },
              ...subjects.map((s) => ({
                value: s._id,
                label: `${s.name} (${s.code})`,
              })),
            ]}
            className="w-48"
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-primary">Term</label>
            <input
              type="text"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Term 1"
              className="rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted w-28"
              style={{ height: '40px' }}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-primary">Academic Year</label>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="2025/2026"
              className="rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted w-28"
              style={{ height: '40px' }}
            />
          </div>
          <Button onClick={loadStudents} disabled={!showGrid || loading}>
            {loading ? 'Loading...' : 'Load'}
          </Button>
        </div>
      </Card>

      {loading ? (
        <LoadingSkeleton lines={6} />
      ) : !showGrid ? (
        <Card>
          <p className="text-sm text-text-muted text-center py-8">
            Select a class, subject, term, and academic year to load the grade sheet.
          </p>
        </Card>
      ) : students.length === 0 ? (
        <Card>
          <p className="text-sm text-text-muted text-center py-8">
            No active students found in this class.
          </p>
        </Card>
      ) : (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-background">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">#</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Student</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-text-secondary uppercase tracking-wider">Score</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-text-secondary uppercase tracking-wider">Max</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-text-secondary uppercase tracking-wider">
                    {gradingConfig?.mode === 'LETTER' ? 'Grade' : '%'}
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-text-secondary uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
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
                    <tr key={g.studentId} className="hover:bg-background">
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-text-muted">{index + 1}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-text-primary">
                        {g.firstName} {g.lastName}
                      </td>
                      <td className="px-4 py-3 text-center">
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
                          className={`w-20 rounded-md border px-3 py-1.5 text-sm text-center text-text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40 ${
                            invalid ? 'border-danger bg-danger-light' : 'border-border'
                          }`}
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={g.maxScore}
                          onChange={(e) => updateGrade(g.studentId, 'maxScore', e.target.value)}
                          className="w-20 rounded-md border border-border px-3 py-1.5 text-sm text-center text-text-muted bg-background"
                          disabled
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        {pct !== null ? (
                          <span className={`text-sm font-bold ${getGradeColor(pct)}`}>
                            {displayGrade}
                          </span>
                        ) : (
                          <span className="text-sm text-text-muted">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {existingSet.has(g.studentId) && g.score ? (
                          <Badge variant="success">Saved</Badge>
                        ) : g.score ? (
                          <Badge variant="neutral">Pending</Badge>
                        ) : (
                          <span className="text-xs text-text-muted">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {showGrid && students.length > 0 && (
        <div className="mt-4 flex gap-3">
          <Button onClick={handleSubmit} loading={submitting}>
            {submitting ? 'Saving...' : 'Save Grades'}
          </Button>
        </div>
      )}
    </div>
  );
}
