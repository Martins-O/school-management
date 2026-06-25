export function buildPaymentReceiptHtml(params: {
  schoolName: string;
  studentName: string;
  description: string;
  amountPaid: number;
  totalAmount: number;
  balance: number;
  currency: string;
  paidAt: string;
}) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Payment Receipt</title></head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; background: #f4f6f9; margin: 0; padding: 24px;">
  <div style="max-width: 480px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
    <div style="background: linear-gradient(135deg, #1a56db, #4338ca); padding: 24px; text-align: center;">
      <h2 style="color: #fff; margin: 0; font-size: 18px;">Payment Receipt</h2>
      <p style="color: #c7d2fe; margin: 4px 0 0; font-size: 12px;">${params.schoolName}</p>
    </div>
    <div style="padding: 28px;">
      <p style="font-size: 14px; color: #555;"><strong>Student:</strong> ${params.studentName}</p>
      <p style="font-size: 14px; color: #555;"><strong>Description:</strong> ${params.description}</p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px; margin: 16px 0;">
        <p style="margin: 4px 0; font-size: 14px;"><strong>Amount Paid:</strong> ${params.currency} ${params.amountPaid.toFixed(2)}</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Total Fee:</strong> ${params.currency} ${params.totalAmount.toFixed(2)}</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Outstanding Balance:</strong> ${params.currency} ${params.balance.toFixed(2)}</p>
        <p style="margin: 4px 0; font-size: 13px; color: #888;"><strong>Date:</strong> ${params.paidAt}</p>
      </div>
      <p style="font-size: 12px; color: #888; text-align: center; margin-top: 20px;">Thank you for your payment.</p>
    </div>
  </div>
</body>
</html>`;
}
