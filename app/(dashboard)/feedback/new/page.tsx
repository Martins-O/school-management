'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { PageHeader } from '@/components/ui/PageHeader';
import { useToast } from '@/components/ui/Toast';

export default function NewFeedbackPage() {
  const router = useRouter();
  const toast = useToast();

  const [category, setCategory] = useState('BUG');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!subject.trim()) errs.subject = 'Subject is required';
    if (subject.length > 100) errs.subject = 'Subject must be under 100 characters';
    if (!message.trim()) errs.message = 'Message is required';
    if (message.length > 2000) errs.message = 'Message must be under 2000 characters';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, subject: subject.trim(), message: message.trim() }),
      });

      const json = await res.json();
      if (!json.success) {
        toast.error(json.error ?? 'Failed to submit feedback');
        return;
      }

      toast.success('Feedback submitted successfully');
      router.push('/feedback');
    } catch {
      toast.error('Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300 max-w-2xl">
      <PageHeader
        title="Submit Feedback"
        subtitle="Share your thoughts, report a bug, or suggest an improvement"
        actions={
          <Button variant="ghost" onClick={() => router.push('/feedback')}>
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6 rounded-lg border border-border p-6">
        <div className="w-64">
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={[
              { value: 'BUG', label: 'Bug Report' },
              { value: 'FEATURE_REQUEST', label: 'Feature Request' },
              { value: 'IMPROVEMENT', label: 'Improvement' },
              { value: 'OTHER', label: 'Other' },
            ]}
          />
        </div>

        <Input
          label="Subject"
          placeholder="Brief title for your feedback"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          error={errors.subject}
        />

        <Textarea
          label="Message"
          placeholder="Describe your feedback in detail..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={6}
          error={errors.message}
        />

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={() => router.push('/feedback')} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            <Send className="h-4 w-4" />
            {submitting ? 'Submitting...' : 'Submit Feedback'}
          </Button>
        </div>
      </form>
    </div>
  );
}
