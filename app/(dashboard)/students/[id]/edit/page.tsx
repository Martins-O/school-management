'use client';

import { useState, useEffect, FormEvent, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Camera, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorAlert } from '@/components/ui/ErrorAlert';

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

export default function EditStudentPage() {
  const router = useRouter();
  const params = useParams();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER'>('MALE');
  const [level, setLevel] = useState<'PRIMARY' | 'SECONDARY'>('PRIMARY');
  const [classId, setClassId] = useState('');
  const [enrollmentDate, setEnrollmentDate] = useState('');
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [photoData, setPhotoData] = useState<string | undefined>(undefined);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function load() {
      try {
        const [studentRes, classesRes] = await Promise.all([
          fetch(`/api/students/${params.id}`),
          fetch('/api/classes?limit=100'),
        ]);

        const studentJson = await studentRes.json();
        if (!studentJson.success) {
          setError(studentJson.error || 'Failed to load student');
          return;
        }

        const s = studentJson.data.student;
        setFirstName(s.firstName);
        setLastName(s.lastName);
        setDateOfBirth(s.dateOfBirth ? s.dateOfBirth.slice(0, 10) : '');
        setGender(s.gender);
        setLevel(s.level);
        setClassId(s.classId);
        setEnrollmentDate(s.enrollmentDate ? s.enrollmentDate.slice(0, 10) : '');
        setGuardians(s.guardians || []);
        setPhotoData(s.photoData);

        const classesJson = await classesRes.json();
        if (classesJson.success) {
          setClasses(classesJson.data.classes);
        }
      } catch {
        setError('Failed to load student');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [params.id]);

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

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError('Photo must be less than 5MB');
      return;
    }

    setUploadingPhoto(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('photo', file);

      const res = await fetch(`/api/students/${params.id}/photo`, {
        method: 'PUT',
        body: formData,
      });

      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to upload photo');
        return;
      }

      setPhotoData(json.data.photoData);
    } catch {
      setError('Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handlePhotoDelete() {
    setUploadingPhoto(true);
    setError('');

    try {
      const res = await fetch(`/api/students/${params.id}/photo`, {
        method: 'DELETE',
      });

      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to remove photo');
        return;
      }

      setPhotoData(undefined);
    } catch {
      setError('Failed to remove photo');
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const body: Record<string, unknown> = {};
      if (firstName) body.firstName = firstName;
      if (lastName) body.lastName = lastName;
      if (dateOfBirth) body.dateOfBirth = dateOfBirth;
      if (gender) body.gender = gender;
      if (level) body.level = level;
      if (classId) body.classId = classId;
      if (enrollmentDate) body.enrollmentDate = enrollmentDate;
      body.guardians = guardians.filter((g) => g.name && g.relationship);

      const res = await fetch(`/api/students/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to update student');
        return;
      }

      router.push(`/students/${params.id}`);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <LoadingSkeleton lines={6} />;
  }

  if (error && !firstName) {
    return (
      <ErrorAlert
        title="Student could not load"
        message={error}
        hint="Go back to the student list and try again. The student may have been deleted, or you may not have access."
      />
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Edit Student</h1>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        {error && (
          <ErrorAlert
            title="Changes were not saved"
            message={error}
            hint="Check the highlighted details and try again. If the problem stays, reload the page."
            onDismiss={() => setError('')}
          />
        )}

        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-text-secondary mb-1">First Name</label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
              style={{ height: '40px' }}
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-text-secondary mb-1">Last Name</label>
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
              style={{ height: '40px' }}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Student Photo</label>
          <div className="flex items-center gap-4">
            <div className="relative h-20 w-20 rounded-full overflow-hidden bg-border/50 flex items-center justify-center">
              {photoData ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoData} alt="Student photo" className="h-full w-full object-cover" />
              ) : (
                <Camera className="h-8 w-8 text-text-muted" />
              )}
            </div>
            <div className="flex gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
              >
                {uploadingPhoto ? 'Uploading...' : photoData ? 'Change Photo' : 'Upload Photo'}
              </Button>
              {photoData && (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={handlePhotoDelete}
                  disabled={uploadingPhoto}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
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
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
              style={{ height: '40px' }}
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-text-secondary mb-1">Gender</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'MALE' | 'FEMALE' | 'OTHER')}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
              style={{ height: '40px' }}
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
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
              style={{ height: '40px' }}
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
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
              style={{ height: '40px' }}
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
            className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
            style={{ height: '40px' }}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-text-secondary">Guardians</label>
            <button
              type="button"
              onClick={addGuardian}
              className="text-sm text-primary hover:text-primary"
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
                  className="text-sm text-danger hover:text-danger"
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
                    style={{ height: '40px' }}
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
                    style={{ height: '40px' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Phone</label>
                  <input
                    type="text"
                    value={guardian.phone}
                    onChange={(e) => updateGuardian(index, 'phone', e.target.value)}
                    className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary"
                    style={{ height: '40px' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-muted mb-1">Email (optional)</label>
                  <input
                    type="email"
                    value={guardian.email}
                    onChange={(e) => updateGuardian(index, 'email', e.target.value)}
                    className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary"
                    style={{ height: '40px' }}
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
          <Button type="submit" loading={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push(`/students/${params.id}`)}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
