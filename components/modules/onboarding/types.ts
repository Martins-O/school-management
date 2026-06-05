import type { LucideIcon } from 'lucide-react';

export interface FormData {
  name: string;
  type: 'PRIMARY' | 'SECONDARY' | 'BOTH';
  address: string;
  contactEmail: string;
  slug: string;
  currency: string;
  academicYear: string;
  terms: { name: string; startDate: string; endDate: string }[];
  gradingMode: 'PERCENTAGE' | 'LETTER';
  boundaries: { label: string; min: string; max: string }[];
  adminFirstName: string;
  adminLastName: string;
  adminEmail: string;
  adminPassword: string;
  confirmPassword: string;
  acceptedTos: boolean;
}

export interface SchoolTypeOption {
  value: 'PRIMARY' | 'SECONDARY' | 'BOTH';
  label: string;
  icon: LucideIcon;
  desc: string;
}

export interface CurrencyOption {
  code: string;
  name: string;
  symbol: string;
  flag: string;
}
