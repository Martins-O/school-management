'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import React from 'react';
import { 
  ArrowLeft, 
  CheckSquare, 
  Calendar, 
  Users, 
  History, 
  FileText,
  UserCheck,
  UserX,
  Clock,
  HelpCircle,
  Save,
  Printer
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

interface StudentItem {
  _id: string;
  firstName: string;
  lastName: string;
  studentNumber?: string;
}

interface AttendanceRecord {
  _id: string;
  studentId: string;
  status: AttendanceStatus;
  note?: string;
}

interface ClassInfo {
  _id: string;
  name: string;
  level: string;
}

const ATTENDANCE_TYPES: { status: AttendanceStatus; label: string; sub: string; icon: React.ComponentType<{ className?: string }>; color: string; bg: string }[] = [
  { status: 'PRESENT', label: 'Present', sub: 'On time', icon: UserCheck, color: 'text-success', bg: 'bg-success/10' },
  { status: 'ABSENT', label: 'Absent', sub: 'Unexcused', icon: UserX, color: 'text-danger', bg: 'bg-danger/10' },
  { status: 'LATE', label: 'Late', sub: 'Tardy arrival', icon: Clock, color: 'text-warning', bg: 'bg-warning/10' },
  { status: 'EXCUSED', label: 'Excused', sub: 'Authorized', icon: HelpCircle, color: 'text-info', bg: 'bg-info/10' },
];

export default function DailyAttendanceSheetPage() {
  const params = useParams();
  const router = useRouter();
  const classId = params.classId as string;

  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [classInfo, setClassInfo] = useState<ClassInfo | null>(null);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [records, setRecords] = useState<Record<string, AttendanceStatus>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [classRes, studentsRes] = await Promise.all([
        fetch(`/api/classes?limit=200`),
        fetch(`/api/classes/${classId}/students`),
      ]);

      const classJson = await classRes.json();
      const studentsJson = await studentsRes.json();

      if (!studentsJson.success) {
        setError(studentsJson.error || 'Failed to load students');
        return;
      }

      if (classJson.success) {
        const found = (classJson.data.classes as ClassInfo[]).find((c) => c._id === classId);
        if (found) setClassInfo(found);
      }

      const studentList: StudentItem[] = studentsJson.data.students || [];
      setStudents(studentList);

      const attRes = await fetch(`/api/attendance?classId=${classId}&dateFrom=${date}&dateTo=${date}&limit=200`);
      const attJson = await attRes.json();

      if (attJson.success && attJson.data.attendance.length > 0) {
        const existing: Record<string, AttendanceStatus> = {};
        const existingNotes: Record<string, string> = {};
        for (const rec of attJson.data.attendance as AttendanceRecord[]) {
          existing[rec.studentId] = rec.status;
          existingNotes[rec.studentId] = rec.note || '';
        }
        setRecords(existing);
        setNotes(existingNotes);
        setSubmitted(true);
      } else {
        const defaults: Record<string, AttendanceStatus> = {};
        const defaultNotes: Record<string, string> = {};
        studentList.forEach((s) => {
          defaults[s._id] = 'PRESENT';
          defaultNotes[s._id] = '';
        });
        setRecords(defaults);
        setNotes(defaultNotes);
        setSubmitted(false);
      }
    } catch {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [classId, date]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!submitted && students.length > 0) {
      const handler = (e: BeforeUnloadEvent) => {
        e.preventDefault();
      };
      window.addEventListener('beforeunload', handler);
      return () => window.removeEventListener('beforeunload', handler);
    }
  }, [submitted, students.length]);

  function setStatus(studentId: string, status: AttendanceStatus) {
    if (submitted) return;
    setRecords((prev) => ({ ...prev, [studentId]: status }));
  }

  function setNote(studentId: string, note: string) {
    if (submitted) return;
    setNotes((prev) => ({ ...prev, [studentId]: note }));
  }

  function markAllPresent() {
    if (submitted) return;
    const allPresent: Record<string, AttendanceStatus> = {};
    students.forEach((s) => { allPresent[s._id] = 'PRESENT'; });
    setRecords((prev) => ({ ...prev, ...allPresent }));
  }

  async function handleSubmit() {
    setError('');
    setSubmitting(true);
    try {
      const recordsArray = students
        .filter((s) => records[s._id])
        .map((s) => ({
          studentId: s._id,
          status: records[s._id],
          note: notes[s._id] || '',
        }));

      const res = await fetch('/api/attendance/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classId, date, records: recordsArray }),
      });

      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to submit attendance');
        return;
      }

      setSubmitted(true);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 bg-border animate-pulse rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-32 bg-background animate-pulse rounded-2xl md:col-span-2" />
          <div className="h-32 bg-background animate-pulse rounded-2xl" />
        </div>
        <div className="h-[500px] bg-background animate-pulse rounded-3xl" />
      </div>
    );
  }

  const formattedDate = new Date(date).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const presentCount = Object.values(records).filter(s => s === 'PRESENT').length;
  const absentCount = Object.values(records).filter(s => s === 'ABSENT').length;
  const lateCount = Object.values(records).filter(s => s === 'LATE').length;
  const excusedCount = Object.values(records).filter(s => s === 'EXCUSED').length;

  return (
    <div className="max-w-[1200px] mx-auto space-y-8 pb-20">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <button 
            onClick={() => router.push('/attendance')}
            className="flex items-center gap-1.5 text-xs font-bold text-text-muted hover:text-primary transition-colors uppercase tracking-wider mb-2"
          >
            <ArrowLeft className="h-3 w-3" /> Back to Classes
          </button>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <FileText className="h-6 w-6" />
            </div>
            <h1 className="text-3xl font-black text-text-primary tracking-tight">
              Daily Attendance <span className="text-primary">Sheet</span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
             <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted pointer-events-none" />
             <input
              type="date"
              value={date}
              max={today}
              onChange={(e) => {
                setDate(e.target.value);
                setSubmitted(false);
              }}
              className="bg-surface border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-text-primary focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none transition-all cursor-pointer shadow-sm"
            />
          </div>
          <Button variant="ghost" size="md" className="rounded-xl border-border bg-surface shadow-sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-2" /> Print
          </Button>
        </div>
      </div>

      {/* Sheet Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-text-muted">Class Name</span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <div>
            <div className="text-xl font-black text-text-primary">{classInfo?.name}</div>
            <div className="text-[11px] font-bold text-success uppercase mt-0.5 tracking-tight">{classInfo?.level} Category</div>
          </div>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-text-muted">Current Date</span>
            <History className="h-4 w-4 text-info" />
          </div>
          <div>
            <div className="text-xl font-black text-text-primary">{new Date(date).getDate()} {new Date(date).toLocaleString('default', { month: 'short' })}</div>
            <div className="text-[11px] font-bold text-text-muted uppercase mt-0.5 tracking-tight">{new Date(date).toLocaleString('default', { weekday: 'long' })}</div>
          </div>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm md:col-span-2 flex items-center justify-around divide-x divide-border">
          <div className="px-4 text-center">
            <div className="text-2xl font-black text-success">{presentCount}</div>
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-tighter">Present</div>
          </div>
          <div className="px-4 text-center">
            <div className="text-2xl font-black text-danger">{absentCount}</div>
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-tighter">Absent</div>
          </div>
          <div className="px-4 text-center">
            <div className="text-2xl font-black text-warning">{lateCount}</div>
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-tighter">Late</div>
          </div>
          <div className="px-4 text-center">
            <div className="text-2xl font-black text-info">{excusedCount}</div>
            <div className="text-[10px] font-bold text-text-muted uppercase tracking-tighter">Excused</div>
          </div>
        </div>
      </div>

      {/* The Attendance Sheet */}
      <div className="bg-surface border border-border rounded-[32px] overflow-hidden shadow-sm relative">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary via-info to-success" />
        
        <div className="p-8 border-b border-border bg-background/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-black text-text-primary uppercase tracking-tight">Academic Attendance Ledger</h2>
            <p className="text-xs font-medium text-text-muted flex items-center gap-1.5 mt-0.5">
               Official record for {formattedDate}
            </p>
          </div>
          {!submitted && students.length > 0 && (
            <button 
              onClick={markAllPresent}
              className="px-4 py-2 rounded-xl border border-primary/20 bg-primary/5 text-primary text-xs font-black uppercase tracking-widest hover:bg-primary hover:text-on-primary transition-all flex items-center gap-2"
            >
              <CheckSquare className="h-3.5 w-3.5" /> Mark All as Present
            </button>
          )}
        </div>

        {students.length === 0 ? (
          <div className="py-24 flex flex-col items-center justify-center space-y-4">
            <div className="p-4 rounded-full bg-background">
               <Users className="h-10 w-10 text-text-muted" />
            </div>
            <p className="text-sm font-bold text-text-secondary">No students enrolled in this class roster.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-background border-b border-border">
                  <th className="px-6 py-4 text-left text-[10px] font-black text-text-muted uppercase tracking-[0.2em] border-r border-border w-16">No.</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black text-text-muted uppercase tracking-[0.2em] border-r border-border">Student Identity</th>
                  <th className="px-6 py-4 text-center text-[10px] font-black text-text-muted uppercase tracking-[0.2em] border-r border-border min-w-[320px]">Attendance Status Selection</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Administrative Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {students.map((student, index) => {
                  const currentStatus = records[student._id];
                  return (
                    <tr key={student._id} className="group hover:bg-background/70 transition-colors">
                      <td className="px-6 py-5 text-sm font-black text-text-muted border-r border-border/60">
                        {String(index + 1).padStart(2, '0')}
                      </td>
                      <td className="px-6 py-5 border-r border-border/60">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-background flex items-center justify-center text-[11px] font-bold text-text-secondary border border-border group-hover:bg-surface transition-colors">
                            {student.firstName.charAt(0)}{student.lastName.charAt(0)}
                          </div>
                          <div>
                            <div className="text-sm font-black text-text-primary tracking-tight">
                              {student.firstName} {student.lastName}
                            </div>
                            {/* Use the real student number from the system of
                                record. This previously fabricated an ID from the
                                Mongo _id, so the legally-required attendance
                                register showed an identifier that does not exist. */}
                            <div className="text-[10px] font-bold text-text-muted uppercase tracking-tighter">
                              ID: {student.studentNumber || 'Not assigned'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-5 border-r border-border/60">
                         <div className="flex items-center justify-center gap-1.5">
                            {ATTENDANCE_TYPES.map((type) => {
                              const isActive = currentStatus === type.status;
                              const Icon = type.icon;
                              return (
                                <button
                                  key={type.status}
                                  type="button"
                                  disabled={submitted}
                                  onClick={() => setStatus(student._id, type.status)}
                                  className={`relative flex flex-col items-center justify-center w-16 h-14 rounded-2xl border-2 transition-all ${
                                    isActive 
                                      ? `border-primary bg-primary/5 shadow-md shadow-primary/5 z-10` 
                                      : `border-transparent hover:border-border hover:bg-surface`
                                  } disabled:cursor-default`}
                                >
                                  <Icon className={`h-4 w-4 ${isActive ? 'text-primary' : 'text-text-muted opacity-40'}`} />
                                  <span className={`text-[9px] font-black uppercase tracking-tighter mt-1 ${isActive ? 'text-primary' : 'text-text-muted opacity-40'}`}>
                                    {type.label}
                                  </span>
                                  {isActive && (
                                    <div className="absolute -top-1.5 -right-1.5 h-5 w-5 bg-primary text-on-primary rounded-full flex items-center justify-center scale-90 border-2 border-white">
                                      <CheckSquare className="h-2.5 w-2.5" />
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                         </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="relative group/note">
                          <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-muted opacity-40 group-focus-within/note:text-primary transition-colors" />
                          <input
                            type="text"
                            placeholder="Add remark..."
                            value={notes[student._id] || ''}
                            onChange={(e) => setNote(student._id, e.target.value)}
                            disabled={submitted}
                            className="w-full bg-background border border-border/60 focus:border-primary focus:bg-surface focus:outline-none rounded-xl pl-9 pr-4 py-2.5 text-xs font-bold text-text-primary placeholder:text-text-muted placeholder:opacity-50 transition-all disabled:opacity-60"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Action Footer */}
        <div className="p-8 bg-background/60 border-t border-border flex items-center justify-between">
           <div className="text-[11px] font-bold text-text-muted italic flex items-center gap-2">
              <History className="h-4 w-4" />
              {submitted 
                ? "This ledger has been finalized and committed to the database."
                : "Record unsaved. Please review entries before final submission."}
           </div>
           
           {!submitted && students.length > 0 ? (
             <Button 
                onClick={handleSubmit} 
                loading={submitting}
                className="rounded-2xl h-12 px-10 font-black uppercase tracking-widest shadow-xl shadow-primary/20"
              >
                <Save className="h-4 w-4 mr-2" /> Commit Records
             </Button>
           ) : submitted && (
              <div className="flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-success/10 text-success text-sm font-black uppercase tracking-widest border border-success/20">
                <CheckSquare className="h-4 w-4" /> Attendance Finalized
              </div>
           )}
        </div>
      </div>

      {error && (
        <div className="bg-danger/10 border border-danger/20 rounded-2xl p-4 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
          <div className="p-2 rounded-full bg-surface">
            <UserX className="h-5 w-5 text-danger" />
          </div>
          <span className="text-sm font-bold text-danger">{error}</span>
        </div>
      )}
    </div>
  );
}
