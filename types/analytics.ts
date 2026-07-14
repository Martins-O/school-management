export interface AttendanceTrendPoint {
  month: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
}

export interface GradeDistribution {
  label: string;
  count: number;
  percentage: number;
}

export interface FeeCollectionTrendPoint {
  month: string;
  invoiced: number;
  collected: number;
  outstanding: number;
}

export interface EnrollmentTrendPoint {
  month: string;
  enrolled: number;
  total: number;
}

export interface ClassPerformance {
  className: string;
  averageScore: number;
  studentCount: number;
}

export interface TopPerformer {
  studentId: string;
  firstName: string;
  lastName: string;
  className: string;
  averageScore: number;
}

export interface AnalyticsData {
  attendanceTrend: AttendanceTrendPoint[];
  gradeDistribution: GradeDistribution[];
  feeCollectionTrend: FeeCollectionTrendPoint[];
  enrollmentTrend: EnrollmentTrendPoint[];
  classPerformance: ClassPerformance[];
  topPerformers: TopPerformer[];
  currency: string;
}

export interface AnalyticsFilters {
  academicYear: string;
  term: string;
  classId?: string;
  subjectId?: string;
}
