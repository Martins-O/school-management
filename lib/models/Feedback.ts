import mongoose, { Schema, Document } from 'mongoose'
import type { IFeedback, FeedbackCategory, FeedbackStatus } from '@/types/feedback'

export interface FeedbackDocument extends Omit<IFeedback, '_id'>, Document {}

const FeedbackSchema = new Schema(
  {
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    userName: { type: String, required: true },
    userEmail: { type: String, required: true },
    userRole: {
      type: String,
      required: true,
      enum: ['ADMIN', 'TEACHER'] as const,
    },
    category: {
      type: String,
      required: true,
      enum: ['BUG', 'FEATURE_REQUEST', 'IMPROVEMENT', 'OTHER'] satisfies FeedbackCategory[],
    },
    subject: { type: String, required: true, maxlength: 100 },
    message: { type: String, required: true, maxlength: 2000 },
    status: {
      type: String,
      required: true,
      enum: ['NEW', 'IN_PROGRESS', 'RESOLVED'] satisfies FeedbackStatus[],
      default: 'NEW',
    },
    adminNote: { type: String, maxlength: 1000 },
    resolvedAt: { type: Date },
    resolvedBy: { type: String },
  },
  { timestamps: true }
)

FeedbackSchema.index({ schoolId: 1, status: 1 })
FeedbackSchema.index({ schoolId: 1, userId: 1 })

const Feedback =
  (mongoose.models.Feedback as mongoose.Model<FeedbackDocument>) ||
  mongoose.model<FeedbackDocument>('Feedback', FeedbackSchema)

export default Feedback
