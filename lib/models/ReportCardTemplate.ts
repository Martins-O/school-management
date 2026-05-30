import mongoose, { Schema, Document } from 'mongoose';
import type { IReportCardTemplate, IColumnLabels } from '@/types/reportCardTemplate';

export interface ReportCardTemplateDocument
  extends Omit<IReportCardTemplate, '_id'>,
    Document {}

const ColumnLabelsSchema = new Schema<IColumnLabels>(
  {
    subject: { type: String, required: true, default: 'Subject' },
    score: { type: String, required: true, default: 'Score' },
    grade: { type: String, required: true, default: 'Grade' },
    remarks: { type: String, required: true, default: 'Remarks' },
  },
  { _id: false }
);

const ReportCardTemplateSchema = new Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      unique: true,
      index: true,
    },
    logoUrl: { type: String, default: '' },
    headerText: { type: String, required: true, default: 'School Report Card' },
    footerText: { type: String, default: '' },
    columnLabels: { type: ColumnLabelsSchema, required: true },
    showAttendanceSummary: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const ReportCardTemplate =
  (mongoose.models.ReportCardTemplate as mongoose.Model<ReportCardTemplateDocument>) ||
  mongoose.model<ReportCardTemplateDocument>(
    'ReportCardTemplate',
    ReportCardTemplateSchema
  );

export default ReportCardTemplate;
