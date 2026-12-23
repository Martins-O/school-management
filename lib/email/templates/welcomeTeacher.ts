export function buildWelcomeTeacherHtml(params: {
  schoolName: string;
  teacherName: string;
  email: string;
  temporaryPassword: string;
  loginUrl: string;
}) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Welcome to ${params.schoolName}</title></head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; background: #f4f6f9; margin: 0; padding: 24px;">
  <div style="max-width: 560px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
    <div style="background: linear-gradient(135deg, #7C3AED, #A78BFA); padding: 32px; text-align: center;">
      <h1 style="color: #fff; margin: 0; font-size: 22px;">Welcome to ${params.schoolName}</h1>
    </div>
    <div style="padding: 32px;">
      <p style="font-size: 15px; color: #333;">Hi ${params.teacherName},</p>
      <p style="font-size: 14px; color: #555; line-height: 1.6;">
        Your account has been created on the <strong>${params.schoolName}</strong> school management portal.
        You can use the following credentials to sign in:
      </p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <p style="margin: 4px 0; font-size: 13px; color: #666;"><strong>Email:</strong> ${params.email}</p>
        <p style="margin: 4px 0; font-size: 13px; color: #666;"><strong>Temporary Password:</strong> <code style="background: #e2e8f0; padding: 2px 8px; border-radius: 4px; font-size: 14px;">${params.temporaryPassword}</code></p>
      </div>
      <p style="font-size: 13px; color: #888;">Please change your password after your first login.</p>
      <div style="text-align: center; margin: 28px 0;">
        <a href="${params.loginUrl}" style="display: inline-block; padding: 12px 32px; background: #7C3AED; color: #fff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">Sign In to Portal</a>
      </div>
    </div>
    <div style="background: #f8fafc; padding: 16px 32px; text-align: center; font-size: 11px; color: #999; border-top: 1px solid #e2e8f0;">
      ${params.schoolName} &mdash; EDUControl School Management System
    </div>
  </div>
</body>
</html>`;
}
