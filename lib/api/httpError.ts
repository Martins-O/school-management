export class ApiError extends Error {
  status: number;
  hint?: string;

  constructor(message: string, status: number, hint?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.hint = hint;
  }
}
