export interface IColumnLabels {
  subject: string;
  score: string;
  grade: string;
  remarks: string;
}

export interface IReportCardTemplate {
  _id: string;
  schoolId: string;
  logoUrl?: string;
  headerText: string;
  footerText: string;
  columnLabels: IColumnLabels;
  showAttendanceSummary: boolean;
  createdAt: Date;
  updatedAt: Date;
}
