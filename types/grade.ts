export interface IGrade {
  _id: string;
  schoolId: string;
  studentId: string;
  subjectId: string;
  classId: string;
  term: string;
  academicYear: string;
  score: number;
  maxScore: number;
  gradedBy: string;
  createdAt: Date;
  updatedAt: Date;
}
