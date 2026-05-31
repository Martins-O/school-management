'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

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

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const DAY_INDICES = [1, 2, 3, 4, 5];

const SUBJECT_PALETTE = [
  { bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  { bg: '#F0FDF4', text: '#15803D', border: '#BBF7D0' },
  { bg: '#FFFBEB', text: '#B45309', border: '#FDE68A' },
  { bg: '#FAF5FF', text: '#7E22CE', border: '#E9D5FF' },
  { bg: '#FDF2F8', text: '#BE185D', border: '#FBCFE8' },
  { bg: '#ECFEFF', text: '#0E7490', border: '#A5F3FC' },
  { bg: '#FFF7ED', text: '#C2410C', border: '#FED7AA' },
  { bg: '#F0FDFA', text: '#0F766E', border: '#99F6E4' },
];

function hashSubjectId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = ((hash << 5) - hash) + id.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function getSubjectColor(subjectId: string) {
  return SUBJECT_PALETTE[hashSubjectId(subjectId) % SUBJECT_PALETTE.length];
}

function getInitials(first: string, last: string): string {
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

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

  // Modal state
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [modalEntry, setModalEntry] = useState<TimetableEntry | null>(null);
  const [modalDay, setModalDay] = useState(1);
  const [modalStart, setModalStart] = useState('08:00');
  const [modalEnd, setModalEnd] = useState('09:00');
  const [modalSubject, setModalSubject] = useState('');
  const [modalTeacher, setModalTeacher] = useState('');
  const [modalTerm, setModalTerm] = useState('');
  const [modalAcademicYear, setModalAcademicYear] = useState('');
  const [modalSaving, setModalSaving] = useState(false);

  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function loadOptions() {
      try {
        const [classRes, subjectRes, teacherRes] = await Promise.all([
          fetch('/api/classes?limit=100'),
          fetch('/api/academic/subjects?limit=200'),
          isAdmin ? fetch('/api/staff?limit=100&role=TEACHER') : Promise.resolve(null),
        ]);
        const classJson = await classRes.json();
        const subjectJson = await subjectRes.json();
        if (classJson.success) setClasses(classJson.data.classes);
        if (subjectJson.success) setSubjects(subjectJson.data.subjects);
        if (isAdmin && teacherRes) {
          const teacherJson = await teacherRes.json();
          if (teacherJson.success) setTeachers(teacherJson.data.staff);
        }
      } catch {
        // non-critical
      }
    }
    loadOptions();
  }, [isAdmin]);

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    setError('');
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

  const timeSlots = useMemo(() => {
    const seen = new Set<string>();
    const slots: { startTime: string; endTime: string }[] = [];
    for (const e of entries) {
      const key = `${e.startTime}-${e.endTime}`;
      if (!seen.has(key)) {
        seen.add(key);
        slots.push({ startTime: e.startTime, endTime: e.endTime });
      }
    }
    slots.sort((a, b) => a.startTime.localeCompare(b.startTime));
    return slots;
  }, [entries]);

  function getEntry(day: number, startTime: string, endTime: string): TimetableEntry | undefined {
    return entries.find(
      (e) => e.dayOfWeek === day && e.startTime === startTime && e.endTime === endTime
    );
  }

  function openCreateModal(day: number, startTime: string, endTime: string) {
    const defaultTerm = 'Term 1';
    const defaultYear = '2025/2026';
    setModalMode('create');
    setModalEntry(null);
    setModalDay(day);
    setModalStart(startTime);
    setModalEnd(endTime);
    setModalSubject('');
    setModalTeacher('');
    setModalTerm(defaultTerm);
    setModalAcademicYear(defaultYear);
  }

  function openEditModal(entry: TimetableEntry) {
    setModalMode('edit');
    setModalEntry(entry);
    setModalDay(entry.dayOfWeek);
    setModalStart(entry.startTime);
    setModalEnd(entry.endTime);
    setModalSubject(entry.subjectId._id);
    setModalTeacher(entry.teacherId._id);
    setModalTerm(entry.term);
    setModalAcademicYear(entry.academicYear);
  }

  function closeModal() {
    setModalMode(null);
    setModalEntry(null);
  }

  async function handleModalSave() {
    if (!modalSubject || !modalTerm || !modalAcademicYear) return;
    setError('');
    setModalSaving(true);
    try {
      const body = {
        classId: modalEntry ? modalEntry.classId._id : selectedClass,
        subjectId: modalSubject,
        teacherId: modalTeacher,
        dayOfWeek: modalDay,
        startTime: modalStart,
        endTime: modalEnd,
        term: modalTerm,
        academicYear: modalAcademicYear,
      };

      if (modalMode === 'create') {
        const res = await fetch('/api/academic/timetable', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const json = await res.json();
        if (!json.success) {
          setError(json.error || 'Failed to create entry');
          return;
        }
      } else if (modalMode === 'edit' && modalEntry) {
        const res = await fetch(`/api/academic/timetable/${modalEntry._id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const json = await res.json();
        if (!json.success) {
          setError(json.error || 'Failed to update entry');
          return;
        }
      }

      closeModal();
      fetchEntries();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setModalSaving(false);
    }
  }

  async function handleDelete(entryId: string) {
    setError('');
    setDeleting(true);
    try {
      const res = await fetch(`/api/academic/timetable/${entryId}`, { method: 'DELETE' });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to delete entry');
        return;
      }
      closeModal();
      fetchEntries();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setDeleting(false);
    }
  }

  // For teacher view, auto-select first available class or show message
  const teacherClasses = useMemo(() => {
    const ids = new Set(entries.map((e) => e.classId._id));
    return classes.filter((c) => ids.has(c._id));
  }, [entries, classes]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading text-2xl font-bold text-text-primary">Timetable</h1>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <div className="mb-4">
        {isAdmin ? (
          <Select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            options={[
              { value: '', label: 'All Classes' },
              ...classes.map((c) => ({
                value: c._id,
                label: `${c.name} (${c.level === 'PRIMARY' ? 'Primary' : 'Secondary'})`,
              })),
            ]}
            className="w-64"
          />
        ) : (
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <span>My Classes:</span>
            {teacherClasses.length === 0 ? (
              <span className="text-text-muted">No timetable entries found.</span>
            ) : (
              <div className="flex flex-wrap gap-1">
                {teacherClasses.map((c) => (
                  <span key={c._id} className="rounded-md bg-background px-2 py-1 text-xs font-medium text-text-primary">
                    {c.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <LoadingSkeleton lines={8} />
      ) : entries.length === 0 ? (
        <Card>
          <p className="text-sm text-text-muted text-center py-8">
            No timetable entries found.
            {isAdmin && selectedClass && ' Click + on any cell to add an entry.'}
          </p>
        </Card>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse">
            <thead>
              <tr>
                <th className="w-24 px-3 py-2 text-left text-xs font-medium text-text-secondary uppercase tracking-wider border border-border bg-background">
                  Time
                </th>
                {DAY_LABELS.map((label, i) => (
                  <th
                    key={i}
                    className="px-3 py-2 text-center text-xs font-medium text-text-secondary uppercase tracking-wider border border-border bg-background min-w-[140px]"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeSlots.map((slot) => (
                <tr key={`${slot.startTime}-${slot.endTime}`}>
                  <td className="px-3 py-2 text-xs font-medium text-text-muted border border-border whitespace-nowrap bg-background/50">
                    {slot.startTime} - {slot.endTime}
                  </td>
                  {DAY_INDICES.map((day) => {
                    const entry = getEntry(day, slot.startTime, slot.endTime);
                    const color = entry ? getSubjectColor(entry.subjectId._id) : null;

                    return (
                      <td
                        key={day}
                        className="px-2 py-1 border border-border relative group"
                        style={{ height: '72px', minWidth: '140px' }}
                      >
                        {entry ? (
                          <div
                            className="flex flex-col gap-0.5 rounded-md px-2 py-1.5 h-full cursor-pointer transition-shadow hover:shadow-sm"
                            style={{ backgroundColor: color?.bg, borderColor: color?.border || 'transparent', borderWidth: '1px' }}
                            onClick={() => isAdmin && openEditModal(entry)}
                          >
                            <span
                              className="text-xs font-semibold truncate leading-tight"
                              style={{ color: color?.text }}
                            >
                              {entry.subjectId.name}
                            </span>
                            <div className="flex items-center gap-1 mt-0.5">
                              <span
                                className="inline-flex items-center justify-center rounded-full w-5 h-5 text-[10px] font-bold shrink-0"
                                style={{ backgroundColor: color?.text, color: '#fff' }}
                              >
                                {getInitials(entry.teacherId.firstName, entry.teacherId.lastName)}
                              </span>
                              <span className="text-[10px] text-text-muted truncate">
                                {entry.startTime}
                              </span>
                            </div>
                          </div>
                        ) : (
                          isAdmin && selectedClass && (
                            <button
                              type="button"
                              onClick={() => openCreateModal(day, slot.startTime, slot.endTime)}
                              className="w-full h-full flex items-center justify-center rounded-md border-2 border-dashed border-border text-text-muted opacity-0 group-hover:opacity-100 hover:border-primary hover:text-primary transition-all"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          )
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal overlay */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <Card className="w-full max-w-lg mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-text-primary">
                {modalMode === 'create' ? 'Add Entry' : 'Edit Entry'}
              </h3>
              <Button variant="ghost" size="sm" onClick={closeModal}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {isAdmin && modalMode === 'create' && (
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-medium text-text-secondary">Class</label>
                  <select
                    value={selectedClass}
                    disabled
                    className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-muted bg-background cursor-not-allowed"
                    style={{ height: '40px' }}
                  >
                    <option value="">Select</option>
                    {classes.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Day</label>
                <select
                  value={modalDay}
                  onChange={(e) => setModalDay(parseInt(e.target.value))}
                  className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary"
                  style={{ height: '40px' }}
                >
                  {DAY_LABELS.map((label, i) => (
                    <option key={i} value={i + 1}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Subject</label>
                <select
                  value={modalSubject}
                  onChange={(e) => setModalSubject(e.target.value)}
                  className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary"
                  style={{ height: '40px' }}
                >
                  <option value="">Select</option>
                  {subjects.map((s) => (
                    <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Teacher</label>
                <select
                  value={modalTeacher}
                  onChange={(e) => setModalTeacher(e.target.value)}
                  className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary"
                  style={{ height: '40px' }}
                >
                  <option value="">Select</option>
                  {teachers.map((t) => (
                    <option key={t._id} value={t._id}>{t.firstName} {t.lastName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Start</label>
                <input
                  type="time"
                  value={modalStart}
                  onChange={(e) => setModalStart(e.target.value)}
                  className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary"
                  style={{ height: '40px' }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">End</label>
                <input
                  type="time"
                  value={modalEnd}
                  onChange={(e) => setModalEnd(e.target.value)}
                  className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary"
                  style={{ height: '40px' }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Term</label>
                <input
                  type="text"
                  value={modalTerm}
                  onChange={(e) => setModalTerm(e.target.value)}
                  placeholder="Term 1"
                  className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted"
                  style={{ height: '40px' }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Academic Year</label>
                <input
                  type="text"
                  value={modalAcademicYear}
                  onChange={(e) => setModalAcademicYear(e.target.value)}
                  placeholder="2025/2026"
                  className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted"
                  style={{ height: '40px' }}
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between">
              {modalMode === 'edit' && modalEntry && (
                <Button variant="danger" size="sm" onClick={() => handleDelete(modalEntry._id)} loading={deleting}>
                  <Trash2 className="h-4 w-4" /> Delete
                </Button>
              )}
              <div className="flex gap-2 ml-auto">
                <Button variant="secondary" onClick={closeModal}>Cancel</Button>
                <Button onClick={handleModalSave} loading={modalSaving}>
                  {modalMode === 'create' ? 'Add' : 'Save'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
