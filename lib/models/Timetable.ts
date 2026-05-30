import mongoose, { Schema, Document } from 'mongoose';
import type { ITimetableEntry } from '@/types/timetable';

export interface TimetableDocument extends Omit<ITimetableEntry, '_id'>, Document {}

const TimetableSchema = new Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    term: { type: String, required: true },
    academicYear: { type: String, required: true },
  },
  { timestamps: true }
);

TimetableSchema.index({ schoolId: 1, classId: 1, dayOfWeek: 1 });
TimetableSchema.index({ schoolId: 1, teacherId: 1, dayOfWeek: 1 });

const Timetable =
  (mongoose.models.Timetable as mongoose.Model<TimetableDocument>) ||
  mongoose.model<TimetableDocument>('Timetable', TimetableSchema);

export default Timetable;
