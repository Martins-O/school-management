'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ArrowLeft, BookOpen, Layers, Calendar, Edit3, ShieldAlert, CheckCircle2, UserPlus } from 'lucide-react';

export default function EditClassPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const params = useParams();

  const [name, setName] = useState('');
  const [level, setLevel] = useState<'PRIMARY' | 'SECONDARY'>('PRIMARY');
  const [academicYear, setAcademicYear] = useState('');
  const [teacherId, setTeacherId] = useState<string>('');
  const [teachers, setTeachers] = useState<{ _id: string; firstName: string; lastName: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const isAdmin = session?.user?.role === 'ADMIN';

  useEffect(() => {
    async function load() {
      try {
        const [classRes, staffRes] = await Promise.all([
          fetch(`/api/classes/${params.id}/students`),
          fetch('/api/staff?limit=200&role=TEACHER&isActive=true'),
        ]);

        const classJson = await classRes.json();
        if (!classJson.success) {
          setError(classJson.error || 'Failed to load class');
          return;
        }

        const cls = classJson.data.class;
        setName(cls.name || '');
        setLevel(cls.level || 'PRIMARY');
        setAcademicYear(cls.academicYear || '');
        setTeacherId(cls.teacherId ?? '');

        const staffJson = await staffRes.json();
        if (staffJson.success) {
          setTeachers(staffJson.data.staff ?? []);
        }
      } catch {
        setError('Failed to load class');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [params.id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    setSuccess(false);

    try {
      const body: Record<string, unknown> = {};
      if (name) body.name = name;
      if (level) body.level = level;
      if (academicYear) body.academicYear = academicYear;
      body.teacherId = teacherId || null;

      const res = await fetch(`/api/classes/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to update class');
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push(`/classes/${params.id}`);
      }, 1000);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  }

  if (!isAdmin) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-red-50/50 p-6 text-red-600 border border-red-100 backdrop-blur-sm max-w-2xl mx-auto mt-8">
        <ShieldAlert className="w-5 h-5" />
        <span className="font-medium">Only admins can edit classes</span>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 mt-8">
        <LoadingSkeleton lines={2} className="h-24 rounded-2xl" />
        <LoadingSkeleton lines={6} className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (error && !name) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-red-50/50 p-6 text-red-600 border border-red-100 backdrop-blur-sm max-w-2xl mx-auto mt-8">
        <ShieldAlert className="w-5 h-5" />
        <span className="font-medium">{error}</span>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 py-8">
      {/* Navigation */}
      <button
        onClick={() => router.push(`/classes/${params.id}`)}
        className="group flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors"
      >
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-white border border-gray-200 group-hover:border-gray-300 group-hover:shadow-sm transition-all duration-300">
          <ArrowLeft className="h-4 w-4" />
        </div>
        Back to Class Details
      </button>

      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-xl shadow-blue-900/10 p-8">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20 shadow-inner">
            <Edit3 className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-dm-serif-display)' }}>
              Edit Class Settings
            </h1>
            <p className="text-blue-100 mt-1 font-medium">Update the academic details for this class.</p>
          </div>
        </div>
      </div>

      {/* Form Card */}
      <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-blue-50 to-transparent rounded-bl-full -z-0 opacity-50"></div>
        
        <form onSubmit={handleSubmit} className="relative z-10 space-y-8">
          {error && (
            <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-600 border border-red-100 animate-in fade-in slide-in-from-top-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700 border border-emerald-100 animate-in fade-in slide-in-from-top-2">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-500" />
              <span className="font-medium">Class updated successfully! Redirecting...</span>
            </div>
          )}

          <div className="space-y-6">
            {/* Class Name */}
            <div className="group">
              <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                <BookOpen className="w-4 h-4 text-blue-500" />
                Class Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full rounded-xl border-2 border-gray-100 bg-gray-50/50 px-4 py-3 text-gray-900 placeholder-gray-400 transition-all duration-300 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 hover:border-gray-200 font-medium"
                  placeholder="e.g. Primary 3A"
                />
              </div>
            </div>

            {/* Level */}
            <div className="group">
              <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                <Layers className="w-4 h-4 text-blue-500" />
                Education Level
              </label>
              <div className="relative">
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value as 'PRIMARY' | 'SECONDARY')}
                  className="block w-full rounded-xl border-2 border-gray-100 bg-gray-50/50 px-4 py-3 text-gray-900 transition-all duration-300 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 hover:border-gray-200 font-medium appearance-none cursor-pointer"
                >
                  <option value="PRIMARY">Primary Education</option>
                  <option value="SECONDARY">Secondary Education</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                  <svg className="h-4 w-4 fill-current" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                </div>
              </div>
            </div>

            {/* Academic Year */}
            <div className="group">
              <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                <Calendar className="w-4 h-4 text-blue-500" />
                Academic Year
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  placeholder="e.g. 2025/2026"
                  className="block w-full rounded-xl border-2 border-gray-100 bg-gray-50/50 px-4 py-3 text-gray-900 placeholder-gray-400 transition-all duration-300 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 hover:border-gray-200 font-medium"
                />
              </div>
            </div>

            {/* Class Teacher */}
            <div className="group">
              <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                <UserPlus className="w-4 h-4 text-blue-500" />
                Class Teacher
              </label>
              <div className="relative">
                <select
                  value={teacherId}
                  onChange={(e) => setTeacherId(e.target.value)}
                  className="block w-full rounded-xl border-2 border-gray-100 bg-gray-50/50 px-4 py-3 text-gray-900 transition-all duration-300 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 hover:border-gray-200 font-medium appearance-none cursor-pointer"
                >
                  <option value="">Not assigned</option>
                  {teachers.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.firstName} {t.lastName}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                  <svg className="h-4 w-4 fill-current" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-100 flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={() => router.push(`/classes/${params.id}`)}
              className="px-6 py-3 rounded-xl font-bold text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || success}
              className={`relative overflow-hidden px-8 py-3 rounded-xl font-bold text-white shadow-lg transition-all duration-300 transform hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-blue-500/30 ${
                saving || success 
                  ? 'bg-blue-400 shadow-blue-400/20 cursor-not-allowed' 
                  : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20 hover:shadow-blue-600/40'
              }`}
            >
              <span className={`flex items-center gap-2 ${saving ? 'opacity-0' : 'opacity-100'}`}>
                Save Changes
              </span>
              {saving && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                </div>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
