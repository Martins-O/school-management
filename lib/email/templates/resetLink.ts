export function buildResetLinkHtml(params: {
  schoolName: string;
  userName: string;
  resetUrl?: string;
  resetToken?: string;
  token?: string;
}) {
  const code = params.resetToken || params.token || params.resetUrl || '';
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Reset Your Password</title></head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; background: #f4f6f9; margin: 0; padding: 24px;">
  <div style="max-width: 480px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
    <div style="background: linear-gradient(135deg, #7C3AED, #A78BFA); padding: 24px; text-align: center;">
      <h2 style="color: #fff; margin: 0; font-size: 18px;">Password Reset Request</h2>
    </div>
    <div style="padding: 28px;">
      <p style="font-size: 15px; color: #333;">Hi ${params.userName},</p>
      <p style="font-size: 14px; color: #555;">A password reset was requested for your ${params.schoolName} account.</p>
      <p style="font-size: 14px; color: #555;">Use this code on the reset password page:</p>
      <div style="text-align: center; margin: 24px 0;">
        <code style="display: inline-block; padding: 12px 32px; background: #7C3AED; color: #fff; border-radius: 8px; font-weight: 600; font-size: 18px; letter-spacing: 2px;">${code}</code>
      </div>
      <p style="font-size: 13px; color: #888;">This code expires in 1 hour. If you did not request this, you can safely ignore this email.</p>
    </div>
  </div>
</body>
</html>`;
}

export const buildResetCodeHtml = buildResetLinkHtml;