export function buildClassReminderHtml(params: {
  teacherName: string;
  subject: string;
  className: string;
  startTime: string;
  day: string;
  date: string;
}) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Upcoming Class Reminder</title></head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; background: #f4f6f9; margin: 0; padding: 24px;">
  <div style="max-width: 480px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
    <div style="background: linear-gradient(135deg, #059669, #10b981); padding: 24px; text-align: center;">
      <h2 style="color: #fff; margin: 0; font-size: 18px;">Class Reminder</h2>
    </div>
    <div style="padding: 28px;">
      <p style="font-size: 15px; color: #333;">Hi ${params.teacherName},</p>
      <p style="font-size: 14px; color: #555; line-height: 1.6;">
        Your next class is coming up:
      </p>
      <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 18px; margin: 16px 0;">
        <p style="margin: 4px 0; font-size: 15px; font-weight: 600; color: #166534;"><strong>${params.subject}</strong></p>
        <p style="margin: 4px 0; font-size: 13px; color: #555;">Class: ${params.className}</p>
        <p style="margin: 4px 0; font-size: 13px; color: #555;">Day: ${params.day}</p>
        <p style="margin: 4px 0; font-size: 13px; color: #555;">Time: ${params.startTime}</p>
        <p style="margin: 4px 0; font-size: 13px; color: #555;">Date: ${params.date}</p>
      </div>
    </div>
  </div>
</body>
</html>`;
}
