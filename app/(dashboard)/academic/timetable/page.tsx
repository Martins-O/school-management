'use client';

import { useState, useEffect, FormEvent, useCallback } from 'react';
import { useSession } from 'next-auth/react';

interface TimetableEntry {
  _id: string;
  classId: { _id: string; name: string; level: string };
  subjectId: { _id: string; name: string; code: string };
  teacherId: { _id: string; firstName: string; lastName: string };
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  term: string;
  academicYear: string;
}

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

interface StaffOption {
  _id: string;
  firstName: string;
  lastName: string;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function TimetablePage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';

  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [teachers, setTeachers] = useState<StaffOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedClass, setSelectedClass] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [newEntry, setNewEntry] = useState({
    classId: '',
    subjectId: '',
    teacherId: '',
    dayOfWeek: 1,
    startTime: '08:00',
    endTime: '09:00',
    term: '',
    academicYear: '',
  });

  const [creating, setCreating] = useState(false);

  useEffect(() => {
    async function loadOptions() {
      try {
        const [classRes, subjectRes, teacherRes] = await Promise.all([
          fetch('/api/classes?limit=100'),
          fetch('/api/academic/subjects'),
          fetch('/api/staff?limit=100&role=TEACHER'),
        ]);
        const classJson = await classRes.json();
        const subjectJson = await subjectRes.json();
        const teacherJson = await teacherRes.json();
        if (classJson.success) setClasses(classJson.data.classes);
        if (subjectJson.success) setSubjects(subjectJson.data.subjects);
        if (teacherJson.success) setTeachers(teacherJson.data.staff);
      } catch {
        // non-critical
      }
    }
    loadOptions();
  }, []);

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    try {
      const params = selectedClass ? `?classId=${selectedClass}` : '';
      const res = await fetch(`/api/academic/timetable${params}`);
      const json = await res.json();
      if (json.success) {
        setEntries(json.data.entries);
      } else {
        setError(json.error || 'Failed to load timetable');
      }
    } catch {
      setError('Failed to load timetable');
    } finally {
      setLoading(false);
    }
  }, [selectedClass]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries, selectedClass]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      const res = await fetch('/api/academic/timetable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEntry),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to create entry');
        return;
      }
      setShowCreate(false);
      setNewEntry({
        classId: '',
        subjectId: '',
        teacherId: '',
        dayOfWeek: 1,
        startTime: '08:00',
        endTime: '09:00',
        term: '',
        academicYear: '',
      });
      fetchEntries();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this timetable entry?')) return;
    try {
      const res = await fetch(`/api/academic/timetable/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        fetchEntries();
      } else {
        setError(json.error || 'Failed to delete entry');
      }
    } catch {
      setError('An unexpected error occurred');
    }
  }

  const getTimeSlot = (entry: TimetableEntry) => {
    return `${entry.startTime} - ${entry.endTime}`;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Timetable</h1>
        {isAdmin && (
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {showCreate ? 'Cancel' : 'Add Entry'}
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      <div className="mb-4">
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">All classes</option>
          {classes.map((c) => (
            <option key={c._id} value={c._id}>{c.name} ({c.level === 'PRIMARY' ? 'Primary' : 'Secondary'})</option>
          ))}
        </select>
      </div>

      {showCreate && isAdmin && (
        <form onSubmit={handleCreate} className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4 max-w-lg">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
              <select
                required
                value={newEntry.classId}
                onChange={(e) => setNewEntry({ ...newEntry, classId: e.target.value })}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">Select</option>
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
              <select
                required
                value={newEntry.subjectId}
                onChange={(e) => setNewEntry({ ...newEntry, subjectId: e.target.value })}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">Select</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Teacher</label>
              <select
                required
                value={newEntry.teacherId}
                onChange={(e) => setNewEntry({ ...newEntry, teacherId: e.target.value })}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">Select</option>
                {teachers.map((t) => (
                  <option key={t._id} value={t._id}>{t.firstName} {t.lastName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Day</label>
              <select
                value={newEntry.dayOfWeek}
                onChange={(e) => setNewEntry({ ...newEntry, dayOfWeek: parseInt(e.target.value) })}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                {DAYS.map((day, i) => (
                  <option key={i} value={i}>{day}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
              <input
                type="time"
                required
                value={newEntry.startTime}
                onChange={(e) => setNewEntry({ ...newEntry, startTime: e.target.value })}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
              <input
                type="time"
                required
                value={newEntry.endTime}
                onChange={(e) => setNewEntry({ ...newEntry, endTime: e.target.value })}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Term</label>
              <input
                type="text"
                required
                value={newEntry.term}
                onChange={(e) => setNewEntry({ ...newEntry, term: e.target.value })}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                placeholder="e.g. Term 1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
              <input
                type="text"
                required
                value={newEntry.academicYear}
                onChange={(e) => setNewEntry({ ...newEntry, academicYear: e.target.value })}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                placeholder="e.g. 2025/2026"
              />
            </div>
            <div className="col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={creating}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {creating ? 'Creating...' : 'Add Entry'}
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-gray-500">Loading timetable...</p>
      ) : entries.length === 0 ? (
        <p className="text-gray-500">No timetable entries found.</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Day</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Teacher</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Class</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Term</th>
                {isAdmin && <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {entries
                .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime))
                .map((e) => (
                  <tr key={e._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{DAYS[e.dayOfWeek]}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getTimeSlot(e)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {e.subjectId?.name} ({e.subjectId?.code})
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {e.teacherId?.firstName} {e.teacherId?.lastName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{e.classId?.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{e.term} {e.academicYear}</td>
                    {isAdmin && (
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleDelete(e._id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
