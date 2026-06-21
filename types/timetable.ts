export interface ITimetableEntry {
  _id: string;
  schoolId: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  term: string;
  academicYear: string;
  createdAt: Date;
  updatedAt: Date;
}
