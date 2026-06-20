export type FeeStatus = 'UNPAID' | 'PARTIAL' | 'PAID';

export interface IPayment {
  _id?: string;
  amount: number;
  paidAt: Date;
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
  dueDate: Date;
  status: FeeStatus;
  payments: IPayment[];
  term: string;
  academicYear: string;
  createdAt: Date;
  updatedAt: Date;
}
