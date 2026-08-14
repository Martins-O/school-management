export interface ITermRemark {
  _id: string;
  schoolId: string;
  studentId: string;
  classId: string;
  term: string;
  academicYear: string;
  remarks: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
