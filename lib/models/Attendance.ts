import mongoose, { Schema, Document } from 'mongoose';
import type { IAttendance, AttendanceStatus } from '@/types/attendance';

export interface AttendanceDocument extends Omit<IAttendance, '_id'>, Document {}

const AttendanceSchema = new Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
    },
    date: { type: Date, required: true },
    status: {
      type: String,
      required: true,
      enum: ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] satisfies AttendanceStatus[],
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: { type: String, default: '' },
  },
  { timestamps: true }
);

AttendanceSchema.index({ schoolId: 1, studentId: 1, classId: 1, date: 1 }, { unique: true });
AttendanceSchema.index({ schoolId: 1, classId: 1, date: 1 });
AttendanceSchema.index({ schoolId: 1, studentId: 1 });

const Attendance =
  (mongoose.models.Attendance as mongoose.Model<AttendanceDocument>) ||
  mongoose.model<AttendanceDocument>('Attendance', AttendanceSchema);

export default Attendance;
