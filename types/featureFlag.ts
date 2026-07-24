import type { ObjectId } from 'mongodb';

export interface IFeatureFlag {
  _id: ObjectId;
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  rolloutPercentage: number;
  allowedSchoolIds: string[];
  deniedSchoolIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

export type FeatureFlagKey = string;
