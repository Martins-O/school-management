export type FeeApplicableTo = 'ALL' | 'CLASS' | 'STUDENT';

export interface IFeeStructure {
  _id: string;
  schoolId: string;
  name: string;
  amount: number;
  currency: string;
  applicableTo: FeeApplicableTo;
  classId?: string;
  term: string;
  academicYear: string;
  isActive: boolean;
  createdAt: string;
}
