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
    const classMap = new Map(classes.map((c) => [c._id, c]));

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
    return <LoadingSkeleton lines={6} />;
  }

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-text-primary mb-6">Attendance</h1>

      {isAdmin ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card className="border-l-4 border-l-success">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-success-light p-2.5">
                  <UserCheck className="h-5 w-5 text-success" />
                </div>
                <div>
                  <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">Present Today</p>
                  <p className="text-2xl font-bold text-text-primary">{totalPresent}</p>
                  {totalPresent + totalAbsent + totalLate + totalExcused > 0 && (
                    <p className="text-xs text-text-muted">
                      {formatAttendance(totalPresent, totalPresent + totalAbsent + totalLate + totalExcused)} attendance
                    </p>
                  )}
                </div>
              </div>
            </Card>
            <Card className="border-l-4 border-l-danger">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-danger-light p-2.5">
                  <UserX className="h-5 w-5 text-danger" />
                </div>
                <div>
                  <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">Absent Today</p>
                  <p className="text-2xl font-bold text-text-primary">{totalAbsent}</p>
                </div>
              </div>
            </Card>
            <Card className="border-l-4 border-l-warning">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-warning-light p-2.5">
                  <Clock className="h-5 w-5 text-warning" />
                </div>
                <div>
                  <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">Late Today</p>
                  <p className="text-2xl font-bold text-text-primary">{totalLate}</p>
                </div>
              </div>
            </Card>
            <Card className="border-l-4 border-l-info">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-info-light p-2.5">
                  <UserMinus className="h-5 w-5 text-info" />
                </div>
                <div>
                  <p className="text-xs font-medium text-text-secondary uppercase tracking-wider">Excused Today</p>
                  <p className="text-2xl font-bold text-text-primary">{totalExcused}</p>
                </div>
              </div>
            </Card>
          </div>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-text-primary">Today&apos;s Attendance by Class</h2>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => router.push('/attendance/report')}
              >
                View Report
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border">
                <thead className="bg-background">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Class</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-text-secondary uppercase tracking-wider">Level</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-text-success uppercase tracking-wider">P</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-text-danger uppercase tracking-wider">A</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-text-warning uppercase tracking-wider">L</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-text-info uppercase tracking-wider">E</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-text-secondary uppercase tracking-wider">%</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-text-secondary uppercase tracking-wider" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {classSummary.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-sm text-text-muted">
                        No classes found.
                      </td>
                    </tr>
                  ) : (
                    classSummary.map((cs) => {
                      const pct = cs.total > 0 ? Math.round((cs.present / cs.total) * 100) : 0;
                      const pctColor = pct >= 90 ? 'text-success' : pct >= 75 ? 'text-warning' : 'text-danger';
                      return (
                        <tr key={cs.classId} className="hover:bg-background">
                          <td className="px-4 py-3 text-sm font-medium text-text-primary">{cs.className}</td>
                          <td className="px-4 py-3 text-center">
                            <Badge variant={cs.level === 'PRIMARY' ? 'success' : 'info'}>
                              {cs.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-center text-sm font-semibold text-success">{cs.present}</td>
                          <td className="px-4 py-3 text-center text-sm font-semibold text-danger">{cs.absent}</td>
                          <td className="px-4 py-3 text-center text-sm font-semibold text-warning">{cs.late}</td>
                          <td className="px-4 py-3 text-center text-sm font-semibold text-info">{cs.excused}</td>
                          <td className={`px-4 py-3 text-center text-sm font-semibold ${pctColor}`}>
                            {cs.total > 0 ? `${pct}%` : '-'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/attendance/${cs.classId}`)}
                            >
                              Sheet <ChevronRight className="h-3.5 w-3.5" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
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
    return <LoadingSkeleton lines={3} />;
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-text-primary mb-4">My Classes</h2>
      {myClasses.length === 0 ? (
        <Card>
          <p className="text-sm text-text-muted">You are not assigned to any classes yet.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {myClasses.map((c) => (
            <Card key={c._id}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-text-primary">{c.name}</p>
                  <div className="mt-1">
                    <Badge variant={c.level === 'PRIMARY' ? 'success' : 'info'}>
                      {c.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
                    </Badge>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => router.push(`/attendance/${c._id}`)}
                >
                  Take
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
