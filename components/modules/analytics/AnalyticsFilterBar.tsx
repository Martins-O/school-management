'use client';

import { useState, useEffect } from 'react';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { RefreshCw } from 'lucide-react';

interface FilterValues {
  academicYear: string;
  term: string;
  classId: string;
  subjectId: string;
}

interface TermOption {
  name: string;
}

interface Props {
  values: FilterValues;
  onChange: (values: FilterValues) => void;
  onRefresh: () => void;
  academicYears?: string[];
  terms?: TermOption[];
}

interface ClassOption {
  _id: string;
  name: string;
}

interface SubjectOption {
  _id: string;
  name: string;
}

export function AnalyticsFilterBar({ values, onChange, onRefresh, academicYears = [], terms = [] }: Props) {
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);

  useEffect(() => {
    Promise.all([
      fetch('/api/classes?limit=100').then((r) => r.json()),
      fetch('/api/academic/subjects?limit=100').then((r) => r.json()),
    ])
      .then(([classJson, subjectJson]) => {
        if (classJson.success) setClasses(classJson.data.classes ?? classJson.data ?? []);
        if (subjectJson.success) setSubjects(subjectJson.data.subjects ?? subjectJson.data ?? []);
      })
      .catch(() => {});
  }, []);

  function update(field: keyof FilterValues, value: string) {
    onChange({ ...values, [field]: value });
  }

  const yearOptions = academicYears.length > 0
    ? academicYears.map((y) => ({ value: y, label: y }))
    : [{ value: values.academicYear, label: values.academicYear || 'Select year' }];

  const termOptions = terms.length > 0
    ? terms.map((t) => ({ value: t.name, label: t.name }))
    : [{ value: values.term, label: values.term || 'Select term' }];

  return (
    <div className="flex flex-wrap items-end gap-4 bg-surface border border-border/80 rounded-2xl p-4 shadow-xs">
      <Select
        label="Academic Year"
        value={values.academicYear}
        onChange={(e) => update('academicYear', e.target.value)}
        options={yearOptions}
        className="w-32"
      />
      <Select
        label="Term"
        value={values.term}
        onChange={(e) => update('term', e.target.value)}
        options={termOptions}
        className="w-28"
      />
      <Select
        label="Class"
        value={values.classId}
        onChange={(e) => update('classId', e.target.value)}
        options={[
          { value: '', label: 'All Classes' },
          ...classes.map((c) => ({ value: c._id, label: c.name })),
        ]}
        className="w-44"
      />
      <Select
        label="Subject"
        value={values.subjectId}
        onChange={(e) => update('subjectId', e.target.value)}
        options={[
          { value: '', label: 'All Subjects' },
          ...subjects.map((s) => ({ value: s._id, label: s.name })),
        ]}
        className="w-44"
      />
      <Button variant="secondary" size="sm" onClick={onRefresh}>
        <RefreshCw className="h-4 w-4" /> Refresh
      </Button>
    </div>
  );
}
