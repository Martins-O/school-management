'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { Plus, Trash2, X, Clock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { useSchoolConfig } from '@/hooks/useSchoolConfig';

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
  { bg: 'var(--color-primary-light)', text: 'var(--color-primary)', border: 'rgb(var(--color-primary-rgb) / 0.3)' },
  { bg: 'var(--color-success-light)', text: 'var(--color-success)', border: 'rgb(var(--color-success-rgb) / 0.3)' },
  { bg: 'var(--color-warning-light)', text: 'var(--color-warning)', border: 'rgb(var(--color-warning-rgb) / 0.3)' },
  { bg: 'var(--color-info-light)', text: 'var(--color-info)', border: 'rgb(var(--color-info-rgb) / 0.3)' },
  { bg: 'var(--color-accent-light)', text: 'var(--color-accent)', border: 'rgb(var(--color-accent-rgb) / 0.3)' },
  { bg: 'var(--color-danger-light)', text: 'var(--color-danger)', border: 'rgb(var(--color-danger-rgb) / 0.3)' },
  { bg: 'var(--color-primary-light)', text: 'var(--color-primary-dark)', border: 'rgb(var(--color-primary-rgb) / 0.3)' },
  { bg: 'var(--color-info-light)', text: 'var(--color-info)', border: 'rgb(var(--color-info-rgb) / 0.3)' },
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
  const { data: session, status } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const { academicYear: configYear, terms } = useSchoolConfig();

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
    setModalMode('create');
    setModalEntry(null);
    setModalDay(day);
    setModalStart(startTime);
    setModalEnd(endTime);
    setModalSubject('');
    setModalTeacher('');
    setModalTerm(terms.length > 0 ? terms[0].name : '');
    setModalAcademicYear(configYear || '');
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
          Timetable Calendar
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Plan, view, and coordinate weekly subject slots, teacher assignments, and time grids.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-4 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      {/* Class Selector card */}
      <div className="bg-surface border border-border/80 rounded-2xl p-5 shadow-xs flex items-center justify-between">
        {isAdmin ? (
          <div className="flex items-center gap-4">
            <div className="w-72">
              <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
                Active Class Roster
              </label>
              <Select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                options={[
                  { value: '', label: 'Select class stream...' },
                  ...classes.map((c) => ({
                    value: c._id,
                    label: `${c.name} (${c.level === 'PRIMARY' ? 'Primary' : 'Secondary'})`,
                  })),
                ]}
                className="w-full"
              />
            </div>
            <Button
              variant="primary"
              onClick={() => openCreateModal(1, '08:00', '09:00')}
              disabled={!selectedClass}
            >
              <Plus className="h-4 w-4" /> Add Entry
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-sm text-text-secondary">
            <span className="font-extrabold uppercase text-xs tracking-wider">My Instructed Classes:</span>
            {teacherClasses.length === 0 ? (
              <span className="text-xs text-text-muted italic">No active class entries.</span>
            ) : (
              <div className="flex flex-wrap gap-2">
                {teacherClasses.map((c) => (
                  <span key={c._id} className="rounded-xl bg-primary/5 text-primary border border-primary/10 px-3 py-1 text-xs font-bold font-sans">
                    {c.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-surface border border-border/80 rounded-2xl p-6 shadow-xs">
          <LoadingSkeleton lines={8} />
        </div>
      ) : entries.length === 0 ? (
        <div className="bg-surface border border-border/80 rounded-2xl p-12 text-center shadow-xs">
          <Clock className="h-10 w-10 text-text-muted mx-auto mb-3 opacity-40 animate-pulse" />
          <p className="text-sm font-bold text-text-secondary">No timetable records configured.</p>
          <p className="text-xs text-text-muted mt-0.5">
            {isAdmin && selectedClass 
              ? 'Add weekly entries using the button below.' 
              : 'Select a class above to populate the weekly schedule.'}
          </p>
          {isAdmin && selectedClass && (
            <div className="mt-4">
              <Button variant="primary" onClick={() => openCreateModal(1, '08:00', '09:00')}>
                <Plus className="h-4 w-4" /> Add Entry
              </Button>
            </div>
          )}
        </div>
      ) : (
        /* Table timetable ledger card */
        <div className="bg-surface border border-border/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="bg-background">
                  <th className="w-28 px-4 py-3.5 text-left text-xs font-extrabold text-text-secondary uppercase tracking-wider border-b border-border">
                    Time Interval
                  </th>
                  {DAY_LABELS.map((label, i) => (
                    <th
                      key={i}
                      className="px-4 py-3.5 text-center text-xs font-extrabold text-text-secondary uppercase tracking-wider border-b border-border min-w-[150px]"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {timeSlots.map((slot) => (
                  <tr key={`${slot.startTime}-${slot.endTime}`} className="hover:bg-background/60">
                    <td className="px-4 py-4 text-xs font-extrabold text-text-muted whitespace-nowrap bg-background/30 font-mono">
                      {slot.startTime} - {slot.endTime}
                    </td>
                    {DAY_INDICES.map((day) => {
                      const entry = getEntry(day, slot.startTime, slot.endTime);
                      const color = entry ? getSubjectColor(entry.subjectId._id) : null;

                      return (
                        <td
                          key={day}
                          className="px-2 py-2 border-r border-border/50 relative group transition-colors"
                          style={{ height: '80px', minWidth: '150px' }}
                        >
                          {entry ? (
                            <div
                              className="flex flex-col justify-between rounded-xl px-3 py-2 h-full cursor-pointer transition-all duration-300 hover:scale-[1.02] border"
                              style={{ backgroundColor: color?.bg, borderColor: color?.border || 'transparent' }}
                              onClick={() => isAdmin && openEditModal(entry)}
                            >
                              <span
                                className="text-xs font-extrabold truncate leading-tight uppercase tracking-wide"
                                style={{ color: color?.text }}
                              >
                                {entry.subjectId.name}
                              </span>
                              <div className="flex items-center justify-between gap-1.5 mt-1 pt-1 border-t border-border/60">
                                <span
                                  className="inline-flex items-center justify-center rounded-full w-5 h-5 text-[9px] font-black shrink-0 text-surface shadow-xs"
                                  style={{ backgroundColor: color?.text }}
                                >
                                  {getInitials(entry.teacherId.firstName, entry.teacherId.lastName)}
                                </span>
                                <span className="text-[10px] text-text-secondary font-bold font-mono">
                                  {entry.startTime}
                                </span>
                              </div>
                            </div>
                          ) : (
                            isAdmin && selectedClass && (
                              <button
                                type="button"
                                onClick={() => openCreateModal(day, slot.startTime, slot.endTime)}
                                className="w-full h-full flex items-center justify-center rounded-xl border border-dashed border-border text-text-muted opacity-40 hover:opacity-100 hover:border-primary hover:text-primary transition-all hover:bg-primary/5"
                                title="Add entry"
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
        </div>
      )}

      {/* Modal overlay */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs">
          <Card className="w-full max-w-lg mx-4 rounded-3xl shadow-xl border border-border/80 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-border/60 mb-5">
              <h3 className="text-md font-extrabold uppercase tracking-wider text-text-primary">
                {modalMode === 'create' ? 'Add Scheduling block' : 'Edit Timetable Entry'}
              </h3>
              <Button variant="ghost" size="sm" onClick={closeModal} className="h-8 w-8 p-0 rounded-lg">
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {isAdmin && modalMode === 'create' && (
                <div className="col-span-2">
                  <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">Class</label>
                  <select
                    value={selectedClass}
                    disabled
                    className="w-full rounded-xl border border-border px-3.5 py-2 text-sm text-text-muted bg-background cursor-not-allowed"
                    style={{ height: '42px' }}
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
