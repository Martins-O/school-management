'use client';

import { useState, useEffect, useCallback } from 'react';
import { X, UserPlus, Info, Check, AlertTriangle, ShieldCheck, ClipboardList, BookOpen } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex animate-in fade-in duration-200">
      
      {/* Dimmed overlay */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />
      
      {/* Side Drawer Container */}
      <div
        className="relative ml-auto flex h-full w-full max-w-[480px] flex-col bg-surface shadow-2xl border-l border-border/80 animate-in slide-in-from-right duration-300"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-border/60 px-6 py-4.5 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UserPlus className="h-4.5 w-4.5" />
            </div>
            <h2 className="text-lg font-bold tracking-tight text-text-primary">
              {isEdit ? 'Edit Staff Member' : 'Register Staff Member'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-text-muted hover:bg-background hover:text-text-primary transition-all duration-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Form Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          
          {errors.general && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-danger/10 bg-danger/5 px-4 py-3 text-sm font-medium text-danger animate-in fade-in duration-200">
              <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
              {errors.general}
            </div>
          )}

          <div className="space-y-5">
            
            {/* First and Last name */}
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                error={errors.firstName}
                className="font-medium"
              />
              <Input
                label="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                error={errors.lastName}
                className="font-medium"
              />
            </div>

            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              className="font-medium"
            />

            <Select
              label="System Authorization Role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              options={[
                { value: 'TEACHER', label: 'Academic Teacher' },
                { value: 'ADMIN', label: 'School Admin' },
              ]}
              error={errors.role}
              className="font-medium"
            />

            {!isEdit && (
              <div className="rounded-2xl bg-info/5 border border-info/10 p-4 flex gap-3 items-start animate-in fade-in duration-300">
                <Info className="h-4.5 w-4.5 text-info shrink-0 mt-0.5" />
                <p className="text-[11px] font-semibold text-text-secondary leading-normal">
                  A unique, secure temporary password key will be generated dynamically post-save. Share it securely with the staff member.
                </p>
              </div>
            )}

            {/* Assigned Classes */}
            <div className="space-y-2.5 pt-3 border-t border-border/40">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-text-secondary">
                <ClipboardList className="h-3.5 w-3.5 text-primary" />
                <span>Assigned Class Cohorts</span>
              </div>
              {optionsLoading ? (
                <p className="text-xs text-text-muted animate-pulse">Loading school classes...</p>
              ) : classes.length === 0 ? (
                <p className="text-xs font-semibold text-text-muted bg-background border border-border/40 rounded-xl p-3 text-center">No classes configured.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {classes.map((cls) => {
                    const selected = assignedClassIds.includes(cls._id);
                    return (
                      <label
                        key={cls._id}
                        className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition-all duration-200 select-none ${
                          selected
                            ? 'border-primary bg-primary/5 text-primary shadow-xs'
                            : 'border-border/60 bg-white hover:bg-background text-text-secondary'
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

            {/* Assigned Subjects */}
            <div className="space-y-2.5 pt-3 border-t border-border/40">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-text-secondary">
                <BookOpen className="h-3.5 w-3.5 text-primary" />
                <span>Authorized Subject Scope</span>
              </div>
              {optionsLoading ? (
                <p className="text-xs text-text-muted animate-pulse">Loading subjects...</p>
              ) : subjects.length === 0 ? (
                <p className="text-xs font-semibold text-text-muted bg-background border border-border/40 rounded-xl p-3 text-center">No subjects configured.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {subjects.map((sub) => {
                    const selected = assignedSubjectIds.includes(sub._id);
                    return (
                      <label
                        key={sub._id}
                        className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition-all duration-200 select-none ${
                          selected
                            ? 'border-primary bg-primary/5 text-primary shadow-xs'
                            : 'border-border/60 bg-white hover:bg-background text-text-secondary'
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

        {/* Drawer Action Controls */}
        <div className="flex items-center justify-end gap-3 border-t border-border/60 px-6 py-4 bg-white">
          <Button variant="secondary" onClick={onClose} className="rounded-xl font-bold border-border/80">
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading} className="rounded-xl font-bold shadow-md shadow-primary/10">
            {loading ? 'Registering...' : isEdit ? 'Save Changes' : 'Register Member'}
          </Button>
        </div>
      </div>
    </div>
  );
}
