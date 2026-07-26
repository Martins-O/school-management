export type SchoolType = 'PRIMARY' | 'SECONDARY' | 'BOTH';
export type GradingMode = 'PERCENTAGE' | 'LETTER';

export interface ITerm {
  name: string;
  startDate: Date;
  endDate: Date;
}

export interface IGradeBoundary {
  label: string;
  min: number;
  max: number;
}

export interface IAcademicYearConfig {
  currentYear: string;
  terms: ITerm[];
}

export interface IGradingConfig {
  mode: GradingMode;
  boundaries?: IGradeBoundary[];
}

export interface IRateLimitConfig {
  requestsPerMinute: number;
  burstLimit: number;
}

export interface ISchool {
  _id: string;
  name: string;
  slug: string;
  type: SchoolType;
  address: string;
  contactEmail: string;
  currency: string;
  academicYearConfig: IAcademicYearConfig;
  gradingConfig: IGradingConfig;
  studentIdPrefix?: string;
  rateLimitConfig?: IRateLimitConfig;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
