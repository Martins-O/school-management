export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export interface IAttendance {
  _id: string;
  schoolId: string;
  studentId: string;
  classId: string;
  date: Date;
  status: AttendanceStatus;
  recordedBy: string;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}
