import mongoose from 'mongoose';
import { escapeRegex } from '@/lib/utils/escapeRegex';

export function studentFilter(schoolId: string, params: {
  classId?: string;
  level?: string;
  status?: string;
  search?: string;
  teacherAssignedClassIds?: string[];
}) {
  const filter: Record<string, unknown> = { schoolId };

  if (params.classId && params.teacherAssignedClassIds) {
    filter.classId = params.classId;
  } else if (params.teacherAssignedClassIds?.length) {
    filter.classId = { $in: params.teacherAssignedClassIds };
  } else if (params.classId) {
    filter.classId = params.classId;
  }

  if (params.level) filter.level = params.level;
  if (params.status) {
    filter.status = params.status;
  } else if (params.teacherAssignedClassIds) {
    filter.status = 'ACTIVE';
  }

  if (params.search) {
    const escaped = escapeRegex(params.search);
    filter.$or = [
      { firstName: { $regex: escaped, $options: 'i' } },
      { lastName: { $regex: escaped, $options: 'i' } },
      { studentNumber: { $regex: escaped, $options: 'i' } },
    ];
  }

  return filter;
}

export function staffFilter(schoolId: string, params: {
  role?: string;
  isActive?: boolean;
  search?: string;
  selfOnly?: string;
}) {
  const filter: Record<string, unknown> = { schoolId };

  if (params.selfOnly) {
    filter._id = params.selfOnly;
  }

  if (params.role) filter.role = params.role;
  if (params.isActive !== undefined) filter.isActive = params.isActive;

  if (params.search) {
    const escaped = escapeRegex(params.search);
    filter.$or = [
      { firstName: { $regex: escaped, $options: 'i' } },
      { lastName: { $regex: escaped, $options: 'i' } },
      { email: { $regex: escaped, $options: 'i' } },
    ];
  }

  return filter;
}

export function classFilter(schoolId: string, params: {
  level?: string;
  academicYear?: string;
  teacherId?: string;
}) {
  const filter: Record<string, unknown> = { schoolId };

  if (params.teacherId) filter.teacherId = params.teacherId;
  if (params.level) filter.level = params.level;
  if (params.academicYear) filter.academicYear = params.academicYear;

  return filter;
}

export function attendanceFilter(schoolId: string, params: {
  classId?: string;
  studentId?: string;
  dateFrom?: string;
  dateTo?: string;
  teacherAssignedClassIds?: string[];
}) {
  const filter: Record<string, unknown> = { schoolId };

  if (params.classId && params.teacherAssignedClassIds) {
    filter.classId = params.classId;
  } else if (params.teacherAssignedClassIds?.length) {
    filter.classId = { $in: params.teacherAssignedClassIds };
  } else if (params.classId) {
    filter.classId = params.classId;
  }

  if (params.studentId) filter.studentId = params.studentId;

  if (params.dateFrom || params.dateTo) {
    const dateFilter: Record<string, Date> = {};
    if (params.dateFrom) dateFilter.$gte = new Date(params.dateFrom);
    if (params.dateTo) {
      const end = new Date(params.dateTo);
      end.setHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }
    filter.date = dateFilter;
  }

  return filter;
}

export function gradeFilter(schoolId: string, params: {
  studentId?: string;
  classId?: string;
  subjectId?: string;
  term?: string;
  academicYear?: string;
  teacherAssignedSubjectIds?: mongoose.Types.ObjectId[];
  teacherAssignedClassIds?: mongoose.Types.ObjectId[];
}) {
  const filter: Record<string, unknown> = { schoolId };

  if (params.teacherAssignedSubjectIds) {
    if (params.subjectId) {
      const hasAccess = params.teacherAssignedSubjectIds.some(
        (s) => s.toString() === params.subjectId
      );
      if (hasAccess) {
        filter.subjectId = new mongoose.Types.ObjectId(params.subjectId);
      } else {
        filter.subjectId = { $in: params.teacherAssignedSubjectIds };
      }
    } else {
      filter.subjectId = { $in: params.teacherAssignedSubjectIds };
    }
  } else if (params.subjectId) {
    filter.subjectId = new mongoose.Types.ObjectId(params.subjectId);
  }

  if (params.studentId) filter.studentId = new mongoose.Types.ObjectId(params.studentId);
  if (params.classId) filter.classId = new mongoose.Types.ObjectId(params.classId);
  if (params.term) filter.term = params.term;
  if (params.academicYear) filter.academicYear = params.academicYear;

  // Teachers are scoped to their assigned classes as well as their subjects.
  // Scoping by subject alone let a Maths teacher read and write grades for
  // every class in the school (AUTH-05).
  if (params.teacherAssignedClassIds) {
    if (params.classId) {
      const allowed = params.teacherAssignedClassIds.some(
        (c) => c.toString() === params.classId
      );
      filter.classId = allowed
        ? new mongoose.Types.ObjectId(params.classId)
        : { $in: params.teacherAssignedClassIds };
    } else {
      filter.classId = { $in: params.teacherAssignedClassIds };
    }
  }

  return filter;
}

export function timetableFilter(schoolId: string, params: {
  classId?: string;
  teacherId?: string;
  dayOfWeek?: string;
  teacherSelfId?: string;
}) {
  const filter: Record<string, unknown> = { schoolId };

  if (params.teacherSelfId) filter.teacherId = new mongoose.Types.ObjectId(params.teacherSelfId);
  if (params.classId) filter.classId = new mongoose.Types.ObjectId(params.classId);
  if (params.teacherId) filter.teacherId = new mongoose.Types.ObjectId(params.teacherId);
  if (params.dayOfWeek) filter.dayOfWeek = parseInt(params.dayOfWeek, 10);

  return filter;
}

export function subjectFilter(schoolId: string, params: {
  level?: string;
}) {
  const filter: Record<string, unknown> = { schoolId, isActive: true };

  if (params.level) {
    // A subject marked BOTH applies to primary and secondary streams, so a
    // PRIMARY filter must also return BOTH subjects. Filtering by BOTH returns
    // only the shared subjects.
    filter.level = params.level === 'BOTH' ? 'BOTH' : { $in: [params.level, 'BOTH'] };
  }

  return filter;
}

export function feeFilter(schoolId: string, params: {
  studentId?: string;
  status?: string;
  term?: string;
  academicYear?: string;
  classId?: string;
}) {
  const filter: Record<string, unknown> = { schoolId };

  if (params.studentId) filter.studentId = new mongoose.Types.ObjectId(params.studentId);
  if (params.status) filter.status = params.status;
  if (params.term) filter.term = params.term;
  if (params.academicYear) filter.academicYear = params.academicYear;
  if (params.classId) filter.classId = new mongoose.Types.ObjectId(params.classId);

  return filter;
}

export function feeStructureFilter(schoolId: string, params: {
  term?: string;
  academicYear?: string;
  applicableTo?: string;
}) {
  const filter: Record<string, unknown> = { schoolId, isActive: true };

  if (params.term) filter.term = params.term;
  if (params.academicYear) filter.academicYear = params.academicYear;
  if (params.applicableTo) filter.applicableTo = params.applicableTo;

  return filter;
}
