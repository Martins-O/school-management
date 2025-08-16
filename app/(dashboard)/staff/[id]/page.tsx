'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, AlertTriangle, KeyRound, Mail, Calendar, UserCheck, ShieldAlert, GraduationCap, Edit3, Trash2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { StaffModal } from '@/components/modules/staff/StaffModal';

interface StaffDetail {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'ADMIN' | 'TEACHER';
  assignedClassIds: string[];
  assignedSubjectIds: string[];
  isActive: boolean;
  createdAt: string;
}

interface ClassOption {
  _id: string;
  name: string;
}

interface SubjectOption {
  _id: string;
  name: string;
}

export default function StaffDetailPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const params = useParams();

  const [staff, setStaff] = useState<StaffDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);

  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const [showReactivateConfirm, setShowReactivateConfirm] = useState(false);
  const [reactivating, setReactivating] = useState(false);

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [tempPassword, setTempPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [editModalOpen, setEditModalOpen] = useState(false);

  const isAdmin = session?.user?.role === 'ADMIN';

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');

      try {
        const [staffRes, classRes, subjectRes] = await Promise.all([
          fetch(`/api/staff/${params.id}`),
          fetch('/api/classes?limit=200'),
          fetch('/api/academic/subjects?limit=200'),
        ]);

        const staffJson = await staffRes.json();
        const classJson = await classRes.json();
        const subjectJson = await subjectRes.json();

        if (!staffJson.success) {
          setError(staffJson.error || 'Failed to load staff');
          return;
        }

        setStaff(staffJson.data.staff);
        if (classJson.success) setClasses(classJson.data.classes ?? []);
        if (subjectJson.success) setSubjects(subjectJson.data.subjects ?? []);
      } catch {
        setError('Failed to load staff');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [params.id]);

  async function handleDeactivate() {
    setDeactivating(true);
    setError('');

    try {
      const res = await fetch(`/api/staff/${params.id}`, { method: 'DELETE' });
      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to deactivate');
        return;
      }

      setStaff(json.data.staff);
      setShowDeactivateConfirm(false);
    } catch {
      setError('Failed to deactivate');
    } finally {
      setDeactivating(false);
    }
  }

  async function handleReactivate() {
    setReactivating(true);
    setError('');

    try {
      const res = await fetch(`/api/staff/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: true }),
      });
      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to reactivate');
        return;
      }

      setStaff(json.data.staff);
      setShowReactivateConfirm(false);
    } catch {
      setError('Failed to reactivate');
    } finally {
      setReactivating(false);
    }
  }

  async function handleResetPassword() {
    setResettingPassword(true);
    setPasswordError('');

    try {
      const res = await fetch(`/api/staff/${params.id}/reset-password`, {
        method: 'POST',
      });
      const json = await res.json();

      if (!json.success) {
        setPasswordError(json.error || 'Failed to reset password');
        return;
      }

      setTempPassword(json.data.temporaryPassword);
      setShowResetConfirm(false);
    } catch {
      setPasswordError('Failed to reset password');
    } finally {
      setResettingPassword(false);
    }
  }

  function getInitials(first: string, last: string) {
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-6 w-32 rounded-xl" />
        <div className="flex items-center gap-4">
          <div className="skeleton h-16 w-16 rounded-full" />
          <div className="space-y-2 flex-1">
            <div className="skeleton h-8 w-48" />
            <div className="skeleton h-4 w-32" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="skeleton h-64 rounded-3xl" />
          <div className="skeleton h-64 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (error && !staff) {
    return (
      <div className="rounded-2xl border border-danger/10 bg-danger/5 p-4 text-sm text-danger font-medium tracking-tight">
        {error}
      </div>
    );
  }

  if (!staff) {
    return (
      <div className="flex h-64 items-center justify-center rounded-3xl border border-border/80 bg-white p-8">
        <p className="text-sm font-semibold text-text-secondary">Staff member not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Back button */}
      <button
        onClick={() => router.push('/staff')}
        className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-text-secondary hover:text-primary transition-colors duration-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to staff directory
      </button>

      {/* Staff profile header card */}
      <div className="relative overflow-hidden bg-white border border-border/80 rounded-3xl p-6 md:p-8 shadow-xs hover:shadow-md transition-all duration-300">
        <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full pointer-events-none" />
        
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between relative z-10">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-2xl font-black text-primary border border-primary/20 shadow-xs">
              {getInitials(staff.firstName, staff.lastName)}
            </div>
            <div className="text-center sm:text-left space-y-2">
              <h1 className="text-3xl font-black tracking-tight text-text-primary">
                {staff.firstName} {staff.lastName}
              </h1>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <Badge variant={staff.role === 'ADMIN' ? 'info' : 'primary'}>
                  {staff.role === 'ADMIN' ? 'Administrator' : 'Academic Teacher'}
                </Badge>
                <Badge variant={staff.isActive ? 'success' : 'neutral'}>
                  {staff.isActive ? 'Active Member' : 'Deactivated'}
                </Badge>
              </div>
            </div>
          </div>

          {isAdmin && (
            <div className="flex flex-wrap gap-3 justify-center">
              <Button
                variant="secondary"
                onClick={() => setEditModalOpen(true)}
                className="rounded-xl px-5 font-bold border-border/80 hover:bg-background shadow-xs hover:shadow-sm"
              >
                <Edit3 className="mr-1.5 h-4 w-4" />
                Edit Profile
              </Button>
              {staff.isActive && (
                <Button
                  variant="danger"
                  onClick={() => setShowDeactivateConfirm(true)}
                  className="rounded-xl px-5 font-bold shadow-xs hover:shadow-md"
                >
                  <Trash2 className="mr-1.5 h-4 w-4" />
                  Deactivate
                </Button>
              )}
              {!staff.isActive && (
                <Button
                  variant="secondary"
                  onClick={() => setShowReactivateConfirm(true)}
                  className="rounded-xl px-5 font-bold shadow-xs hover:shadow-md border-success/30 text-success hover:bg-success/5"
                >
                  <RotateCcw className="mr-1.5 h-4 w-4" />
                  Reactivate
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-danger/10 bg-danger/5 p-4 text-sm text-danger font-medium tracking-tight animate-in fade-in duration-200">
          {error}
        </div>
      )}

      {/* Grid panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left main info */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Contact and details card */}
          <Card className="rounded-3xl p-6 md:p-8 space-y-6 hover:border-primary/20 transition-all duration-300">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-text-primary">Account Details</h2>
              <p className="text-xs text-text-secondary mt-0.5">Secure verification parameters and onboarding metrics.</p>
            </div>

            <dl className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-background border border-border/40">
                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                  <Mail className="h-4.5 w-4.5" />
                </div>
                <div>
                  <dt className="text-[10px] uppercase font-extrabold tracking-wider text-text-secondary">Email Address</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-text-primary tracking-tight">{staff.email}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-background border border-border/40">
                <div className="p-2 rounded-xl bg-info/10 text-info">
                  <UserCheck className="h-4.5 w-4.5" />
                </div>
                <div>
                  <dt className="text-[10px] uppercase font-extrabold tracking-wider text-text-secondary">System Role</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-text-primary tracking-tight">
                    {staff.role === 'ADMIN' ? 'School Administrator' : 'Staff Teacher'}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-background border border-border/40">
                <div className="p-2 rounded-xl bg-success/10 text-success">
                  <Calendar className="h-4.5 w-4.5" />
                </div>
                <div>
                  <dt className="text-[10px] uppercase font-extrabold tracking-wider text-text-secondary">Member Since</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-text-primary tracking-tight">
                    {new Date(staff.createdAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-background border border-border/40">
                <div className="p-2 rounded-xl bg-warning/10 text-warning">
                  <ShieldAlert className="h-4.5 w-4.5" />
                </div>
                <div>
                  <dt className="text-[10px] uppercase font-extrabold tracking-wider text-text-secondary">Authorization State</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-text-primary tracking-tight">
                    {staff.isActive ? 'Active access token' : 'Terminated credentials'}
                  </dd>
                </div>
              </div>
            </dl>
          </Card>

          {/* Password Management */}
          {isAdmin && (
            <Card className="rounded-3xl p-6 md:p-8 space-y-4 hover:border-warning/20 transition-all duration-300">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-text-primary">System Credentials</h2>
                <p className="text-xs text-text-secondary mt-0.5">Reset verification key for this staff profile.</p>
              </div>

              {tempPassword ? (
                <div className="rounded-2xl bg-success/5 border border-success/10 p-5 space-y-3 animate-in fade-in duration-300">
                  <p className="text-xs font-semibold text-success flex items-center gap-1.5">
                    <UserCheck className="h-4 w-4" />
                    Temporary password generated successfully. Securely forward this to the staff member.
                  </p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 rounded-xl bg-white border border-border px-4 py-2.5 font-mono text-lg font-bold text-center tracking-widest text-text-primary select-all shadow-xs">
                      {tempPassword}
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(tempPassword);
                      }}
                      className="text-xs font-extrabold uppercase tracking-wider text-primary bg-primary/5 hover:bg-primary/10 px-4 py-3 rounded-xl border border-primary/10 transition-colors duration-200"
                    >
                      Copy
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {passwordError && (
                    <p className="text-xs font-semibold text-danger">{passwordError}</p>
                  )}
                  <button
                    onClick={() => setShowResetConfirm(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-border/80 px-4 py-2.5 text-sm font-bold text-warning hover:bg-warning/5 transition-all duration-200 shadow-xs"
                  >
                    <KeyRound className="h-4 w-4 text-warning" />
                    Generate New Keycard
                  </button>
                </div>
              )}
            </Card>
          )}
        </div>

        {/* Right side panels */}
        <div className="space-y-6">
          
          {/* Class Assignments */}
          <Card className="rounded-3xl p-6 space-y-4 hover:border-primary/20 transition-all duration-300">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-text-primary">Class Assignment</h2>
              <p className="text-[11px] text-text-secondary mt-0.5">Assigned class cohorts under active tracking.</p>
            </div>

            {staff.assignedClassIds.length === 0 ? (
              <p className="text-xs font-semibold text-text-muted bg-background border border-border/40 rounded-2xl p-4 text-center">
                No classes assigned.
              </p>
            ) : (
              <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {staff.assignedClassIds.map((id) => {
                  const cls = classes.find((c) => c._id === id);
                  return (
                    <li
                      key={id}
                      className="flex items-center justify-between rounded-xl border border-border/50 bg-background px-3.5 py-2.5 text-sm font-semibold text-text-primary hover:border-primary/10 transition-colors duration-200"
                    >
                      <span>{cls ? cls.name : id}</span>
                      <span className="text-[10px] font-bold text-text-muted font-mono uppercase">Cohort</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {/* Subject Assignments */}
          <Card className="rounded-3xl p-6 space-y-4 hover:border-primary/20 transition-all duration-300">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-text-primary">Subject Scope</h2>
              <p className="text-[11px] text-text-secondary mt-0.5">Academic curriculums authorized to teach.</p>
            </div>

            {staff.assignedSubjectIds.length === 0 ? (
              <p className="text-xs font-semibold text-text-muted bg-background border border-border/40 rounded-2xl p-4 text-center">
                No subjects assigned.
              </p>
            ) : (
              <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {staff.assignedSubjectIds.map((id) => {
                  const sub = subjects.find((s) => s._id === id);
                  return (
                    <li
                      key={id}
                      className="flex items-center justify-between rounded-xl border border-border/50 bg-background px-3.5 py-2.5 text-sm font-semibold text-text-primary hover:border-primary/10 transition-colors duration-200"
                    >
                      <span className="flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-primary shrink-0" />
                        {sub ? sub.name : id}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* Deactivate confirmation modal */}
      {showDeactivateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="rounded-3xl bg-surface p-6 shadow-xl border border-border/60 max-w-sm w-full mx-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3.5 mb-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-danger/10 text-danger">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-text-primary tracking-tight">
                Deactivate Member?
              </h3>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed mb-6">
              Deactivating <strong className="text-text-primary">{staff.firstName} {staff.lastName}</strong> blocks system access immediately. All active session tokens will be revoked.
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => setShowDeactivateConfirm(false)}
                className="rounded-xl font-bold border-border/80"
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleDeactivate}
                loading={deactivating}
                className="rounded-xl font-bold"
              >
                {deactivating ? 'Deactivating...' : 'Deactivate Member'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Reactivate confirmation modal */}
      {showReactivateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="rounded-3xl bg-surface p-6 shadow-xl border border-border/60 max-w-sm w-full mx-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3.5 mb-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-success/10 text-success">
                <RotateCcw className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-text-primary tracking-tight">
                Reactivate Member?
              </h3>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed mb-6">
              Reactivating <strong className="text-text-primary">{staff.firstName} {staff.lastName}</strong> will restore their system access immediately.
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => setShowReactivateConfirm(false)}
                className="rounded-xl font-bold border-border/80"
              >
                Cancel
              </Button>
              <Button
                variant="secondary"
                onClick={handleReactivate}
                loading={reactivating}
                className="rounded-xl font-bold border-success/30 text-success hover:bg-success/5"
              >
                {reactivating ? 'Reactivating...' : 'Reactivate Member'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Reset password confirmation modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="rounded-3xl bg-surface p-6 shadow-xl border border-border/60 max-w-sm w-full mx-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3.5 mb-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-warning/10 text-warning">
                <KeyRound className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-text-primary tracking-tight">
                Regenerate Credentials?
              </h3>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed mb-6">
              This triggers a global credential reset for <strong className="text-text-primary">{staff.firstName} {staff.lastName}</strong>. The old password will immediately become invalid.
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => setShowResetConfirm(false)}
                className="rounded-xl font-bold border-border/80"
              >
                Cancel
              </Button>
              <Button
                onClick={handleResetPassword}
                loading={resettingPassword}
                className="rounded-xl font-bold"
              >
                {resettingPassword ? 'Generating...' : 'Confirm Reset'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <StaffModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        staff={staff}
        onSaved={() => {
          window.location.reload();
        }}
      />
    </div>
  );
}
