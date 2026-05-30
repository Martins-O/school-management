'use client';

import { useState, useEffect, FormEvent, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Table } from '@/components/ui/Table';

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

  const columns = [
    {
      key: 'day',
      header: 'Day',
      render: (e: TimetableEntry) => <span className="text-text-primary">{DAYS[e.dayOfWeek]}</span>,
    },
    {
      key: 'time',
      header: 'Time',
      render: (e: TimetableEntry) => <span className="text-text-muted">{getTimeSlot(e)}</span>,
    },
    {
      key: 'subject',
      header: 'Subject',
      render: (e: TimetableEntry) => (
        <span className="text-text-primary">{e.subjectId?.name} ({e.subjectId?.code})</span>
      ),
    },
    {
      key: 'teacher',
      header: 'Teacher',
      render: (e: TimetableEntry) => (
        <span className="text-text-muted">{e.teacherId?.firstName} {e.teacherId?.lastName}</span>
      ),
    },
    {
      key: 'class',
      header: 'Class',
      render: (e: TimetableEntry) => <span className="text-text-muted">{e.classId?.name}</span>,
    },
    {
      key: 'term',
      header: 'Term',
      render: (e: TimetableEntry) => <span className="text-text-muted">{e.term} {e.academicYear}</span>,
    },
    ...(isAdmin ? [{
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (e: TimetableEntry) => (
        <button onClick={() => handleDelete(e._id)} className="text-danger hover:text-danger">
          Delete
        </button>
      ),
    }] : []),
  ];

  const sortedEntries = [...entries].sort(
    (a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Timetable</h1>
        {isAdmin && (
          <Button onClick={() => setShowCreate(!showCreate)}>
            {showCreate ? 'Cancel' : 'Add Entry'}
          </Button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <div className="mb-4">
        <Select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          options={[
            { value: '', label: 'All classes' },
            ...classes.map((c) => ({
              value: c._id,
              label: `${c.name} (${c.level === 'PRIMARY' ? 'Primary' : 'Secondary'})`,
            })),
          ]}
          className="w-64"
        />
      </div>

      {showCreate && isAdmin && (
        <form onSubmit={handleCreate} className="mb-6 rounded-lg border border-border bg-background p-4 max-w-lg">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Class</label>
              <select
                required
                value={newEntry.classId}
                onChange={(e) => setNewEntry({ ...newEntry, classId: e.target.value })}
                className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
              >
                <option value="">Select</option>
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Subject</label>
              <select
                required
                value={newEntry.subjectId}
                onChange={(e) => setNewEntry({ ...newEntry, subjectId: e.target.value })}
                className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
              >
                <option value="">Select</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Teacher</label>
              <select
                required
                value={newEntry.teacherId}
                onChange={(e) => setNewEntry({ ...newEntry, teacherId: e.target.value })}
                className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
              >
                <option value="">Select</option>
                {teachers.map((t) => (
                  <option key={t._id} value={t._id}>{t.firstName} {t.lastName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Day</label>
              <select
                value={newEntry.dayOfWeek}
                onChange={(e) => setNewEntry({ ...newEntry, dayOfWeek: parseInt(e.target.value) })}
                className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
              >
                {DAYS.map((day, i) => (
                  <option key={i} value={i}>{day}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Start Time</label>
              <input
                type="time"
                required
                value={newEntry.startTime}
                onChange={(e) => setNewEntry({ ...newEntry, startTime: e.target.value })}
                className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">End Time</label>
              <input
                type="time"
                required
                value={newEntry.endTime}
                onChange={(e) => setNewEntry({ ...newEntry, endTime: e.target.value })}
                className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Term</label>
              <input
                type="text"
                required
                value={newEntry.term}
                onChange={(e) => setNewEntry({ ...newEntry, term: e.target.value })}
                className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
                placeholder="e.g. Term 1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Academic Year</label>
              <input
                type="text"
                required
                value={newEntry.academicYear}
                onChange={(e) => setNewEntry({ ...newEntry, academicYear: e.target.value })}
                className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
                placeholder="e.g. 2025/2026"
              />
            </div>
            <div className="col-span-2 flex justify-end">
              <Button type="submit" disabled={creating}>
                {creating ? 'Creating...' : 'Add Entry'}
              </Button>
            </div>
          </div>
        </form>
      )}

      <Table
        columns={columns}
        data={sortedEntries}
        loading={loading}
        emptyMessage="No timetable entries found."
      />
    </div>
  );
}
