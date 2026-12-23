'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { Plus, Trash2, X, Clock, ChevronLeft, ChevronRight, CalendarDays, CalendarRange } from 'lucide-react';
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

interface ClassOption { _id: string; name: string; level: string }
interface SubjectOption { _id: string; name: string; code: string }
interface StaffOption { _id: string; firstName: string; lastName: string }

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

const SUBJECT_PALETTE = [
  { bg: 'var(--color-primary-light)', text: 'var(--color-primary)', border: 'rgb(var(--color-primary-rgb) / 0.3)' },
  { bg: 'var(--color-success-light)', text: 'var(--color-success)', border: 'rgb(var(--color-success-rgb) / 0.3)' },
  { bg: 'var(--color-warning-light)', text: 'var(--color-warning)', border: 'rgb(var(--color-warning-rgb) / 0.3)' },
  { bg: 'var(--color-info-light)', text: 'var(--color-info)', border: 'rgb(var(--color-info-rgb) / 0.3)' },
  { bg: 'var(--color-accent-light)', text: 'var(--color-accent)', border: 'rgb(var(--color-accent-rgb) / 0.3)' },
  { bg: 'var(--color-danger-light)', text: 'var(--color-danger)', border: 'rgb(var(--color-danger-rgb) / 0.3)' },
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
function timeToMin(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

// Layout overlapping events side-by-side (calendar style).
function layoutDayEvents(events: TimetableEntry[]): Map<string, { col: number; numCols: number }> {
  const layout = new Map<string, { col: number; numCols: number }>();
  if (events.length === 0) return layout;
  const sorted = [...events].sort((a, b) =>
    timeToMin(a.startTime) - timeToMin(b.startTime) ||
    timeToMin(b.endTime) - timeToMin(a.endTime)
  );
  let cluster: TimetableEntry[] = [];
  let lanes: TimetableEntry[][] = [];
  let clusterEnd: number | null = null;
  const colOf = new Map<string, number>();

  function finalize() {
    if (cluster.length === 0) return;
    const numCols = Math.max(lanes.length, 1);
    for (const ev of cluster) {
      layout.set(ev._id, { col: colOf.get(ev._id) ?? 0, numCols });
    }
    cluster = [];
    lanes = [];
    clusterEnd = null;
    colOf.clear();
  }

  for (const ev of sorted) {
    const s = timeToMin(ev.startTime);
    const e = timeToMin(ev.endTime);
    if (cluster.length > 0 && clusterEnd !== null && s >= clusterEnd) {
      finalize();
    }
    let placed = false;
    for (let c = 0; c < lanes.length; c++) {
      const last = lanes[c][lanes[c].length - 1];
      if (timeToMin(last.endTime) <= s) {
        lanes[c].push(ev);
        colOf.set(ev._id, c);
        placed = true;
        break;
      }
    }
    if (!placed) {
      lanes.push([ev]);
      colOf.set(ev._id, lanes.length - 1);
    }
    cluster.push(ev);
    if (clusterEnd === null || e > clusterEnd) clusterEnd = e;
  }
  finalize();
  return layout;
}

function getMonday(offsetWeeks: number): Date {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d);
  monday.setDate(diff + offsetWeeks * 7);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function getMondayOf(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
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
  const [selectedTerm, setSelectedTerm] = useState('');
  const [view, setView] = useState<'week' | 'month'>('week');
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedMonthDay, setSelectedMonthDay] = useState<Date | null>(null);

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
  const [modalError, setModalError] = useState('');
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
        if (classJson.success) {
          setClasses(classJson.data.classes);
          if (isAdmin && classJson.data.classes.length > 0) {
            setSelectedClass((prev) => prev || classJson.data.classes[0]._id);
          }
        }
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
    if (isAdmin && !selectedClass) {
      setEntries([]);
      setLoading(false);
      return;
    }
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
  }, [selectedClass, isAdmin]);

  useEffect(() => {
    if (terms.length > 0 && !selectedTerm) {
      setSelectedTerm(terms[0].name);
    }
  }, [terms, selectedTerm]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  // --- Visible entries (term filter) ---
  const visibleEntries = useMemo(() => {
    if (!selectedTerm || selectedTerm === 'ALL') return entries;
    return entries.filter((e) => e.term === selectedTerm);
  }, [entries, selectedTerm]);

  // --- Week view geometry ---
  const { minStart, maxEnd } = useMemo(() => {
    if (visibleEntries.length === 0) return { minStart: 8 * 60, maxEnd: 12 * 60 };
    const starts = visibleEntries.map((e) => timeToMin(e.startTime));
    const ends = visibleEntries.map((e) => timeToMin(e.endTime));
    const ms = Math.min(...starts);
    const me = Math.max(...ends);
    // round to nearest 30 min
    const rStart = Math.floor(ms / 30) * 30;
    const rEnd = Math.ceil(me / 30) * 30;
    return { minStart: rStart, maxEnd: rEnd };
  }, [visibleEntries]);

  const PX_PER_MIN = 1.4;
  const totalHeight = (maxEnd - minStart) * PX_PER_MIN;

  const monday = useMemo(() => getMonday(weekOffset), [weekOffset]);
  const weekDays = useMemo(() => [0, 1, 2, 3, 4].map((i) => addDays(monday, i)), [monday]);
  const today = new Date();

  const entriesByDay = useMemo(() => {
    const map: Record<number, TimetableEntry[]> = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    for (const e of visibleEntries) {
      if (map[e.dayOfWeek]) map[e.dayOfWeek].push(e);
    }
    return map;
  }, [visibleEntries]);

  const layoutsByDay = useMemo(() => {
    const out: Record<number, Map<string, { col: number; numCols: number }>> = {};
    for (let d = 1; d <= 5; d++) {
      out[d] = layoutDayEvents(entriesByDay[d] || []);
    }
    return out;
  }, [entriesByDay]);

  // month view
  const monthDate = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + monthOffset);
    d.setDate(1);
    return d;
  }, [monthOffset]);
  const monthYear = monthDate.getFullYear();
  const monthIndex = monthDate.getMonth();
  const monthName = monthDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const monthGrid = useMemo(() => {
    const first = new Date(monthYear, monthIndex, 1);
    const last = new Date(monthYear, monthIndex + 1, 0);
    const startWeekday = (first.getDay() + 6) % 7; // Monday=0
    const daysInMonth = last.getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(monthYear, monthIndex, d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [monthYear, monthIndex]);

  function subjectsForDayOfWeek(dow: number): string[] {
    const set = new Set<string>();
    for (const e of entriesByDay[dow] || []) set.add(e.subjectId.name);
    return Array.from(set);
  }

  // --- modal helpers ---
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
    setModalError('');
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
    setModalError('');
  }
  function closeModal() {
    setModalMode(null);
    setModalEntry(null);
    setModalError('');
  }
  async function handleModalSave() {
    setModalError('');
    if (!modalSubject || !modalTerm || !modalAcademicYear) return;
    if (timeToMin(modalStart) >= timeToMin(modalEnd)) {
      setModalError('Start time must be before end time.');
      return;
    }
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
        if (!json.success) { setError(json.error || 'Failed to create entry'); return; }
      } else if (modalMode === 'edit' && modalEntry) {
        const res = await fetch(`/api/academic/timetable/${modalEntry._id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const json = await res.json();
        if (!json.success) { setError(json.error || 'Failed to update entry'); return; }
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
      if (!json.success) { setError(json.error || 'Failed to delete entry'); return; }
      closeModal();
      fetchEntries();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setDeleting(false);
    }
  }

  const teacherClasses = useMemo(() => {
    const ids = new Set(entries.map((e) => e.classId._id));
    return classes.filter((c) => ids.has(c._id));
  }, [entries, classes]);

  if (status === 'loading') return <LoadingSkeleton lines={8} />;

  // time labels for week view
  const timeLabels: number[] = [];
  for (let m = minStart; m <= maxEnd; m += 30) timeLabels.push(m);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="pb-4 border-b border-border/80 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
            Timetable Calendar
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Plan, view, and coordinate weekly subject slots, teacher assignments, and time grids.
          </p>
        </div>
        {/* View toggle */}
        <div className="inline-flex rounded-xl border border-border bg-surface p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setView('week')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${view === 'week' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'}`}
          >
            <CalendarDays className="h-3.5 w-3.5" /> Week
          </button>
          <button
            type="button"
            onClick={() => setView('month')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${view === 'month' ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-text-primary'}`}
          >
            <CalendarRange className="h-3.5 w-3.5" /> Month
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-4 text-sm font-medium text-danger">{error}</div>
      )}

      {/* Class selector */}
      <div className="bg-surface border border-border/80 rounded-2xl p-5 shadow-xs flex items-center justify-between flex-wrap gap-3">
        {isAdmin ? (
          <div className="flex items-center gap-4 flex-wrap">
            <div className="w-72">
              <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">Active Class Roster</label>
              <Select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                options={[
                  { value: '', label: 'Select class stream...' },
                  ...classes.map((c) => ({ value: c._id, label: `${c.name} (${c.level === 'PRIMARY' ? 'Primary' : 'Secondary'})` })),
                ]}
                className="w-full"
              />
            </div>
            <div className="w-48">
              <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">Term</label>
              <Select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All terms' },
                  ...terms.map((t) => ({ value: t.name, label: t.name })),
                ]}
                className="w-full"
              />
            </div>
            <Button variant="primary" onClick={() => openCreateModal(1, '08:00', '09:00')} disabled={!selectedClass}>
              <Plus className="h-4 w-4" /> Add Entry
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-sm text-text-secondary flex-wrap">
            <div className="w-48">
              <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">Term</label>
              <Select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All terms' },
                  ...terms.map((t) => ({ value: t.name, label: t.name })),
                ]}
                className="w-full"
              />
            </div>
            <span className="font-extrabold uppercase text-xs tracking-wider">My Instructed Classes:</span>
            {teacherClasses.length === 0 ? (
              <span className="text-xs text-text-muted italic">No active class entries.</span>
            ) : (
              <div className="flex flex-wrap gap-2">
                {teacherClasses.map((c) => (
                  <span key={c._id} className="rounded-xl bg-primary/5 text-primary border border-primary/10 px-3 py-1 text-xs font-bold">{c.name}</span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-surface border border-border/80 rounded-2xl p-6 shadow-xs"><LoadingSkeleton lines={8} /></div>
      ) : visibleEntries.length === 0 ? (
        <div className="bg-surface border border-border/80 rounded-2xl p-12 text-center shadow-xs">
          <Clock className="h-10 w-10 text-text-muted mx-auto mb-3 opacity-40 animate-pulse" />
          <p className="text-sm font-bold text-text-secondary">
            {!isAdmin
              ? (entries.length === 0 ? 'No timetable records configured.' : 'No slots for this term.')
              : !selectedClass
              ? 'No class selected.'
              : entries.length === 0
              ? 'No timetable records configured.'
              : 'No slots for this term.'}
          </p>
          <p className="text-xs text-text-muted mt-0.5">
            {!isAdmin
              ? (entries.length === 0 ? 'No scheduled lessons for your classes.' : "Try 'All terms' or pick another term.")
              : !selectedClass
              ? 'Select a class above to populate the weekly schedule.'
              : entries.length === 0
              ? 'Add weekly entries using the button below.'
              : "Try 'All terms' or pick another term."}
          </p>
        </div>
      ) : view === 'week' ? (
        /* WEEK VIEW */
        <div className="bg-surface border border-border/80 rounded-2xl shadow-xs overflow-hidden">
          {/* Week nav */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-border/80 bg-background/40">
            <button type="button" onClick={() => setWeekOffset((w) => w - 1)} className="p-1.5 rounded-lg hover:bg-surface text-text-secondary hover:text-text-primary">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-text-primary">
              {fmtDate(weekDays[0])} – {fmtDate(weekDays[4])}
            </span>
            <button type="button" onClick={() => setWeekOffset((w) => w + 1)} className="p-1.5 rounded-lg hover:bg-surface text-text-secondary hover:text-text-primary">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <div className="flex" style={{ minWidth: '720px' }}>
              {/* Time gutter */}
              <div className="w-16 shrink-0 border-r border-border/60 bg-background/30">
                <div className="h-10 border-b border-border/60" />
                {timeLabels.map((m) => (
                  <div key={m} style={{ height: `${30 * PX_PER_MIN}px` }} className="relative">
                    <span className="absolute -top-2 right-2 text-[10px] font-mono font-bold text-text-muted">
                      {String(Math.floor(m / 60)).padStart(2, '0')}:{String(m % 60).padStart(2, '0')}
                    </span>
                  </div>
                ))}
              </div>
              {/* Day columns */}
              {DAY_LABELS.map((label, di) => {
                const dow = di + 1;
                const date = weekDays[di];
                const isToday = isSameDay(date, today);
                const dayEntries = entriesByDay[dow] || [];
                return (
                  <div key={di} className="flex-1 min-w-[120px] border-r border-border/60 last:border-r-0 relative">
                    <div className={`h-10 border-b border-border/60 flex flex-col items-center justify-center ${isToday ? 'bg-primary/10' : 'bg-background/20'}`}>
                      <span className={`text-xs font-extrabold uppercase tracking-wider ${isToday ? 'text-primary' : 'text-text-secondary'}`}>{label}</span>
                      <span className={`text-[10px] font-mono ${isToday ? 'text-primary' : 'text-text-muted'}`}>{date.getDate()}</span>
                    </div>
                    <div className="relative" style={{ height: `${totalHeight}px` }}>
                      {/* hour grid lines */}
                      {timeLabels.map((m) => (
                        <div key={m} className="absolute left-0 right-0 border-t border-border/30" style={{ top: `${(m - minStart) * PX_PER_MIN}px` }} />
                      ))}
                      {dayEntries.map((e) => {
                        const s = timeToMin(e.startTime);
                        const en = timeToMin(e.endTime);
                        const top = (s - minStart) * PX_PER_MIN;
                        const height = Math.max((en - s) * PX_PER_MIN - 2, 18);
                        const color = getSubjectColor(e.subjectId._id);
                        const lay = layoutsByDay[dow]?.get(e._id) || { col: 0, numCols: 1 };
                        const widthPct = 100 / lay.numCols;
                        const leftPct = lay.col * widthPct;
                        return (
                          <div
                            key={e._id}
                            className="absolute rounded-lg px-1.5 py-1 overflow-hidden cursor-pointer border transition-all hover:scale-[1.01] hover:shadow-sm"
                            style={{
                              top: `${top}px`,
                              height: `${height}px`,
                              left: `${leftPct}%`,
                              width: `${widthPct}%`,
                              backgroundColor: color.bg,
                              borderColor: color.border,
                            }}
                            onClick={() => isAdmin && openEditModal(e)}
                            title={`${e.subjectId.name} ${e.startTime}-${e.endTime}`}
                          >
                            <div className="text-[11px] font-extrabold uppercase tracking-wide leading-tight truncate" style={{ color: color.text }}>
                              {e.subjectId.name}
                            </div>
                            {height > 28 && (
                              <div className="text-[9px] text-text-secondary font-mono mt-0.5 truncate">
                                {e.startTime}–{e.endTime}
                              </div>
                            )}
                            {height > 42 && (
                              <div className="text-[9px] text-text-secondary truncate">
                                {e.teacherId.firstName} {e.teacherId.lastName}
                                {selectedTerm === 'ALL' ? ` · ${e.term}` : (!isAdmin ? ` · ${e.classId.name}` : '')}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {isAdmin && selectedClass && (
                        <button
                          type="button"
                          onClick={() => openCreateModal(dow, '08:00', '09:00')}
                          className="absolute bottom-1 right-1 p-1 rounded-md text-text-muted opacity-30 hover:opacity-100 hover:text-primary hover:bg-primary/5"
                          title="Add entry"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* MONTH VIEW */
        <div className="bg-surface border border-border/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-border/80 bg-background/40">
            <button type="button" onClick={() => setMonthOffset((m) => m - 1)} className="p-1.5 rounded-lg hover:bg-surface text-text-secondary hover:text-text-primary">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-text-primary">{monthName}</span>
            <button type="button" onClick={() => setMonthOffset((m) => m + 1)} className="p-1.5 rounded-lg hover:bg-surface text-text-secondary hover:text-text-primary">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 border-b border-border/60 bg-background/30">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="px-2 py-2 text-center text-[10px] font-extrabold uppercase tracking-wider text-text-secondary">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthGrid.map((date, idx) => {
              if (!date) return <div key={idx} className="min-h-[90px] border-b border-r border-border/40 bg-background/20" />;
              const dow = (date.getDay() + 6) % 7 + 1; // Mon=1..Sun=7
              const isWeekend = dow > 5;
              const isToday = isSameDay(date, today);
              const isSelected = selectedMonthDay ? isSameDay(date, selectedMonthDay) : false;
              const subjects = isWeekend ? [] : subjectsForDayOfWeek(dow);
              return (
                <div
                  key={idx}
                  onClick={() => !isWeekend && setSelectedMonthDay(date)}
                  className={`min-h-[90px] border-b border-r border-border/40 p-1.5 ${isToday ? 'bg-primary/5' : ''} ${isWeekend ? 'bg-background/30' : ''} ${isSelected ? 'ring-2 ring-inset ring-primary bg-primary/10' : ''} ${isWeekend ? '' : 'cursor-pointer hover:bg-surface/80'}`}
                >
                  <div className={`text-xs font-bold mb-1 ${isToday ? 'text-primary' : 'text-text-secondary'}`}>{date.getDate()}</div>
                  <div className="flex flex-col gap-0.5">
                    {subjects.slice(0, 3).map((s) => (
                      <div key={s} className="text-[9px] font-bold truncate px-1 py-0.5 rounded bg-primary/10 text-primary">
                        {s}
                      </div>
                    ))}
                    {subjects.length > 3 && (
                      <div className="text-[9px] text-text-muted font-bold">+{subjects.length - 3} more</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {selectedMonthDay && (
            <div className="px-5 py-4 border-t border-border/60 bg-background/30">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-extrabold text-text-primary">
                  {selectedMonthDay.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                </h3>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const targetMonday = getMondayOf(selectedMonthDay);
                    const baseMonday = getMonday(0);
                    const offset = Math.round((targetMonday.getTime() - baseMonday.getTime()) / (7 * 24 * 60 * 60 * 1000));
                    setWeekOffset(offset);
                    setView('week');
                  }}
                >
                  Open in week view
                </Button>
              </div>
              {(() => {
                const dow = (selectedMonthDay.getDay() + 6) % 7 + 1;
                const dayEntries = (entriesByDay[dow] || []).slice().sort((a, b) => timeToMin(a.startTime) - timeToMin(b.startTime));
                if (dayEntries.length === 0) {
                  return <p className="text-xs text-text-muted italic">No time slots on this day.</p>;
                }
                return (
                  <div className="space-y-2">
                    {dayEntries.map((e) => {
                      const color = getSubjectColor(e.subjectId._id);
                      return (
                        <div key={e._id} className="flex items-center gap-3 rounded-xl border border-border/60 bg-surface px-3 py-2">
                          <div className="w-1 h-8 rounded-full" style={{ backgroundColor: color.text }} />
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-extrabold uppercase tracking-wide truncate" style={{ color: color.text }}>
                              {e.subjectId.name}
                            </div>
                            <div className="text-[10px] text-text-secondary truncate">
                              {e.startTime}–{e.endTime} · {e.teacherId.firstName} {e.teacherId.lastName}
                              {selectedTerm === 'ALL' ? ` · ${e.term}` : ''}
                            </div>
                          </div>
                          {isAdmin && (
                            <Button variant="ghost" size="sm" onClick={() => openEditModal(e)} className="h-7 px-2 text-xs">
                              Edit
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}
          <div className="px-5 py-3 text-xs text-text-muted">
            Click a day to see its time slots. Month view shows the recurring weekly subjects for each day.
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
                  <select value={selectedClass} disabled className="w-full rounded-xl border border-border px-3.5 py-2 text-sm text-text-muted bg-background cursor-not-allowed" style={{ height: '42px' }}>
                    <option value="">Select</option>
                    {classes.map((c) => (<option key={c._id} value={c._id}>{c.name}</option>))}
                  </select>
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Day</label>
                <select value={modalDay} onChange={(e) => setModalDay(parseInt(e.target.value))} className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary" style={{ height: '40px' }}>
                  {DAY_LABELS.map((label, i) => (<option key={i} value={i + 1}>{label}</option>))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Subject</label>
                <select value={modalSubject} onChange={(e) => setModalSubject(e.target.value)} className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary" style={{ height: '40px' }}>
                  <option value="">Select</option>
                  {subjects.map((s) => (<option key={s._id} value={s._id}>{s.name} ({s.code})</option>))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Teacher</label>
                <select value={modalTeacher} onChange={(e) => setModalTeacher(e.target.value)} className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary" style={{ height: '40px' }}>
                  <option value="">Select</option>
                  {teachers.map((t) => (<option key={t._id} value={t._id}>{t.firstName} {t.lastName}</option>))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Start</label>
                <input type="time" value={modalStart} onChange={(e) => setModalStart(e.target.value)} className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary" style={{ height: '40px' }} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">End</label>
                <input type="time" value={modalEnd} onChange={(e) => setModalEnd(e.target.value)} className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary" style={{ height: '40px' }} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Term</label>
                <input type="text" value={modalTerm} onChange={(e) => setModalTerm(e.target.value)} placeholder="Term 1" className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted" style={{ height: '40px' }} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Academic Year</label>
                <input type="text" value={modalAcademicYear} onChange={(e) => setModalAcademicYear(e.target.value)} placeholder="2025/2026" className="w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted" style={{ height: '40px' }} />
              </div>
            </div>
            {modalError && (
              <p className="mt-4 text-sm font-medium text-danger">{modalError}</p>
            )}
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