export function buildAttendanceAlertHtml(params: {
  schoolName: string;
  className: string;
  date: string;
  presentCount: number;
  totalCount: number;
  rate: number;
}) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Attendance Alert</title></head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; background: #f4f6f9; margin: 0; padding: 24px;">
  <div style="max-width: 480px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
    <div style="background: linear-gradient(135deg, #dc2626, #b91c1c); padding: 24px; text-align: center;">
      <h2 style="color: #fff; margin: 0; font-size: 18px;">Low Attendance Alert</h2>
    </div>
    <div style="padding: 28px;">
      <p style="font-size: 14px; color: #555; line-height: 1.6;">
        Attendance rate for <strong>${params.className}</strong> on <strong>${params.date}</strong> is below the acceptable threshold:
      </p>
      <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 18px; margin: 16px 0; text-align: center;">
        <p style="margin: 4px 0; font-size: 28px; font-weight: 700; color: #dc2626;">${params.rate}%</p>
        <p style="margin: 4px 0; font-size: 13px; color: #555;">${params.presentCount} present out of ${params.totalCount} students</p>
      </div>
      <p style="font-size: 12px; color: #888;">Please review attendance and follow up on absentees.</p>
    </div>
  </div>
</body>
</html>`;
}
