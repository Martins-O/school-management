export type FeedbackCategory = 'BUG' | 'FEATURE_REQUEST' | 'IMPROVEMENT' | 'OTHER'

export type FeedbackStatus = 'NEW' | 'IN_PROGRESS' | 'RESOLVED'

export interface IFeedback {
  _id: string
  schoolId: string
  userId: string
  userName: string
  userEmail: string
  userRole: 'ADMIN' | 'TEACHER'
  category: FeedbackCategory
  subject: string
  message: string
  status: FeedbackStatus
  adminNote?: string
  resolvedAt?: string
  resolvedBy?: string
  createdAt: string
  updatedAt: string
}
