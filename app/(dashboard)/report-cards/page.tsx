'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Download, Eye, FileDown, Loader2, ScrollText, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Table } from '@/components/ui/Table';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ReportCardPreviewModal } from '@/components/modules/reportCards/ReportCardPreviewModal';
import { useSchoolConfig } from '@/hooks/useSchoolConfig';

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

export default function ReportCardsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const isAdmin = session?.user?.role === 'ADMIN';
  const { academicYear: configYear, terms } = useSchoolConfig();

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [term, setTerm] = useState('');
  const [academicYear, setAcademicYear] = useState('');

  useEffect(() => {
    if (configYear && !academicYear) {
      setAcademicYear(configYear);
      if (!term && terms.length > 0) setTerm(terms[0].name);
    }
  }, [configYear, terms, academicYear, term]);

  const [loadingStudents, setLoadingStudents] = useState(false);
  const [exportingRow, setExportingRow] = useState<string | null>(null);
  const [exportingBulk, setExportingBulk] = useState(false);
  const [bulkStatus, setBulkStatus] = useState('');
  const [error, setError] = useState('');

  const [previewStudentId, setPreviewStudentId] = useState<string | null>(null);
  const [previewStudentName, setPreviewStudentName] = useState('');

  const [termRemarks, setTermRemarks] = useState<Record<string, string>>({});
  const [savingRemarks, setSavingRemarks] = useState(false);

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

  useEffect(() => {
    async function loadTermRemarks() {
      if (!selectedClass || !term || !academicYear) {
        setTermRemarks({});
        return;
      }
      try {
        const res = await fetch(
          `/api/term-remarks?classId=${selectedClass}&term=${encodeURIComponent(term)}&academicYear=${encodeURIComponent(academicYear)}`
        );
        const json = await res.json();
        if (json.success) {
          const map: Record<string, string> = {};
          for (const r of json.data.remarks) {
            const sid = typeof r.studentId === 'object' ? r.studentId._id : r.studentId;
            map[sid] = r.remarks ?? '';
          }
          setTermRemarks(map);
        }
      } catch {
        // non-critical
      }
    }
    loadTermRemarks();
  }, [selectedClass, term, academicYear]);

  function updateTermRemark(studentId: string, value: string) {
    setTermRemarks((prev) => ({ ...prev, [studentId]: value }));
  }

  async function saveTermRemarks() {
    if (!selectedClass || !term || !academicYear) return;
    setSavingRemarks(true);
    try {
      const remarks = Object.entries(termRemarks).map(([studentId, rmk]) => ({
        studentId,
        remarks: rmk,
      }));
      const res = await fetch('/api/term-remarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classId: selectedClass, term, academicYear, remarks }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to save remarks');
      }
    } catch {
      setError('Failed to save remarks');
    } finally {
      setSavingRemarks(false);
    }
  }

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
          <Select
            label="Term"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            options={[
              { value: '', label: 'Select term' },
              ...terms.map((t) => ({
                value: t.name,
                label: t.name,
              })),
            ]}
            className="w-40"
          />
          <Select
            label="Academic Year"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            options={[
              { value: '', label: 'Select year' },
              ...(configYear ? [{ value: configYear, label: configYear }] : []),
            ]}
            className="w-40"
          />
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

      {selectedClass && students.length > 0 && term && academicYear && (
        <div className="mt-8 bg-surface border border-border/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-border/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-bold text-text-primary">Class Teacher&apos;s Term Remarks</h2>
            </div>
            <Button
              size="sm"
              onClick={saveTermRemarks}
              loading={savingRemarks}
              className="rounded-lg text-xs font-bold"
            >
              {savingRemarks ? 'Saving...' : 'Save Remarks'}
            </Button>
          </div>
          <div className="divide-y divide-border/60">
            {students.map((s) => (
              <div key={s._id} className="px-6 py-3 flex items-center gap-4">
                <span className="text-sm font-medium text-text-primary w-48 truncate shrink-0">
                  {s.firstName} {s.lastName}
                </span>
                <input
                  type="text"
                  value={termRemarks[s._id] ?? ''}
                  onChange={(e) => updateTermRemark(s._id, e.target.value)}
                  placeholder="Overall remark for this term..."
                  className="flex-1 rounded-xl border border-border px-3 py-1.5 text-xs text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20"
                  style={{ height: '36px' }}
                />
              </div>
            ))}
          </div>
        </div>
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
