export function buildPaymentReceiptHtml(params: {
  schoolName: string;
  studentName: string;
  description: string;
  currency: string;
  amountPaid: number;
  totalAmount: number;
  balance: number;
  paidAt: string;
  receiptNumber: string;
}) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Payment Receipt</title></head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; background: #fff; margin: 0; padding: 24px;">
  <div style="max-width: 520px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
    <div style="background: linear-gradient(135deg, #1a56db, #4338ca); padding: 20px; text-align: center;">
      <h2 style="color: #fff; margin: 0; font-size: 20px;">Payment Receipt</h2>
      <p style="color: #c7d2fe; margin: 4px 0 0; font-size: 12px;">${params.schoolName}</p>
    </div>
    <div style="padding: 24px;">
      <p style="font-size: 13px; color: #888; margin: 0 0 12px;">Receipt No: ${params.receiptNumber}</p>
      <p style="font-size: 14px; color: #333;"><strong>Student:</strong> ${params.studentName}</p>
      <p style="font-size: 14px; color: #333;"><strong>Description:</strong> ${params.description}</p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
        <p style="margin: 4px 0; font-size: 14px;"><strong>Amount Paid:</strong> ${params.currency} ${params.amountPaid.toFixed(2)}</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Total Fee:</strong> ${params.currency} ${params.totalAmount.toFixed(2)}</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Outstanding Balance:</strong> ${params.currency} ${params.balance.toFixed(2)}</p>
        <p style="margin: 4px 0; font-size: 13px; color: #888;"><strong>Date:</strong> ${params.paidAt}</p>
      </div>
      <p style="font-size: 12px; color: #888; text-align: center; margin-top: 16px;">Thank you for your payment.</p>
    </div>
  </div>
</body>
</html>`;
}

export function buildFinalReceiptHtml(params: {
  schoolName: string;
  studentName: string;
  description: string;
  currency: string;
  totalAmount: number;
  totalPaid: number;
  balance: number;
  payments: { amount: number; paidAt: string }[];
  receiptNumber: string;
}) {
  const rows = params.payments
    .map(
      (p) => `<tr>
        <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; font-size: 13px;">${p.paidAt}</td>
        <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; font-size: 13px; text-align: right;">${params.currency} ${p.amount.toFixed(2)}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Final Receipt</title></head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; background: #fff; margin: 0; padding: 24px;">
  <div style="max-width: 520px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
    <div style="background: linear-gradient(135deg, #1a56db, #4338ca); padding: 20px; text-align: center;">
      <h2 style="color: #fff; margin: 0; font-size: 20px;">Final Receipt</h2>
      <p style="color: #c7d2fe; margin: 4px 0 0; font-size: 12px;">${params.schoolName}</p>
    </div>
    <div style="padding: 24px;">
      <p style="font-size: 13px; color: #888; margin: 0 0 12px;">Receipt No: ${params.receiptNumber}</p>
      <p style="font-size: 14px; color: #333;"><strong>Student:</strong> ${params.studentName}</p>
      <p style="font-size: 14px; color: #333;"><strong>Description:</strong> ${params.description}</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <thead>
          <tr style="background: #f8fafc;">
            <th style="padding: 6px 8px; text-align: left; font-size: 12px; color: #555;">Date</th>
            <th style="padding: 6px 8px; text-align: right; font-size: 12px; color: #555;">Amount</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
        <p style="margin: 4px 0; font-size: 14px;"><strong>Total Fee:</strong> ${params.currency} ${params.totalAmount.toFixed(2)}</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Total Paid:</strong> ${params.currency} ${params.totalPaid.toFixed(2)}</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Outstanding Balance:</strong> ${params.currency} ${params.balance.toFixed(2)}</p>
      </div>
      <p style="font-size: 12px; color: #888; text-align: center; margin-top: 16px;">Thank you for your payments.</p>
    </div>
  </div>
</body>
</html>`;
}
