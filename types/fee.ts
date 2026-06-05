export type FeeStatus = 'UNPAID' | 'PARTIAL' | 'PAID';

export interface IPayment {
  _id?: string;
  amount: number;
  paidAt: string;
  recordedBy: string;
}

export interface IFee {
  _id: string;
  schoolId: string;
  classId?: string;
  studentId: string;
  feeStructureId: string;
  description: string;
  amount: number;
  currency: string;
  dueDate: string;
  status: FeeStatus;
  payments: IPayment[];
  term: string;
  academicYear: string;
  createdAt: string;
}
