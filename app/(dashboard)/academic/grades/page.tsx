'use client';

import { useState, useEffect, FormEvent, useCallback } from 'react';

interface StudentInClass {
  _id: string;
  firstName: string;
  lastName: string;
}

interface SubjectOption {
  _id: string;
  name: string;
  code: string;
}

interface ClassOption {
  _id: string;
  name: string;
  level: string;
}

interface GradeRecord {
  _id?: string;
  studentId: string;
  firstName: string;
  lastName: string;
  score: string;
  maxScore: string;
}

export default function GradesPage() {
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [students, setStudents] = useState<StudentInClass[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [existingGrades, setExistingGrades] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [term, setTerm] = useState('Term 1');
  const [academicYear, setAcademicYear] = useState('2025/2026');

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadOptions() {
      try {
        const [classRes, subjectRes] = await Promise.all([
          fetch('/api/classes?limit=100'),
          fetch('/api/academic/subjects'),
        ]);

        const classJson = await classRes.json();
        const subjectJson = await subjectRes.json();

        if (classJson.success) setClasses(classJson.data.classes);
        if (subjectJson.success) setSubjects(subjectJson.data.subjects);
      } catch {
        // non-critical
      }
    }
    loadOptions();
  }, []);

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

      const activeStudents: StudentInClass[] = (studentJson.data.students || []).filter(
        (s: StudentInClass & { status?: string }) => s.status !== 'WITHDRAWN'
      );
      setStudents(activeStudents);

      const gradeRes = await fetch(
        `/api/academic/grades?classId=${selectedClass}&subjectId=${selectedSubject}&term=${encodeURIComponent(term)}&academicYear=${encodeURIComponent(academicYear)}&limit=200`
      );
      const gradeJson = await gradeRes.json();

      const existing = new Set<string>();
      const gradeMap = new Map<string, { score: number; maxScore: number }>();

      if (gradeJson.success) {
        for (const g of gradeJson.data.grades) {
          existing.add(g.studentId._id || g.studentId);
          gradeMap.set(g.studentId._id || g.studentId, {
            score: g.score,
            maxScore: g.maxScore,
          });
        }
      }
      setExistingGrades(existing);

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

  useEffect(() => {
    if (selectedClass && selectedSubject) {
      loadStudents();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadStudents]);

  function updateGrade(studentId: string, field: 'score' | 'maxScore', value: string) {
    setGrades((prev) =>
      prev.map((g) => (g.studentId === studentId ? { ...g, [field]: value } : g))
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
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
      loadStudents();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Grade Entry</h1>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}
      {success && (
        <div className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-700">{success}</div>
      )}

      <div className="mb-6 flex flex-wrap gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">Select class</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">Select subject</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Term</label>
          <input
            type="text"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm w-28"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
          <input
            type="text"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm w-28"
          />
        </div>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading students...</p>
      ) : students.length === 0 && selectedClass ? (
        <p className="text-gray-500">No active students in this class.</p>
      ) : students.length > 0 ? (
        <form onSubmit={handleSubmit}>
          <div className="overflow-hidden rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Score</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Max Score</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {grades.map((g) => (
                  <tr key={g.studentId} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {g.firstName} {g.lastName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={g.score}
                        onChange={(e) => updateGrade(g.studentId, 'score', e.target.value)}
                        className="w-24 rounded-md border border-gray-300 px-3 py-1 text-sm"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={g.maxScore}
                        onChange={(e) => updateGrade(g.studentId, 'maxScore', e.target.value)}
                        className="w-24 rounded-md border border-gray-300 px-3 py-1 text-sm"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {existingGrades.has(g.studentId) ? (
                        <span className="inline-flex rounded-full bg-green-100 px-2 text-xs font-semibold leading-5 text-green-800">
                          Saved
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-gray-100 px-2 text-xs font-semibold leading-5 text-gray-800">
                          Pending
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save Grades'}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
