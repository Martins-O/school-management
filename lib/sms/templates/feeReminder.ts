export function buildFeeReminderSms(params: {
  schoolName: string;
  studentName: string;
  amount: number;
  currency: string;
  dueDate: string;
}): string {
  return (
    `${params.schoolName}: Fee reminder for ${params.studentName} - ` +
    `${params.currency}${params.amount} due ${params.dueDate}. ` +
    `Pay at the school bursary.`
  );
}
