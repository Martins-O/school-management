export function buildFeeReminderHtml(params: {
  schoolName: string;
  studentName: string;
  description: string;
  amount: number;
  currency: string;
  dueDate: string;
  daysOverdue: number;
}) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Fee Reminder</title></head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; background: #f4f6f9; margin: 0; padding: 24px;">
  <div style="max-width: 480px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
    <div style="background: linear-gradient(135deg, #dc2626, #b91c1c); padding: 24px; text-align: center;">
      <h2 style="color: #fff; margin: 0; font-size: 18px;">Fee Reminder</h2>
    </div>
    <div style="padding: 28px;">
      <p style="font-size: 14px; color: #555; line-height: 1.6;">
        This is a reminder that the following fee is overdue by <strong>${params.daysOverdue} day(s)</strong>:
      </p>
      <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 18px; margin: 16px 0;">
        <p style="margin: 4px 0; font-size: 14px;"><strong>Student:</strong> ${params.studentName}</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Fee:</strong> ${params.description}</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Amount:</strong> ${params.currency} ${params.amount.toFixed(2)}</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Due Date:</strong> ${params.dueDate}</p>
      </div>
      <p style="font-size: 12px; color: #888;">Please arrange payment at your earliest convenience to avoid further escalation.</p>
    </div>
  </div>
</body>
</html>`;
}
