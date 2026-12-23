'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Building2, Users, UserCheck, ToggleLeft, ToggleRight, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface School {
  _id: string;
  name: string;
  slug: string;
  type: string;
  currency: string;
  contactEmail: string;
  isActive: boolean;
  createdAt: string;
  studentCount: number;
  staffCount: number;
}

export default function AdminSchoolsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState<string | null>(null);

  useEffect(() => {
    if (session?.user?.role !== 'SUPER_ADMIN') {
      router.push('/dashboard');
      return;
    }
    fetchSchools();
  }, [session, router]);

  async function fetchSchools() {
    try {
      const res = await fetch('/api/admin/schools?limit=50');
      const data = await res.json();
      if (data.success) setSchools(data.data.schools);
      else setError(data.error || 'Failed to load schools');
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  async function toggleActive(school: School) {
    setToggling(school._id);
    try {
      const res = await fetch(`/api/admin/schools/${school._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !school.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        setSchools((prev) =>
          prev.map((s) => (s._id === school._id ? { ...s, isActive: data.data.isActive } : s))
        );
      }
    } catch {
      // ignore
    } finally {
      setToggling(null);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 p-6">
        <div className="h-8 w-48 bg-border rounded animate-pulse" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 bg-border rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-6">
      <div>
        <h1 className="text-2xl font-black text-text-primary">All Schools</h1>
        <p className="text-sm text-text-secondary mt-1">{schools.length} schools on the platform</p>
      </div>

      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-3.5 text-xs font-medium text-danger flex items-start gap-2.5">
          <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-3">
        {schools.map((school) => (
          <div
            key={school._id}
            className={`bg-surface rounded-3xl border p-5 shadow-xs transition-all ${
              school.isActive ? 'border-border' : 'border-danger/25 opacity-70'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4.5 w-4.5 text-text-muted" />
                  <h3 className="font-bold text-text-primary">{school.name}</h3>
                  {!school.isActive && (
                    <span className="text-xs font-bold text-danger bg-danger/5 px-2 py-0.5 rounded-full">
                      Deactivated
                    </span>
                  )}
                </div>
                <p className="text-xs text-text-muted">
                  {school.slug} · {school.type} · {school.currency} · {school.contactEmail}
                </p>
                <div className="flex items-center gap-4 text-xs text-text-secondary mt-1">
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> {school.studentCount} students
                  </span>
                  <span className="flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5" /> {school.staffCount} staff
                  </span>
                  <span>Created {new Date(school.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              <Button
                onClick={() => toggleActive(school)}
                loading={toggling === school._id}
                variant={school.isActive ? 'outline' : 'secondary'}
                size="sm"
                className="gap-2"
              >
                {school.isActive ? (
                  <><ToggleRight className="h-4 w-4" /> Deactivate</>
                ) : (
                  <><ToggleLeft className="h-4 w-4" /> Activate</>
                )}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
