'use client';

import { useState, useEffect } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { logger } from '@/lib/logger';
import {
  User,
  Mail,
  Lock,
  Shield,
  Calendar,
  Building,
  LogOut,
  Check,
  AlertTriangle,
  KeyRound,
  GraduationCap,
  Eye,
  EyeOff
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

interface ProfileData {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'ADMIN' | 'TEACHER' | 'SUPER_ADMIN';
  isActive: boolean;
  createdAt: string;
  assignedClassIds?: Array<{ _id: string; name: string; level: string }>;
  assignedSubjectIds?: Array<{ _id: string; name: string; code: string }>;
}

export default function ProfilePage() {
  const { data: session, update: updateSession } = useSession();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Forms state
  const [profileForm, setProfileForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [schoolName, setSchoolName] = useState<string>('');

  useEffect(() => {
    // Fetch user profile details
    async function fetchProfile() {
      try {
        const res = await fetch('/api/profile');
        const json = await res.json();
        if (json.success) {
          setProfileData(json.data.user);
          setProfileForm({
            firstName: json.data.user.firstName,
            lastName: json.data.user.lastName,
            email: json.data.user.email,
          });
        } else {
          setErrorMsg(json.error || 'Failed to load profile details.');
        }

        // Fetch school info for branding
        const schoolRes = await fetch('/api/school');
        const schoolJson = await schoolRes.json();
        if (schoolJson.success) {
          setSchoolName(schoolJson.data.school.name);
        }
      } catch (err) {
        logger.error('profile', 'Failed to load profile page data', err);
        setErrorMsg('An error occurred while loading profile.');
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, []);

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: profileForm.firstName,
          lastName: profileForm.lastName,
          email: profileForm.email,
        }),
      });

      const json = await res.json();
      if (json.success) {
        setSuccessMsg('Profile details updated successfully!');
        setProfileData(json.data.user);
        
        // Update NextAuth session data dynamically
        await updateSession({
          ...session,
          user: {
            ...session?.user,
            firstName: profileForm.firstName,
            lastName: profileForm.lastName,
            email: profileForm.email,
          }
        });
      } else {
        setErrorMsg(json.error || 'Failed to update profile.');
      }
    } catch (err) {
      logger.error('profile', 'Failed to update profile', err);
      setErrorMsg('An unexpected error occurred.');
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setErrorMsg('New passwords do not match.');
      setSaving(false);
      return;
    }

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: profileForm.firstName,
          lastName: profileForm.lastName,
          email: profileForm.email,
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });

      const json = await res.json();
      if (json.success) {
        setSuccessMsg('Password updated successfully!');
        setPasswordForm({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
      } else {
        setErrorMsg(json.error || 'Failed to change password.');
      }
    } catch (err) {
      logger.error('profile', 'Failed to update password', err);
      setErrorMsg('An unexpected error occurred.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <LoadingSkeleton className="h-12 w-1/4 rounded-md" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <LoadingSkeleton className="h-64 rounded-xl" />
          <LoadingSkeleton className="h-96 lg:col-span-2 rounded-xl" />
        </div>
      </div>
    );
  }

  const fullName = profileData ? `${profileData.firstName} ${profileData.lastName}` : 'User Profile';
  const joinedDate = profileData ? new Date(profileData.createdAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }) : '';

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-text-primary">Account Settings</h1>
          <p className="text-text-secondary mt-1">Manage your professional credentials, security keys, and access options.</p>
        </div>
        <Button
          variant="secondary"
          onClick={() => signOut({ callbackUrl: '/auth/login' })}
          className="flex items-center gap-2 hover:bg-danger-light hover:text-danger hover:border-danger-light border border-border group transition-all shrink-0 self-start md:self-center"
        >
          <LogOut className="h-4 w-4 text-text-muted group-hover:text-danger transition-colors" />
          <span>Sign Out</span>
        </Button>
      </div>

      {/* Message banners */}
      {successMsg && (
        <div className="flex items-center gap-3 rounded-lg border border-success-light bg-success-light/20 p-4 text-success animate-in fade-in slide-in-from-top-2">
          <Check className="h-5 w-5 shrink-0" />
          <span className="font-medium text-sm">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-3 rounded-lg border border-danger-light bg-danger-light/20 p-4 text-danger animate-in fade-in slide-in-from-top-2">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span className="font-medium text-sm">{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side Profile Overview */}
        <div className="space-y-6">
          <Card className="flex flex-col items-center text-center relative overflow-hidden group">
            {/* Glowing Accent Banner inside Card */}
            <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-primary via-indigo-500 to-info" />
            
            <div className="mt-4 mb-4">
              <Avatar name={fullName} size="xl" className="ring-4 ring-primary-light ring-offset-2 transition-transform duration-300 group-hover:scale-105" />
            </div>

            <h2 className="text-xl font-bold text-text-primary tracking-tight">{fullName}</h2>
            <p className="text-sm text-text-muted mt-0.5">{profileData?.email}</p>

            <div className="mt-3">
              <Badge variant={profileData?.role === 'TEACHER' ? 'success' : 'info'}>
                {profileData?.role === 'SUPER_ADMIN' 
                  ? 'System Administrator' 
                  : profileData?.role === 'ADMIN' 
                  ? 'School Administrator' 
                  : 'Faculty Teacher'}
              </Badge>
            </div>

            <div className="w-full border-t border-border mt-6 pt-5 space-y-4 text-left">
              <div className="flex items-center gap-3 text-sm">
                <Building className="h-4 w-4 text-text-muted shrink-0" />
                <div>
                  <p className="text-xs text-text-muted">School Tenant</p>
                  <p className="font-semibold text-text-primary">{schoolName || 'Default School'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-sm">
                <Calendar className="h-4 w-4 text-text-muted shrink-0" />
                <div>
                  <p className="text-xs text-text-muted">Member Since</p>
                  <p className="font-semibold text-text-primary">{joinedDate}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-sm">
                <Shield className="h-4 w-4 text-text-muted shrink-0" />
                <div>
                  <p className="text-xs text-text-muted">Account Status</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
                    <span className="font-semibold text-success text-xs">Active & Verified</span>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Teacher Scope (Assigned Subjects / Classes) */}
          {profileData?.role === 'TEACHER' && (
            <Card className="space-y-5">
              <div>
                <h3 className="font-bold text-text-primary text-base flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-primary" />
                  Assigned Scope
                </h3>
                <p className="text-xs text-text-muted mt-0.5">Classes and subjects configured for your portal.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Assigned Classes</h4>
                  {profileData.assignedClassIds && profileData.assignedClassIds.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {profileData.assignedClassIds.map((cls) => (
                        <span key={cls._id} className="inline-flex items-center rounded-md bg-primary-light px-2.5 py-1 text-xs font-medium text-primary">
                          {cls.name} ({cls.level})
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-text-muted italic">No classes assigned yet.</p>
                  )}
                </div>

                <div className="border-t border-border pt-4">
                  <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">Teaching Subjects</h4>
                  {profileData.assignedSubjectIds && profileData.assignedSubjectIds.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {profileData.assignedSubjectIds.map((sub) => (
                        <span key={sub._id} className="inline-flex items-center rounded-md bg-info-light px-2.5 py-1 text-xs font-medium text-info">
                          {sub.name} ({sub.code})
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-text-muted italic">No subjects assigned yet.</p>
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Right Side Tabs / Forms */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Section: Profile Form */}
          <Card>
            <div className="border-b border-border pb-4 mb-6">
              <h3 className="text-lg font-bold text-text-primary tracking-tight">Personal Identity</h3>
              <p className="text-sm text-text-muted">Update your profile identity settings and registered email address.</p>
            </div>

            <form onSubmit={handleProfileSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="First Name"
                  value={profileForm.firstName}
                  onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                  placeholder="Enter first name"
                  iconLeft={User}
                />
                <Input
                  label="Last Name"
                  value={profileForm.lastName}
                  onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                  placeholder="Enter last name"
                  iconLeft={User}
                />
              </div>

              <Input
                label="Registered Email Address"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                placeholder="Enter email address"
                type="email"
                iconLeft={Mail}
                disabled={true}
                helperText="Your registered email address is locked for security and cannot be changed."
              />

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Profile Details'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Section: Security / Password Change */}
          <Card>
            <div className="border-b border-border pb-4 mb-6">
              <h3 className="text-lg font-bold text-text-primary tracking-tight flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-warning" />
                Security Credentials
              </h3>
              <p className="text-sm text-text-muted">Change your current portal password to keep your academic account secure.</p>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-5">
              <div className="relative">
                <Input
                  label="Current Password"
                  type={showCurrentPass ? 'text' : 'password'}
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  placeholder="Enter current password"
                  iconLeft={Lock}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPass(!showCurrentPass)}
                  className="absolute right-3 top-9 text-text-muted hover:text-text-primary transition-colors"
                >
                  {showCurrentPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="relative">
                  <Input
                    label="New Password"
                    type={showNewPass ? 'text' : 'password'}
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    placeholder="At least 6 characters"
                    iconLeft={Lock}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-9 text-text-muted hover:text-text-primary transition-colors"
                  >
                    {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="relative">
                  <Input
                    label="Confirm New Password"
                    type={showConfirmPass ? 'text' : 'password'}
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    placeholder="Confirm new password"
                    iconLeft={Lock}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass(!showConfirmPass)}
                    className="absolute right-3 top-9 text-text-muted hover:text-text-primary transition-colors"
                  >
                    {showConfirmPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={saving} className="bg-warning hover:bg-warning/90 text-white">
                  {saving ? 'Updating...' : 'Update Password'}
                </Button>
              </div>
            </form>
          </Card>

        </div>
      </div>
    </div>
  );
}
