'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { UserCheck, UserX, UserMinus, Clock, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

interface ClassItem {
  _id: string;
  name: string;
  level: string;
}

interface AttendanceRecord {
  classId: string;
  status: AttendanceStatus;
}

interface ClassSummary {
  classId: string;
  className: string;
  level: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

export default function AttendanceLandingPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const isAdmin = session?.user?.role === 'ADMIN';

  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        const classRes = await fetch('/api/classes?limit=200');
        const classJson = await classRes.json();
        const classList: ClassItem[] = classJson.success ? classJson.data.classes : [];
        setClasses(classList);

        if (isAdmin && classList.length > 0) {
          const attRes = await fetch(`/api/attendance?dateFrom=${todayStr}&dateTo=${todayStr}&limit=500`);
          const attJson = await attRes.json();
          if (attJson.success) {
            setRecords(attJson.data.attendance);
          }
        }
      } catch {
        // non-critical
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [isAdmin, todayStr]);

  const classSummary = useMemo(() => {
    const map = new Map<string, { present: number; absent: number; late: number; excused: number }>();

    records.forEach((r) => {
      const key = r.classId;
      if (!map.has(key)) {
        map.set(key, { present: 0, absent: 0, late: 0, excused: 0 });
      }
      const entry = map.get(key)!;
      if (r.status === 'PRESENT') entry.present++;
      else if (r.status === 'ABSENT') entry.absent++;
      else if (r.status === 'LATE') entry.late++;
      else if (r.status === 'EXCUSED') entry.excused++;
    });

    const summaries: ClassSummary[] = [];
    classes.forEach((c) => {
      const entry = map.get(c._id) || { present: 0, absent: 0, late: 0, excused: 0 };
      summaries.push({
        classId: c._id,
        className: c.name,
        level: c.level,
        ...entry,
        total: entry.present + entry.absent + entry.late + entry.excused,
      });
    });
    return summaries;
  }, [records, classes]);

  const totalPresent = useMemo(() => classSummary.reduce((a, c) => a + c.present, 0), [classSummary]);
  const totalAbsent = useMemo(() => classSummary.reduce((a, c) => a + c.absent, 0), [classSummary]);
  const totalLate = useMemo(() => classSummary.reduce((a, c) => a + c.late, 0), [classSummary]);
  const totalExcused = useMemo(() => classSummary.reduce((a, c) => a + c.excused, 0), [classSummary]);

  function formatAttendance(attended: number, total: number): string {
    if (total === 0) return '-';
    return `${Math.round((attended / total) * 100)}%`;
  }

  if (loading) {
    return (
      <div className="bg-white border border-border/80 rounded-2xl p-6 shadow-xs">
        <LoadingSkeleton lines={6} />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Dynamic Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border/80">
        <div>
          <h1
            className="text-3xl font-extrabold text-text-primary flex items-center gap-3 tracking-tight"
            style={{ fontFamily: 'var(--font-dm-serif-display)' }}
          >
            Attendance Register
            {isAdmin && (
              <span className="text-sm font-semibold px-3 py-1 bg-primary/10 text-primary rounded-full border border-primary/20">
                Daily Tracker
              </span>
            )}
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Monitor and record student attendance registers, absent metrics, and class ratios.
          </p>
        </div>
      </div>

      {isAdmin ? (
        <>
          {/* Custom stats dashboard cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Present Today */}
            <div className="relative overflow-hidden bg-white border border-border/80 border-l-4 border-l-success rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md">
              <div className="flex items-center gap-4">
                <div className="rounded-xl bg-success/10 p-3 text-success">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">Present Today</p>
                  <p className="text-2xl font-black text-text-primary mt-1 font-mono">{totalPresent}</p>
                  {totalPresent + totalAbsent + totalLate + totalExcused > 0 && (
                    <p className="text-[10px] text-text-muted mt-0.5 font-bold uppercase">
                      {formatAttendance(totalPresent, totalPresent + totalAbsent + totalLate + totalExcused)} Attendance Rate
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Absent Today */}
            <div className="relative overflow-hidden bg-white border border-border/80 border-l-4 border-l-danger rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md">
              <div className="flex items-center gap-4">
                <div className="rounded-xl bg-danger/10 p-3 text-danger">
                  <UserX className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">Absent Today</p>
                  <p className="text-2xl font-black text-text-primary mt-1 font-mono">{totalAbsent}</p>
                  <p className="text-[10px] text-text-muted mt-0.5 font-semibold">Unexcused leaves</p>
                </div>
              </div>
            </div>

            {/* Late Today */}
            <div className="relative overflow-hidden bg-white border border-border/80 border-l-4 border-l-warning rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md">
              <div className="flex items-center gap-4">
                <div className="rounded-xl bg-warning/10 p-3 text-warning">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">Late Arrivals</p>
                  <p className="text-2xl font-black text-text-primary mt-1 font-mono">{totalLate}</p>
                  <p className="text-[10px] text-text-muted mt-0.5 font-semibold">Tardy class entries</p>
                </div>
              </div>
            </div>

            {/* Excused Today */}
            <div className="relative overflow-hidden bg-white border border-border/80 border-l-4 border-l-info rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md">
              <div className="flex items-center gap-4">
                <div className="rounded-xl bg-info/10 p-3 text-info">
                  <UserMinus className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">Excused Absence</p>
                  <p className="text-2xl font-black text-text-primary mt-1 font-mono">{totalExcused}</p>
                  <p className="text-[10px] text-text-muted mt-0.5 font-semibold">Approved sick leaves</p>
                </div>
              </div>
            </div>
          </div>

          {/* Today's Attendance Table Card */}
          <div className="bg-white border border-border/80 rounded-2xl shadow-xs overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-border/60">
              <h2 className="text-base font-extrabold uppercase tracking-wider text-text-primary">
                Daily Attendance by Class Stream
              </h2>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => router.push('/attendance/report')}
                className="rounded-xl font-bold text-xs h-9 px-4 hover:bg-border/60"
              >
                View Analytics Report
              </Button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border">
                <thead className="bg-background">
                  <tr>
                    <th className="px-6 py-3.5 text-left text-xs font-extrabold text-text-secondary uppercase tracking-wider">Class</th>
                    <th className="px-6 py-3.5 text-center text-xs font-extrabold text-text-secondary uppercase tracking-wider">Level</th>
                    <th className="px-6 py-3.5 text-center text-xs font-extrabold text-success uppercase tracking-wider">P (Present)</th>
                    <th className="px-6 py-3.5 text-center text-xs font-extrabold text-danger uppercase tracking-wider">A (Absent)</th>
                    <th className="px-6 py-3.5 text-center text-xs font-extrabold text-warning uppercase tracking-wider">L (Late)</th>
                    <th className="px-6 py-3.5 text-center text-xs font-extrabold text-info uppercase tracking-wider">E (Excused)</th>
                    <th className="px-6 py-3.5 text-center text-xs font-extrabold text-text-secondary uppercase tracking-wider">Ratio</th>
                    <th className="px-6 py-3.5 text-right text-xs font-extrabold text-text-secondary uppercase tracking-wider" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {classSummary.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-12 text-center text-sm font-semibold text-text-muted">
                        No classes found. Please set up a class group.
                      </td>
                    </tr>
                  ) : (
                    classSummary.map((cs) => {
                      const pct = cs.total > 0 ? Math.round((cs.present / cs.total) * 100) : 0;
                      const pctColor = pct >= 90 ? 'bg-success/10 text-success border-success/20' : pct >= 75 ? 'bg-warning/10 text-warning border-warning/20' : 'bg-danger/10 text-danger border-danger/20';
                      return (
                        <tr key={cs.classId} className="hover:bg-background/40 transition-colors">
                          <td className="px-6 py-3.5 text-sm font-bold text-text-primary">{cs.className}</td>
                          <td className="px-6 py-3.5 text-center">
                            <Badge variant={cs.level === 'PRIMARY' ? 'success' : 'info'}>
                              {cs.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
                            </Badge>
                          </td>
                          <td className="px-6 py-3.5 text-center text-sm font-bold text-success font-mono">{cs.present}</td>
                          <td className="px-6 py-3.5 text-center text-sm font-bold text-danger font-mono">{cs.absent}</td>
                          <td className="px-6 py-3.5 text-center text-sm font-bold text-warning font-mono">{cs.late}</td>
                          <td className="px-6 py-3.5 text-center text-sm font-bold text-info font-mono">{cs.excused}</td>
                          <td className="px-6 py-3.5 text-center">
                            {cs.total > 0 ? (
                              <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold border ${pctColor} font-mono`}>
                                {pct}%
                              </span>
                            ) : (
                              <span className="text-xs text-text-muted italic">—</span>
                            )}
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/attendance/${cs.classId}`)}
                              className="rounded-lg h-8 hover:bg-border/60 flex items-center gap-1 ml-auto"
                            >
                              <span>Sheet</span>
                              <ChevronRight className="h-3.5 w-3.5" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <TeacherView classes={classes} />
      )}
    </div>
  );
}

function TeacherView({ classes: allClasses }: { classes: ClassItem[] }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [teacherClassIds, setTeacherClassIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const userId = session?.user?.id;

  useEffect(() => {
    if (!userId) return;
    async function load() {
      try {
        const res = await fetch(`/api/staff/${userId}`);
        const json = await res.json();
        if (json.success && json.data) {
          setTeacherClassIds((json.data.assignedClassIds || []).map((id: { toString: () => string }) => id.toString()));
        }
      } catch {
        // non-critical
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [session?.user?.id]);

  const myClasses = allClasses.filter((c) => teacherClassIds.includes(c._id));

  if (loading) {
    return (
      <div className="bg-white border border-border/80 rounded-2xl p-6 shadow-xs">
        <LoadingSkeleton lines={3} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="pb-2 border-b border-border/40">
        <h2 className="text-base font-extrabold uppercase tracking-wider text-text-primary">
          My Form Class Registers
        </h2>
      </div>

      {myClasses.length === 0 ? (
        <div className="bg-white border border-border/80 rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-text-secondary">You are not assigned to any classes yet.</p>
          <p className="text-xs text-text-muted mt-0.5">Please contact the administrator for workspace enrollment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {myClasses.map((c) => (
            <div 
              key={c._id}
              className="bg-white border border-border/80 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all duration-300 hover:border-primary/30 flex items-start justify-between gap-4 group"
            >
              <div>
                <p className="font-extrabold text-text-primary text-base group-hover:text-primary transition-colors">
                  {c.name}
                </p>
                <div className="mt-2.5">
                  <Badge variant={c.level === 'PRIMARY' ? 'success' : 'info'}>
                    {c.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
                  </Badge>
                </div>
              </div>
              <Button
                size="sm"
                onClick={() => router.push(`/attendance/${c._id}`)}
                className="rounded-xl font-bold text-xs h-9 px-4 shadow-sm"
              >
                Open Sheet
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
