'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';

interface ClassOption {
  _id: string;
  name: string;
}

interface Guardian {
  name: string;
  relationship: string;
  phone: string;
  email: string;
}

export default function CreateStudentPage() {
  const router = useRouter();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER'>('MALE');
  const [level, setLevel] = useState<'PRIMARY' | 'SECONDARY'>('PRIMARY');
  const [classId, setClassId] = useState('');
  const [enrollmentDate, setEnrollmentDate] = useState('');
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function loadClasses() {
      try {
        const res = await fetch('/api/classes?limit=100');
        const json = await res.json();
        if (json.success) {
          setClasses(json.data.classes);
        }
      } catch {
        // non-critical
      }
    }
    loadClasses();
  }, []);

  function addGuardian() {
    setGuardians([...guardians, { name: '', relationship: '', phone: '', email: '' }]);
  }

  function removeGuardian(index: number) {
    setGuardians(guardians.filter((_, i) => i !== index));
  }

  function updateGuardian(index: number, field: keyof Guardian, value: string) {
    const updated = [...guardians];
    updated[index] = { ...updated[index], [field]: value };
    setGuardians(updated);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          dateOfBirth,
          gender,
          level,
          classId,
          enrollmentDate,
          guardians: guardians.filter((g) => g.name && g.relationship),
        }),
      });

      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to enrol student');
        return;
      }

      setSuccess(true);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-text-primary mb-6">Student Enrolled</h1>
        <div className="rounded-lg border border-green-200 bg-success-light p-6">
          <p className="text-sm text-success mb-4">
            Student has been enrolled successfully.
          </p>
          <Button onClick={() => router.push('/students')}>
            Back to Students
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Enrol Student</h1>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        {error && (
          <div className="rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
        )}

        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-text-secondary mb-1">First Name</label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-text-secondary mb-1">Last Name</label>
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
            />
          </div>
        </div>

        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-text-secondary mb-1">Date of Birth</label>
            <input
              type="date"
              required
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-text-secondary mb-1">Gender</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'MALE' | 'FEMALE' | 'OTHER')}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-text-secondary mb-1">Level</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as 'PRIMARY' | 'SECONDARY')}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
            >
              <option value="PRIMARY">Primary</option>
              <option value="SECONDARY">Secondary</option>
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-text-secondary mb-1">Class</label>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              required
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
            >
              <option value="">Select a class</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Enrolment Date</label>
          <input
            type="date"
            required
            value={enrollmentDate}
            onChange={(e) => setEnrollmentDate(e.target.value)}
            className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-text-secondary">Guardians</label>
            <button
              type="button"
              onClick={addGuardian}
              className="text-sm text-primary hover:text-primary-dark"
            >
              + Add Guardian
            </button>
          </div>
          {guardians.map((guardian, index) => (
            <div key={index} className="mb-3 rounded-md border border-border p-4">
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={() => removeGuardian(index)}
                  className="text-sm text-danger hover:text-red-800"
                >
                  Remove
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Name</label>
                  <input
                    type="text"
                    value={guardian.name}
                    onChange={(e) => updateGuardian(index, 'name', e.target.value)}
                    className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Relationship</label>
                  <input
                    type="text"
                    value={guardian.relationship}
                    onChange={(e) => updateGuardian(index, 'relationship', e.target.value)}
                    className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary"
                    placeholder="e.g. Father, Mother"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Phone</label>
                  <input
                    type="text"
                    value={guardian.phone}
                    onChange={(e) => updateGuardian(index, 'phone', e.target.value)}
                    className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Email</label>
                  <input
                    type="email"
                    value={guardian.email}
                    onChange={(e) => updateGuardian(index, 'email', e.target.value)}
                    className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary"
                  />
                </div>
              </div>
            </div>
          ))}
          {guardians.length === 0 && (
            <p className="text-sm text-text-muted">No guardians added yet.</p>
          )}
        </div>

        <div className="flex gap-3">
          <Button type="submit" loading={loading} disabled={loading}>
            {loading ? 'Enrolling...' : 'Enrol Student'}
          </Button>
          <Button
            variant="secondary"
            type="button"
            onClick={() => router.push('/students')}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
