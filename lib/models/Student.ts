import mongoose, { Schema, Document } from 'mongoose';
import type { IStudent, StudentGender, StudentStatus, SchoolLevel } from '@/types/student';

export interface StudentDocument extends Omit<IStudent, '_id'>, Document {}

const StudentSchema = new Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    dateOfBirth: { type: Date, required: true },
    gender: {
      type: String,
      required: true,
      enum: ['MALE', 'FEMALE', 'OTHER'] satisfies StudentGender[],
    },
    level: {
      type: String,
      required: true,
      enum: ['PRIMARY', 'SECONDARY'] satisfies SchoolLevel[],
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
    },
    enrollmentDate: { type: Date, required: true },
    studentNumber: {
      type: String,
    },
    photoData: {
      type: String,
    },
    status: {
      type: String,
      required: true,
      enum: ['ACTIVE', 'WITHDRAWN', 'GRADUATED'] satisfies StudentStatus[],
      default: 'ACTIVE',
    },
    guardians: [
      {
        name: { type: String, required: true },
        relationship: { type: String, required: true },
        phone: { type: String, required: true },
        // Optional: a guardian may have no email address on file.
        email: { type: String, required: false, default: '' },
      },
    ],
  },
  { timestamps: true }
);

StudentSchema.index({ schoolId: 1, classId: 1 });
StudentSchema.index({ schoolId: 1, status: 1 });
StudentSchema.index({ schoolId: 1, firstName: 1, lastName: 1, dateOfBirth: 1 }, { unique: true });

// Uniqueness of a student number is PER SCHOOL, not global. This was declared as
// a bare `unique: true` on the path, which produced a global index, while the
// generator (`Counter` scoped to { schoolId, prefix}) is per-school. Two schools
// using the default "STU" prefix would both be issued "STU-2026-0001", so the
// second insert failed with E11000 — one tenant could deny enrolment to another
// (AGENTS.md §6 specifies "unique per school").
//
// A partial index is used rather than `sparse`: sparse skips documents where the
// field is absent but still indexes an explicit `null`, so two legacy students
// in one school with no number assigned would collide on `{schoolId, null}`.
StudentSchema.index(
  { schoolId: 1, studentNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { studentNumber: { $type: 'string' } },
  }
);

const Student =
  (mongoose.models.Student as mongoose.Model<StudentDocument>) ||
  mongoose.model<StudentDocument>('Student', StudentSchema);

export default Student;
