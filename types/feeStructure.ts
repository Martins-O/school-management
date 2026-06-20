export type FeeApplicableTo = 'ALL' | 'CLASS';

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
  createdAt: Date;
  updatedAt: Date;
}
