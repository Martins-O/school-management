'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Download, Eye, FileDown, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Table } from '@/components/ui/Table';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScrollText } from 'lucide-react';
import { ReportCardPreviewModal } from '@/components/modules/reportCards/ReportCardPreviewModal';

interface ClassOption {
  _id: string;
  name: string;
  level: string;
}

interface StudentItem {
  _id: string;
  firstName: string;
  lastName: string;
  gender: string;
  level: string;
}

interface GradeEntry {
  subjectName: string;
  subjectCode: string;
  score: number;
  maxScore: number;
  percentage: number;
  letterGrade: string;
}

interface AttendanceSummary {
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

export default function ReportCardsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const isAdmin = session?.user?.role === 'ADMIN';

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [term, setTerm] = useState('Term 1');
  const [academicYear, setAcademicYear] = useState('2025/2026');

  const [loadingStudents, setLoadingStudents] = useState(false);
  const [exportingRow, setExportingRow] = useState<string | null>(null);
  const [exportingBulk, setExportingBulk] = useState(false);
  const [bulkStatus, setBulkStatus] = useState('');
  const [error, setError] = useState('');

  const [previewStudentId, setPreviewStudentId] = useState<string | null>(null);
  const [previewStudentName, setPreviewStudentName] = useState('');

  useEffect(() => {
    async function loadClasses() {
      try {
        const res = await fetch('/api/classes?limit=100');
        const json = await res.json();
        if (json.success) setClasses(json.data.classes);
      } catch {
        // non-critical
      }
    }
    loadClasses();
  }, []);

  const loadStudents = useCallback(async () => {
    if (!selectedClass) {
      setStudents([]);
      return;
    }
    setLoadingStudents(true);
    setError('');
    try {
      const res = await fetch(`/api/classes/${selectedClass}/students`);
      const json = await res.json();
      if (json.success) {
        const active = (json.data.students || []).filter(
          (s: { status: string }) => s.status !== 'WITHDRAWN'
        );
        setStudents(active);
      } else {
        setError(json.error || 'Failed to load students');
      }
    } catch {
      setError('Failed to load students');
    } finally {
      setLoadingStudents(false);
    }
  }, [selectedClass]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  async function handleExportPdf(studentId: string, firstName: string, lastName: string) {
    setError('');
    setExportingRow(studentId);
    try {
      const res = await fetch(
        `/api/report-cards/${studentId}/export?term=${encodeURIComponent(term)}&academicYear=${encodeURIComponent(academicYear)}`,
        { method: 'POST' }
      );
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setError(json?.error || 'Failed to export PDF');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-card-${firstName.toLowerCase()}-${lastName.toLowerCase()}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to export PDF');
    } finally {
      setExportingRow(null);
    }
  }

  async function handleBulkExport() {
    if (!selectedClass || !term || !academicYear) return;
    setError('');
    setExportingBulk(true);
    setBulkStatus(`Generating PDFs for ${students.length} student(s)...`);
    try {
      const res = await fetch('/api/report-cards/export/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classId: selectedClass, term, academicYear }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setError(json?.error || 'Failed to export report cards');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-cards-${selectedClass.slice(-6)}-${term.replace(/\s+/g, '-')}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      setBulkStatus('Downloaded successfully!');
      setTimeout(() => setBulkStatus(''), 3000);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setExportingBulk(false);
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Student',
      render: (s: StudentItem) => (
        <span className="font-medium text-text-primary">{s.firstName} {s.lastName}</span>
      ),
    },
    {
      key: 'level',
      header: 'Level',
      render: (s: StudentItem) => (
        <Badge variant={s.level === 'PRIMARY' ? 'success' : 'info'}>
          {s.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
        </Badge>
      ),
    },
    {
      key: 'gender',
      header: 'Gender',
      render: (s: StudentItem) => (
        <span className="text-sm text-text-secondary">{s.gender === 'MALE' ? 'M' : s.gender === 'FEMALE' ? 'F' : s.gender}</span>
      ),
    },
    {
      key: 'pdf',
      header: 'PDF',
      className: 'text-center',
      render: (s: StudentItem) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => handleExportPdf(s._id, s.firstName, s.lastName)}
          loading={exportingRow === s._id}
        >
          <FileDown className="h-3.5 w-3.5" />
        </Button>
      ),
    },
    {
      key: 'preview',
      header: 'Preview',
      className: 'text-center',
      render: (s: StudentItem) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setPreviewStudentId(s._id);
            setPreviewStudentName(`${s.firstName} ${s.lastName}`);
          }}
        >
          <Eye className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading text-2xl font-bold text-text-primary">Report Cards</h1>
        {isAdmin && (
          <Button variant="secondary" onClick={() => router.push('/report-cards/template')}>
            Edit Template
          </Button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <Card className="mb-6">
        <div className="flex flex-wrap gap-4 items-end">
          <Select
            label="Class"
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            options={[
              { value: '', label: 'Select a class' },
              ...classes.map((c) => ({
                value: c._id,
                label: `${c.name} (${c.level === 'PRIMARY' ? 'Primary' : 'Secondary'})`,
              })),
            ]}
            className="w-64"
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-primary">Term</label>
            <input
              type="text"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="rounded-md border border-border px-3 py-2 text-sm text-text-primary w-28"
              style={{ height: '40px' }}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-primary">Academic Year</label>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="rounded-md border border-border px-3 py-2 text-sm text-text-primary w-28"
              style={{ height: '40px' }}
            />
          </div>
          {selectedClass && students.length > 0 && (
            <Button
              onClick={handleBulkExport}
              loading={exportingBulk}
              disabled={!selectedClass || students.length === 0}
            >
              <Download className="h-4 w-4" /> Export All for Class
            </Button>
          )}
        </div>
      </Card>

      {bulkStatus && (
        <div className="mb-4 rounded-md bg-primary-light p-3 text-sm text-primary flex items-center gap-2">
          {exportingBulk && <Loader2 className="h-4 w-4 animate-spin" />}
          {bulkStatus}
        </div>
      )}

      {loadingStudents ? (
        <LoadingSkeleton lines={6} />
      ) : !selectedClass ? (
        <EmptyState
          icon={ScrollText}
          title="Select a class"
          description="Choose a class above to view students and generate report cards."
        />
      ) : students.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No students"
          description="This class has no active students."
          action={isAdmin ? { label: 'Enrol Students', onClick: () => router.push('/students/new') } : undefined}
        />
      ) : (
        <Table
          columns={columns}
          data={students}
          loading={false}
          emptyMessage="No students found."
        />
      )}

      {previewStudentId && (
        <ReportCardPreviewModal
          studentId={previewStudentId}
          studentName={previewStudentName}
          term={term}
          academicYear={academicYear}
          onClose={() => {
            setPreviewStudentId(null);
            setPreviewStudentName('');
          }}
        />
      )}
    </div>
  );
}
