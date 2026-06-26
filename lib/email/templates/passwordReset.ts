export function buildPasswordResetHtml(params: {
  schoolName: string;
  userName: string;
  newPassword: string;
  loginUrl: string;
}) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Password Reset</title></head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; background: #f4f6f9; margin: 0; padding: 24px;">
  <div style="max-width: 480px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
    <div style="background: linear-gradient(135deg, #f59e0b, #d97706); padding: 24px; text-align: center;">
      <h2 style="color: #fff; margin: 0; font-size: 18px;">Password Reset</h2>
    </div>
    <div style="padding: 28px;">
      <p style="font-size: 15px; color: #333;">Hi ${params.userName},</p>
      <p style="font-size: 14px; color: #555;">Your password has been reset by an administrator.</p>
      <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 18px; margin: 16px 0;">
        <p style="margin: 4px 0; font-size: 13px; color: #666;"><strong>New Password:</strong> <code style="background: #e2e8f0; padding: 2px 8px; border-radius: 4px;">${params.newPassword}</code></p>
      </div>
      <p style="font-size: 13px; color: #888;">Please change your password after logging in.</p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${params.loginUrl}" style="display: inline-block; padding: 12px 32px; background: #f59e0b; color: #fff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">Sign In</a>
      </div>
    </div>
  </div>
</body>
</html>`;
}
