export function buildSchoolWelcomeHtml(params: {
  schoolName: string;
  adminName: string;
  loginUrl: string;
}) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Welcome to ${params.schoolName}</title></head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; background: #f4f6f9; margin: 0; padding: 24px;">
  <div style="max-width: 480px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
    <div style="background: linear-gradient(135deg, #10b981, #059669); padding: 24px; text-align: center;">
      <h2 style="color: #fff; margin: 0; font-size: 18px;">Welcome to ${params.schoolName}</h2>
    </div>
    <div style="padding: 28px;">
      <p style="font-size: 15px; color: #333;">Hi ${params.adminName},</p>
      <p style="font-size: 14px; color: #555;">Your school portal has been provisioned successfully. You can now manage students, staff, classes, attendance, grades, and finances.</p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${params.loginUrl}" style="display: inline-block; padding: 12px 32px; background: #10b981; color: #fff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">Go to Dashboard</a>
      </div>
      <p style="font-size: 13px; color: #888;">Use the email and password you provided during registration to sign in.</p>
    </div>
  </div>
</body>
</html>`;
}
