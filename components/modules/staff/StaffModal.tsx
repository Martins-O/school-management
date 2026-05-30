'use client';

import { useState, useEffect, useCallback } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

interface StaffMember {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'ADMIN' | 'TEACHER';
  assignedClassIds: string[];
  assignedSubjectIds: string[];
  isActive: boolean;
}

interface ClassOption {
  _id: string;
  name: string;
}

interface SubjectOption {
  _id: string;
  name: string;
}

interface StaffModalProps {
  open: boolean;
  onClose: () => void;
  staff?: StaffMember | null;
  onSaved: () => void;
}

interface FormErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: string;
  general?: string;
}

export function StaffModal({ open, onClose, staff, onSaved }: StaffModalProps) {
  const isEdit = !!staff;

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('TEACHER');
  const [assignedClassIds, setAssignedClassIds] = useState<string[]>([]);
  const [assignedSubjectIds, setAssignedSubjectIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);

  const fetchOptions = useCallback(async () => {
    setOptionsLoading(true);
    try {
      const [classRes, subjectRes] = await Promise.all([
        fetch('/api/classes?limit=200'),
        fetch('/api/academic/subjects?limit=200'),
      ]);
      const classJson = await classRes.json();
      const subjectJson = await subjectRes.json();
      if (classJson.success) setClasses(classJson.data.classes ?? []);
      if (subjectJson.success) setSubjects(subjectJson.data.subjects ?? []);
    } catch {
      // Silently fail — options will just be empty
    } finally {
      setOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      fetchOptions();
      if (staff) {
        setFirstName(staff.firstName);
        setLastName(staff.lastName);
        setEmail(staff.email);
        setRole(staff.role);
        setAssignedClassIds(staff.assignedClassIds ?? []);
        setAssignedSubjectIds(staff.assignedSubjectIds ?? []);
      } else {
        setFirstName('');
        setLastName('');
        setEmail('');
        setRole('TEACHER');
        setAssignedClassIds([]);
        setAssignedSubjectIds([]);
      }
      setErrors({});
    }
  }, [open, staff, fetchOptions]);

  function validate(): boolean {
    const newErrors: FormErrors = {};
    if (!firstName.trim()) newErrors.firstName = 'First name is required';
    if (!lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Invalid email address';
    if (!role) newErrors.role = 'Role is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit() {
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      const body = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        role,
        assignedClassIds,
        assignedSubjectIds,
      };

      const url = isEdit ? `/api/staff/${staff._id}` : '/api/staff';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = await res.json();

      if (!json.success) {
        setErrors({ general: json.error || 'Failed to save staff member' });
        return;
      }

      onSaved();
      onClose();
    } catch {
      setErrors({ general: 'An unexpected error occurred' });
    } finally {
      setLoading(false);
    }
  }

  function toggleClass(id: string) {
    setAssignedClassIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  }

  function toggleSubject(id: string) {
    setAssignedSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="fixed inset-0 bg-black/30 transition-opacity"
        onClick={onClose}
      />
      <div
        className="relative ml-auto flex h-full w-full max-w-[480px] flex-col bg-surface shadow-xl animate-[slide-in_200ms_ease-out]"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold text-text-primary">
            {isEdit ? 'Edit Staff Member' : 'Add Staff Member'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-text-muted hover:bg-background hover:text-text-primary transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {errors.general && (
            <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">
              {errors.general}
            </div>
          )}

          <div className="space-y-5">
            <div className="flex gap-4">
              <div className="flex-1">
                <Input
                  label="First Name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  error={errors.firstName}
                />
              </div>
              <div className="flex-1">
                <Input
                  label="Last Name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  error={errors.lastName}
                />
              </div>
            </div>

            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />

            <Select
              label="Role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              options={[
                { value: 'TEACHER', label: 'Teacher' },
                { value: 'ADMIN', label: 'Admin' },
              ]}
              error={errors.role}
            />

            {!isEdit && (
              <div className="rounded-md bg-info-light border border-info p-3">
                <p className="text-xs text-info">
                  A temporary password will be generated and shown after saving.
                </p>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-text-primary">
                Assigned Classes
              </label>
              {optionsLoading ? (
                <p className="text-sm text-text-muted">Loading classes...</p>
              ) : classes.length === 0 ? (
                <p className="text-sm text-text-muted">No classes available.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {classes.map((cls) => {
                    const selected = assignedClassIds.includes(cls._id);
                    return (
                      <label
                        key={cls._id}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors ${
                          selected
                            ? 'border-primary bg-primary-light text-primary'
                            : 'border-border text-text-secondary hover:border-primary hover:text-primary'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleClass(cls._id)}
                          className="sr-only"
                        />
                        {cls.name}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-text-primary">
                Assigned Subjects
              </label>
              {optionsLoading ? (
                <p className="text-sm text-text-muted">Loading subjects...</p>
              ) : subjects.length === 0 ? (
                <p className="text-sm text-text-muted">No subjects available.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {subjects.map((sub) => {
                    const selected = assignedSubjectIds.includes(sub._id);
                    return (
                      <label
                        key={sub._id}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors ${
                          selected
                            ? 'border-primary bg-primary-light text-primary'
                            : 'border-border text-text-secondary hover:border-primary hover:text-primary'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleSubject(sub._id)}
                          className="sr-only"
                        />
                        {sub.name}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-border px-6 py-4">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            {loading ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Staff'}
          </Button>
        </div>
      </div>
    </div>
  );
}
