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
      unique: true,
      sparse: true,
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
        email: { type: String, required: true },
      },
    ],
  },
  { timestamps: true }
);

StudentSchema.index({ schoolId: 1, classId: 1 });
StudentSchema.index({ schoolId: 1, status: 1 });
StudentSchema.index({ schoolId: 1, firstName: 1, lastName: 1, dateOfBirth: 1 }, { unique: true });

const Student =
  (mongoose.models.Student as mongoose.Model<StudentDocument>) ||
  mongoose.model<StudentDocument>('Student', StudentSchema);

export default Student;
