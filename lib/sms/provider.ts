export interface SMSResult {
  success: boolean;
  provider: string;
  messageId?: string;
  error?: string;
}

export interface SMSProvider {
  name: string;
  send(to: string, message: string): Promise<SMSResult>;
}

export function isPhoneNumber(value: string): boolean {
  return /^\+[1-9]\d{6,14}$/.test(value);
}
