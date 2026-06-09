import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import {
  studentFilter,
  staffFilter,
  classFilter,
  attendanceFilter,
  gradeFilter,
  timetableFilter,
  subjectFilter,
  feeFilter,
  feeStructureFilter,
} from '@/lib/api/filters';

const schoolId = '507f1f77bcf86cd799439011';

describe('studentFilter', () => {
  it('scopes to schoolId', () => {
    const f = studentFilter(schoolId, {});
    expect(f.schoolId).toBe(schoolId);
  });

  it('adds classId', () => {
    const f = studentFilter(schoolId, { classId: 'c1' });
    expect(f.classId).toBe('c1');
  });

  it('adds $in for teacher scoping', () => {
    const f = studentFilter(schoolId, { teacherAssignedClassIds: ['c1', 'c2'] });
    expect(f.classId).toEqual({ $in: ['c1', 'c2'] });
  });

  it('uses exact classId when both classId and teacher ids given', () => {
    const f = studentFilter(schoolId, { classId: 'c1', teacherAssignedClassIds: ['c1', 'c2'] });
    expect(f.classId).toBe('c1');
  });

  it('defaults status to ACTIVE for teacher', () => {
    const f = studentFilter(schoolId, { teacherAssignedClassIds: ['c1'] });
    expect(f.status).toBe('ACTIVE');
  });

  it('does not default status for admin', () => {
    const f = studentFilter(schoolId, {});
    expect(f.status).toBeUndefined();
  });

  it('adds search $or', () => {
    const f = studentFilter(schoolId, { search: 'alice' });
    expect(f.$or).toHaveLength(2);
    expect((f.$or as Record<string, unknown>[])[0]).toEqual({ firstName: { $regex: 'alice', $options: 'i' } });
  });
});

describe('staffFilter', () => {
  it('scopes to schoolId', () => {
    const f = staffFilter(schoolId, {});
    expect(f.schoolId).toBe(schoolId);
  });

  it('filters by role', () => {
    const f = staffFilter(schoolId, { role: 'TEACHER' });
    expect(f.role).toBe('TEACHER');
  });

  it('filters by isActive', () => {
    const f = staffFilter(schoolId, { isActive: true });
    expect(f.isActive).toBe(true);
  });

  it('scopes to self for teacher', () => {
    const f = staffFilter(schoolId, { selfOnly: 'user1' });
    expect(f._id).toBe('user1');
  });

  it('adds search $or', () => {
    const f = staffFilter(schoolId, { search: 'alice' });
    expect(f.$or).toHaveLength(3);
  });
});

describe('classFilter', () => {
  it('scopes to schoolId', () => {
    const f = classFilter(schoolId, {});
    expect(f.schoolId).toBe(schoolId);
  });

  it('filters by level', () => {
    const f = classFilter(schoolId, { level: 'PRIMARY' });
    expect(f.level).toBe('PRIMARY');
  });

  it('filters by teacherId', () => {
    const f = classFilter(schoolId, { teacherId: 't1' });
    expect(f.teacherId).toBe('t1');
  });
});

describe('attendanceFilter', () => {
  it('scopes to schoolId', () => {
    const f = attendanceFilter(schoolId, {});
    expect(f.schoolId).toBe(schoolId);
  });

  it('filters by studentId', () => {
    const f = attendanceFilter(schoolId, { studentId: 's1' });
    expect(f.studentId).toBe('s1');
  });

  it('adds date range', () => {
    const f = attendanceFilter(schoolId, { dateFrom: '2026-01-01', dateTo: '2026-01-31' });
    expect(f.date).toBeDefined();
    expect((f.date as Record<string, Date>).$gte).toBeInstanceOf(Date);
    expect((f.date as Record<string, Date>).$lte).toBeInstanceOf(Date);
  });
});

describe('gradeFilter', () => {
  it('scopes to schoolId', () => {
    const f = gradeFilter(schoolId, {});
    expect(f.schoolId).toBe(schoolId);
  });

  it('filters by term and academicYear', () => {
    const f = gradeFilter(schoolId, { term: 'Term 1', academicYear: '2025/2026' });
    expect(f.term).toBe('Term 1');
    expect(f.academicYear).toBe('2025/2026');
  });
});

describe('timetableFilter', () => {
  it('scopes to schoolId', () => {
    const f = timetableFilter(schoolId, {});
    expect(f.schoolId).toBe(schoolId);
  });

  it('filters by dayOfWeek', () => {
    const f = timetableFilter(schoolId, { dayOfWeek: '1' });
    expect(f.dayOfWeek).toBe(1);
  });
});

describe('subjectFilter', () => {
  it('includes isActive: true by default', () => {
    const f = subjectFilter(schoolId, {});
    expect(f.isActive).toBe(true);
  });
});

describe('feeFilter', () => {
  it('scopes to schoolId as ObjectId', () => {
    const f = feeFilter(schoolId, {});
    expect(f.schoolId).toBeInstanceOf(mongoose.Types.ObjectId);
    expect(f.schoolId?.toString()).toBe(schoolId);
  });
});

describe('feeStructureFilter', () => {
  it('includes isActive: true by default', () => {
    const f = feeStructureFilter(schoolId, {});
    expect(f.isActive).toBe(true);
  });
});
