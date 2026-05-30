'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';

export default function CreateStaffPage() {
  const router = useRouter();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'TEACHER' | 'ADMIN'>('TEACHER');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [tempPassword, setTempPassword] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, email, role }),
      });

      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to create staff member');
        return;
      }

      setTempPassword(json.data.temporaryPassword);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  }

  if (tempPassword) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-text-primary mb-6">Staff Created</h1>
        <div className="rounded-lg border border-border bg-success-light p-6">
          <p className="text-sm text-success mb-4">
            Staff member has been created successfully. Share this temporary password
            with them securely. They will be prompted to change it on first login.
          </p>
          <div className="rounded-md bg-surface border border-border px-4 py-3 font-mono text-lg text-center text-text-primary">
            {tempPassword}
          </div>
          <div className="mt-6 flex gap-3">
            <Button onClick={() => router.push('/staff')}>
              Back to Staff
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                navigator.clipboard.writeText(tempPassword);
              }}
            >
              Copy Password
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Add Staff Member</h1>

      <form onSubmit={handleSubmit} className="max-w-lg space-y-6">
        {error && (
          <div className="rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
        )}

        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-text-secondary mb-1">
              First Name
            </label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-text-secondary mb-1">
              Last Name
            </label>
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
            placeholder="teacher@school.com"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'TEACHER' | 'ADMIN')}
            className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
          >
            <option value="TEACHER">Teacher</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>

        <div className="flex gap-3">
          <Button type="submit" loading={loading}>
            {loading ? 'Creating...' : 'Create Staff'}
          </Button>
          <Button variant="secondary" onClick={() => router.push('/staff')}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
