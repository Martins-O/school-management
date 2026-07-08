import { describe, it, expect } from 'vitest';
import { buildWelcomeTeacherSms } from '../templates/welcomeTeacher';
import { buildFeeReminderSms } from '../templates/feeReminder';
import { buildAttendanceAlertSms } from '../templates/attendanceAlert';

describe('buildWelcomeTeacherSms', () => {
  const params = {
    schoolName: 'Sunshine Academy',
    teacherName: 'Jane Smith',
    email: 'jane@sunshine.edu',
    temporaryPassword: 'Temp123!',
    loginUrl: 'https://sunshine.schoolmanagement.com/auth/login',
  };

  it('returns a string under 160 chars', () => {
    const result = buildWelcomeTeacherSms(params);
    expect(result.length).toBeLessThanOrEqual(160);
  });

  it('includes school name and teacher name', () => {
    const result = buildWelcomeTeacherSms(params);
    expect(result).toContain('Sunshine Academy');
    expect(result).toContain('Jane Smith');
  });

  it('includes email and temporary password', () => {
    const result = buildWelcomeTeacherSms(params);
    expect(result).toContain('jane@sunshine.edu');
    expect(result).toContain('Temp123!');
  });

  it('strips /auth/login from the base URL', () => {
    const result = buildWelcomeTeacherSms(params);
    expect(result).toContain('schoolmanagement.com');
    expect(result).not.toContain('/auth/login');
  });
});

describe('buildFeeReminderSms', () => {
  const params = {
    schoolName: 'Sunshine Academy',
    studentName: 'John Doe',
    amount: 50000,
    currency: 'NGN',
    dueDate: '15-Aug-2025',
  };

  it('returns a string under 160 chars', () => {
    const result = buildFeeReminderSms(params);
    expect(result.length).toBeLessThanOrEqual(160);
  });

  it('includes amount with currency prefix', () => {
    const result = buildFeeReminderSms(params);
    expect(result).toContain('NGN50000');
  });

  it('includes due date and student name', () => {
    const result = buildFeeReminderSms(params);
    expect(result).toContain('John Doe');
    expect(result).toContain('15-Aug-2025');
  });

  it('includes the school name', () => {
    const result = buildFeeReminderSms(params);
    expect(result).toContain('Sunshine Academy');
  });
});

describe('buildAttendanceAlertSms', () => {
  const params = {
    schoolName: 'Sunshine Academy',
    studentName: 'John Doe',
    attendanceRate: 65,
  };

  it('returns a string under 160 chars', () => {
    const result = buildAttendanceAlertSms(params);
    expect(result.length).toBeLessThanOrEqual(160);
  });

  it('includes the attendance percentage', () => {
    const result = buildAttendanceAlertSms(params);
    expect(result).toContain('65%');
  });

  it('includes student and school names', () => {
    const result = buildAttendanceAlertSms(params);
    expect(result).toContain('John Doe');
    expect(result).toContain('Sunshine Academy');
  });
});
