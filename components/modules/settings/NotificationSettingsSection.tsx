'use client';

import { useState, useEffect, useCallback } from 'react';
import { Bell, Save, Check, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

type ChannelPrefs = { inApp: boolean; email: boolean; sms: boolean };

interface Preferences {
  defaults: ChannelPrefs;
  overrides: Record<string, Partial<ChannelPrefs>>;
}

type NotificationLabel = {
  type: string;
  label: string;
};

const NOTIFICATION_TYPES: NotificationLabel[] = [
  { type: 'FEE_OVERDUE', label: 'Fee Overdue' },
  { type: 'FEE_REMINDER', label: 'Fee Reminder' },
  { type: 'PAYMENT_RECEIVED', label: 'Payment Received' },
  { type: 'STUDENT_ENROLLED', label: 'Student Enrolled' },
  { type: 'STUDENT_WITHDRAWN', label: 'Student Withdrawn' },
  { type: 'STAFF_CREATED', label: 'Staff Created' },
  { type: 'GRADE_ENTERED', label: 'Grades Entered' },
  { type: 'REPORT_CARD_READY', label: 'Report Card Ready' },
  { type: 'LOW_ATTENDANCE', label: 'Low Attendance' },
  { type: 'CLASS_REMINDER', label: 'Class Reminder' },
  { type: 'WELCOME', label: 'Welcome' },
  { type: 'PASSWORD_RESET', label: 'Password Reset' },
];

const CHANNELS: { key: keyof ChannelPrefs; label: string }[] = [
  { key: 'inApp', label: 'In-App' },
  { key: 'email', label: 'Email' },
  { key: 'sms', label: 'SMS' },
];

function ToggleButton({
  enabled,
  onClick,
  label,
}: {
  enabled: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 ${
        enabled
          ? 'bg-primary text-on-primary shadow-sm'
          : 'bg-background text-text-muted border border-border hover:border-primary/30'
      }`}
    >
      {label}
    </button>
  );
}

export default function NotificationSettingsSection() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [defaults, setDefaults] = useState<ChannelPrefs>({
    inApp: true,
    email: true,
    sms: false,
  });
  const [overrides, setOverrides] = useState<Record<string, Partial<ChannelPrefs>>>({});

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/profile/notification-preferences');
        const json = await res.json();
        if (json.success && json.data?.preferences) {
          const prefs = json.data.preferences as Preferences;
          setDefaults(prefs.defaults);
          setOverrides(prefs.overrides || {});
        }
      } catch {
        setMessage({ type: 'error', text: 'Failed to load notification settings' });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const getEffectivePrefs = useCallback(
    (type: string): ChannelPrefs => {
      const override = overrides[type];
      return {
        inApp: override?.inApp ?? defaults.inApp,
        email: override?.email ?? defaults.email,
        sms: override?.sms ?? defaults.sms,
      };
    },
    [defaults, overrides]
  );

  const isOverridden = useCallback(
    (type: string, channel: keyof ChannelPrefs): boolean => {
      return overrides[type]?.[channel] !== undefined;
    },
    [overrides]
  );

  function toggleDefault(channel: keyof ChannelPrefs) {
    setDefaults((prev) => ({ ...prev, [channel]: !prev[channel] }));
  }

  function toggleOverride(type: string, channel: keyof ChannelPrefs) {
    setOverrides((prev) => {
      const current = prev[type] ?? {};
      const effective = getEffectivePrefs(type);
      const newValue = !effective[channel];

      if (newValue === defaults[channel]) {
        const rest = { ...current };
        delete rest[channel as keyof typeof current];
        if (Object.keys(rest).length === 0) {
          const remaining = { ...prev };
          delete remaining[type as keyof typeof prev];
          return remaining;
        }
        return { ...prev, [type]: rest };
      }

      return { ...prev, [type]: { ...current, [channel]: newValue } };
    });
  }

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/profile/notification-preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ defaults, overrides }),
      });
      const json = await res.json();
      if (!json.success) {
        setMessage({ type: 'error', text: json.error || 'Save failed' });
        return;
      }
      setMessage({ type: 'success', text: 'Notification preferences saved successfully' });
    } catch {
      setMessage({ type: 'error', text: 'An unexpected error occurred' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <div className="space-y-4 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-medium text-text-secondary">Loading notification settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-text-primary mb-1">Notification Settings</h2>
        <p className="text-xs text-text-secondary mb-6">
          Configure which channels are used for each type of notification.
        </p>
      </div>

      {message && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium tracking-tight animate-in fade-in slide-in-from-top-2 duration-300 border ${
            message.type === 'success'
              ? 'bg-success/5 text-success border-success/10'
              : 'bg-danger/5 text-danger border-danger/10'
          }`}
        >
          {message.type === 'success' ? (
            <Check className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          {message.text}
        </div>
      )}

      {/* Global Defaults */}
      <div className="bg-surface border border-border/80 rounded-3xl p-6 md:p-8 shadow-xs">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Bell className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-base font-bold tracking-tight text-text-primary">Global Defaults</h3>
            <p className="text-xs text-text-secondary">
              Default channels used when a notification type has no explicit override.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {CHANNELS.map((ch) => (
            <div key={ch.key} className="flex items-center justify-between py-1.5">
              <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">
                {ch.label}
              </label>
              <ToggleButton
                enabled={defaults[ch.key]}
                onClick={() => toggleDefault(ch.key)}
                label={defaults[ch.key] ? 'Enabled' : 'Disabled'}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Per-Type Overrides */}
      <div className="bg-surface border border-border/80 rounded-3xl p-6 md:p-8 shadow-xs">
        <div className="mb-6">
          <h3 className="text-base font-bold tracking-tight text-text-primary">Per-Type Overrides</h3>
          <p className="text-xs text-text-secondary">
            Override channel settings for specific notification types. Toggles that differ from the global default
            will be saved as explicit overrides.
          </p>
        </div>

        {/* Table header */}
        <div className="hidden md:grid grid-cols-4 gap-4 mb-3 px-2">
          <div className="text-xs uppercase font-extrabold tracking-wider text-text-muted">Notification Type</div>
          {CHANNELS.map((ch) => (
            <div key={ch.key} className="text-xs uppercase font-extrabold tracking-wider text-text-muted text-center">
              {ch.label}
            </div>
          ))}
        </div>

        <div className="space-y-1">
          {NOTIFICATION_TYPES.map((nt) => {
            const effective = getEffectivePrefs(nt.type);
            return (
              <div
                key={nt.type}
                className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4 items-center px-3 py-2.5 rounded-2xl hover:bg-background/50 transition-colors duration-200"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-text-primary">{nt.label}</span>
                  {CHANNELS.some((ch) => isOverridden(nt.type, ch.key)) && (
                    <span className="text-[10px] uppercase font-extrabold tracking-wider text-primary bg-primary/5 px-1.5 py-0.5 rounded">
                      Custom
                    </span>
                  )}
                </div>
                {CHANNELS.map((ch) => (
                  <div key={ch.key} className="flex justify-start md:justify-center">
                    <ToggleButton
                      enabled={effective[ch.key]}
                      onClick={() => toggleOverride(nt.type, ch.key)}
                      label={effective[ch.key] ? 'On' : 'Off'}
                    />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Save */}
      <div className="flex justify-end pt-4 border-t border-border/60">
        <Button
          type="button"
          loading={saving}
          onClick={handleSave}
          className="rounded-xl px-6 font-bold shadow-md shadow-primary/10"
        >
          <Save className="mr-2 h-4 w-4" />
          {saving ? 'Saving...' : 'Save Notification Preferences'}
        </Button>
      </div>
    </div>
  );
}
