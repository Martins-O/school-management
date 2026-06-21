export interface ISystemAdmin {
  _id: string
  email: string
  passwordHash: string
  name: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}
